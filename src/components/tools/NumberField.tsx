import { useId } from 'react';
import styles from './Tools.module.css';

interface NumberFieldProps {
  label: string;
  hint?: string;
  unit: string;
  value: string;
  onChange: (value: string) => void;
  min?: number;
  max?: number;
  step?: number;
}

/** Labelled numeric input with a unit suffix and an optional hint. */
export function NumberField({
  label,
  hint,
  unit,
  value,
  onChange,
  min,
  max,
  step,
}: NumberFieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      {hint && (
        <span id={hintId} className={styles.hint}>
          {hint}
        </span>
      )}
      <span className={styles.inputWrap}>
        <input
          id={id}
          className={styles.input}
          type="number"
          inputMode="decimal"
          value={value}
          min={min}
          max={max}
          step={step}
          aria-describedby={hint ? hintId : undefined}
          onChange={(event) => onChange(event.target.value)}
        />
        <span className={styles.unit} aria-hidden="true">
          {unit}
        </span>
      </span>
    </div>
  );
}

/** "175" → 175, "" → undefined, "17,5" → 17.5 */
export function parseInput(value: string): number | undefined {
  const normalized = value.trim().replace(',', '.');
  if (normalized === '') return undefined;
  const number = Number(normalized);
  return Number.isFinite(number) ? number : undefined;
}
