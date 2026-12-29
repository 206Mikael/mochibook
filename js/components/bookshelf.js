/**
 * 3D Bookshelf Home View & Cover Studio Modal
 */
import { COVER_COLORS, COVER_ICONS, COVER_PATTERNS, UI_THEMES } from '../data.js';
import { deleteJournal, saveJournal, savePage, setSetting, uid } from '../db.js';
import { appState, escapeHtml, openModal, showToast } from '../state.js';
import { openCloudSyncModal } from './cloudModal.js?v=4';
import { buildPetSvg, buildShelfPetBannerHtml, getDefaultPetState, getPetSpecies, getStageForStreak, openPetStudioModal } from './pet.js';
import { openPinSettingsModal, promptBookPin } from './pinLock.js';

let shelfPetAnimTimer = null;

export function buildBook3DHtml(book, pageCount = 0, showActions = true) {
  const spiralHtml =
    book.binding === 'spiral'
      ? `<div class="book-spiral-rings">${Array.from({ length: 7 })
          .map(() => '<span class="book-spiral-ring"></span>')
          .join('')}</div>`
      : '';

  return `
    <div class="book-3d" data-book-id="${book.id}" data-binding="${book.binding || 'hardcover'}" style="--ribbon-color:${book.ribbon || '#ec6d98'}">
      ${spiralHtml}
      <div class="book-ribbon"></div>
      <div class="book-cover-surface pattern-${book.pattern || 'gingham'}" style="background-color:${book.color || '#f9b5cc'}">
        <div class="book-spine"></div>
        ${book.locked && appState.appPinHash ? '<div class="book-lock-badge" title="Buku terkunci PIN">🔒</div>' : ''}
        ${
          showActions
            ? `<div class="book-hover-actions">
                <button class="book-mini-btn" data-edit-book="${book.id}" title="Ganti desain cover">🎨</button>
                <button class="book-mini-btn" data-del-book="${book.id}" title="Hapus buku">🗑️</button>
              </div>`
            : ''
        }
        <div class="book-label">
          <span class="book-label-icon">${book.icon || '🎀'}</span>
          <h3 class="book-label-title">${escapeHtml(book.title)}</h3>
          <div class="book-label-meta">${pageCount} halaman</div>
        </div>
      </div>
    </div>
  `;
}

export function renderBookshelf(container, { onOpenBook, onReload }) {
  const books = appState.journals || [];
  const totalPages = Object.values(appState.pageCounts).reduce((a, b) => a + b, 0);

  // Split books into rows of 4 for cute wooden shelves
  const rows = [];
  const items = [...books, { __isAddCard: true }];
  for (let i = 0; i < items.length; i += 4) {
    rows.push(items.slice(i, i + 4));
  }

  container.innerHTML = `
    <div class="shelf-view">
      <header class="shelf-header">
        <div class="brand-lockup">
          <div class="brand-badge">🎀</div>
          <div>
            <h1 class="brand-title">MochiBook</h1>
            <p class="brand-subtitle">Cute Digital Scrapbook &amp; Diary</p>
          </div>
        </div>
        <div class="header-actions">
          <div class="theme-pills" title="Ganti tema aplikasi">
            ${UI_THEMES.map(
              (t) => `
                <button class="theme-dot ${appState.theme === t.id ? 'active' : ''}"
                  data-theme-id="${t.id}"
                  style="background:${t.swatch}"
                  title="Tema ${t.name}"></button>
              `
            ).join('')}
          </div>
          <button class="btn btn-soft btn-sm" id="btn-cloud-sync" title="Sinkronisasi Cloud HP & Laptop">
            ${appState.cloudUser ? '☁️ Tersinkron' : '☁️ Cloud Sync'}
          </button>
          <button class="btn btn-soft btn-sm" id="btn-pin-settings">
            ${appState.appPinHash ? '🔐 PIN Aktif' : '🔓 Pasang PIN'}
          </button>
          <button class="btn btn-primary btn-sm" id="btn-new-book">
            ✨ Buat Buku Baru
          </button>
        </div>
      </header>

      <main class="shelf-main">
        ${buildShelfPetBannerHtml()}

        <div class="shelf-hero">
          <div>
            <h2>Rak Buku Journalku 🌸</h2>
            <p>Kamu punya <b>${books.length} buku</b> dengan total <b>${totalPages} halaman</b> kenangan tersimpan lokal di perangkatmu.</p>
          </div>
        </div>

        <div class="bookshelf-unit">
          ${rows
            .map(
              (row) => `
                <div class="shelf-row-wrap">
                  <div class="shelf-books">
                    ${row
                      .map((entry) => {
                        if (entry.__isAddCard) {
                          return `
                            <div class="book-slot">
                              <button class="book-add-card" id="card-add-book">
                                <span class="book-add-plus">＋</span>
                                <span style="font-weight:800;font-size:0.9rem;">Tambah Buku</span>
                                <span style="font-size:0.75rem;">Desain cover lucu</span>
                              </button>
                            </div>
                          `;
                        }
                        const count = appState.pageCounts[entry.id] || 0;
                        return `<div class="book-slot">${buildBook3DHtml(entry, count, true)}</div>`;
                      })
                      .join('')}
                  </div>
                  <div class="shelf-plank"></div>
                </div>
              `
            )
            .join('')}
        </div>
      </main>
    </div>
  `;

  // Theme switcher
  container.querySelectorAll('[data-theme-id]').forEach((btn) => {
    btn.onclick = async () => {
      const themeId = btn.dataset.themeId;
      appState.theme = themeId;
      document.documentElement.setAttribute('data-theme', themeId);
      await setSetting('theme', themeId);
      renderBookshelf(container, { onOpenBook, onReload });
      showToast('🎨 Tema aplikasi diganti!');
    };
  });

  // Cloud Sync Modal
  container.querySelector('#btn-cloud-sync').onclick = () => {
    openCloudSyncModal(async () => {
      if (onReload) await onReload();
    });
  };

  // PIN Settings
  container.querySelector('#btn-pin-settings').onclick = () => {
    openPinSettingsModal(() => renderBookshelf(container, { onOpenBook, onReload }));
  };

  // Pet Streak Corner Interactions
  clearTimeout(shelfPetAnimTimer);
  const triggerShelfPetAnim = (animId, toastMsg) => {
    const petState = appState.pet || getDefaultPetState();
    const species = getPetSpecies(petState.petId);
    const stage = getStageForStreak(petState.streakDays);
    const avatarBox = container.querySelector('#pet-banner-avatar');
    if (avatarBox) {
      avatarBox.innerHTML = buildPetSvg(species, stage, animId, 96);
    }
    if (toastMsg) showToast(toastMsg);
    clearTimeout(shelfPetAnimTimer);
    shelfPetAnimTimer = setTimeout(() => {
      if (avatarBox && avatarBox.isConnected) {
        avatarBox.innerHTML = buildPetSvg(species, stage, 'idle', 96);
      }
    }, 2800);
  };

  const openStudio = () => openPetStudioModal(() => renderBookshelf(container, { onOpenBook, onReload }));
  const petAvatarBtn = container.querySelector('#pet-banner-avatar');
  if (petAvatarBtn) petAvatarBtn.onclick = openStudio;
  const petStudioBtn = container.querySelector('#pet-btn-studio');
  if (petStudioBtn) petStudioBtn.onclick = openStudio;
  const petSnackBtn = container.querySelector('#pet-btn-snack');
  if (petSnackBtn) {
    petSnackBtn.onclick = () => {
      const name = appState.pet?.customName || 'Mochi';
      triggerShelfPetAnim('eat', `🍓 Nyam nyam! ${name} suka banget snack stroberi!`);
    };
  }
  const petPatBtn = container.querySelector('#pet-btn-pat');
  if (petPatBtn) {
    petPatBtn.onclick = () => {
      const name = appState.pet?.customName || 'Mochi';
      triggerShelfPetAnim('happy', `💖 ${name} loncat senang dielus kamu!`);
    };
  }

  // New Book buttons
  const openCreate = () => openCoverStudioModal(null, onReload);
  container.querySelector('#btn-new-book').onclick = openCreate;
  const addCard = container.querySelector('#card-add-book');
  if (addCard) addCard.onclick = openCreate;

  // Book click -> open book (with PIN check if locked)
  container.querySelectorAll('.book-3d[data-book-id]').forEach((el) => {
    el.onclick = (e) => {
      if (e.target.closest('.book-hover-actions')) return;
      const book = books.find((b) => b.id === el.dataset.bookId);
      if (!book) return;
      if (book.locked && appState.appPinHash) {
        promptBookPin(book.title, appState.appPinHash, () => onOpenBook(book));
      } else {
        onOpenBook(book);
      }
    };
  });

  // Edit Cover button
  container.querySelectorAll('[data-edit-book]').forEach((btn) => {
    btn.onclick = (e) => {
      e.stopPropagation();
      const book = books.find((b) => b.id === btn.dataset.editBook);
      if (book) openCoverStudioModal(book, onReload);
    };
  });

  // Delete Book button
  container.querySelectorAll('[data-del-book]').forEach((btn) => {
    btn.onclick = async (e) => {
      e.stopPropagation();
      const book = books.find((b) => b.id === btn.dataset.delBook);
      if (!book) return;
      if (confirm(`Hapus buku "${book.title}" beserta semua halamannya?`)) {
        await deleteJournal(book.id);
        showToast(`🗑️ Buku "${book.title}" dihapus`);
        await onReload();
      }
    };
  });
}

/**
 * Cover Studio Modal: Create or Customize a Journal Book Cover
 */
export function openCoverStudioModal(existingBook, onSaved) {
  const draft = existingBook
    ? { ...existingBook }
    : {
        id: uid('book'),
        title: '',
        subtitle: '',
        color: COVER_COLORS[0].hex,
        ribbon: COVER_COLORS[0].ribbon,
        pattern: 'gingham',
        binding: 'hardcover',
        icon: '🎀',
        locked: false,
        createdAt: Date.now(),
      };

  const renderModal = () => {
    openModal(
      `
        <div class="modal-header">
          <h3 class="modal-title">${existingBook ? '🎨 Edit Desain Cover Buku' : '✨ Cover Studio — Buat Buku Baru'}</h3>
          <button class="btn-icon" id="cs-close">✕</button>
        </div>
        <div class="cover-studio-grid">
          <div class="cover-preview-col">
            <div id="cs-live-preview">
              ${buildBook3DHtml({ ...draft, title: draft.title || 'My Journal' }, existingBook ? appState.pageCounts[existingBook.id] || 0 : 1, false)}
            </div>
            <span style="font-size:0.76rem;color:var(--text-muted);font-weight:700;">Preview Live Buku</span>
          </div>

          <div>
            <div class="form-group">
              <label class="form-label">Judul Buku Journal</label>
              <input type="text" class="form-input" id="cs-title" value="${escapeHtml(draft.title)}" placeholder="misal: Daily Diary, Travel Notes, Secret Thoughts..." maxlength="40" />
            </div>

            <div class="form-group">
              <label class="form-label">Warna Cover Pastel</label>
              <div class="swatch-grid">
                ${COVER_COLORS.map(
                  (c) => `
                    <button class="color-swatch ${draft.color === c.hex ? 'active' : ''}"
                      data-color="${c.hex}" data-ribbon="${c.ribbon}"
                      style="background:${c.hex}" title="${c.name}"></button>
                  `
                ).join('')}
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Motif Desain Cover</label>
              <div class="chip-grid">
                ${COVER_PATTERNS.map(
                  (p) => `<button class="choice-chip ${draft.pattern === p.id ? 'active' : ''}" data-pattern="${p.id}">${p.name}</button>`
                ).join('')}
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Gaya Jilid Buku</label>
              <div class="chip-grid">
                <button class="choice-chip ${draft.binding === 'hardcover' ? 'active' : ''}" data-binding="hardcover">📕 Hardcover Pita</button>
                <button class="choice-chip ${draft.binding === 'spiral' ? 'active' : ''}" data-binding="spiral">📓 Ring / Spiral</button>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Ikon Lucu di Cover</label>
              <div class="chip-grid">
                ${COVER_ICONS.map(
                  (ic) => `<button class="emoji-chip ${draft.icon === ic ? 'active' : ''}" data-icon="${ic}">${ic}</button>`
                ).join('')}
              </div>
            </div>

            <div class="form-group" style="margin-bottom:0;">
              <label style="display:flex;align-items:center;gap:8px;font-size:0.84rem;font-weight:700;cursor:pointer;">
                <input type="checkbox" id="cs-locked" ${draft.locked ? 'checked' : ''} ${!appState.appPinHash ? 'disabled' : ''} />
                🔒 Kunci buku ini dengan PIN privasi ${!appState.appPinHash ? '<span style="color:var(--text-muted);font-weight:600;">(Pasang PIN dulu di rak buku)</span>' : ''}
              </label>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-soft btn-sm" id="cs-cancel">Batal</button>
          <button class="btn btn-primary btn-sm" id="cs-save">${existingBook ? 'Simpan Perubahan' : '✨ Buat Buku'}</button>
        </div>
      `,
      (card, close) => {
        const refreshPreview = () => {
          const prev = card.querySelector('#cs-live-preview');
          if (prev) {
            prev.innerHTML = buildBook3DHtml(
              { ...draft, title: draft.title || 'My Journal' },
              existingBook ? appState.pageCounts[existingBook.id] || 0 : 1,
              false
            );
          }
        };

        card.querySelector('#cs-close').onclick = close;
        card.querySelector('#cs-cancel').onclick = close;

        card.querySelector('#cs-title').oninput = (e) => {
          draft.title = e.target.value;
          refreshPreview();
        };

        card.querySelectorAll('[data-color]').forEach((btn) => {
          btn.onclick = () => {
            draft.color = btn.dataset.color;
            draft.ribbon = btn.dataset.ribbon;
            card.querySelectorAll('[data-color]').forEach((b) => b.classList.remove('active'));
            btn.classList.add('active');
            refreshPreview();
          };
        });

        card.querySelectorAll('[data-pattern]').forEach((btn) => {
          btn.onclick = () => {
            draft.pattern = btn.dataset.pattern;
            card.querySelectorAll('[data-pattern]').forEach((b) => b.classList.remove('active'));
            btn.classList.add('active');
            refreshPreview();
          };
        });

        card.querySelectorAll('[data-binding]').forEach((btn) => {
          btn.onclick = () => {
            draft.binding = btn.dataset.binding;
            card.querySelectorAll('[data-binding]').forEach((b) => b.classList.remove('active'));
            btn.classList.add('active');
            refreshPreview();
          };
        });

        card.querySelectorAll('[data-icon]').forEach((btn) => {
          btn.onclick = () => {
            draft.icon = btn.dataset.icon;
            card.querySelectorAll('[data-icon]').forEach((b) => b.classList.remove('active'));
            btn.classList.add('active');
            refreshPreview();
          };
        });

        const lockChk = card.querySelector('#cs-locked');
        if (lockChk) {
          lockChk.onchange = () => {
            draft.locked = lockChk.checked;
            refreshPreview();
          };
        }

        card.querySelector('#cs-save').onclick = async () => {
          draft.title = (draft.title || '').trim() || 'My Cute Journal';
          await saveJournal(draft);
          if (!existingBook) {
            await savePage({
              id: uid('page'),
              journalId: draft.id,
              order: 0,
              title: 'Halaman Pertamaku ✨',
              date: new Date().toISOString().slice(0, 10),
              mood: 'happy',
              paperStyle: 'paper-lined',
              contentHtml: '<p>Mulai tulis ceritamu di sini... 💕</p>',
              items: [],
              strokes: [],
              createdAt: Date.now(),
              updatedAt: Date.now(),
            });
          }
          showToast(existingBook ? '🎨 Cover buku diperbarui!' : `📖 Buku "${draft.title}" berhasil dibuat!`);
          close();
          if (onSaved) await onSaved();
        };
      }
    );
  };

  renderModal();
}
