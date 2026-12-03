import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

afterEach(() => {
  cleanup();
  if (typeof window === 'undefined') return;
  window.localStorage.clear();
  const root = document.documentElement;
  delete root.dataset.fontScale;
  delete root.dataset.contrast;
  delete root.dataset.reading;
});
