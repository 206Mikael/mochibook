/**
 * Audio Recorder (WAV PCM via Web Audio API + MediaRecorder fallback)
 * + Audio Upload + Cute Cassette Tape Playback
 */
import { CASSETTE_COLORS } from '../data.js';
import { getMedia, saveMedia, uid } from '../db.js';
import { showToast } from '../state.js';

let activeAudioEl = null;
let activeWidgetEl = null;
let activeObjectUrl = null;
let activeRecorderCleanup = null;

function formatSec(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, '0')}`;
}

export function stopActiveAudio() {
  if (activeAudioEl) {
    activeAudioEl.pause();
    activeAudioEl.currentTime = 0;
    activeAudioEl = null;
  }
  if (activeObjectUrl) {
    URL.revokeObjectURL(activeObjectUrl);
    activeObjectUrl = null;
  }
  if (activeWidgetEl) {
    activeWidgetEl.classList.remove('playing');
    const btn = activeWidgetEl.querySelector('[data-audio-play]');
    if (btn) btn.textContent = '▶ Play';
    activeWidgetEl = null;
  }
}

export function cleanupAudioRecorder() {
  if (activeRecorderCleanup) {
    activeRecorderCleanup();
    activeRecorderCleanup = null;
  }
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/**
 * Encodes Float32 PCM mono buffers into a universally playable 16-bit WAV Blob.
 * Also returns peak amplitude so we can detect silent/muted microphones.
 */
function encodeWavFromChunks(floatChunks, sampleRate) {
  let totalLength = 0;
  for (const ch of floatChunks) totalLength += ch.length;

  const samples = new Float32Array(totalLength);
  let offset = 0;
  let maxPeak = 0;
  for (const ch of floatChunks) {
    samples.set(ch, offset);
    for (let i = 0; i < ch.length; i++) {
      const a = Math.abs(ch[i]);
      if (a > maxPeak) maxPeak = a;
    }
    offset += ch.length;
  }

  // Gentle auto-normalize if voice is very quiet (but not completely silent)
  const gain = maxPeak > 0.004 && maxPeak < 0.35 ? Math.min(4.0, 0.75 / maxPeak) : 1.0;

  const buffer = new ArrayBuffer(44 + totalLength * 2);
  const view = new DataView(buffer);

  const writeStr = (pos, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(pos + i, str.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + totalLength * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // ByteRate
  view.setUint16(32, 2, true); // BlockAlign
  view.setUint16(34, 16, true); // BitsPerSample
  writeStr(36, 'data');
  view.setUint32(40, totalLength * 2, true);

  let pos = 44;
  for (let i = 0; i < totalLength; i++) {
    const s = Math.max(-1, Math.min(1, samples[i] * gain));
    view.setInt16(pos, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    pos += 2;
  }

  return {
    blob: new Blob([buffer], { type: 'audio/wav' }),
    durationSec: totalLength / sampleRate,
    maxPeak,
  };
}

/**
 * Wires all .cassette-widget elements inside any container (Editor or Flipbook Preview)
 */
export function wireAudioWidgets(rootEl) {
  if (!rootEl) return;
  rootEl.querySelectorAll('.cassette-widget').forEach((widget) => {
    const playBtn = widget.querySelector('[data-audio-play]');
    const timeEl = widget.querySelector('[data-audio-time]');
    if (!playBtn) return;

    // Prevent duplicate listeners
    if (playBtn.dataset.wired === '1') return;
    playBtn.dataset.wired = '1';

    playBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
    playBtn.addEventListener('click', async (e) => {
      e.stopPropagation();

      if (activeWidgetEl === widget && activeAudioEl && !activeAudioEl.paused) {
        stopActiveAudio();
        return;
      }

      stopActiveAudio();
      const mediaId = widget.dataset.mediaId;
      if (!mediaId) {
        showToast('🎵 Audio belum tersedia');
        return;
      }

      // Create/reuse an <audio> element directly inside the widget during user gesture
      let audio = widget.querySelector('audio.cassette-audio-el');
      if (!audio) {
        audio = document.createElement('audio');
        audio.className = 'cassette-audio-el';
        audio.style.display = 'none';
        widget.appendChild(audio);
      }

      const rec = await getMedia(mediaId);
      if (!rec || !rec.data) {
        showToast('🎵 File audio tidak ditemukan di penyimpanan lokal');
        return;
      }

      let url = '';
      if (typeof rec.data === 'string') {
        // Convert dataURL to Blob URL for reliable playback & seeking in Chrome/Edge
        try {
          const res = await fetch(rec.data);
          const b = await res.blob();
          activeObjectUrl = URL.createObjectURL(b);
          url = activeObjectUrl;
        } catch {
          url = rec.data;
        }
      } else {
        const mime = rec.mimeType || rec.data.type || 'audio/wav';
        const playableBlob =
          rec.data instanceof Blob && rec.data.type
            ? rec.data
            : new Blob([rec.data], { type: mime });
        activeObjectUrl = URL.createObjectURL(playableBlob);
        url = activeObjectUrl;
      }

      audio.src = url;
      audio.muted = false;
      audio.volume = 1.0;
      audio.load();

      activeAudioEl = audio;
      activeWidgetEl = widget;
      widget.classList.add('playing');
      playBtn.textContent = '⏸ Pause';

      audio.ontimeupdate = () => {
        if (timeEl) timeEl.textContent = formatSec(audio.currentTime);
      };
      audio.onended = () => {
        stopActiveAudio();
      };
      audio.onerror = () => {
        showToast('🎵 Audio rusak/tidak didukung. Coba rekam ulang ya!');
        stopActiveAudio();
      };

      try {
        await audio.play();
      } catch (err) {
        showToast(`🎵 Gagal memutar audio (${err?.name || 'error'})`);
        stopActiveAudio();
      }
    });
  });
}

/**
 * Renders the Audio tab inside the Right Creative Dock
 */
export function renderAudioDock(container, { onAddAudio }) {
  cleanupAudioRecorder();
  let selectedColor = CASSETTE_COLORS[0];
  let isRecording = false;
  let activeStream = null;
  let audioCtx = null;
  let processor = null;
  let sourceNode = null;
  let silentGain = null;
  let pcmChunks = [];
  let timerInt = null;
  let seconds = 0;
  let lastPreviewUrl = null;

  const stopRecordingInternals = () => {
    clearInterval(timerInt);
    timerInt = null;
    if (processor) {
      try { processor.disconnect(); } catch {}
      processor = null;
    }
    if (sourceNode) {
      try { sourceNode.disconnect(); } catch {}
      sourceNode = null;
    }
    if (silentGain) {
      try { silentGain.disconnect(); } catch {}
      silentGain = null;
    }
    if (activeStream) {
      activeStream.getTracks().forEach((t) => t.stop());
      activeStream = null;
    }
    if (audioCtx) {
      audioCtx.close().catch(() => {});
      audioCtx = null;
    }
    isRecording = false;
  };

  activeRecorderCleanup = () => {
    stopRecordingInternals();
    if (lastPreviewUrl) {
      URL.revokeObjectURL(lastPreviewUrl);
      lastPreviewUrl = null;
    }
  };

  container.innerHTML = `
    <div class="dock-section-title">🎵 Tambah Catatan Audio</div>
    <div class="form-group">
      <label class="form-label">Judul Kaset / Voice Note</label>
      <input type="text" class="form-input" id="aud-title" placeholder="misal: Curhat malam ini 🌙" maxlength="32" />
    </div>
    <div class="form-group">
      <label class="form-label">Warna Kaset Pastel</label>
      <div class="swatch-grid">
        ${CASSETTE_COLORS.map(
          (c, i) => `<button type="button" class="color-swatch ${i === 0 ? 'active' : ''}" data-ccol="${c}" style="background:${c}"></button>`
        ).join('')}
      </div>
    </div>

    <div class="audio-record-box">
      <div id="rec-status" style="font-size:0.84rem;font-weight:800;margin-bottom:6px;">🎙️ Rekam Suara Langsung</div>
      <div id="rec-timer" style="font-size:1.3rem;font-weight:800;color:var(--accent-primary);margin-bottom:8px;">0:00</div>
      <div id="rec-meter-wrap" style="height:8px;border-radius:99px;background:rgba(255,255,255,0.85);border:1px solid var(--border-soft);overflow:hidden;margin:0 auto 10px;max-width:170px;display:none;">
        <div id="rec-meter-bar" style="height:100%;width:6%;background:var(--accent-primary);transition:width 0.06s linear;"></div>
      </div>
      <button type="button" class="btn btn-primary btn-sm" id="btn-rec-toggle">● Mulai Rekam</button>
      <div id="rec-preview-wrap" style="margin-top:10px;display:none;">
        <div style="font-size:0.72rem;font-weight:700;color:var(--text-muted);margin-bottom:4px;">🔊 Cek rekaman terakhir:</div>
        <audio id="rec-preview-audio" controls style="width:100%;height:32px;"></audio>
      </div>
    </div>

    <div style="text-align:center;margin:10px 0;font-size:0.78rem;color:var(--text-muted);font-weight:700;">— atau —</div>

    <label class="btn btn-soft btn-sm" style="width:100%;cursor:pointer;">
      📁 Upload File Audio (MP3 / WAV / M4A)
      <input type="file" id="aud-file-input" accept="audio/*" hidden />
    </label>
  `;

  container.querySelectorAll('[data-ccol]').forEach((btn) => {
    btn.onclick = () => {
      selectedColor = btn.dataset.ccol;
      container.querySelectorAll('[data-ccol]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
    };
  });

  const recBtn = container.querySelector('#btn-rec-toggle');
  const recTimer = container.querySelector('#rec-timer');
  const recStatus = container.querySelector('#rec-status');
  const meterWrap = container.querySelector('#rec-meter-wrap');
  const meterBar = container.querySelector('#rec-meter-bar');
  const previewWrap = container.querySelector('#rec-preview-wrap');
  const previewAudio = container.querySelector('#rec-preview-audio');

  recBtn.onclick = async () => {
    // STOP recording & encode WAV
    if (isRecording) {
      const sampleRate = audioCtx ? audioCtx.sampleRate : 44100;
      const recordedChunks = pcmChunks;
      pcmChunks = [];
      stopRecordingInternals();

      if (meterWrap) meterWrap.style.display = 'none';
      if (meterBar) meterBar.style.width = '6%';
      recBtn.textContent = '● Mulai Rekam';
      recStatus.textContent = '🎙️ Rekam Suara Langsung';

      if (!recordedChunks.length) {
        showToast('🎙️ Rekaman terlalu pendek, coba lagi ya!');
        return;
      }

      const { blob, durationSec, maxPeak } = encodeWavFromChunks(recordedChunks, sampleRate);

      // Show instant native player so user can test hearing it right away
      if (lastPreviewUrl) URL.revokeObjectURL(lastPreviewUrl);
      lastPreviewUrl = URL.createObjectURL(blob);
      if (previewAudio && previewWrap) {
        previewAudio.src = lastPreviewUrl;
        previewWrap.style.display = 'block';
      }

      if (maxPeak < 0.002) {
        showToast('⚠️ Mic tidak menangkap suara (hening)! Cek input mic di Windows/browser.');
      }

      const dataUrl = await blobToDataUrl(blob);
      const mediaId = uid('aud');
      await saveMedia(mediaId, dataUrl, 'audio/wav');
      const title = container.querySelector('#aud-title').value.trim() || 'Voice Note 🎙️';
      onAddAudio({
        id: uid('item'),
        type: 'audio',
        mediaId,
        title,
        color: selectedColor,
        durationText: formatSec(Math.max(1, Math.round(durationSec))),
        x: 190,
        y: 440,
        width: 224,
        rotation: -2,
        zIndex: 8,
      });
      if (maxPeak >= 0.002) {
        showToast('🎵 Voice note berhasil direkam & ditempel!');
      }
      return;
    }

    // START recording using Web Audio API -> guaranteed 16-bit WAV
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast('Mikrofon tidak didukung di browser ini');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      activeStream = stream;
      pcmChunks = [];
      seconds = 0;
      recTimer.textContent = '0:00';

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioCtx();
      if (audioCtx.state === 'suspended') {
        await audioCtx.resume();
      }

      sourceNode = audioCtx.createMediaStreamSource(stream);
      processor = audioCtx.createScriptProcessor(4096, 1, 1);
      silentGain = audioCtx.createGain();
      silentGain.gain.value = 0;

      processor.onaudioprocess = (ev) => {
        if (!isRecording) return;
        const input = ev.inputBuffer.getChannelData(0);
        pcmChunks.push(new Float32Array(input));
        let peak = 0;
        for (let i = 0; i < input.length; i++) {
          const v = Math.abs(input[i]);
          if (v > peak) peak = v;
        }
        if (meterBar) {
          meterBar.style.width = `${Math.min(100, Math.max(6, Math.round(peak * 260)))}%`;
        }
      };

      sourceNode.connect(processor);
      processor.connect(silentGain);
      silentGain.connect(audioCtx.destination);

      isRecording = true;
      if (meterWrap) meterWrap.style.display = 'block';
      recBtn.textContent = '■ Stop & Tempel';
      recStatus.textContent = '🔴 Sedang merekam...';
      timerInt = setInterval(() => {
        seconds += 1;
        recTimer.textContent = formatSec(seconds);
      }, 1000);
    } catch (err) {
      stopRecordingInternals();
      showToast(`Izin mikrofon gagal: ${err?.name || 'tidak tersedia'}`);
    }
  };

  container.querySelector('#aud-file-input').onchange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await blobToDataUrl(file);
    const mediaId = uid('aud');
    await saveMedia(mediaId, dataUrl, file.type || 'audio/mpeg');
    const title = container.querySelector('#aud-title').value.trim() || file.name.replace(/\.[^.]+$/, '');
    onAddAudio({
      id: uid('item'),
      type: 'audio',
      mediaId,
      title,
      color: selectedColor,
      durationText: 'Audio',
      x: 190,
      y: 460,
      width: 224,
      rotation: 2,
      zIndex: 8,
    });
    showToast('🎵 File audio ditempel ke halaman!');
    e.target.value = '';
  };
}
