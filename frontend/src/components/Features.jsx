// src/components/Features.jsx
import { useEffect, useRef } from 'react';
import styles from './Features.module.css';

const features = [
  { icon: '⚡', title: 'Lightning Fast',       desc: 'Process thousands of transactions per second with sub-second finality and near-zero fees.' },
  { icon: '🛡️', title: 'Bank-Grade Security',  desc: 'Secured by advanced cryptographic primitives and battle-tested smart contracts.' },
  { icon: '🌐', title: 'True Interoperability', desc: 'Seamlessly move assets and data across multiple blockchain networks effortlessly.' },
  { icon: '🔑', title: 'Self-Custody Login',    desc: 'Login with your wallet — you own your identity. No passwords, no middlemen.' },
  { icon: '🤝', title: 'Google Integration',    desc: 'Prefer Web2? Sign in with your Google account and bridge to the decentralized world.' },
  { icon: '📊', title: 'On-Chain Analytics',    desc: 'Real-time dashboards and insights powered by transparent blockchain data.' },
];

export default function Features() {
  const cardRefs = useRef([]);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.style.opacity = '1';
          entry.target.style.transform = 'translateY(0)';
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

    cardRefs.current.forEach(el => { if (el) observer.observe(el); });
    return () => observer.disconnect();
  }, []);

  return (
    <section id="features" className={styles.features}>
      <h2 className={styles.sectionTitle}>
        Why Build on <span className="gradient-text">Nexus3</span>?
      </h2>
      <div className={styles.grid}>
        {features.map((f, i) => (
          <div
            key={f.title}
            className={styles.card}
            ref={el => cardRefs.current[i] = el}
            style={{ opacity: 0, transform: 'translateY(30px)', transition: `opacity 0.6s ease ${i * 0.08}s, transform 0.6s ease ${i * 0.08}s` }}
          >
            <div className={styles.icon}>{f.icon}</div>
            <h3>{f.title}</h3>
            <p>{f.desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
