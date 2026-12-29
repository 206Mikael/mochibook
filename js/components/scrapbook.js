/**
 * Scrapbook Layer Renderer (Photobox + Washi Tape, Stickers, Ink Stamps, Audio Cassettes)
 * + Photobox Creator Modal + Drag / Resize / Rotate Interactions
 */
import {
  PHOTOBOX_FRAME_COLORS,
  PHOTOBOX_TEMPLATES,
  STICKERS,
  TAPE_PLACEMENTS,
  WASHI_TAPES,
  buildStampSvg,
  generateDemoPhotoDataUrl,
} from '../data.js';
import { uid } from '../db.js';
import { appState, escapeHtml, openModal, showToast } from '../state.js';
import { wireAudioWidgets } from './audio.js';

export function buildWashiTapeHtml(tapeStyle, placement) {
  if (!tapeStyle || placement === 'none') return '';
  if (placement === 'corners') {
    return `
      <div class="washi-tape ${tapeStyle} washi-pos-corner-l"></div>
      <div class="washi-tape ${tapeStyle} washi-pos-corner-r"></div>
    `;
  }
  if (placement === 'sides') {
    return `
      <div class="washi-tape ${tapeStyle} washi-pos-side-l"></div>
      <div class="washi-tape ${tapeStyle} washi-pos-side-r"></div>
    `;
  }
  return `<div class="washi-tape ${tapeStyle} washi-pos-top"></div>`;
}

export function buildScrapItemInnerHtml(item) {
  if (item.type === 'photobox') {
    const tpl = item.template || 'polaroid';
    const photos = item.photos && item.photos.length ? item.photos : [generateDemoPhotoDataUrl(0)];
    const bgStyle = tpl === 'film' ? '' : `background-color:${item.frameColor || '#ffffff'};`;
    return `
      <div class="photobox-frame tpl-${tpl}" style="${bgStyle}">
        ${buildWashiTapeHtml(item.tapeStyle || 'tape-pink-gingham', item.tapePlacement || 'top')}
        <div class="pb-photos">
          ${photos.map((src) => `<img class="pb-img" src="${src}" alt="Journal photo" draggable="false" />`).join('')}
        </div>
        ${item.caption ? `<div class="pb-caption">${escapeHtml(item.caption)}</div>` : ''}
      </div>
    `;
  }

  if (item.type === 'sticker') {
    const st = STICKERS.find((s) => s.id === item.stickerId) || STICKERS[0];
    return `<div class="sticker-wrap" style="width:100%;height:100%;">${st.svg}</div>`;
  }

  if (item.type === 'stamp') {
    return `<div class="stamp-wrap" style="width:100%;height:100%;">${buildStampSvg(item.stampId, item.inkColor || '#d85784', item.dateLabel || '')}</div>`;
  }

  if (item.type === 'audio') {
    return `
      <div class="cassette-widget" data-media-id="${item.mediaId || ''}" style="--cassette-bg:${item.color || '#ffd6e5'}">
        <div class="cassette-label">
          <div class="cassette-title">🎵 ${escapeHtml(item.title || 'Voice Note')}</div>
        </div>
        <div class="cassette-reels">
          <span class="cassette-wheel"></span>
          <button type="button" class="cassette-play-btn" data-audio-play>▶ Play</button>
          <span class="cassette-time" data-audio-time>${item.durationText || '0:00'}</span>
          <span class="cassette-wheel"></span>
        </div>
      </div>
    `;
  }

  return '';
}

/**
 * Renders all scrapbook items onto a page's .scrapbook-layer
 */
export function renderScrapbookLayer(layerEl, page, { readOnly = false, onChange, onSelect } = {}) {
  if (!layerEl) return;
  const items = page.items || [];

  layerEl.innerHTML = items
    .map((item) => {
      const selected = !readOnly && appState.selectedItemId === item.id;
      const widthPx = item.width || (item.type === 'audio' ? 224 : item.type === 'sticker' ? 84 : 185);
      return `
        <div class="scrap-item ${selected ? 'selected' : ''}"
          data-item-id="${item.id}"
          style="left:${item.x || 40}px; top:${item.y || 160}px; width:${widthPx}px; z-index:${item.zIndex || 2}; transform:rotate(${item.rotation || 0}deg);">
          ${
            !readOnly
              ? `<div class="scrap-controls">
                  <button type="button" class="scrap-ctrl-btn" data-act="rot-l" title="Putar kiri">↺</button>
                  <button type="button" class="scrap-ctrl-btn" data-act="rot-r" title="Putar kanan">↻</button>
                  ${item.type === 'photobox' ? `<button type="button" class="scrap-ctrl-btn" data-act="tape" title="Ganti selotip">🎀</button>` : ''}
                  <button type="button" class="scrap-ctrl-btn" data-act="front" title="Bawa ke depan">⬆</button>
                  <button type="button" class="scrap-ctrl-btn" data-act="del" title="Hapus">✕</button>
                </div>`
              : ''
          }
          ${buildScrapItemInnerHtml(item)}
          ${!readOnly && item.type !== 'audio' ? `<div class="scrap-resize-handle" data-resize="1" title="Ubah ukuran"></div>` : ''}
        </div>
      `;
    })
    .join('');

  // Wire audio playback (works in both Edit & Preview!)
  wireAudioWidgets(layerEl);

  if (readOnly) return;

  // Bind Drag, Resize, Rotate, Tape Cycle, Delete
  layerEl.querySelectorAll('.scrap-item').forEach((el) => {
    const id = el.dataset.itemId;
    const item = items.find((x) => x.id === id);
    if (!item) return;

    // Control buttons
    el.querySelectorAll('.scrap-ctrl-btn').forEach((btn) => {
      btn.addEventListener('pointerdown', (e) => e.stopPropagation());
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const act = btn.dataset.act;
        if (act === 'rot-l') {
          item.rotation = (item.rotation || 0) - 6;
          onChange();
        } else if (act === 'rot-r') {
          item.rotation = (item.rotation || 0) + 6;
          onChange();
        } else if (act === 'front') {
          const maxZ = items.reduce((m, it) => Math.max(m, it.zIndex || 2), 2);
          item.zIndex = maxZ + 1;
          onChange();
        } else if (act === 'tape') {
          const idx = WASHI_TAPES.findIndex((t) => t.id === item.tapeStyle);
          item.tapeStyle = WASHI_TAPES[(idx + 1) % WASHI_TAPES.length].id;
          showToast(`🎀 Selotip: ${WASHI_TAPES[(idx + 1) % WASHI_TAPES.length].name}`);
          onChange();
        } else if (act === 'del') {
          page.items = page.items.filter((x) => x.id !== id);
          if (appState.selectedItemId === id) appState.selectedItemId = null;
          onChange();
        }
      });
    });

    // Resize handle (scale-aware for mobile!)
    const resizeHandle = el.querySelector('[data-resize]');
    if (resizeHandle) {
      resizeHandle.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        e.preventDefault();
        const scale = Math.max(0.25, layerEl.getBoundingClientRect().width / 620);
        const startX = e.clientX;
        const startW = item.width || 160;
        const onMove = (ev) => {
          const nextW = Math.max(54, Math.min(480, Math.round(startW + (ev.clientX - startX) / scale)));
          item.width = nextW;
          el.style.width = `${nextW}px`;
        };
        const onUp = () => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          onChange();
        };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
      });
    }

    // Drag item (scale-aware 1:1 finger tracking on any phone width!)
    el.addEventListener('pointerdown', (e) => {
      if (appState.drawMode) return;
      if (e.target.closest('[data-audio-play]') || e.target.closest('.scrap-controls') || e.target.closest('[data-resize]')) {
        return;
      }
      e.stopPropagation();
      if (appState.selectedItemId !== id) {
        appState.selectedItemId = id;
        layerEl.querySelectorAll('.scrap-item').forEach((node) => {
          node.classList.toggle('selected', node.dataset.itemId === id);
        });
      }

      const scale = Math.max(0.25, layerEl.getBoundingClientRect().width / 620);
      const startX = e.clientX;
      const startY = e.clientY;
      const origX = item.x || 0;
      const origY = item.y || 0;
      let moved = false;

      const onMove = (ev) => {
        const dx = (ev.clientX - startX) / scale;
        const dy = (ev.clientY - startY) / scale;
        if (Math.abs(dx) > 2 || Math.abs(dy) > 2) moved = true;
        item.x = Math.max(-40, Math.min(560, Math.round(origX + dx)));
        item.y = Math.max(40, Math.min(780, Math.round(origY + dy)));
        el.style.left = `${item.x}px`;
        el.style.top = `${item.y}px`;
      };

      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        if (moved && onChange) onChange(true);
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });
  });
}

/**
 * Compress uploaded image file to crisp DataURL for fast local IndexedDB storage
 */
function compressImageFile(file, maxDim = 900) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(c.toDataURL('image/jpeg', 0.86));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Photobox Creator Modal (Upload Photos + Template + Frame Color + Washi Tape)
 */
export function openPhotoboxModal({ onAdd }) {
  const draft = {
    template: 'polaroid',
    frameColor: '#ffffff',
    tapeStyle: 'tape-pink-gingham',
    tapePlacement: 'top',
    caption: 'sweet memories ♡',
    photos: [generateDemoPhotoDataUrl(0)],
  };

  openModal(
    `
      <div class="modal-header">
        <h3 class="modal-title">📸 Photobox &amp; Selotip Studio</h3>
        <button class="btn-icon" id="pb-close">✕</button>
      </div>
      <div class="photobox-modal-grid">
        <div class="pb-preview-stage">
          <div id="pb-live-preview" style="width:185px;"></div>
        </div>
        <div>
          <div class="form-group">
            <label class="form-label">1. Upload Foto (bisa pilih 1–4 foto)</label>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <label class="btn btn-primary btn-sm" style="cursor:pointer;">
                📁 Pilih Foto dari Perangkat
                <input type="file" id="pb-file-input" accept="image/*" multiple hidden />
              </label>
              <button type="button" class="btn btn-soft btn-sm" id="pb-demo-btn">✨ Foto Demo Lucu</button>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">2. Pilih Template Photobox</label>
            <div class="chip-grid" id="pb-tpl-chips">
              ${PHOTOBOX_TEMPLATES.map(
                (t) => `<button type="button" class="choice-chip ${draft.template === t.id ? 'active' : ''}" data-tpl="${t.id}">${t.name}</button>`
              ).join('')}
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">3. Warna Frame Photobox</label>
            <div class="swatch-grid">
              ${PHOTOBOX_FRAME_COLORS.map(
                (c) => `<button type="button" class="color-swatch ${draft.frameColor === c.id ? 'active' : ''}" data-fcol="${c.id}" style="background:${c.id}" title="${c.name}"></button>`
              ).join('')}
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">4. Desain Tempelan Selotip (Washi Tape)</label>
            <div class="tape-swatch-grid">
              ${WASHI_TAPES.map(
                (t) => `<button type="button" class="tape-swatch-btn ${t.id} ${draft.tapeStyle === t.id ? 'active' : ''}" data-tape="${t.id}" title="${t.name}"></button>`
              ).join('')}
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">5. Posisi Tempelan Selotip</label>
            <div class="chip-grid">
              ${TAPE_PLACEMENTS.map(
                (p) => `<button type="button" class="choice-chip ${draft.tapePlacement === p.id ? 'active' : ''}" data-tpos="${p.id}">${p.name}</button>`
              ).join('')}
            </div>
          </div>

          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Caption Lucu (opsional)</label>
            <input type="text" class="form-input" id="pb-caption" value="${escapeHtml(draft.caption)}" placeholder="tulis caption singkat..." maxlength="40" />
          </div>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-soft btn-sm" id="pb-cancel">Batal</button>
        <button class="btn btn-primary btn-sm" id="pb-insert">🎀 Tempel ke Halaman</button>
      </div>
    `,
    (card, close) => {
      const renderPreview = () => {
        const tplInfo = PHOTOBOX_TEMPLATES.find((t) => t.id === draft.template) || PHOTOBOX_TEMPLATES[0];
        const visiblePhotos = draft.photos.slice(0, tplInfo.maxPhotos);
        const box = card.querySelector('#pb-live-preview');
        box.style.width = tplInfo.id === 'strip4' ? '145px' : '195px';
        box.innerHTML = buildScrapItemInnerHtml({
          type: 'photobox',
          ...draft,
          photos: visiblePhotos,
        });
      };

      renderPreview();

      card.querySelector('#pb-close').onclick = close;
      card.querySelector('#pb-cancel').onclick = close;

      card.querySelector('#pb-file-input').onchange = async (e) => {
        const files = Array.from(e.target.files || []).slice(0, 4);
        if (!files.length) return;
        const urls = [];
        for (const f of files) {
          urls.push(await compressImageFile(f));
        }
        draft.photos = urls;
        if (urls.length >= 2 && draft.template === 'polaroid') {
          draft.template = urls.length === 4 ? 'grid2x2' : 'strip4';
          card.querySelectorAll('[data-tpl]').forEach((b) => b.classList.toggle('active', b.dataset.tpl === draft.template));
        }
        renderPreview();
      };

      card.querySelector('#pb-demo-btn').onclick = () => {
        const tplInfo = PHOTOBOX_TEMPLATES.find((t) => t.id === draft.template) || PHOTOBOX_TEMPLATES[0];
        const count = Math.max(1, tplInfo.maxPhotos);
        draft.photos = Array.from({ length: count }, (_, i) => generateDemoPhotoDataUrl(i + Math.floor(Math.random() * 4)));
        renderPreview();
      };

      card.querySelectorAll('[data-tpl]').forEach((btn) => {
        btn.onclick = () => {
          draft.template = btn.dataset.tpl;
          card.querySelectorAll('[data-tpl]').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          const tplInfo = PHOTOBOX_TEMPLATES.find((t) => t.id === draft.template);
          while (draft.photos.length < (tplInfo?.maxPhotos || 1)) {
            draft.photos.push(generateDemoPhotoDataUrl(draft.photos.length));
          }
          renderPreview();
        };
      });

      card.querySelectorAll('[data-fcol]').forEach((btn) => {
        btn.onclick = () => {
          draft.frameColor = btn.dataset.fcol;
          card.querySelectorAll('[data-fcol]').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          renderPreview();
        };
      });

      card.querySelectorAll('[data-tape]').forEach((btn) => {
        btn.onclick = () => {
          draft.tapeStyle = btn.dataset.tape;
          card.querySelectorAll('[data-tape]').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          renderPreview();
        };
      });

      card.querySelectorAll('[data-tpos]').forEach((btn) => {
        btn.onclick = () => {
          draft.tapePlacement = btn.dataset.tpos;
          card.querySelectorAll('[data-tpos]').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          renderPreview();
        };
      });

      card.querySelector('#pb-caption').oninput = (e) => {
        draft.caption = e.target.value;
        renderPreview();
      };

      card.querySelector('#pb-insert').onclick = () => {
        const tplInfo = PHOTOBOX_TEMPLATES.find((t) => t.id === draft.template) || PHOTOBOX_TEMPLATES[0];
        const isTall = draft.template === 'strip4' || draft.template === 'film';
        onAdd({
          id: uid('item'),
          type: 'photobox',
          template: draft.template,
          frameColor: draft.frameColor,
          tapeStyle: draft.tapeStyle,
          tapePlacement: draft.tapePlacement,
          caption: draft.caption.trim(),
          photos: draft.photos.slice(0, tplInfo.maxPhotos),
          x: 200 + Math.round(Math.random() * 140),
          y: isTall ? 120 + Math.round(Math.random() * 50) : 250 + Math.round(Math.random() * 130),
          width: tplInfo.defaultWidth,
          rotation: Math.round(Math.random() * 10 - 5),
          zIndex: 10,
        });
        showToast('📸 Photobox berhasil ditempel!');
        close();
      };
    }
  );
}
