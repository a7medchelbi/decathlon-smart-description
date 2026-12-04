import { useEffect, useId, useRef, useState } from 'react';
import { describeSource } from '../../services/provenance.ts';
import type { Source } from '../../types/fact.ts';
import styles from './SourceBadge.module.css';

interface SourceBadgeProps {
  source: Source;
  /** What the value is, for screen readers: "Source du prix". */
  subject: string;
  /** Replaces the panel heading and lines, e.g. to list the facts a sentence cites. */
  heading?: string;
  lines?: readonly string[];
}

/** Compact provenance indicator: a small button revealing where a value comes from. */
export function SourceBadge({ source, subject, heading, lines }: SourceBadgeProps) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const rootRef = useRef<HTMLSpanElement>(null);
  const described = describeSource(source);
  const label = heading ?? described.label;
  const details = lines ?? described.details;
  const kindClass = source.kind === 'computed' ? styles.computed : styles.dataset;

  useEffect(() => {
    if (!open) return;
    const close = (event: Event) => {
      if (event instanceof KeyboardEvent && event.key !== 'Escape') return;
      if (event instanceof MouseEvent && rootRef.current?.contains(event.target as Node)) return;
      setOpen(false);
    };
    document.addEventListener('keydown', close);
    document.addEventListener('mousedown', close);
    return () => {
      document.removeEventListener('keydown', close);
      document.removeEventListener('mousedown', close);
    };
  }, [open]);

  return (
    <span className={styles.root} ref={rootRef}>
      <button
        type="button"
        className={`${styles.trigger} ${kindClass}`}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`${subject} : ${label}`}
        title={label}
        onClick={() => setOpen((value) => !value)}
      >
        <span aria-hidden="true">{source.kind === 'computed' ? 'ƒ' : 'i'}</span>
      </button>
      <span id={panelId} className={styles.panel} hidden={!open}>
        <strong className={styles.label}>{label}</strong>
        {details.map((line, index) => (
          <span key={`${index}-${line}`} className={styles.detail}>
            {line}
          </span>
        ))}
      </span>
    </span>
  );
}
