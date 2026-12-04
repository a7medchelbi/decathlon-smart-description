import { useEffect, useId } from 'react';
import {
  FONT_SCALES,
  setPreferences,
  usePreferences,
  type FontScale,
} from '../../hooks/usePreferences.ts';
import styles from './DisplayToolbar.module.css';

const SCALE_LABELS: Readonly<Record<FontScale, { text: string; name: string }>> = {
  normal: { text: 'A', name: 'Texte normal' },
  grand: { text: 'A+', name: 'Texte grand' },
  'tres-grand': { text: 'A++', name: 'Texte très grand' },
};

/** Reading and display preferences, applied to the whole page and remembered. */
export function DisplayToolbar() {
  const preferences = usePreferences();
  const name = useId();

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.fontScale = preferences.fontScale;
    root.dataset.contrast = preferences.highContrast ? 'high' : 'normal';
    root.dataset.reading = preferences.simpleReading ? 'simple' : 'full';
  }, [preferences]);

  return (
    <section className={styles.bar} aria-labelledby={`${name}-titre`}>
      <div className={`container ${styles.inner}`}>
        <span className={styles.title} id={`${name}-titre`}>
          Affichage et accessibilité
        </span>
        <fieldset className={styles.group}>
          <legend className="visually-hidden">Taille du texte</legend>
          {FONT_SCALES.map((scale) => (
            <label key={scale} className={styles.option} title={SCALE_LABELS[scale].name}>
              <input
                type="radio"
                name={name}
                checked={preferences.fontScale === scale}
                onChange={() => setPreferences({ fontScale: scale })}
              />
              <span aria-hidden="true">{SCALE_LABELS[scale].text}</span>
              <span className="visually-hidden">{SCALE_LABELS[scale].name}</span>
            </label>
          ))}
        </fieldset>
        <button
          type="button"
          className={styles.toggle}
          aria-pressed={preferences.highContrast}
          onClick={() => setPreferences({ highContrast: !preferences.highContrast })}
        >
          Contraste renforcé
        </button>
        <button
          type="button"
          className={styles.toggle}
          aria-pressed={preferences.effects}
          onClick={() => setPreferences({ effects: !preferences.effects })}
        >
          Effets 3D
        </button>
        <button
          type="button"
          className={styles.toggle}
          aria-pressed={preferences.simpleReading}
          onClick={() => setPreferences({ simpleReading: !preferences.simpleReading })}
        >
          Lecture simplifiée
        </button>
      </div>
    </section>
  );
}
