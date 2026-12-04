import { useId, useState } from 'react';
import { useSpeech } from '../../hooks/useSpeech.ts';
import { describeFor, type ResolvedDescription } from '../../services/ai/descriptions.ts';
import { requestLiveDescription } from '../../services/ai/live.ts';
import { LEVEL_LABELS, LEVELS, type Level } from '../../services/ai/validate.ts';
import type { Product } from '../../types/product.ts';
import { SourceBadge } from '../ui/SourceBadge.tsx';
import { AiCore } from './AiCore.tsx';
import styles from './Personal.module.css';

interface LevelDescriptionProps {
  product: Product;
  level: Level;
  suggested: Level;
  onLevelChange: (level: Level) => void;
  /** Hide the level picker and live AI (simplified reading). */
  compact?: boolean;
}

type LiveState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'done'; description: ResolvedDescription; model: string }
  | { status: 'failed'; message: string };

const CORE_CAPTION = {
  generated: 'Guide IA · texte vérifié',
  fallback: 'Guide · composé depuis les données',
  live: 'Guide IA en direct · vérifié',
} as const;

const ORIGIN_NOTE = {
  generated:
    'Texte rédigé par une IA (Claude) uniquement à partir des données de la fiche, puis vérifié automatiquement : chaque phrase cite ses sources et chaque chiffre est contrôlé.',
  fallback: 'Texte composé directement à partir des données de la fiche.',
  live: 'Texte reformulé en direct par une IA, puis vérifié automatiquement contre les données de la fiche.',
} as const;

/** The product description rewritten for the reader's level, with per-sentence citations. */
export function LevelDescription({
  product,
  level,
  suggested,
  onLevelChange,
  compact = false,
}: LevelDescriptionProps) {
  const name = useId();
  const speech = useSpeech();
  const [live, setLive] = useState<{ key: string; state: LiveState }>({
    key: '',
    state: { status: 'idle' },
  });
  const key = `${product.id}:${level}`;
  const liveState: LiveState = live.key === key ? live.state : { status: 'idle' };
  const description =
    liveState.status === 'done' ? liveState.description : describeFor(product, level);
  const text = description.sentences.map((s) => s.text).join(' ');

  const askLive = async () => {
    setLive({ key, state: { status: 'loading' } });
    const result = await requestLiveDescription(product, level);
    setLive({
      key,
      state:
        result.status === 'ok'
          ? { status: 'done', description: result.description, model: result.model }
          : { status: 'failed', message: result.message },
    });
  };

  const origin = liveState.status === 'done' ? 'live' : description.origin;
  const coreState =
    liveState.status === 'loading' ? 'thinking' : speech.speaking ? 'speaking' : 'idle';

  return (
    <div className={styles.panel}>
      {!compact && (
        <div className={styles.coreRow}>
          <AiCore level={level} state={coreState} />
          <div className={styles.coreText}>
            <p className={styles.coreCaption}>{CORE_CAPTION[origin]}</p>
            <p className={styles.coreLevel}>
              Niveau de détail : <strong>{LEVEL_LABELS[level]}</strong>
            </p>
          </div>
        </div>
      )}
      {!compact && (
        <fieldset className={styles.levels}>
          <legend className={styles.legend}>Votre niveau</legend>
          <div className={styles.segmented}>
            {LEVELS.map((option) => (
              <label key={option} className={styles.segment}>
                <input
                  type="radio"
                  name={name}
                  value={option}
                  checked={option === level}
                  onChange={() => onLevelChange(option)}
                />
                <span>
                  {LEVEL_LABELS[option]}
                  {option === suggested && <span className={styles.suggested}> · suggéré</span>}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <ul className={styles.sentences} aria-live="polite">
        {description.sentences.map((sentence, index) => (
          <li key={`${index}-${sentence.text}`}>
            {sentence.text}
            {sentence.facts[0] && (
              <SourceBadge
                source={sentence.facts[0].source}
                subject={`Sources de la phrase ${index + 1}`}
                heading={sentence.facts.length > 1 ? 'Faits cités' : 'Fait cité'}
                lines={sentence.facts.map((f) => `${f.label} : ${f.value}`)}
              />
            )}
          </li>
        ))}
      </ul>

      <p className={styles.origin}>
        {liveState.status === 'done'
          ? `${ORIGIN_NOTE.live} Modèle : ${liveState.model}.`
          : ORIGIN_NOTE[description.origin]}
      </p>

      <div className={styles.actions}>
        {speech.available && (
          <button
            type="button"
            className={styles.action}
            aria-pressed={speech.speaking}
            onClick={() => (speech.speaking ? speech.stop() : speech.speak(text))}
          >
            {speech.speaking ? '■ Arrêter la lecture' : '▶ Écouter'}
          </button>
        )}
        {!compact && (
          <button
            type="button"
            className={styles.actionGhost}
            disabled={liveState.status === 'loading'}
            onClick={() => void askLive()}
          >
            {liveState.status === 'loading' ? 'Reformulation…' : 'Reformuler en direct (IA)'}
          </button>
        )}
      </div>
      {liveState.status === 'failed' && (
        <p className={styles.status} role="status">
          {liveState.message} Le texte vérifié reste affiché.
        </p>
      )}
    </div>
  );
}
