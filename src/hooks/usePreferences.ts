import { useSyncExternalStore } from 'react';
import { LEVELS, type Level } from '../services/ai/validate.ts';

export const FONT_SCALES = ['normal', 'grand', 'tres-grand'] as const;
export type FontScale = (typeof FONT_SCALES)[number];

export interface Preferences {
  /** Reader level chosen by the user; null means "use the product's suggestion". */
  readonly level: Level | null;
  readonly fontScale: FontScale;
  readonly highContrast: boolean;
  readonly simpleReading: boolean;
  /** 3D scene effects (parallax, particles, animated rings…). */
  readonly effects: boolean;
}

export const DEFAULT_PREFERENCES: Preferences = {
  level: null,
  fontScale: 'normal',
  highContrast: false,
  simpleReading: false,
  effects: true,
};

const KEY = 'fiche-cameleon:preferences';
const EVENT = 'preferences:change';

/** Reads stored preferences, ignoring anything malformed. */
export function parsePreferences(raw: string | null): Preferences {
  if (!raw) return DEFAULT_PREFERENCES;
  try {
    const data = JSON.parse(raw) as Record<string, unknown>;
    return {
      level: LEVELS.includes(data.level as Level) ? (data.level as Level) : null,
      fontScale: FONT_SCALES.includes(data.fontScale as FontScale)
        ? (data.fontScale as FontScale)
        : 'normal',
      highContrast: data.highContrast === true,
      simpleReading: data.simpleReading === true,
      effects: data.effects !== false,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

function read(): string | null {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

let cachedRaw: string | null | undefined;
let cachedValue = DEFAULT_PREFERENCES;

function getSnapshot(): Preferences {
  const raw = read();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedValue = parsePreferences(raw);
  }
  return cachedValue;
}

function subscribe(onChange: () => void) {
  window.addEventListener('storage', onChange);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(EVENT, onChange);
  };
}

export function setPreferences(patch: Partial<Preferences>) {
  const next = { ...getSnapshot(), ...patch };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage unavailable (private mode): keep the in-memory value for this visit.
    cachedRaw = JSON.stringify(next);
    cachedValue = next;
  }
  window.dispatchEvent(new Event(EVENT));
}

/** User preferences persisted in localStorage and shared across components. */
export function usePreferences(): Preferences {
  return useSyncExternalStore(subscribe, getSnapshot, () => DEFAULT_PREFERENCES);
}
