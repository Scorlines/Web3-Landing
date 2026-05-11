// src/App.jsx — Root component Nexus3 React
import { useState, useEffect, useCallback } from 'react';
import AmbientBackground from './components/AmbientBackground';
import Navbar            from './components/Navbar';
import Hero              from './components/Hero';
import StatsStrip        from './components/StatsStrip';
import Features          from './components/Features';
import LoginModal        from './components/LoginModal';
import Toast             from './components/Toast';
import { apiFetch, setToken, clearToken } from './api';
import styles from './App.module.css';

export default function App() {
  const [user,       setUser]       = useState(null);
  const [modalOpen,  setModalOpen]  = useState(false);
  const [toast,      setToast]      = useState(null); // { message, type }

  const notify = useCallback((message, type = 'info') => {
    setToast({ message, type });
  }, []);

  // Restore session dari localStorage
  useEffect(() => {
    const saved = localStorage.getItem('nexus3_token');
    if (!saved) return;
    setToken(saved);
    apiFetch('/auth/me')
      .then(res => res.json())
      .then(data => {
        if (data.user) setUser(data.user);
        else { clearToken(); localStorage.removeItem('nexus3_token'); }
      })
      .catch(() => { clearToken(); localStorage.removeItem('nexus3_token'); });
  }, []);

  const handleLogin = (userData) => {
    setUser(userData);
    setModalOpen(false);
  };

  const handleLogout = () => {
    if (!confirm('Yakin ingin logout?')) return;
    setUser(null);
    clearToken();
    localStorage.removeItem('nexus3_token');
    notify('👋 Anda telah logout', 'info');
  };

  return (
    <>
      <AmbientBackground />
      <Navbar
        user={user}
        onOpenLogin={() => setModalOpen(true)}
        onLogout={handleLogout}
      />
      <main>
        <Hero
          onOpenLogin={() => setModalOpen(true)}
          walletAddress={user?.wallet_address}
        />
        <StatsStrip />
        <Features />
      </main>
      <footer className={styles.footer}>
        <div className={styles.footerContent}>
          <div className={styles.footerLogo}>Nexus<span>3</span></div>
          <p>© 2026 Nexus3 Foundation. All rights reserved.</p>
        </div>
      </footer>

      <LoginModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onLogin={handleLogin}
        onNotify={notify}
      />

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onRemove={() => setToast(null)}
        />
      )}
    </>
  );
}
