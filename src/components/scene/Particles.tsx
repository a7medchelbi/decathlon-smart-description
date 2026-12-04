import { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  z: number;
  speed: number;
  size: number;
  hue: 0 | 1;
}

/**
 * Light dust drifting up through the lab: a small 2D canvas (≈70 particles),
 * paused when the tab is hidden, device pixel ratio capped for battery.
 */
export function Particles({ count = 70 }: { count?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;

    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    let width = 0;
    let height = 0;
    const resize = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    resize();

    const particles: Particle[] = Array.from({ length: count }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      z: 0.2 + Math.random() * 0.8,
      speed: 0.00012 + Math.random() * 0.00035,
      size: 0.6 + Math.random() * 1.6,
      hue: i % 4 === 0 ? 1 : 0,
    }));
    const root = document.documentElement;
    // Read on the first frame: the theme is applied by a parent effect.
    let colours: string[] | null = null;

    let frame = 0;
    let last = performance.now();
    const draw = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      if (!colours) {
        const style = getComputedStyle(root);
        colours = [
          style.getPropertyValue('--glow-1').trim(),
          style.getPropertyValue('--glow-2').trim(),
        ];
      }
      const mx = Number(root.style.getPropertyValue('--mx')) || 0;
      const my = Number(root.style.getPropertyValue('--my')) || 0;
      context.clearRect(0, 0, width, height);
      for (const p of particles) {
        p.y -= p.speed * dt * p.z;
        if (p.y < -0.05) {
          p.y = 1.05;
          p.x = Math.random();
        }
        const x = p.x * width - mx * 30 * p.z;
        const y = p.y * height - my * 20 * p.z;
        const alpha = 0.15 + p.z * 0.5;
        context.beginPath();
        context.fillStyle = `rgb(${colours[p.hue] || '255 255 255'} / ${alpha.toFixed(2)})`;
        context.arc(x, y, p.size * p.z, 0, Math.PI * 2);
        context.fill();
      }
      frame = requestAnimationFrame(draw);
    };

    const start = () => {
      if (!frame && !document.hidden) {
        last = performance.now();
        frame = requestAnimationFrame(draw);
      }
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };
    const onVisibility = () => (document.hidden ? stop() : start());

    start();
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      stop();
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [count]);

  return <canvas ref={ref} className="scene__particles" />;
}
