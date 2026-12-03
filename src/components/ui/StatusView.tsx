import type { ReactNode } from 'react';
import styles from './StatusView.module.css';

interface StatusViewProps {
  tone: 'loading' | 'error' | 'info';
  title: string;
  children?: ReactNode;
}

/** Full-width state panel for loading / error / invalid product. */
export function StatusView({ tone, title, children }: StatusViewProps) {
  return (
    <section
      className={`container ${styles.root}`}
      role={tone === 'error' ? 'alert' : 'status'}
      aria-busy={tone === 'loading' || undefined}
    >
      {tone === 'loading' && <span className={styles.spinner} aria-hidden="true" />}
      <h1 className={styles.title}>{title}</h1>
      {children && <div className={styles.body}>{children}</div>}
    </section>
  );
}
