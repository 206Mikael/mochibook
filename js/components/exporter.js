/**
 * High-DPI PNG & Multi-Page PDF Exporter (100% offline, zero external dependencies)
 */
import { MOODS, STICKERS, buildStampSvg } from '../data.js';
import { showToast } from '../state.js';
import { SHEET_H, SHEET_W, renderStrokesToCanvas } from './handDrawn.js';

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.closePath();
}

function drawImageCover(ctx, img, x, y, w, h) {
  const imgRatio = img.width / (img.height || 1);
  const boxRatio = w / (h || 1);
  let sx = 0, sy = 0, sw = img.width, sh = img.height;
  if (imgRatio > boxRatio) {
    sw = img.height * boxRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / boxRatio;
    sy = (img.height - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

const TAPE_EXPORT_COLORS = {
  'tape-pink-gingham': 'rgba(255, 184, 208, 0.86)',
  'tape-ribbon-pink': 'rgba(255, 163, 194, 0.86)',
  'tape-polka-cream': 'rgba(255, 232, 184, 0.86)',
  'tape-matcha-plaid': 'rgba(197, 224, 180, 0.86)',
  'tape-lavender-stars': 'rgba(214, 194, 255, 0.86)',
  'tape-gold-dots': 'rgba(255, 242, 204, 0.88)',
  'tape-lace': 'rgba(255, 230, 240, 0.90)',
  'tape-clear': 'rgba(245, 240, 242, 0.62)',
};

function wrapText(ctx, text, x, y, maxW, lineH) {
  const paragraphs = String(text || '').split('\n');
  let curY = y;
  for (const para of paragraphs) {
    const words = para.split(/\s+/);
    let line = '';
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, x, curY);
        line = w;
        curY += lineH;
      } else {
        line = test;
      }
    }
    if (line) {
      ctx.fillText(line, x, curY);
      curY += lineH;
    } else {
      curY += lineH * 0.6;
    }
  }
}

function htmlToPlainText(html) {
  const tmp = document.createElement('div');
  tmp.innerHTML = (html || '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h1|h2|h3)>/gi, '\n');
  return (tmp.textContent || '').replace(/\n{3,}/g, '\n\n').trim();
}

/**
 * Renders a journal page into a crisp 2x Canvas (1240 x 1680)
 */
async function renderPageToCanvas(page) {
  const scale = 2;
  const canvas = document.createElement('canvas');
  canvas.width = SHEET_W * scale;
  canvas.height = SHEET_H * scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);

  // 1. Paper Background
  const ps = page.paperStyle || 'paper-lined';
  ctx.fillStyle = ps === 'paper-floral' ? '#fff9fb' : '#fffdf8';
  ctx.fillRect(0, 0, SHEET_W, SHEET_H);

  if (ps === 'paper-lined') {
    ctx.strokeStyle = 'rgba(244,152,178,0.4)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(54, 0);
    ctx.lineTo(54, SHEET_H);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(196,178,190,0.35)';
    ctx.lineWidth = 1;
    for (let y = 128; y < SHEET_H; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(SHEET_W, y);
      ctx.stroke();
    }
  } else if (ps === 'paper-grid') {
    ctx.strokeStyle = 'rgba(196,175,195,0.25)';
    ctx.lineWidth = 1;
    for (let x = 0; x < SHEET_W; x += 24) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, SHEET_H); ctx.stroke();
    }
    for (let y = 0; y < SHEET_H; y += 24) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(SHEET_W, y); ctx.stroke();
    }
  } else if (ps === 'paper-dots') {
    ctx.fillStyle = 'rgba(182,152,172,0.45)';
    for (let x = 16; x < SHEET_W; x += 22) {
      for (let y = 16; y < SHEET_H; y += 22) {
        ctx.beginPath(); ctx.arc(x, y, 1.3, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  // 2. Header (Date, Mood, Title)
  const moodObj = MOODS.find((m) => m.id === page.mood) || MOODS[0];
  ctx.fillStyle = '#8c6d7d';
  ctx.font = '700 13px Quicksand, sans-serif';
  ctx.fillText(page.date || '', 46, 40);
  ctx.fillText(`${moodObj.emoji} ${moodObj.label}`, SHEET_W - 135, 40);

  ctx.fillStyle = '#4a3440';
  ctx.font = '700 26px "Playfair Display", Georgia, serif';
  ctx.fillText(page.title || '', 46, 78);

  ctx.strokeStyle = 'rgba(215,175,192,0.5)';
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(46, 94);
  ctx.lineTo(SHEET_W - 38, 94);
  ctx.stroke();
  ctx.setLineDash([]);

  // 3. Body Text
  ctx.fillStyle = '#46333d';
  ctx.font = '600 15.5px Quicksand, sans-serif';
  wrapText(ctx, htmlToPlainText(page.contentHtml), 46, 130, SHEET_W - 88, 28);

  // 4. Scrapbook Items (sorted by zIndex)
  const items = [...(page.items || [])].sort((a, b) => (a.zIndex || 2) - (b.zIndex || 2));
  for (const item of items) {
    ctx.save();
    const w = item.width || 160;
    const x = item.x || 40;
    const y = item.y || 160;
    const rot = ((item.rotation || 0) * Math.PI) / 180;

    if (item.type === 'photobox') {
      const photos = item.photos || [];
      const pad = 10;
      const isStrip = item.template === 'strip4';
      const isGrid = item.template === 'grid2x2';
      const innerW = w - pad * 2;
      const estH = isStrip
        ? pad + photos.length * (innerW * 0.75 + 6) + 28
        : isGrid
          ? pad + innerW + 30
          : pad + innerW + 34;

      ctx.translate(x + w / 2, y + estH / 2);
      ctx.rotate(rot);
      ctx.translate(-w / 2, -estH / 2);

      // Frame shadow & body
      ctx.shadowColor = 'rgba(74,52,64,0.18)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 5;
      ctx.fillStyle = item.template === 'film' ? '#2f262b' : item.frameColor || '#ffffff';
      drawRoundedRect(ctx, 0, 0, w, estH, item.template === 'scallop' ? 16 : 4);
      ctx.fill();
      ctx.shadowColor = 'transparent';

      // Draw photos with object-fit: cover crop
      if (isGrid) {
        const cell = (innerW - 5) / 2;
        for (let i = 0; i < Math.min(4, photos.length); i++) {
          const img = await loadImage(photos[i]);
          if (img) {
            const gx = pad + (i % 2) * (cell + 5);
            const gy = pad + Math.floor(i / 2) * (cell + 5);
            drawImageCover(ctx, img, gx, gy, cell, cell);
          }
        }
      } else if (isStrip || item.template === 'film') {
        let py = pad;
        const ph = innerW * 0.72;
        for (let i = 0; i < photos.length; i++) {
          const img = await loadImage(photos[i]);
          if (img) drawImageCover(ctx, img, pad, py, innerW, ph);
          py += ph + 6;
        }
      } else {
        const img = await loadImage(photos[0]);
        if (img) drawImageCover(ctx, img, pad, pad, innerW, innerW);
      }

      // Caption
      if (item.caption) {
        ctx.fillStyle = item.template === 'film' ? '#fce4ec' : '#5c4350';
        ctx.font = '700 15px Caveat, cursive';
        ctx.textAlign = 'center';
        ctx.fillText(item.caption, w / 2, estH - 10);
        ctx.textAlign = 'left';
      }

      // Washi Tape visual
      if (item.tapePlacement !== 'none') {
        ctx.fillStyle = TAPE_EXPORT_COLORS[item.tapeStyle] || 'rgba(255, 184, 208, 0.84)';
        if (item.tapePlacement === 'corners') {
          ctx.save();
          ctx.translate(6, 4);
          ctx.rotate(-0.52);
          ctx.fillRect(-26, -8, 52, 16);
          ctx.restore();
          ctx.save();
          ctx.translate(w - 6, 4);
          ctx.rotate(0.52);
          ctx.fillRect(-26, -8, 52, 16);
          ctx.restore();
        } else if (item.tapePlacement === 'sides') {
          ctx.fillRect(-8, estH / 2 - 24, 16, 48);
          ctx.fillRect(w - 8, estH / 2 - 24, 16, 48);
        } else {
          ctx.fillRect(w / 2 - 36, -9, 72, 18);
        }
      }
    } else if (item.type === 'sticker') {
      const st = STICKERS.find((s) => s.id === item.stickerId) || STICKERS[0];
      const img = await loadImage('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(st.svg));
      if (img) {
        ctx.translate(x + w / 2, y + w / 2);
        ctx.rotate(rot);
        ctx.drawImage(img, -w / 2, -w / 2, w, w);
      }
    } else if (item.type === 'stamp') {
      const svg = buildStampSvg(item.stampId, item.inkColor || '#d85784');
      const img = await loadImage('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));
      const h = w * 0.65;
      if (img) {
        ctx.globalAlpha = 0.85;
        ctx.translate(x + w / 2, y + h / 2);
        ctx.rotate(rot);
        ctx.drawImage(img, -w / 2, -h / 2, w, h);
      }
    } else if (item.type === 'audio') {
      const h = 76;
      ctx.translate(x + w / 2, y + h / 2);
      ctx.rotate(rot);
      ctx.translate(-w / 2, -h / 2);
      ctx.fillStyle = item.color || '#ffd6e5';
      drawRoundedRect(ctx, 0, 0, w, h, 14);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      drawRoundedRect(ctx, 10, 10, w - 20, 26, 8);
      ctx.fill();
      ctx.fillStyle = '#4a3440';
      ctx.font = '700 12px Quicksand, sans-serif';
      ctx.fillText(`🎵 ${item.title || 'Voice Note'}`, 16, 27);
      drawRoundedRect(ctx, 10, 44, w - 20, 22, 11);
      ctx.fill();
      ctx.fillStyle = '#ffe3ee';
      ctx.font = '700 11px Quicksand, sans-serif';
      ctx.fillText(`▶ Audio Note (${item.durationText || '0:00'})`, 24, 59);
    }
    ctx.restore();
  }

  // 5. Hand-Drawn Layer
  if (page.strokes && page.strokes.length) {
    const strokeCanvas = document.createElement('canvas');
    renderStrokesToCanvas(strokeCanvas, page.strokes);
    ctx.drawImage(strokeCanvas, 0, 0, SHEET_W, SHEET_H);
  }

  return canvas;
}

function triggerDownload(blobOrUrl, filename) {
  const a = document.createElement('a');
  a.href = typeof blobOrUrl === 'string' ? blobOrUrl : URL.createObjectURL(blobOrUrl);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export async function exportPageToPng(page, bookTitle = 'MochiBook') {
  const canvas = await renderPageToCanvas(page);
  const safeName = `${bookTitle}_${page.title || 'page'}`.replace(/[^a-zA-Z0-9_-]+/g, '_');
  triggerDownload(canvas.toDataURL('image/png'), `${safeName}.png`);
  showToast('✅ Halaman berhasil di-export ke PNG!');
}

/**
 * Pure-JS Multi-Page PDF Writer (embeds JPEG images directly into a valid PDF 1.4 binary)
 */
function buildPdfFromJpegs(jpegDataUrls, pageW = 420, pageH = 569) {
  const encoder = new TextEncoder();
  const chunks = [];
  const offsets = [];
  let byteLen = 0;

  const pushStr = (s) => {
    const b = encoder.encode(s);
    chunks.push(b);
    byteLen += b.length;
  };
  const pushBytes = (u8) => {
    chunks.push(u8);
    byteLen += u8.length;
  };

  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  const n = jpegDataUrls.length;
  // Object IDs: 1 = Catalog, 2 = Pages, then per page i: (3+3i)=Page, (4+3i)=Image, (5+3i)=Content
  const pageIds = Array.from({ length: n }, (_, i) => `${3 + i * 3} 0 R`).join(' ');

  const startObj = (id) => {
    offsets[id] = byteLen;
    pushStr(`${id} 0 obj\n`);
  };

  startObj(1);
  pushStr('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  startObj(2);
  pushStr(`<< /Type /Pages /Kids [${pageIds}] /Count ${n} >>\nendobj\n`);

  for (let i = 0; i < n; i++) {
    const pageObjId = 3 + i * 3;
    const imgObjId = 4 + i * 3;
    const contentObjId = 5 + i * 3;

    const base64 = jpegDataUrls[i].split(',')[1];
    const binStr = atob(base64);
    const imgBytes = new Uint8Array(binStr.length);
    for (let j = 0; j < binStr.length; j++) imgBytes[j] = binStr.charCodeAt(j);

    startObj(pageObjId);
    pushStr(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im0 ${imgObjId} 0 R >> >> /Contents ${contentObjId} 0 R >>\nendobj\n`
    );

    startObj(imgObjId);
    pushStr(
      `<< /Type /XObject /Subtype /Image /Width ${SHEET_W * 2} /Height ${SHEET_H * 2} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imgBytes.length} >>\nstream\n`
    );
    pushBytes(imgBytes);
    pushStr('\nendstream\nendobj\n');

    const streamStr = `q\n${pageW} 0 0 ${pageH} 0 0 cm\n/Im0 Do\nQ\n`;
    startObj(contentObjId);
    pushStr(`<< /Length ${streamStr.length} >>\nstream\n${streamStr}endstream\nendobj\n`);
  }

  const xrefPos = byteLen;
  const totalObjs = 2 + n * 3;
  pushStr(`xref\n0 ${totalObjs + 1}\n0000000000 65535 f \n`);
  for (let id = 1; id <= totalObjs; id++) {
    pushStr(`${String(offsets[id]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size ${totalObjs + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`);

  return new Blob(chunks, { type: 'application/pdf' });
}

export async function exportBookToPdf(book, pages) {
  const jpegs = [];
  for (const p of pages) {
    const c = await renderPageToCanvas(p);
    jpegs.push(c.toDataURL('image/jpeg', 0.9));
  }
  const pdfBlob = buildPdfFromJpegs(jpegs);
  const safeName = (book.title || 'MochiBook').replace(/[^a-zA-Z0-9_-]+/g, '_');
  triggerDownload(pdfBlob, `${safeName}.pdf`);
  showToast('✅ Buku journal berhasil di-export ke PDF!');
}
