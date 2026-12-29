/**
 * Shared Application State & UI Helpers (Modal, Toast)
 */

export const appState = {
  view: 'shelf', // 'pin-app' | 'shelf' | 'editor' | 'preview'
  theme: 'coquette',
  appPinHash: null,
  pinUnlocked: false,
  journals: [],
  pageCounts: {}, // journalId -> count
  activeJournal: null,
  pages: [],
  activePageId: null,
  activeDockTab: 'photo', // 'photo' | 'audio' | 'stickers' | 'draw'
  selectedItemId: null,
  drawMode: false,
  drawTool: 'pen', // 'pen' | 'highlighter' | 'marker' | 'eraser'
  drawColor: '#ec6d98',
  drawSize: 4,
  stampInkColor: '#d85784',
  pet: null,
  petAnim: 'idle',
  cloudUser: null,
  lastSyncedAt: null,
};

export function showToast(message) {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  root.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(8px)';
    el.style.transition = 'all 0.2s ease';
    setTimeout(() => el.remove(), 220);
  }, 2400);
}

export function openModal(html, onMount) {
  const root = document.getElementById('modal-root');
  if (!root) return;
  root.innerHTML = `<div class="modal-card" role="dialog" aria-modal="true">${html}</div>`;
  root.classList.add('open');
  root.setAttribute('aria-hidden', 'false');

  const close = () => closeModal();
  root.onclick = (e) => {
    if (e.target === root) close();
  };
  if (onMount) onMount(root.querySelector('.modal-card'), close);
}

export function closeModal() {
  const root = document.getElementById('modal-root');
  if (!root) return;
  root.classList.remove('open');
  root.setAttribute('aria-hidden', 'true');
  root.innerHTML = '';
}

export function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
