/**
 * 3D Flipbook Preview Mode
 * Realistic sideways page-turn animation (drag/swipe horizontally or click arrows/pages)
 */
import { MOODS } from '../data.js';
import { appState, escapeHtml } from '../state.js';
import { stopActiveAudio } from './audio.js';
import { SHEET_H, SHEET_W, renderStrokesToCanvas } from './handDrawn.js';
import { renderScrapbookLayer } from './scrapbook.js';

function buildCoverFaceHtml(book, isBack = false) {
  return `
    <div class="leaf-cover-face pattern-${book.pattern || 'gingham'}" style="background-color:${book.color || '#f9b5cc'}">
      <div class="book-spine" style="${isBack ? 'left:auto;right:0;border-right:none;border-left:1px solid rgba(255,255,255,0.3);' : ''}"></div>
      ${
        isBack
          ? `<div class="book-label" style="max-width:65%;">
              <span class="book-label-icon">🎀</span>
              <div style="font-weight:800;font-size:0.95rem;color:#4a3440;">MochiBook</div>
              <div style="font-size:0.74rem;color:#8c6d7d;margin-top:4px;">Made with love ♡</div>
            </div>`
          : `<div class="book-label">
              <span class="book-label-icon">${book.icon || '🎀'}</span>
              <h2 class="book-label-title">${escapeHtml(book.title)}</h2>
              <div class="book-label-meta">${appState.pages.length} halaman kenangan</div>
            </div>`
      }
    </div>
  `;
}

function buildBlankEndFaceHtml() {
  return `
    <div class="journal-sheet paper-cream" style="width:620px;height:840px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:40px;border-radius:0;box-shadow:none;border:none;">
      <div style="font-size:2.4rem;margin-bottom:10px;">🌸</div>
      <div style="font-family:var(--font-serif);font-size:1.3rem;font-weight:700;color:var(--text-muted);">Akhir Halaman</div>
      <p style="font-size:0.9rem;color:var(--text-light);max-width:260px;">Tambahkan halaman baru di Mode Edit untuk melanjutkan ceritamu~</p>
    </div>
  `;
}

function buildPageFaceHtml(page, pageNum) {
  const moodObj = MOODS.find((m) => m.id === page.mood) || MOODS[0];
  return `
    <div class="flip-page-scaler" data-page-render="${page.id}">
      <div class="journal-sheet ${page.paperStyle || 'paper-lined'}" style="border-radius:0;box-shadow:none;border:none;">
        <div class="sheet-header">
          <div class="sheet-meta-row">
            <span class="sheet-date-input">${escapeHtml(page.date || '')}</span>
            <span class="mood-btn active">${moodObj.emoji} ${moodObj.label}</span>
          </div>
          <div class="sheet-title-input" style="min-height:36px;">${escapeHtml(page.title || '')}</div>
        </div>
        <div class="sheet-editor-body">${page.contentHtml || ''}</div>
        <div class="scrapbook-layer" data-flip-scrap="${page.id}"></div>
        <canvas class="handdrawn-canvas" data-flip-canvas="${page.id}"></canvas>
      </div>
    </div>
    <span class="flip-page-num">${pageNum}</span>
  `;
}

export function renderFlipbookPreview(container, { onClose }) {
  stopActiveAudio();
  const book = appState.activeJournal;
  const pages = appState.pages || [];
  if (!book) {
    onClose();
    return;
  }

  const isMobileSingle = window.innerWidth <= 760;

  // Build face list:
  // Desktop 2-page spread: [FrontCover, ...pages, (optional blank), BackCover] paired into leaves
  // Mobile single-page: each face is its own full-width leaf!
  const faces = [{ kind: 'front-cover' }, ...pages.map((p, idx) => ({ kind: 'page', page: p, num: idx + 1 }))];
  if (!isMobileSingle && faces.length % 2 === 0) {
    faces.push({ kind: 'blank' });
  }
  faces.push({ kind: 'back-cover' });

  const leaves = [];
  if (isMobileSingle) {
    for (const f of faces) {
      leaves.push({ front: f, back: null });
    }
  } else {
    for (let i = 0; i < faces.length; i += 2) {
      leaves.push({ front: faces[i], back: faces[i + 1] });
    }
  }
  const totalLeaves = leaves.length;
  const maxStep = isMobileSingle ? totalLeaves - 1 : totalLeaves;
  let flippedCount = 0; // Desktop: 0..totalLeaves | Mobile: 0..totalLeaves-1

  const renderFace = (face) => {
    if (!face) return '';
    if (face.kind === 'front-cover') return buildCoverFaceHtml(book, false);
    if (face.kind === 'back-cover') return buildCoverFaceHtml(book, true);
    if (face.kind === 'blank') return `<div class="flip-page-scaler">${buildBlankEndFaceHtml()}</div>`;
    return buildPageFaceHtml(face.page, face.num);
  };

  container.innerHTML = `
    <div class="flipbook-overlay">
      <header class="flipbook-topbar">
        <button class="btn btn-soft btn-sm" id="fb-exit">← Editor</button>
        <div class="flipbook-hint">✨ Geser (slide) halaman ke samping atau klik panah untuk membalik buku</div>
        <div style="font-weight:800;font-size:0.86rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:180px;">${book.icon || '🎀'} ${escapeHtml(book.title)}</div>
      </header>

      <main class="flipbook-stage">
        <div class="book-stage-wrap">
          <button class="flipbook-nav-btn" id="fb-prev" title="Halaman sebelumnya">‹</button>
          <div class="flipbook-book ${isMobileSingle ? 'mobile-single' : 'closed-front'}" id="fb-book">
            ${leaves
              .map(
                (leaf, idx) => `
                  <div class="flip-leaf" data-leaf="${idx}" style="z-index:${totalLeaves - idx};">
                    <div class="leaf-face leaf-front">${renderFace(leaf.front)}</div>
                    ${leaf.back ? `<div class="leaf-face leaf-back">${renderFace(leaf.back)}</div>` : ''}
                  </div>
                `
              )
              .join('')}
          </div>
          <button class="flipbook-nav-btn" id="fb-next" title="Halaman berikutnya">›</button>
        </div>
      </main>

      <footer class="flipbook-footer">
        <button class="btn btn-soft btn-sm" id="fb-open-start">📕 Depan</button>
        <div class="flip-progress-pill" id="fb-progress">Cover Depan</div>
        <button class="btn btn-soft btn-sm" id="fb-open-end">📘 Belakang</button>
      </footer>
    </div>
  `;

  const bookEl = container.querySelector('#fb-book');
  const leafEls = Array.from(container.querySelectorAll('.flip-leaf'));
  const prevBtn = container.querySelector('#fb-prev');
  const nextBtn = container.querySelector('#fb-next');
  const progressEl = container.querySelector('#fb-progress');

  // Hydrate Scrapbook items & Hand-Drawn strokes on each page face
  for (const p of pages) {
    const scrap = container.querySelector(`[data-flip-scrap="${p.id}"]`);
    if (scrap) renderScrapbookLayer(scrap, p, { readOnly: true });
    const canvas = container.querySelector(`[data-flip-canvas="${p.id}"]`);
    if (canvas) renderStrokesToCanvas(canvas, p.strokes || []);
  }

  // Scale 620x840 page faces to fit leaf dimensions cleanly
  let flipScaleRaf = null;
  const updateScales = () => {
    const firstLeaf = leafEls[0];
    if (!firstLeaf) return;
    const rect = firstLeaf.getBoundingClientRect();
    const scaleX = rect.width / SHEET_W;
    const scaleY = rect.height / SHEET_H;
    const s = Math.min(scaleX, scaleY);
    container.querySelectorAll('.flip-page-scaler').forEach((sc) => {
      sc.style.transform = `scale(${s})`;
    });
  };
  const ro = new ResizeObserver(() => {
    cancelAnimationFrame(flipScaleRaf);
    flipScaleRaf = requestAnimationFrame(updateScales);
  });
  ro.observe(bookEl);
  requestAnimationFrame(updateScales);

  const updateBookState = () => {
    stopActiveAudio();
    if (!isMobileSingle) {
      bookEl.classList.toggle('closed-front', flippedCount === 0);
      bookEl.classList.toggle('closed-back', flippedCount === totalLeaves);
    }

    leafEls.forEach((el, idx) => {
      const isFlipped = idx < flippedCount;
      el.classList.remove('dragging');
      el.style.transform = '';
      el.style.opacity = '';
      el.classList.toggle('flipped', isFlipped);
      el.style.zIndex = isFlipped ? idx + 1 : totalLeaves - idx;
    });

    prevBtn.disabled = flippedCount <= 0;
    nextBtn.disabled = flippedCount >= maxStep;

    if (isMobileSingle) {
      const curFace = leaves[flippedCount]?.front;
      if (curFace?.kind === 'front-cover') {
        progressEl.textContent = '📕 Cover Depan';
      } else if (curFace?.kind === 'back-cover') {
        progressEl.textContent = '📘 Cover Belakang';
      } else if (curFace?.kind === 'page') {
        progressEl.textContent = `📖 Hal ${curFace.num} / ${pages.length}`;
      }
      return;
    }

    if (flippedCount === 0) {
      progressEl.textContent = '📕 Cover Depan';
    } else if (flippedCount === totalLeaves) {
      progressEl.textContent = '📘 Cover Belakang';
    } else {
      const leftFace = leaves[flippedCount - 1]?.back;
      const rightFace = leaves[flippedCount]?.front;
      const lTxt = leftFace?.kind === 'page' ? `Hal ${leftFace.num}` : '—';
      const rTxt = rightFace?.kind === 'page' ? `Hal ${rightFace.num}` : '—';
      progressEl.textContent = `📖 ${lTxt}  |  ${rTxt}`;
    }
  };

  const goNext = () => {
    if (flippedCount < maxStep) {
      flippedCount += 1;
      updateBookState();
    }
  };

  const goPrev = () => {
    if (flippedCount > 0) {
      flippedCount -= 1;
      updateBookState();
    }
  };

  nextBtn.onclick = goNext;
  prevBtn.onclick = goPrev;
  container.querySelector('#fb-open-start').onclick = () => {
    flippedCount = 0;
    updateBookState();
  };
  container.querySelector('#fb-open-end').onclick = () => {
    flippedCount = maxStep;
    updateBookState();
  };

  // Interactive sideways drag/slide-to-flip on the book!
  let dragState = null;
  bookEl.addEventListener('pointerdown', (e) => {
    if (e.target.closest('[data-audio-play]')) return;
    const rect = bookEl.getBoundingClientRect();
    const relX = e.clientX - rect.left;
    const isRightSide = relX >= rect.width / 2;

    if (isMobileSingle) {
      // On mobile single-page, support horizontal swipe in either direction!
      dragState = {
        startX: e.clientX,
        leaf: leafEls[flippedCount],
        dir: isRightSide ? 'next' : 'prev',
        halfWidth: Math.max(120, rect.width * 0.75),
        moved: false,
        progress: 0,
        mobileSwipe: true,
      };
      return;
    }

    const targetIdx = isRightSide ? flippedCount : flippedCount - 1;
    if (targetIdx < 0 || targetIdx >= totalLeaves) return;

    const leaf = leafEls[targetIdx];
    dragState = {
      startX: e.clientX,
      leaf,
      targetIdx,
      dir: isRightSide ? 'next' : 'prev',
      halfWidth: Math.max(120, rect.width / 2),
      moved: false,
      progress: 0,
    };
    leaf.classList.add('dragging');
    leaf.style.zIndex = totalLeaves + 10;
  });

  const onPointerMove = (e) => {
    if (!dragState) return;
    const dx = e.clientX - dragState.startX;
    if (Math.abs(dx) > 8) dragState.moved = true;

    if (dragState.mobileSwipe) {
      if (dx < 0 && flippedCount < maxStep) {
        dragState.dir = 'next';
        const p = Math.max(0, Math.min(1, -dx / dragState.halfWidth));
        dragState.progress = p;
        dragState.leaf.classList.add('dragging');
        dragState.leaf.style.transform = `rotateY(${-p * 115}deg)`;
        dragState.leaf.style.opacity = `${Math.max(0.15, 1 - p * 0.85)}`;
      } else if (dx > 0 && flippedCount > 0) {
        dragState.dir = 'prev';
        dragState.progress = Math.max(0, Math.min(1, dx / dragState.halfWidth));
      }
      return;
    }

    if (dragState.dir === 'next') {
      const p = Math.max(0, Math.min(1, -dx / dragState.halfWidth));
      dragState.progress = p;
      dragState.leaf.style.transform = `rotateY(${-p * 180}deg)`;
    } else {
      const p = Math.max(0, Math.min(1, dx / dragState.halfWidth));
      dragState.progress = p;
      dragState.leaf.style.transform = `rotateY(${-180 + p * 180}deg)`;
    }
  };

  const onPointerUp = () => {
    if (!dragState) return;
    const st = dragState;
    dragState = null;
    if (!st.moved) {
      if (st.dir === 'next') goNext();
      else goPrev();
    } else if (st.progress > 0.22) {
      if (st.dir === 'next') goNext();
      else goPrev();
    } else {
      updateBookState();
    }
  };

  const onResizeModeCheck = () => {
    const nowMobile = window.innerWidth <= 760;
    if (nowMobile !== isMobileSingle) {
      cleanupListeners();
      renderFlipbookPreview(container, { onClose });
    }
  };

  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('resize', onResizeModeCheck);

  const onKey = (e) => {
    if (e.key === 'ArrowRight') goNext();
    else if (e.key === 'ArrowLeft') goPrev();
    else if (e.key === 'Escape') cleanupAndExit();
  };
  window.addEventListener('keydown', onKey);

  const cleanupListeners = () => {
    stopActiveAudio();
    ro.disconnect();
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('resize', onResizeModeCheck);
    window.removeEventListener('keydown', onKey);
  };

  const cleanupAndExit = () => {
    cleanupListeners();
    onClose();
  };

  container.querySelector('#fb-exit').onclick = cleanupAndExit;
  updateBookState();
}
