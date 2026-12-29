/**
 * Privacy PIN Lock Screen & PIN Settings Modal
 */
import { hashPin } from '../crypto.js';
import { setSetting } from '../db.js';
import { appState, openModal, showToast } from '../state.js';

/**
 * Full-screen PIN gate (for app lock)
 */
export function renderPinScreen(container, { title = 'MochiBook Terkunci 🎀', subtitle = 'Masukkan 4 digit PIN rahasiamu', expectedHash, onSuccess }) {
  let entered = '';

  const render = () => {
    container.innerHTML = `
      <div class="pin-screen">
        <div class="pin-card">
          <div class="pin-icon">🔐</div>
          <h2 style="margin:0 0 6px;font-size:1.3rem;">${title}</h2>
          <p style="margin:0;font-size:0.86rem;color:var(--text-muted);font-weight:600;">${subtitle}</p>
          <div class="pin-dots">
            ${[0, 1, 2, 3].map((i) => `<span class="pin-dot ${i < entered.length ? 'filled' : ''}"></span>`).join('')}
          </div>
          <div class="pin-keypad">
            ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button class="pin-key" data-num="${n}">${n}</button>`).join('')}
            <button class="pin-key" data-action="clear" style="font-size:0.85rem;">Reset</button>
            <button class="pin-key" data-num="0">0</button>
            <button class="pin-key" data-action="back">⌫</button>
          </div>
          <div class="pin-error" id="pin-err"></div>
        </div>
      </div>
    `;

    container.querySelectorAll('.pin-key').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const num = btn.dataset.num;
        const action = btn.dataset.action;
        if (action === 'clear') {
          entered = '';
          render();
          return;
        }
        if (action === 'back') {
          entered = entered.slice(0, -1);
          render();
          return;
        }
        if (num !== undefined && entered.length < 4) {
          entered += num;
          render();
          if (entered.length === 4) {
            const h = await hashPin(entered);
            if (h === expectedHash) {
              onSuccess();
            } else {
              entered = '';
              render();
              const errEl = container.querySelector('#pin-err');
              if (errEl) errEl.textContent = 'PIN salah, coba lagi ya~ 💭';
            }
          }
        }
      });
    });
  };

  render();
}

/**
 * Modal PIN Prompt (for unlocking a locked journal book)
 */
export function promptBookPin(bookTitle, expectedHash, onSuccess) {
  let entered = '';
  openModal(
    `
      <div class="modal-header">
        <h3 class="modal-title">🔐 Buka Buku Rahasia</h3>
        <button class="btn-icon" id="pin-close">✕</button>
      </div>
      <div style="text-align:center;padding:4px 0 8px;">
        <p style="margin:0;font-size:0.9rem;color:var(--text-muted);font-weight:700;">"${bookTitle}" dikunci dengan PIN</p>
        <div class="pin-dots" id="modal-pin-dots">
          <span class="pin-dot"></span><span class="pin-dot"></span><span class="pin-dot"></span><span class="pin-dot"></span>
        </div>
        <div class="pin-keypad">
          ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button class="pin-key" data-num="${n}">${n}</button>`).join('')}
          <button class="pin-key" data-action="clear" style="font-size:0.82rem;">Reset</button>
          <button class="pin-key" data-num="0">0</button>
          <button class="pin-key" data-action="back">⌫</button>
        </div>
        <div class="pin-error" id="modal-pin-err"></div>
      </div>
    `,
    (card, close) => {
      const updateDots = () => {
        card.querySelectorAll('#modal-pin-dots .pin-dot').forEach((d, idx) => {
          d.classList.toggle('filled', idx < entered.length);
        });
      };
      card.querySelector('#pin-close').onclick = close;
      card.querySelectorAll('.pin-key').forEach((btn) => {
        btn.onclick = async () => {
          const num = btn.dataset.num;
          const act = btn.dataset.action;
          const errEl = card.querySelector('#modal-pin-err');
          errEl.textContent = '';
          if (act === 'clear') { entered = ''; updateDots(); return; }
          if (act === 'back') { entered = entered.slice(0, -1); updateDots(); return; }
          if (num !== undefined && entered.length < 4) {
            entered += num;
            updateDots();
            if (entered.length === 4) {
              const h = await hashPin(entered);
              if (h === expectedHash) {
                close();
                onSuccess();
              } else {
                entered = '';
                updateDots();
                errEl.textContent = 'PIN belum cocok, coba lagi ya~';
              }
            }
          }
        };
      });
    }
  );
}

/**
 * Modal for Setting / Changing / Removing App Privacy PIN
 */
export function openPinSettingsModal(onUpdated) {
  const hasPin = Boolean(appState.appPinHash);
  openModal(
    `
      <div class="modal-header">
        <h3 class="modal-title">🔐 Pengaturan PIN Privasi</h3>
        <button class="btn-icon" id="pinset-close">✕</button>
      </div>
      <p style="margin:0 0 16px;font-size:0.88rem;color:var(--text-muted);font-weight:600;">
        ${hasPin
          ? 'PIN privasi sedang <b>AKTIF</b>. Kamu bisa mengganti PIN 4 digit atau menonaktifkannya.'
          : 'Aktifkan PIN 4 digit agar aplikasi & buku journal rahasiamu hanya bisa dibuka olehmu.'}
      </p>
      <div class="form-group">
        <label class="form-label">${hasPin ? 'PIN Baru (4 angka)' : 'Buat PIN (4 angka)'}</label>
        <input type="password" inputmode="numeric" maxlength="4" class="form-input" id="pin-new" placeholder="contoh: 1234" />
      </div>
      <div class="form-group">
        <label class="form-label">Konfirmasi PIN</label>
        <input type="password" inputmode="numeric" maxlength="4" class="form-input" id="pin-confirm" placeholder="ulangi 4 angka" />
      </div>
      <div class="pin-error" id="pinset-err" style="text-align:left;margin-top:0;"></div>
      <div class="modal-footer">
        ${hasPin ? `<button class="btn btn-danger btn-sm" id="pin-disable" style="margin-right:auto;">Nonaktifkan PIN</button>` : ''}
        <button class="btn btn-soft btn-sm" id="pinset-cancel">Batal</button>
        <button class="btn btn-primary btn-sm" id="pin-save">Simpan PIN</button>
      </div>
    `,
    (card, close) => {
      card.querySelector('#pinset-close').onclick = close;
      card.querySelector('#pinset-cancel').onclick = close;

      const disableBtn = card.querySelector('#pin-disable');
      if (disableBtn) {
        disableBtn.onclick = async () => {
          await setSetting('appPinHash', null);
          appState.appPinHash = null;
          showToast('🔓 PIN privasi dinonaktifkan');
          close();
          if (onUpdated) onUpdated();
        };
      }

      card.querySelector('#pin-save').onclick = async () => {
        const p1 = card.querySelector('#pin-new').value.trim();
        const p2 = card.querySelector('#pin-confirm').value.trim();
        const err = card.querySelector('#pinset-err');
        if (!/^\d{4}$/.test(p1)) {
          err.textContent = 'PIN harus tepat 4 angka (0–9).';
          return;
        }
        if (p1 !== p2) {
          err.textContent = 'Konfirmasi PIN tidak sama.';
          return;
        }
        const hashed = await hashPin(p1);
        await setSetting('appPinHash', hashed);
        appState.appPinHash = hashed;
        appState.pinUnlocked = true;
        showToast('🔐 PIN privasi berhasil disimpan!');
        close();
        if (onUpdated) onUpdated();
      };
    }
  );
}
