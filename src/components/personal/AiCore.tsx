import type { Level } from '../../services/ai/validate.ts';
import styles from './AiCore.module.css';

export type CoreState = 'idle' | 'thinking' | 'speaking';

const RINGS: Record<Level, number> = { debutant: 1, intermediaire: 2, expert: 3 };

/**
 * Decorative holographic core of the AI guide. One orbit per level of detail;
 * it pulses while a live rewrite is requested and while the text is read
 * aloud. aria-hidden: the state is announced by the controls themselves.
 */
export function AiCore({ level, state }: { level: Level; state: CoreState }) {
  return (
    <div className={styles.core} data-state={state} aria-hidden="true">
      {Array.from({ length: RINGS[level] }, (_, i) => (
        <span key={i} className={styles.orbit} style={{ ['--n' as string]: i }} />
      ))}
      <span className={styles.nucleus} />
      <span className={styles.wave} />
    </div>
  );
}
