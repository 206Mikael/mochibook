/**
 * Cloud Sync & Account Modal (Supabase Email Auth + Manual Sync Trigger)
 */
import { cloudSignIn, cloudSignOut, cloudSignUp } from '../cloud.js';
import { triggerFullCloudSync } from '../db.js';
import { appState, escapeHtml, openModal, showToast } from '../state.js';

export function openCloudSyncModal(onSynced) {
  let mode = 'login'; // 'login' | 'signup'

  openModal('<div id="cloud-inner"></div>', (card, close) => {
    const render = () => {
      const user = appState.cloudUser;

      if (user) {
        card.innerHTML = `
          <div class="modal-header">
            <h3 class="modal-title">☁️ Cloud Sync Aktif</h3>
            <button class="btn-icon" id="cld-close">✕</button>
          </div>
          <div style="padding:16px;border-radius:18px;background:var(--bg-surface-soft);border:1.5px dashed var(--border-strong);text-align:center;margin-bottom:16px;">
            <div style="font-size:2rem;margin-bottom:6px;">🎀☁️</div>
            <div style="font-weight:800;font-size:0.98rem;">${escapeHtml(user.email)}</div>
            <div style="font-size:0.78rem;color:var(--text-muted);font-weight:700;margin-top:4px;">
              Semua buku, foto, audio, stiker &amp; pet streak otomatis sinkron antara HP &amp; laptop!
            </div>
            ${appState.lastSyncedAt ? `<div style="font-size:0.74rem;color:var(--accent-primary-hover);font-weight:800;margin-top:6px;">✓ Terakhir sinkron pukul ${appState.lastSyncedAt}</div>` : ''}
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <button class="btn btn-primary" id="cld-sync-now" style="flex:1;">🔄 Sinkronkan Sekarang</button>
            <button class="btn btn-danger" id="cld-logout">Keluar</button>
          </div>
        `;

        card.querySelector('#cld-close').onclick = close;
        card.querySelector('#cld-sync-now').onclick = async () => {
          const btn = card.querySelector('#cld-sync-now');
          btn.disabled = true;
          btn.textContent = 'Menyinkronkan...';
          try {
            await triggerFullCloudSync();
            showToast('☁️ Semua data berhasil disinkronkan!');
            if (onSynced) await onSynced();
            render();
          } catch (err) {
            showToast(`Gagal sinkron: ${err?.message || 'Cek koneksi internet'}`);
            btn.disabled = false;
            btn.textContent = '🔄 Sinkronkan Sekarang';
          }
        };
        card.querySelector('#cld-logout').onclick = async () => {
          await cloudSignOut();
          showToast('👋 Keluar dari Cloud Sync (data lokal tetap aman)');
          close();
          if (onSynced) await onSynced();
        };
        return;
      }

      card.innerHTML = `
        <div class="modal-header">
          <h3 class="modal-title">☁️ Sinkron HP &amp; Laptop</h3>
          <button class="btn-icon" id="cld-close">✕</button>
        </div>
        <p style="margin:0 0 14px;font-size:0.84rem;color:var(--text-muted);line-height:1.5;font-weight:600;">
          Masuk dengan email yang sama di iPhone, Android, dan laptop agar semua buku journal, photobox, audio, dan pet streak otomatis sinkron!
        </p>

        <div class="chip-grid" style="margin-bottom:14px;">
          <button type="button" class="choice-chip ${mode === 'login' ? 'active' : ''}" data-cmode="login">🔑 Masuk</button>
          <button type="button" class="choice-chip ${mode === 'signup' ? 'active' : ''}" data-cmode="signup">✨ Daftar Akun Baru</button>
        </div>

        <form id="cld-form">
          <div class="form-group">
            <label class="form-label">Email</label>
            <input type="email" class="form-input" id="cld-email" required placeholder="nama@email.com" autocomplete="email" />
          </div>
          <div class="form-group">
            <label class="form-label">Password (minimal 6 karakter)</label>
            <div style="position:relative;display:flex;align-items:center;">
              <input type="password" class="form-input" id="cld-pass" required minlength="6" placeholder="••••••" autocomplete="${mode === 'login' ? 'current-password' : 'new-password'}" style="padding-right:44px;" />
              <button type="button" id="cld-toggle-pass" aria-label="Tampilkan atau sembunyikan password" title="Lihat / sembunyikan password" style="position:absolute;right:8px;width:32px;height:32px;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;font-size:1.05rem;color:var(--text-muted);">👁️</button>
            </div>
          </div>
          <div class="pin-error" id="cld-err" style="text-align:left;margin-top:0;margin-bottom:8px;"></div>
          <div class="modal-footer">
            <button type="button" class="btn btn-soft btn-sm" id="cld-cancel">Batal</button>
            <button type="submit" class="btn btn-primary btn-sm" id="cld-submit">
              ${mode === 'login' ? '☁️ Masuk & Sinkronkan' : '✨ Buat Akun Cloud'}
            </button>
          </div>
        </form>
      `;

      card.querySelector('#cld-close').onclick = close;
      card.querySelector('#cld-cancel').onclick = close;
      const passInput = card.querySelector('#cld-pass');
      const togglePassBtn = card.querySelector('#cld-toggle-pass');
      if (passInput && togglePassBtn) {
        togglePassBtn.onclick = () => {
          const showing = passInput.type === 'text';
          passInput.type = showing ? 'password' : 'text';
          togglePassBtn.textContent = showing ? '👁️' : '🙈';
        };
      }
      card.querySelectorAll('[data-cmode]').forEach((b) => {
        b.onclick = () => {
          mode = b.dataset.cmode;
          render();
        };
      });

      card.querySelector('#cld-form').onsubmit = async (e) => {
        e.preventDefault();
        const email = card.querySelector('#cld-email').value.trim();
        const pass = card.querySelector('#cld-pass').value;
        const errEl = card.querySelector('#cld-err');
        const submitBtn = card.querySelector('#cld-submit');
        errEl.textContent = '';
        submitBtn.disabled = true;
        submitBtn.textContent = 'Memproses...';

        try {
          if (mode === 'signup') {
            const res = await cloudSignUp(email, pass);
            if (res.needsEmailConfirm) {
              errEl.style.color = 'var(--accent-primary-hover)';
              errEl.textContent = '💌 Akun dibuat! Cek inbox emailmu untuk klik link verifikasi, lalu masuk di tab Masuk ya~';
              submitBtn.disabled = false;
              submitBtn.textContent = '✨ Buat Akun Cloud';
              return;
            }
            await triggerFullCloudSync();
            showToast('🎉 Akun Cloud aktif & data disinkronkan!');
            close();
            if (onSynced) await onSynced();
          } else {
            await cloudSignIn(email, pass);
            await triggerFullCloudSync();
            showToast('☁️ Berhasil masuk & sinkronisasi selesai!');
            close();
            if (onSynced) await onSynced();
          }
        } catch (err) {
          errEl.style.color = '#d64560';
          errEl.textContent = err?.message || 'Gagal autentikasi, coba cek email/password lagi.';
          submitBtn.disabled = false;
          submitBtn.textContent = mode === 'login' ? '☁️ Masuk & Sinkronkan' : '✨ Buat Akun Cloud';
        }
      };
    };

    render();
  });
}
