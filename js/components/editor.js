/**
 * MochiBook Journal Workspace (Google Docs-Style Editor + Page Sidebar + Creative Dock)
 */
import {
  DRAW_COLORS,
  FONT_FAMILIES,
  MOODS,
  PAPER_STYLES,
  STAMPS,
  STAMP_INKS,
  STICKERS,
  buildStampSvg,
} from '../data.js';
import { deletePage, savePage, uid } from '../db.js';
import { appState, escapeHtml, showToast } from '../state.js';
import { cleanupAudioRecorder, renderAudioDock, stopActiveAudio } from './audio.js';
import { openCoverStudioModal } from './bookshelf.js';
import { exportBookToPdf, exportPageToPng } from './exporter.js';
import { attachHandDrawnController, renderStrokesToCanvas } from './handDrawn.js';
import { buildPetSvg, getDefaultPetState, getPetSpecies, getStageForStreak, openPetStudioModal, recordJournalActivity } from './pet.js';
import { openPhotoboxModal, renderScrapbookLayer } from './scrapbook.js';

let saveTimer = null;
let petWriteTimer = null;
let undoStrokeStack = [];
let detachDraw = null;
let sheetResizeObserver = null;

function getActivePage() {
  return appState.pages.find((p) => p.id === appState.activePageId) || appState.pages[0] || null;
}

export function renderEditorWorkspace(container, { onBackToShelf, onOpenPreview, onReloadBook }) {
  stopActiveAudio();
  cleanupAudioRecorder();
  clearTimeout(petWriteTimer);
  if (sheetResizeObserver) {
    sheetResizeObserver.disconnect();
    sheetResizeObserver = null;
  }
  if (detachDraw) {
    detachDraw();
    detachDraw = null;
  }

  const book = appState.activeJournal;
  const page = getActivePage();
  if (!book || !page) {
    onBackToShelf();
    return;
  }
  appState.activePageId = page.id;

  const scheduleSave = (indicatorEl) => {
    if (indicatorEl) indicatorEl.textContent = 'Menyimpan...';
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      await savePage(page);
      const streakUpdated = await recordJournalActivity();
      if (streakUpdated) updateMiniPet('happy', 'Streak naik! 🎉');
      if (indicatorEl) indicatorEl.textContent = '✓ Tersimpan lokal';
    }, 320);
  };

  const flushSave = async () => {
    clearTimeout(saveTimer);
    clearTimeout(petWriteTimer);
    await savePage(page);
    await recordJournalActivity();
  };

  container.innerHTML = `
    <div class="editor-shell">
      <!-- Top Bar -->
      <header class="editor-topbar">
        <div class="editor-topbar-left">
          <button class="btn btn-soft btn-sm" id="ed-back">← Rak Buku</button>
          <button class="editor-book-pill" id="ed-edit-cover" title="Klik untuk ganti desain cover">
            <span>${book.icon || '🎀'}</span>
            <span>${escapeHtml(book.title)}</span>
          </button>
          <span class="save-indicator" id="ed-save-status">✓ Tersimpan lokal</span>
        </div>
        <div class="editor-topbar-right">
          <button class="btn btn-soft btn-sm" id="ed-export-png" title="Export halaman ini jadi gambar PNG">🖼️ PNG</button>
          <button class="btn btn-soft btn-sm" id="ed-export-pdf" title="Export seluruh buku jadi PDF">📄 PDF</button>
          <button class="btn btn-primary btn-sm" id="ed-preview-btn">📖 Preview Buku</button>
        </div>
      </header>

      <!-- Google Docs Formatting Toolbar -->
      <div class="gdocs-toolbar" role="toolbar" aria-label="Formatting Toolbar">
        <div class="toolbar-group">
          <button class="tool-btn" data-cmd="undo" title="Undo">↩</button>
          <button class="tool-btn" data-cmd="redo" title="Redo">↪</button>
        </div>
        <div class="toolbar-group">
          <select class="toolbar-select" id="tb-font" title="Pilih Font">
            ${FONT_FAMILIES.map((f) => `<option value="${f.id}">${f.label}</option>`).join('')}
          </select>
          <select class="toolbar-select" id="tb-size" title="Ukuran Teks">
            <option value="2">Kecil</option>
            <option value="3" selected>Normal</option>
            <option value="4">Sedang</option>
            <option value="5">Besar</option>
            <option value="6">Judul</option>
          </select>
        </div>
        <div class="toolbar-group">
          <button class="tool-btn" data-cmd="bold" title="Bold"><b>B</b></button>
          <button class="tool-btn" data-cmd="italic" title="Italic"><i>I</i></button>
          <button class="tool-btn" data-cmd="underline" title="Underline"><u>U</u></button>
          <button class="tool-btn" data-cmd="strikeThrough" title="Coret"><s>S</s></button>
        </div>
        <div class="toolbar-group">
          <span style="font-size:0.74rem;font-weight:700;color:var(--text-muted);margin:0 4px;">Teks</span>
          ${['#4a3440', '#d85784', '#6c8f5c', '#7c5cbf', '#c97a40'].map(
            (c) => `<button class="color-dot-btn" data-forecolor="${c}" style="background:${c}" title="Warna teks"></button>`
          ).join('')}
        </div>
        <div class="toolbar-group">
          <span style="font-size:0.74rem;font-weight:700;color:var(--text-muted);margin:0 4px;">Stabilo</span>
          ${['#ffd6e5', '#fff0a6', '#d9f2cc', '#e5d9ff', 'transparent'].map(
            (c) => `<button class="color-dot-btn" data-hilite="${c}" style="background:${c === 'transparent' ? '#fff' : c};${c === 'transparent' ? 'border:1.5px dashed #aaa;' : ''}" title="${c === 'transparent' ? 'Hapus stabilo' : 'Highlight pastel'}"></button>`
          ).join('')}
        </div>
        <div class="toolbar-group">
          <button class="tool-btn" data-cmd="justifyLeft" title="Rata kiri">⫷</button>
          <button class="tool-btn" data-cmd="justifyCenter" title="Rata tengah">≡</button>
          <button class="tool-btn" data-cmd="justifyRight" title="Rata kanan">⫸</button>
        </div>
        <div class="toolbar-group">
          <button class="tool-btn" data-cmd="insertUnorderedList" title="Daftar Poin">• List</button>
          <button class="tool-btn" data-cmd="insertOrderedList" title="Daftar Angka">1. List</button>
          <button class="tool-btn" id="tb-checklist" title="Tambah Checklist">☑ Ceklis</button>
        </div>
      </div>

      <!-- 3-Column Workspace -->
      <div class="editor-workspace">
        <!-- Left Sidebar: Pages + Paper Style -->
        <aside class="page-sidebar">
          <div class="sidebar-section-head">
            <h3>Halaman (${appState.pages.length})</h3>
            <button class="btn btn-primary btn-sm" id="ed-add-page" style="padding:4px 10px;font-size:0.76rem;">＋ Baru</button>
          </div>
          <div class="page-list" id="ed-page-list">
            ${appState.pages
              .map((p, idx) => {
                const moodObj = MOODS.find((m) => m.id === p.mood) || MOODS[0];
                return `
                  <div class="page-thumb-card ${p.id === page.id ? 'active' : ''}" data-page-id="${p.id}">
                    <div class="page-thumb-top">
                      <span class="page-num-badge">Hal ${idx + 1}</span>
                      <span class="page-thumb-mood" title="Mood: ${moodObj.label}">${moodObj.emoji}</span>
                    </div>
                    <div class="page-thumb-title">${escapeHtml(p.title || 'Tanpa Judul')}</div>
                    <div class="page-thumb-date">${escapeHtml(p.date || '')}</div>
                    ${appState.pages.length > 1 ? `<button class="page-thumb-del" data-del-page="${p.id}" title="Hapus halaman">✕</button>` : ''}
                  </div>
                `;
              })
              .join('')}
          </div>
          <div class="sidebar-paper-picker">
            <div style="font-size:0.76rem;font-weight:800;color:var(--text-muted);">DESAIN KERTAS</div>
            <div class="paper-mini-grid">
              ${PAPER_STYLES.map(
                (ps) => `
                  <button class="paper-mini-btn ${page.paperStyle === ps.id ? 'active' : ''}"
                    data-paper="${ps.id}"
                    style="background:${ps.previewBg}"
                    title="${ps.name}"></button>
                `
              ).join('')}
            </div>
          </div>
          <div class="editor-pet-widget" id="editor-pet-widget" title="Klik untuk buka Pet Studio">
            <div class="editor-pet-avatar" id="editor-pet-avatar"></div>
            <div class="editor-pet-meta">
              <div class="editor-pet-name" id="editor-pet-name"></div>
              <div class="editor-pet-status" id="editor-pet-status"></div>
            </div>
          </div>
        </aside>

        <!-- Center Sheet Canvas -->
        <main class="canvas-viewport" id="ed-canvas-viewport">
          ${
            appState.drawMode
              ? `<div class="draw-banner">
                  <span>✏️ Mode Hand-Drawn Aktif — Gambar langsung di kertas!</span>
                  <button class="btn btn-soft btn-sm" id="ed-exit-draw" style="padding:3px 10px;font-size:0.76rem;">Selesai Gambar</button>
                </div>`
              : ''
          }
          <div class="sheet-scale-frame" id="sheet-scale-frame">
            <div class="journal-sheet ${page.paperStyle || 'paper-lined'}" id="journal-sheet">
              <div class="sheet-header">
                <div class="sheet-meta-row">
                  <input type="date" class="sheet-date-input" id="sheet-date" value="${escapeHtml(page.date || new Date().toISOString().slice(0, 10))}" />
                  <div class="mood-pills-inline" id="sheet-moods">
                    ${MOODS.map(
                      (m) => `
                        <button type="button" class="mood-btn ${page.mood === m.id ? 'active' : ''}" data-mood="${m.id}" title="${m.label}">
                          ${m.emoji}
                        </button>
                      `
                    ).join('')}
                  </div>
                </div>
                <input type="text" class="sheet-title-input" id="sheet-title" value="${escapeHtml(page.title || '')}" placeholder="Judul halaman hari ini..." />
              </div>

              <div class="sheet-editor-body"
                id="sheet-body"
                contenteditable="${appState.drawMode ? 'false' : 'true'}"
                data-placeholder="Tulis ceritamu di sini seperti di Google Docs... ✨">${page.contentHtml || ''}</div>

              <div class="scrapbook-layer" id="scrapbook-layer"></div>
              <canvas class="handdrawn-canvas ${appState.drawMode ? 'drawing-active' : ''}" id="handdrawn-canvas"></canvas>
            </div>
          </div>
        </main>

        <!-- Right Creative Dock (Desktop) -->
        <aside class="creative-dock">
          <div class="dock-tabs">
            <button class="dock-tab ${appState.activeDockTab === 'photo' ? 'active' : ''}" data-dock="photo">
              <span class="tab-ico">📸</span><span>Foto</span>
            </button>
            <button class="dock-tab ${appState.activeDockTab === 'audio' ? 'active' : ''}" data-dock="audio">
              <span class="tab-ico">🎵</span><span>Audio</span>
            </button>
            <button class="dock-tab ${appState.activeDockTab === 'stickers' ? 'active' : ''}" data-dock="stickers">
              <span class="tab-ico">🎀</span><span>Stiker</span>
            </button>
            <button class="dock-tab ${appState.activeDockTab === 'draw' ? 'active' : ''}" data-dock="draw">
              <span class="tab-ico">✏️</span><span>Gambar</span>
            </button>
          </div>
          <div class="dock-body" id="creative-dock-body"></div>
        </aside>
      </div>

      <!-- Mobile Bottom App Bar & Slide-Up Drawer (<= 900px) -->
      <nav class="mobile-bottom-nav" aria-label="Menu Journal">
        <button type="button" class="mob-nav-btn" data-mob-nav="pages">
          <span class="mob-ico">📑</span><span>Halaman</span>
        </button>
        <button type="button" class="mob-nav-btn" data-mob-nav="photo">
          <span class="mob-ico">📸</span><span>Foto</span>
        </button>
        <button type="button" class="mob-nav-btn" data-mob-nav="audio">
          <span class="mob-ico">🎵</span><span>Audio</span>
        </button>
        <button type="button" class="mob-nav-btn" data-mob-nav="stickers">
          <span class="mob-ico">🎀</span><span>Stiker</span>
        </button>
        <button type="button" class="mob-nav-btn ${appState.drawMode ? 'active' : ''}" data-mob-nav="draw">
          <span class="mob-ico">✏️</span><span>Gambar</span>
        </button>
      </nav>
      <div class="mobile-drawer-backdrop" id="mob-drawer-backdrop"></div>
      <div class="mobile-drawer-sheet" id="mob-drawer-sheet" role="dialog" aria-modal="true">
        <div class="mobile-drawer-handle"></div>
        <div class="mobile-drawer-head">
          <h3 id="mob-drawer-title">Menu</h3>
          <button type="button" class="btn-icon" id="mob-drawer-close">✕</button>
        </div>
        <div class="mobile-drawer-body" id="mob-drawer-body"></div>
      </div>
    </div>
  `;

  const saveStatusEl = container.querySelector('#ed-save-status');
  const scrapLayer = container.querySelector('#scrapbook-layer');
  const drawCanvas = container.querySelector('#handdrawn-canvas');
  const bodyEl = container.querySelector('#sheet-body');
  const viewportEl = container.querySelector('#ed-canvas-viewport');
  const scaleFrameEl = container.querySelector('#sheet-scale-frame');
  const sheetEl = container.querySelector('#journal-sheet');

  // Auto-scale 620x840 sheet to fit any phone width (320px -> 900px) with zero horizontal scroll
  let scaleRaf = null;
  const applySheetScale = () => {
    if (!viewportEl || !scaleFrameEl || !sheetEl) return;
    const availW = viewportEl.clientWidth - 20;
    const scale = Math.min(1, Math.max(0.45, availW / 620));
    sheetEl.style.transform = scale < 0.999 ? `scale(${scale})` : '';
    scaleFrameEl.style.width = `${Math.round(620 * scale)}px`;
    scaleFrameEl.style.height = `${Math.round(840 * scale)}px`;
  };
  sheetResizeObserver = new ResizeObserver(() => {
    cancelAnimationFrame(scaleRaf);
    scaleRaf = requestAnimationFrame(applySheetScale);
  });
  sheetResizeObserver.observe(viewportEl);
  applySheetScale();

  // Mini Pet Companion in Sidebar
  const updateMiniPet = (anim = 'idle', statusText = null) => {
    const ps = appState.pet || getDefaultPetState();
    const sp = getPetSpecies(ps.petId);
    const st = getStageForStreak(ps.streakDays);
    const av = container.querySelector('#editor-pet-avatar');
    const nm = container.querySelector('#editor-pet-name');
    const sb = container.querySelector('#editor-pet-status');
    if (av) av.innerHTML = buildPetSvg(sp, st, anim, 56);
    if (nm) nm.textContent = `${ps.customName || sp.name} • 🔥${ps.streakDays || 1}h`;
    if (sb) sb.textContent = statusText || `${st.label} • Menemanimu~`;
  };
  updateMiniPet('idle');

  const pulsePetWriting = () => {
    updateMiniPet('write', 'Ikut nulis diary~ 📝');
    clearTimeout(petWriteTimer);
    petWriteTimer = setTimeout(() => updateMiniPet('idle'), 2600);
  };

  const editorPetBtn = container.querySelector('#editor-pet-widget');
  if (editorPetBtn) {
    editorPetBtn.onclick = () => openPetStudioModal(() => updateMiniPet('happy', 'Siap menulis! ✨'));
  }

  const refreshScrapbook = () => {
    renderScrapbookLayer(scrapLayer, page, {
      readOnly: false,
      onChange: (skipRerender = false) => {
        if (!skipRerender) refreshScrapbook();
        scheduleSave(saveStatusEl);
      },
      onSelect: () => {
        refreshScrapbook();
      },
    });
  };
  refreshScrapbook();

  // Deselect scrapbook item when clicking empty paper
  container.querySelector('#journal-sheet').addEventListener('pointerdown', (e) => {
    if (!e.target.closest('.scrap-item') && appState.selectedItemId) {
      appState.selectedItemId = null;
      refreshScrapbook();
    }
  });

  // Hand-drawn controller
  detachDraw = attachHandDrawnController(drawCanvas, page, {
    onSaveStrokes: () => {
      undoStrokeStack = [];
      scheduleSave(saveStatusEl);
    },
  });

  // Exit draw mode banner button
  const exitDrawBtn = container.querySelector('#ed-exit-draw');
  if (exitDrawBtn) {
    exitDrawBtn.onclick = () => {
      appState.drawMode = false;
      renderEditorWorkspace(container, { onBackToShelf, onOpenPreview, onReloadBook });
    };
  }

  // Topbar actions
  container.querySelector('#ed-back').onclick = async () => {
    await flushSave();
    cleanupAudioRecorder();
    if (detachDraw) { detachDraw(); detachDraw = null; }
    appState.drawMode = false;
    onBackToShelf();
  };

  container.querySelector('#ed-edit-cover').onclick = () => {
    openCoverStudioModal(book, async () => {
      await onReloadBook();
    });
  };

  container.querySelector('#ed-preview-btn').onclick = async () => {
    await flushSave();
    cleanupAudioRecorder();
    if (detachDraw) { detachDraw(); detachDraw = null; }
    appState.drawMode = false;
    appState.selectedItemId = null;
    onOpenPreview();
  };

  container.querySelector('#ed-export-png').onclick = async () => {
    await flushSave();
    showToast('🖼️ Menyiapkan gambar PNG...');
    await exportPageToPng(page, book.title);
  };

  container.querySelector('#ed-export-pdf').onclick = async () => {
    await flushSave();
    showToast('📄 Membuat PDF seluruh buku...');
    await exportBookToPdf(book, appState.pages);
  };

  // Google Docs Toolbar bindings
  container.querySelectorAll('[data-cmd]').forEach((btn) => {
    btn.onmousedown = (e) => e.preventDefault();
    btn.onclick = () => {
      if (appState.drawMode) return;
      bodyEl.focus();
      document.execCommand(btn.dataset.cmd, false, null);
      page.contentHtml = bodyEl.innerHTML;
      scheduleSave(saveStatusEl);
    };
  });

  container.querySelector('#tb-font').onchange = (e) => {
    bodyEl.focus();
    document.execCommand('fontName', false, e.target.value);
    page.contentHtml = bodyEl.innerHTML;
    scheduleSave(saveStatusEl);
  };

  container.querySelector('#tb-size').onchange = (e) => {
    bodyEl.focus();
    document.execCommand('fontSize', false, e.target.value);
    page.contentHtml = bodyEl.innerHTML;
    scheduleSave(saveStatusEl);
  };

  container.querySelectorAll('[data-forecolor]').forEach((btn) => {
    btn.onmousedown = (e) => e.preventDefault();
    btn.onclick = () => {
      bodyEl.focus();
      document.execCommand('foreColor', false, btn.dataset.forecolor);
      page.contentHtml = bodyEl.innerHTML;
      scheduleSave(saveStatusEl);
    };
  });

  container.querySelectorAll('[data-hilite]').forEach((btn) => {
    btn.onmousedown = (e) => e.preventDefault();
    btn.onclick = () => {
      bodyEl.focus();
      document.execCommand('hiliteColor', false, btn.dataset.hilite);
      page.contentHtml = bodyEl.innerHTML;
      scheduleSave(saveStatusEl);
    };
  });

  container.querySelector('#tb-checklist').onclick = () => {
    bodyEl.focus();
    document.execCommand('insertHTML', false, `<div><label style="cursor:pointer;"><input type="checkbox" style="margin-right:6px;accent-color:var(--accent-primary);" /> Tulis rencana lucu...</label></div>`);
    page.contentHtml = bodyEl.innerHTML;
    scheduleSave(saveStatusEl);
  };

  // Header & Body inputs
  container.querySelector('#sheet-title').oninput = (e) => {
    page.title = e.target.value;
    const thumb = container.querySelector(`.page-thumb-card[data-page-id="${page.id}"] .page-thumb-title`);
    if (thumb) thumb.textContent = page.title || 'Tanpa Judul';
    pulsePetWriting();
    scheduleSave(saveStatusEl);
  };

  container.querySelector('#sheet-date').onchange = (e) => {
    page.date = e.target.value;
    const thumb = container.querySelector(`.page-thumb-card[data-page-id="${page.id}"] .page-thumb-date`);
    if (thumb) thumb.textContent = page.date;
    scheduleSave(saveStatusEl);
  };

  container.querySelectorAll('[data-mood]').forEach((btn) => {
    btn.onclick = () => {
      page.mood = btn.dataset.mood;
      container.querySelectorAll('[data-mood]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const moodObj = MOODS.find((m) => m.id === page.mood) || MOODS[0];
      const thumbMood = container.querySelector(`.page-thumb-card[data-page-id="${page.id}"] .page-thumb-mood`);
      if (thumbMood) {
        thumbMood.textContent = moodObj.emoji;
        thumbMood.title = `Mood: ${moodObj.label}`;
      }
      scheduleSave(saveStatusEl);
    };
  });

  bodyEl.oninput = () => {
    page.contentHtml = bodyEl.innerHTML;
    pulsePetWriting();
    scheduleSave(saveStatusEl);
  };

  bodyEl.addEventListener('change', (e) => {
    const cb = e.target;
    if (cb && cb.matches && cb.matches('input[type="checkbox"]')) {
      if (cb.checked) cb.setAttribute('checked', '');
      else cb.removeAttribute('checked');
      page.contentHtml = bodyEl.innerHTML;
      scheduleSave(saveStatusEl);
    }
  });

  // Sidebar: Switch / Add / Delete pages & Paper style
  container.querySelectorAll('.page-thumb-card').forEach((card) => {
    card.onclick = async (e) => {
      if (e.target.closest('[data-del-page]')) return;
      await flushSave();
      appState.activePageId = card.dataset.pageId;
      appState.selectedItemId = null;
      undoStrokeStack = [];
      renderEditorWorkspace(container, { onBackToShelf, onOpenPreview, onReloadBook });
    };
  });

  container.querySelectorAll('[data-del-page]').forEach((btn) => {
    btn.onclick = async (e) => {
      e.stopPropagation();
      const delId = btn.dataset.delPage;
      if (appState.pages.length <= 1) return;
      if (confirm('Hapus halaman ini?')) {
        await deletePage(delId);
        appState.pages = appState.pages.filter((p) => p.id !== delId);
        if (appState.activePageId === delId) {
          appState.activePageId = appState.pages[0]?.id || null;
        }
        showToast('🗑️ Halaman dihapus');
        renderEditorWorkspace(container, { onBackToShelf, onOpenPreview, onReloadBook });
      }
    };
  });

  container.querySelector('#ed-add-page').onclick = async () => {
    await flushSave();
    const newPage = {
      id: uid('page'),
      journalId: book.id,
      order: appState.pages.length,
      title: `Halaman ${appState.pages.length + 1} ✨`,
      date: new Date().toISOString().slice(0, 10),
      mood: 'happy',
      paperStyle: page.paperStyle || 'paper-lined',
      contentHtml: '',
      items: [],
      strokes: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    await savePage(newPage);
    appState.pages.push(newPage);
    appState.activePageId = newPage.id;
    appState.selectedItemId = null;
    showToast('📄 Halaman baru ditambahkan!');
    renderEditorWorkspace(container, { onBackToShelf, onOpenPreview, onReloadBook });
  };

  container.querySelectorAll('[data-paper]').forEach((btn) => {
    btn.onclick = () => {
      page.paperStyle = btn.dataset.paper;
      const sheet = container.querySelector('#journal-sheet');
      sheet.className = `journal-sheet ${page.paperStyle}`;
      container.querySelectorAll('[data-paper]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      scheduleSave(saveStatusEl);
    };
  });

  // Right Creative Dock Tabs (Desktop + Mobile Drawer Reuse)
  const dockBody = container.querySelector('#creative-dock-body');
  const renderToolPanel = (targetEl, tab, onCloseDrawer = null) => {
    if (tab === 'photo') {
      targetEl.innerHTML = `
        <div class="dock-section-title">📸 Photobox &amp; Selotip</div>
        <p style="margin:0 0 14px;font-size:0.84rem;color:var(--text-muted);line-height:1.5;">
          Pilih 1–4 foto, atur template ala <b>Photobox / Polaroid / Film Roll</b>, lalu pilih desain <b>selotip washi tape</b> lucu sebelum ditempel ke halaman!
        </p>
        <button class="btn btn-primary" id="dock-open-photobox" style="width:100%;margin-bottom:14px;">
          ✨ Buka Photobox Studio
        </button>
        <div style="padding:12px;border-radius:14px;background:var(--bg-surface-soft);border:1.5px dashed var(--border-soft);font-size:0.78rem;color:var(--text-muted);line-height:1.5;">
          <b>Tips Layout:</b><br/>
          • Geser foto di kertas untuk atur posisi<br/>
          • Tarik titik pink di pojok kanan bawah untuk resize<br/>
          • Ketuk ↺/↻ untuk memiringkan, ketuk 🎀 untuk ganti motif selotip!
        </div>
      `;
      targetEl.querySelector('#dock-open-photobox').onclick = () => {
        if (onCloseDrawer) onCloseDrawer();
        appState.drawMode = false;
        openPhotoboxModal({
          onAdd: (newItem) => {
            if (!Array.isArray(page.items)) page.items = [];
            page.items.push(newItem);
            appState.selectedItemId = newItem.id;
            refreshScrapbook();
            scheduleSave(saveStatusEl);
          },
        });
      };
      return;
    }

    if (tab === 'audio') {
      renderAudioDock(targetEl, {
        onAddAudio: (audioItem) => {
          if (!Array.isArray(page.items)) page.items = [];
          page.items.push(audioItem);
          appState.selectedItemId = audioItem.id;
          refreshScrapbook();
          scheduleSave(saveStatusEl);
          if (onCloseDrawer) onCloseDrawer();
        },
      });
      return;
    }

    if (tab === 'stickers') {
      targetEl.innerHTML = `
        <div class="dock-section-title">🎀 Stiker Lucu</div>
        <div class="sticker-picker-grid">
          ${STICKERS.map(
            (s) => `<button type="button" class="sticker-pick-btn" data-add-sticker="${s.id}" title="${s.name}">${s.svg}</button>`
          ).join('')}
        </div>

        <div class="dock-section-title">📮 Cap / Stamp Tinta</div>
        <div class="swatch-grid" style="margin-bottom:10px;">
          ${STAMP_INKS.map(
            (ink) => `<button type="button" class="color-swatch ${appState.stampInkColor === ink.id ? 'active' : ''}" data-ink="${ink.id}" style="background:${ink.id};width:24px;height:24px;" title="${ink.name}"></button>`
          ).join('')}
        </div>
        <div class="stamp-picker-grid" id="dock-stamps-grid">
          ${STAMPS.map(
            (st) => `<button type="button" class="stamp-pick-btn" data-add-stamp="${st.id}" title="${st.label}">${buildStampSvg(st.id, appState.stampInkColor)}</button>`
          ).join('')}
        </div>
      `;

      targetEl.querySelectorAll('[data-add-sticker]').forEach((btn) => {
        btn.onclick = () => {
          appState.drawMode = false;
          const item = {
            id: uid('item'),
            type: 'sticker',
            stickerId: btn.dataset.addSticker,
            x: 220 + Math.round(Math.random() * 180),
            y: 220 + Math.round(Math.random() * 240),
            width: 86,
            rotation: Math.round(Math.random() * 18 - 9),
            zIndex: 12,
          };
          page.items.push(item);
          appState.selectedItemId = item.id;
          refreshScrapbook();
          scheduleSave(saveStatusEl);
          showToast('🎀 Stiker ditempel!');
          if (onCloseDrawer) onCloseDrawer();
        };
      });

      targetEl.querySelectorAll('[data-ink]').forEach((btn) => {
        btn.onclick = () => {
          appState.stampInkColor = btn.dataset.ink;
          renderToolPanel(targetEl, 'stickers', onCloseDrawer);
        };
      });

      targetEl.querySelectorAll('[data-add-stamp]').forEach((btn) => {
        btn.onclick = () => {
          appState.drawMode = false;
          const item = {
            id: uid('item'),
            type: 'stamp',
            stampId: btn.dataset.addStamp,
            inkColor: appState.stampInkColor,
            x: 160 + Math.round(Math.random() * 200),
            y: 340 + Math.round(Math.random() * 220),
            width: 150,
            rotation: Math.round(Math.random() * 16 - 8),
            zIndex: 11,
          };
          page.items.push(item);
          appState.selectedItemId = item.id;
          refreshScrapbook();
          scheduleSave(saveStatusEl);
          showToast('📮 Cap tinta ditempel!');
          if (onCloseDrawer) onCloseDrawer();
        };
      });
      return;
    }

    if (tab === 'draw') {
      targetEl.innerHTML = `
        <div class="dock-section-title">✏️ Hand-Drawn (Gambar Bebas)</div>
        <button class="btn ${appState.drawMode ? 'btn-danger' : 'btn-primary'}" id="dock-toggle-draw" style="width:100%;margin-bottom:14px;">
          ${appState.drawMode ? '✓ Selesai Menggambar' : '🎨 Aktifkan Mode Gambar'}
        </button>

        <div class="form-group">
          <label class="form-label">Pilih Kuas</label>
          <div class="draw-tool-grid">
            <button class="draw-tool-btn ${appState.drawTool === 'pen' ? 'active' : ''}" data-dtool="pen">🖊️ Gel Pen</button>
            <button class="draw-tool-btn ${appState.drawTool === 'highlighter' ? 'active' : ''}" data-dtool="highlighter">🖍️ Stabilo</button>
            <button class="draw-tool-btn ${appState.drawTool === 'marker' ? 'active' : ''}" data-dtool="marker">🖌️ Marker</button>
            <button class="draw-tool-btn ${appState.drawTool === 'eraser' ? 'active' : ''}" data-dtool="eraser">🧽 Penghapus</button>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Warna Tinta Pastel</label>
          <div class="swatch-grid">
            ${DRAW_COLORS.map(
              (c) => `<button class="color-swatch ${appState.drawColor === c ? 'active' : ''}" data-dcol="${c}" style="background:${c}"></button>`
            ).join('')}
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Ketebalan Garis: <b id="dsize-val">${appState.drawSize}px</b></label>
          <input type="range" min="2" max="14" value="${appState.drawSize}" id="dsize-range" style="width:100%;accent-color:var(--accent-primary);" />
        </div>

        <div style="display:flex;gap:8px;">
          <button class="btn btn-soft btn-sm" id="draw-undo" style="flex:1;">↩ Undo</button>
          <button class="btn btn-soft btn-sm" id="draw-redo" style="flex:1;">↪ Redo</button>
          <button class="btn btn-danger btn-sm" id="draw-clear" title="Hapus semua gambar">🗑️</button>
        </div>
      `;

      targetEl.querySelector('#dock-toggle-draw').onclick = () => {
        appState.drawMode = !appState.drawMode;
        if (appState.drawMode) appState.selectedItemId = null;
        if (onCloseDrawer) onCloseDrawer();
        renderEditorWorkspace(container, { onBackToShelf, onOpenPreview, onReloadBook });
      };

      targetEl.querySelectorAll('[data-dtool]').forEach((btn) => {
        btn.onclick = () => {
          appState.drawTool = btn.dataset.dtool;
          if (!appState.drawMode) {
            appState.drawMode = true;
            if (onCloseDrawer) onCloseDrawer();
            renderEditorWorkspace(container, { onBackToShelf, onOpenPreview, onReloadBook });
            return;
          }
          renderToolPanel(targetEl, 'draw', onCloseDrawer);
        };
      });

      targetEl.querySelectorAll('[data-dcol]').forEach((btn) => {
        btn.onclick = () => {
          appState.drawColor = btn.dataset.dcol;
          if (appState.drawTool === 'eraser') appState.drawTool = 'pen';
          renderToolPanel(targetEl, 'draw', onCloseDrawer);
        };
      });

      targetEl.querySelector('#dsize-range').oninput = (e) => {
        appState.drawSize = Number(e.target.value);
        targetEl.querySelector('#dsize-val').textContent = `${appState.drawSize}px`;
      };

      targetEl.querySelector('#draw-undo').onclick = () => {
        if (page.strokes && page.strokes.length) {
          undoStrokeStack.push(page.strokes.pop());
          renderStrokesToCanvas(drawCanvas, page.strokes);
          scheduleSave(saveStatusEl);
        }
      };

      targetEl.querySelector('#draw-redo').onclick = () => {
        if (undoStrokeStack.length) {
          page.strokes.push(undoStrokeStack.pop());
          renderStrokesToCanvas(drawCanvas, page.strokes);
          scheduleSave(saveStatusEl);
        }
      };

      targetEl.querySelector('#draw-clear').onclick = () => {
        if (page.strokes && page.strokes.length && confirm('Hapus semua goresan gambar di halaman ini?')) {
          page.strokes = [];
          undoStrokeStack = [];
          renderStrokesToCanvas(drawCanvas, page.strokes);
          scheduleSave(saveStatusEl);
        }
      };
    }
  };

  renderToolPanel(dockBody, appState.activeDockTab, null);

  container.querySelectorAll('[data-dock]').forEach((tabBtn) => {
    tabBtn.onclick = () => {
      cleanupAudioRecorder();
      appState.activeDockTab = tabBtn.dataset.dock;
      if (tabBtn.dataset.dock !== 'draw' && appState.drawMode) {
        appState.drawMode = false;
        renderEditorWorkspace(container, { onBackToShelf, onOpenPreview, onReloadBook });
        return;
      }
      container.querySelectorAll('[data-dock]').forEach((b) => b.classList.remove('active'));
      tabBtn.classList.add('active');
      renderToolPanel(dockBody, appState.activeDockTab, null);
    };
  });

  // Mobile Bottom Nav & Slide-Up Drawer Controller
  const mobBackdrop = container.querySelector('#mob-drawer-backdrop');
  const mobSheet = container.querySelector('#mob-drawer-sheet');
  const mobTitle = container.querySelector('#mob-drawer-title');
  const mobBody = container.querySelector('#mob-drawer-body');

  const closeMobDrawer = () => {
    cleanupAudioRecorder();
    mobBackdrop.classList.remove('open');
    mobSheet.classList.remove('open');
    container.querySelectorAll('[data-mob-nav]').forEach((b) => {
      b.classList.toggle('active', b.dataset.mobNav === 'draw' && appState.drawMode);
    });
  };

  mobBackdrop.onclick = closeMobDrawer;
  container.querySelector('#mob-drawer-close').onclick = closeMobDrawer;

  const openMobDrawer = (kind) => {
    if (kind === 'photo') {
      closeMobDrawer();
      appState.drawMode = false;
      openPhotoboxModal({
        onAdd: (newItem) => {
          if (!Array.isArray(page.items)) page.items = [];
          page.items.push(newItem);
          appState.selectedItemId = newItem.id;
          refreshScrapbook();
          scheduleSave(saveStatusEl);
        },
      });
      return;
    }

    container.querySelectorAll('[data-mob-nav]').forEach((b) => b.classList.toggle('active', b.dataset.mobNav === kind));
    mobBackdrop.classList.add('open');
    mobSheet.classList.add('open');

    if (kind === 'pages') {
      mobTitle.textContent = `📑 Halaman (${appState.pages.length}) & Kertas`;
      const ps = appState.pet || getDefaultPetState();
      const sp = getPetSpecies(ps.petId);
      const st = getStageForStreak(ps.streakDays);
      mobBody.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <span style="font-size:0.78rem;font-weight:800;color:var(--text-muted);">DAFTAR HALAMAN</span>
          <button type="button" class="btn btn-primary btn-sm" id="mob-add-page">＋ Halaman Baru</button>
        </div>
        <div class="page-list">
          ${appState.pages
            .map((p, idx) => {
              const moodObj = MOODS.find((m) => m.id === p.mood) || MOODS[0];
              return `
                <div class="page-thumb-card ${p.id === page.id ? 'active' : ''}" data-mob-page="${p.id}">
                  <div class="page-thumb-top">
                    <span class="page-num-badge">Hal ${idx + 1}</span>
                    <span>${moodObj.emoji}</span>
                  </div>
                  <div class="page-thumb-title">${escapeHtml(p.title || 'Tanpa Judul')}</div>
                  <div class="page-thumb-date">${escapeHtml(p.date || '')}</div>
                  ${appState.pages.length > 1 ? `<button class="page-thumb-del" data-mob-del-page="${p.id}" title="Hapus">✕</button>` : ''}
                </div>
              `;
            })
            .join('')}
        </div>
        <div style="font-size:0.78rem;font-weight:800;color:var(--text-muted);margin:10px 0 6px;">DESAIN KERTAS</div>
        <div class="paper-mini-grid" style="margin-bottom:14px;">
          ${PAPER_STYLES.map(
            (pStyle) => `
              <button class="paper-mini-btn ${page.paperStyle === pStyle.id ? 'active' : ''}"
                data-mob-paper="${pStyle.id}"
                style="background:${pStyle.previewBg}"
                title="${pStyle.name}"></button>
            `
          ).join('')}
        </div>
        <div class="editor-pet-widget" id="mob-pet-open" style="border-radius:16px;border:1.5px solid var(--border-soft);">
          <div class="editor-pet-avatar">${buildPetSvg(sp, st, 'idle', 54)}</div>
          <div class="editor-pet-meta">
            <div class="editor-pet-name">${escapeHtml(ps.customName || sp.name)} • 🔥${ps.streakDays || 1} Hari</div>
            <div class="editor-pet-status">${st.badge} • Ketuk untuk Pet Studio</div>
          </div>
        </div>
      `;

      mobBody.querySelector('#mob-add-page').onclick = () => {
        closeMobDrawer();
        container.querySelector('#ed-add-page').click();
      };
      mobBody.querySelectorAll('[data-mob-page]').forEach((card) => {
        card.onclick = async (e) => {
          if (e.target.closest('[data-mob-del-page]')) return;
          await flushSave();
          closeMobDrawer();
          appState.activePageId = card.dataset.mobPage;
          appState.selectedItemId = null;
          renderEditorWorkspace(container, { onBackToShelf, onOpenPreview, onReloadBook });
        };
      });
      mobBody.querySelectorAll('[data-mob-del-page]').forEach((btn) => {
        btn.onclick = async (e) => {
          e.stopPropagation();
          const delId = btn.dataset.mobDelPage;
          if (appState.pages.length <= 1) return;
          if (confirm('Hapus halaman ini?')) {
            await deletePage(delId);
            appState.pages = appState.pages.filter((p) => p.id !== delId);
            if (appState.activePageId === delId) appState.activePageId = appState.pages[0]?.id || null;
            closeMobDrawer();
            renderEditorWorkspace(container, { onBackToShelf, onOpenPreview, onReloadBook });
          }
        };
      });
      mobBody.querySelectorAll('[data-mob-paper]').forEach((btn) => {
        btn.onclick = () => {
          page.paperStyle = btn.dataset.mobPaper;
          sheetEl.className = `journal-sheet ${page.paperStyle}`;
          mobBody.querySelectorAll('[data-mob-paper]').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          scheduleSave(saveStatusEl);
        };
      });
      mobBody.querySelector('#mob-pet-open').onclick = () => {
        closeMobDrawer();
        openPetStudioModal(() => updateMiniPet('happy', 'Siap menulis! ✨'));
      };
      return;
    }

    const titles = {
      audio: '🎵 Catatan Audio Kaset',
      stickers: '🎀 Stiker & Cap Tinta',
      draw: '✏️ Hand-Drawn (Gambar)',
    };
    mobTitle.textContent = titles[kind] || 'Alat Kreatif';
    renderToolPanel(mobBody, kind, closeMobDrawer);
  };

  container.querySelectorAll('[data-mob-nav]').forEach((btn) => {
    btn.onclick = () => openMobDrawer(btn.dataset.mobNav);
  });
}
