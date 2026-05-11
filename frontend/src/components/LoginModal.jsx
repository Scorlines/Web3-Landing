// src/components/LoginModal.jsx
import { useState, useEffect } from 'react';
import { apiFetch, setToken } from '../api';
import { GOOGLE_CLIENT_ID } from '../config';
import styles from './LoginModal.module.css';

// ── Outer shell: handles overlay, ESC key, body scroll lock ──
export default function LoginModal({ isOpen, onClose, onLogin, onNotify }) {
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose]);

  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className={styles.overlay}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <ModalInner onClose={onClose} onLogin={onLogin} onNotify={onNotify} />
    </div>
  );
}

// ── Inner modal with auth logic ──────────────────────────────
function ModalInner({ onClose, onLogin, onNotify }) {
  const [view,        setView]        = useState('options'); // 'options' | 'loading' | 'success'
  const [statusText,  setStatusText]  = useState('Menghubungkan...');
  const [successData, setSuccessData] = useState({ title: '', desc: '' });

  const showLoading = (text) => { setStatusText(text); setView('loading'); };
  const showSuccess = (title, desc) => {
    setSuccessData({ title, desc });
    setView('success');
    setTimeout(onClose, 2200);
  };

  // ── Web3 / MetaMask Login ─────────────────────────
  async function handleWeb3Login() {
    if (!window.ethereum) {
      onNotify('⚠️ MetaMask tidak terdeteksi. Silakan install MetaMask!', 'error');
      window.open('https://metamask.io/download/', '_blank');
      return;
    }
    try {
      showLoading('Meminta akses ke wallet Anda...');
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
      const address  = accounts[0];
      if (!address) throw new Error('Tidak ada akun yang dipilih');

      showLoading(`Mendapatkan nonce untuk ${address.slice(0, 6)}...${address.slice(-4)}`);
      const nonceRes  = await apiFetch(`/auth/nonce/${address}`);
      const nonceData = await nonceRes.json();
      if (!nonceRes.ok) throw new Error(nonceData.error || 'Gagal mendapatkan nonce');

      showLoading('Silakan tandatangani pesan di MetaMask...');
      const signature = await window.ethereum.request({
        method: 'personal_sign',
        params: [nonceData.message, address],
      });

      showLoading('Memverifikasi tanda tangan...');
      const loginRes  = await apiFetch('/auth/wallet', {
        method: 'POST',
        body: JSON.stringify({ address, signature, message: nonceData.message }),
      });
      const loginData = await loginRes.json();
      if (!loginRes.ok) throw new Error(loginData.error || 'Verifikasi gagal');

      setToken(loginData.token);
      localStorage.setItem('nexus3_token', loginData.token);
      onLogin(loginData.user);
      showSuccess('🎉 Wallet Terhubung!', `${address.slice(0, 6)}...${address.slice(-4)} berhasil login`);

    } catch (err) {
      const msg = err.code === 4001
        ? 'Anda menolak permintaan di MetaMask'
        : err.message || 'Terjadi kesalahan';
      setView('options');
      onNotify(`❌ ${msg}`, 'error');
    }
  }

  // ── Google Login ──────────────────────────────────
  function handleGoogleLogin() {
    showLoading('Membuka Google Sign-In...');
    if (typeof google === 'undefined' || !google.accounts) {
      setView('options');
      onNotify('⚠️ Google Sign-In library belum dimuat. Cek koneksi internet.', 'error');
      return;
    }
    google.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      callback:  handleGoogleCredential,
      ux_mode:   'popup',
    });
    google.accounts.id.prompt((notification) => {
      if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
        // Fallback: render button & trigger click
        const tempDiv = document.createElement('div');
        document.body.appendChild(tempDiv);
        google.accounts.id.renderButton(tempDiv, { theme: 'outline', size: 'large' });
        const btn = tempDiv.querySelector('div[role="button"]');
        if (btn) btn.click();
        setTimeout(() => document.body.removeChild(tempDiv), 1000);

        setView('options');
        onNotify('ℹ️ Jika popup tidak muncul, pastikan localhost:5173 sudah didaftarkan di Google Cloud Console.', 'info');
      }
    });
  }

  async function handleGoogleCredential(response) {
    try {
      showLoading('Memverifikasi akun Google...');
      const res  = await apiFetch('/auth/google', {
        method: 'POST',
        body: JSON.stringify({ idToken: response.credential }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Verifikasi Google gagal');

      setToken(data.token);
      localStorage.setItem('nexus3_token', data.token);
      onLogin(data.user);
      showSuccess('🎉 Login Berhasil!', `Selamat datang, ${data.user.name || data.user.email}!`);
    } catch (err) {
      setView('options');
      onNotify(`❌ ${err.message}`, 'error');
    }
  }

  return (
    <div className={styles.box}>
      <button className={styles.closeBtn} onClick={onClose} aria-label="Tutup">✕</button>

      <div className={styles.header}>
        <span className={styles.logo}>⟠</span>
        <h2>Welcome to Nexus<span>3</span></h2>
        <p>Pilih metode login untuk melanjutkan</p>
      </div>

      {view === 'options' && (
        <div className={styles.options}>
          {/* MetaMask / Web3 */}
          <button
            className={`${styles.optionBtn} ${styles.walletBtn}`}
            id="connectWalletBtn"
            onClick={handleWeb3Login}
          >
            <div className={styles.optionIcon}>
              <img
                src="https://upload.wikimedia.org/wikipedia/commons/3/36/MetaMask_Fox.svg"
                alt="MetaMask" width="32" height="32"
                onError={e => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'block'; }}
              />
              <span style={{ display: 'none', fontSize: '2rem' }}>🦊</span>
            </div>
            <div className={styles.optionText}>
              <strong>MetaMask / Web3</strong>
              <small>Connect with your crypto wallet</small>
            </div>
            <span className={styles.arrow}>→</span>
          </button>

          <div className={styles.divider}><span>atau</span></div>

          {/* Google */}
          <button
            className={`${styles.optionBtn} ${styles.googleBtn}`}
            id="googleLoginBtn"
            onClick={handleGoogleLogin}
          >
            <div className={styles.optionIcon}>
              <svg width="24" height="24" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
            </div>
            <div className={styles.optionText}>
              <strong>Google Account</strong>
              <small>Sign in with your Google account</small>
            </div>
            <span className={styles.arrow}>→</span>
          </button>
        </div>
      )}

      {view === 'loading' && (
        <div className={styles.status}>
          <div className={styles.spinner} />
          <p>{statusText}</p>
        </div>
      )}

      {view === 'success' && (
        <div className={styles.success}>
          <div className={styles.successIcon}>✓</div>
          <h3>{successData.title}</h3>
          <p>{successData.desc}</p>
        </div>
      )}

      <p className={styles.footerNote}>
        Dengan login, Anda menyetujui <a href="#">Terms of Service</a> dan <a href="#">Privacy Policy</a> kami.
      </p>
    </div>
  );
}
