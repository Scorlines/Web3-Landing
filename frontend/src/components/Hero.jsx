// src/components/Hero.jsx
import { useEffect, useRef } from 'react';
import styles from './Hero.module.css';

export default function Hero({ onOpenLogin, walletAddress }) {
  const cardRef = useRef(null);

  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    let ticking = false;
    const onMove = (e) => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const xAxis = (window.innerWidth  / 2 - e.clientX) / 30;
        const yAxis = (window.innerHeight / 2 - e.clientY) / 30;
        card.style.transform = `rotateY(${-15 + xAxis}deg) rotateX(${10 + yAxis}deg)`;
        ticking = false;
      });
    };
    const onLeave = () => { card.style.transform = 'rotateY(-15deg) rotateX(10deg)'; };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseleave', onLeave);
    return () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  const displayAddr = walletAddress
    ? `${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}`
    : '0x71C...976F';

  return (
    <section className={styles.hero}>
      <div className={styles.heroContent}>
        <div className={styles.badge}>🚀 The New Era of Blockchain</div>
        <h1 className={styles.heroTitle}>
          Empowering the <br />
          <span className="gradient-text">Decentralized</span> Future
        </h1>
        <p className={styles.heroSubtitle}>
          Experience true ownership, seamless scalability, and boundless innovation
          in a completely trustless ecosystem.
        </p>
        <div className={styles.heroActions}>
          <button className={`${styles.btn} ${styles.btnPrimary}`} id="heroEnterBtn" onClick={onOpenLogin}>
            Enter App
          </button>
          <button className={`${styles.btn} ${styles.btnSecondary}`}>Read Whitepaper</button>
        </div>
      </div>

      <div className={styles.heroVisual}>
        <div className={styles.cryptoCard} ref={cardRef} id="cryptoCard">
          <div className={styles.cardGlass}>
            <div className={styles.cardTop}>
              <span className={styles.ethIcon}>⟠</span>
              <span className={styles.network}>Ethereum</span>
              <span className={styles.liveDot} />
            </div>
            <div className={styles.cardBalance}>
              <h3>Portfolio Balance</h3>
              <h2>42.069 ETH</h2>
              <p className={styles.balanceUsd}>≈ $147,241.50</p>
            </div>
            <div className={styles.cardBottom}>
              <p className={styles.walletAddr} id="cardAddress">{displayAddr}</p>
              <div className={styles.cardActionsMini}>
                <span>Send</span>
                <span>Receive</span>
                <span>Swap</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
