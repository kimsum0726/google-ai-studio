import { useEffect, useRef } from 'react';
import { soundEngine } from '../audio/SoundEngine';

interface StarlightFieldProps {
  isPlaying: boolean;
}

interface Star {
  x: number;
  y: number;
  r: number;
  baseAlpha: number;
  speed: number;
  phase: number;
  tint: string;
}

export function StarlightField({ isPlaying }: StarlightFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isPlayingRef = useRef(isPlaying);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const tints = ['#F4EFE6', '#F4EFE6', '#D5E0F5', '#E8A856'];
    const stars: Star[] = Array.from({ length: 130 }, (_, idx) => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.6 + Math.random() * 1.45,
      baseAlpha: 0.18 + Math.random() * 0.55,
      speed: 0.5 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
      tint: tints[idx % tints.length],
    }));

    const fft = new Uint8Array(new ArrayBuffer(128));
    let rafId = 0;
    let start = performance.now();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const render = (now: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.width;
      const h = canvas.height;
      const elapsed = (now - start) / 1000;

      ctx.clearRect(0, 0, w, h);

      let audioBoost = 0;
      if (isPlayingRef.current && soundEngine.getFrequencyData(fft)) {
        let sum = 0;
        for (let i = 0; i < 16; i++) sum += fft[i];
        audioBoost = (sum / (16 * 255)) * 0.25;
      }

      for (const s of stars) {
        const twinkle = prefersReducedMotion
          ? 1
          : 0.65 + 0.35 * Math.sin(elapsed * s.speed + s.phase);
        const alpha = Math.min(0.92, s.baseAlpha * twinkle + audioBoost * 0.4);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = s.tint;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r * dpr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(render);
      }
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full opacity-85"
    />
  );
}
