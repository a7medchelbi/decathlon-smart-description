import { useId, type ReactNode } from 'react';
import { useReveal } from '../../hooks/useReveal.ts';
import styles from './Sections.module.css';

interface SectionProps {
  title: string;
  intro?: string;
  /** Position in the page, shown as a decorative "module" number. */
  index?: number;
  children: ReactNode;
}

/** Page section with a labelled landmark, consistent spacing and a scroll reveal. */
export function Section({ title, intro, index, children }: SectionProps) {
  const titleId = useId();
  const [ref, reveal] = useReveal<HTMLElement>();
  return (
    <section ref={ref} className={styles.section} aria-labelledby={titleId} data-reveal={reveal}>
      <div className="container">
        {index !== undefined && (
          <p className={styles.module} aria-hidden="true">
            <span>Module {String(index).padStart(2, '0')}</span>
          </p>
        )}
        <h2 id={titleId} className={styles.sectionTitle}>
          {title}
        </h2>
        {intro && <p className={styles.intro}>{intro}</p>}
        <div className={styles.sectionBody}>{children}</div>
      </div>
    </section>
  );
}
