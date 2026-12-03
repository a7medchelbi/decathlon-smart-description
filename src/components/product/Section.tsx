import { useId, type ReactNode } from 'react';
import styles from './Sections.module.css';

interface SectionProps {
  title: string;
  intro?: string;
  children: ReactNode;
}

/** Page section with a labelled landmark and consistent spacing. */
export function Section({ title, intro, children }: SectionProps) {
  const titleId = useId();
  return (
    <section className={styles.section} aria-labelledby={titleId}>
      <div className="container">
        <h2 id={titleId} className={styles.sectionTitle}>
          {title}
        </h2>
        {intro && <p className={styles.intro}>{intro}</p>}
        <div className={styles.sectionBody}>{children}</div>
      </div>
    </section>
  );
}
