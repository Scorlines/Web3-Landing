// src/components/Toast.jsx
import { useEffect } from 'react';
import styles from './Toast.module.css';

export default function Toast({ message, type, onRemove }) {
  useEffect(() => {
    const t = setTimeout(onRemove, 4000);
    return () => clearTimeout(t);
  }, [onRemove]);

  return (
    <div className={`${styles.toast} ${styles[type]}`}>
      {message}
    </div>
  );
}
