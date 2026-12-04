import { useEffect, useState } from 'react';
import type { ProductId } from '../../types/product.ts';

/**
 * Brief "jump" between lab environments when the product changes: light rings
 * rush towards the viewer, then fade. Purely decorative, never blocks input.
 */
export function WarpTransition({
  productId,
  enabled,
}: {
  productId: ProductId | null;
  enabled: boolean;
}) {
  const [run, setRun] = useState<{ id: ProductId | null; n: number }>({ id: productId, n: 0 });

  if (run.id !== productId) setRun({ id: productId, n: run.n + 1 });

  const [done, setDone] = useState(-1);
  useEffect(() => {
    if (!enabled) return;
    const timer = window.setTimeout(() => setDone(run.n), 1100);
    return () => window.clearTimeout(timer);
  }, [run.n, enabled]);

  if (!enabled || done === run.n) return null;
  return (
    <div key={run.n} className={`warp warp--${productId ?? 'none'}`} aria-hidden="true">
      {Array.from({ length: 6 }, (_, i) => (
        <span key={i} style={{ ['--i' as string]: i }} />
      ))}
    </div>
  );
}
