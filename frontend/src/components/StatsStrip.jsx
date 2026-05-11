// src/components/StatsStrip.jsx
import { useEffect, useRef } from 'react';
import styles from './StatsStrip.module.css';

const stats = [
  { value: '$4.2B', label: 'Total Value Locked' },
  { value: '2.1M+', label: 'Active Wallets' },
  { value: '99.9%', label: 'Uptime' },
  { value: '0.001s', label: 'Avg Finality' },
];

export default function StatsStrip() {
  const itemRefs = useRef([]);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.style.opacity = '1';
          entry.target.style.transform = 'translateY(0)';
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });

    itemRefs.current.forEach(el => { if (el) observer.observe(el); });
    return () => observer.disconnect();
  }, []);

  return (
    <section className={styles.strip}>
      <div className={styles.container}>
        {stats.map((s, i) => (
          <>
            <div
              key={s.label}
              className={styles.statItem}
              ref={el => itemRefs.current[i] = el}
              style={{ opacity: 0, transform: 'translateY(30px)', transition: `opacity 0.6s ease ${i * 0.1}s, transform 0.6s ease ${i * 0.1}s` }}
            >
              <span className={styles.statValue}>{s.value}</span>
              <span className={styles.statLabel}>{s.label}</span>
            </div>
            {i < stats.length - 1 && <div key={`div-${i}`} className={styles.divider} />}
          </>
        ))}
      </div>
    </section>
  );
}
