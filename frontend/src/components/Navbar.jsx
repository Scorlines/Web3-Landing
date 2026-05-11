// src/components/Navbar.jsx
import { useEffect, useState } from 'react';
import styles from './Navbar.module.css';

export default function Navbar({ user, onOpenLogin, onLogout }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handler);
    return () => window.removeEventListener('scroll', handler);
  }, []);

  return (
    <nav className={`${styles.navbar} ${scrolled ? styles.scrolled : ''}`}>
      <div className={styles.container}>
        <a href="#" className={styles.logo}>Nexus<span>3</span></a>
        <ul className={styles.navLinks}>
          <li><a href="#ecosystem">Ecosystem</a></li>
          <li><a href="#features">Features</a></li>
          <li><a href="#tokenomics">Tokenomics</a></li>
        </ul>
        {user ? (
          <div className={styles.navUser}>
            <img
              src={user.avatar || `https://api.dicebear.com/8.x/identicon/svg?seed=${user.wallet_address || user.email}`}
              alt="avatar"
              className={styles.userAvatar}
            />
            <div className={styles.userInfo}>
              <span className={styles.userName}>
                {user.name || (user.wallet_address
                  ? `${user.wallet_address.slice(0, 6)}...${user.wallet_address.slice(-4)}`
                  : user.email || '—')}
              </span>
              <span className={styles.userBadge}>
                {{ web3: '⟠ Web3', google: '🔵 Google', both: '✦ Hybrid' }[user.login_type] || user.login_type}
              </span>
            </div>
            <button className={styles.btnLogout} onClick={onLogout} title="Logout">✕</button>
          </div>
        ) : (
          <div className={styles.navAuth}>
            <button className={styles.btnConnect} id="openLoginBtn" onClick={onOpenLogin}>
              <span>🔐</span> Sign In
            </button>
          </div>
        )}
      </div>
    </nav>
  );
}
