import { useEffect, useRef, useState } from 'react';

/**
 * Scroll reveal: returns a ref and 'hidden' | 'shown'. Content starts visible
 * and is only hidden once an IntersectionObserver confirms it is below the
 * fold, so nothing stays invisible without IO, JS or effects.
 */
export function useReveal<T extends Element>() {
  const ref = useRef<T>(null);
  const [state, setState] = useState<'idle' | 'hidden' | 'shown'>('idle');

  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const rect = node.getBoundingClientRect();
    if (rect.top < window.innerHeight) return; // already on screen: never hide it
    setState('hidden');
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setState('shown');
          observer.disconnect();
        }
      },
      { rootMargin: '0px 0px -10% 0px', threshold: 0.05 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return [ref, state] as const;
}
