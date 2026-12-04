import { useEffect, useSyncExternalStore } from 'react';

const REDUCED = '(prefers-reduced-motion: reduce)';
const FINE_POINTER = '(hover: hover) and (pointer: fine)';

function subscribeMedia(query: string) {
  return (onChange: () => void) => {
    if (typeof window === 'undefined' || !window.matchMedia) return () => undefined;
    const list = window.matchMedia(query);
    list.addEventListener('change', onChange);
    return () => list.removeEventListener('change', onChange);
  };
}

const matches = (query: string) => () =>
  typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia(query).matches;

/** Live result of a media query (false on the server and in old browsers). */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(subscribeMedia(query), matches(query), () => false);
}

/** True when animated 3D effects should run: user preference and OS setting. */
export function useEffectsEnabled(preference: boolean): boolean {
  const reduced = useMediaQuery(REDUCED);
  return preference && !reduced;
}

/**
 * Drives the 3D scene through CSS custom properties on <html>:
 * --mx / --my (pointer, -1…1, smoothed), --scroll (0…1) and --scroll-px.
 * Also tilts any [data-tilt] element towards the pointer. Fine pointers only:
 * touch devices get the static (or CSS-animated) composition instead.
 */
export function useSceneMotion(enabled: boolean) {
  const finePointer = useMediaQuery(FINE_POINTER);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.effects = enabled ? 'on' : 'off';
    if (!enabled) {
      for (const name of ['--mx', '--my', '--scroll', '--scroll-px'])
        root.style.removeProperty(name);
      return;
    }

    let frame = 0;
    const target = { x: 0, y: 0 };
    const current = { x: 0, y: 0 };

    const step = () => {
      current.x += (target.x - current.x) * 0.08;
      current.y += (target.y - current.y) * 0.08;
      root.style.setProperty('--mx', current.x.toFixed(4));
      root.style.setProperty('--my', current.y.toFixed(4));
      const settled =
        Math.abs(target.x - current.x) < 0.001 && Math.abs(target.y - current.y) < 0.001;
      frame = settled ? 0 : requestAnimationFrame(step);
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(step);
    };

    let tilted: HTMLElement | null = null;
    const resetTilt = () => {
      if (!tilted) return;
      tilted.style.removeProperty('--tilt-x');
      tilted.style.removeProperty('--tilt-y');
      tilted.removeAttribute('data-tilting');
      tilted = null;
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      target.x = (event.clientX / window.innerWidth) * 2 - 1;
      target.y = (event.clientY / window.innerHeight) * 2 - 1;
      wake();

      const card =
        event.target instanceof Element ? event.target.closest<HTMLElement>('[data-tilt]') : null;
      if (card !== tilted) resetTilt();
      if (!card) return;
      const box = card.getBoundingClientRect();
      const px = (event.clientX - box.left) / box.width;
      const py = (event.clientY - box.top) / box.height;
      card.style.setProperty('--tilt-x', `${((0.5 - py) * 7).toFixed(2)}deg`);
      card.style.setProperty('--tilt-y', `${((px - 0.5) * 9).toFixed(2)}deg`);
      card.style.setProperty('--glare-x', `${(px * 100).toFixed(1)}%`);
      card.style.setProperty('--glare-y', `${(py * 100).toFixed(1)}%`);
      card.dataset.tilting = '';
      tilted = card;
    };

    let scrollFrame = 0;
    const onScroll = () => {
      if (scrollFrame) return;
      scrollFrame = requestAnimationFrame(() => {
        scrollFrame = 0;
        const max = Math.max(1, root.scrollHeight - window.innerHeight);
        root.style.setProperty('--scroll', (window.scrollY / max).toFixed(4));
        root.style.setProperty('--scroll-px', window.scrollY.toFixed(0));
      });
    };

    onScroll();
    if (finePointer) window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerleave', resetTilt);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerleave', resetTilt);
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
      cancelAnimationFrame(scrollFrame);
      resetTilt();
    };
  }, [enabled, finePointer]);
}
