import { useEffect, useRef } from 'react';

interface Ember {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
}

/**
 * Interactive warm orange campfire embers drifting upward and dispersing smoothly near cursor/touch.
 */
export function EmberCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    let width = 0;
    let height = 0;
    let rafId = 0;
    const colors = ['#E6A15C', '#FF9F45', '#FFD79A', '#FF7E36'];

    const spawnEmber = (initial = false): Ember => ({
      x: width * (0.28 + Math.random() * 0.56),
      y: initial ? height * (0.25 + Math.random() * 0.72) : height * (0.88 + Math.random() * 0.12),
      vx: (Math.random() - 0.5) * 0.45,
      vy: -(0.45 + Math.random() * 0.95),
      radius: 1.1 + Math.random() * 2.1,
      alpha: 0.4 + Math.random() * 0.5,
      life: initial ? Math.random() : 0,
      maxLife: 1,
      color: colors[Math.floor(Math.random() * colors.length)],
    });

    let embers: Ember[] = [];

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = parent.clientWidth;
      height = parent.clientHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (embers.length === 0) {
        embers = Array.from({ length: 42 }, () => spawnEmber(true));
      }
    };

    resize();
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointerRef.current = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        active: true,
      };
    };

    const onPointerLeave = () => {
      pointerRef.current.active = false;
    };

    const parentEl = canvas.parentElement;
    parentEl?.addEventListener('pointermove', onPointerMove);
    parentEl?.addEventListener('pointerleave', onPointerLeave);

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < embers.length; i++) {
        const em = embers[i];
        em.life += 0.0045;
        if (em.life >= em.maxLife || em.y < -20) {
          embers[i] = spawnEmber(false);
          continue;
        }

        // Gentle breeze drift
        em.vx += (Math.random() - 0.5) * 0.03;
        em.vx *= 0.985;

        // Interactive cursor/finger scatter breeze
        if (pointerRef.current.active) {
          const dx = em.x - pointerRef.current.x;
          const dy = em.y - pointerRef.current.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 110 && dist > 1) {
            const push = ((110 - dist) / 110) * 0.55;
            em.vx += (dx / dist) * push;
            em.vy += (dy / dist) * push * 0.4;
          }
        }

        em.x += em.vx;
        em.y += em.vy;
        em.vy = Math.max(-1.8, Math.min(-0.35, em.vy - 0.004));

        const fade = Math.sin(em.life * Math.PI);
        const a = em.alpha * fade;

        const grad = ctx.createRadialGradient(em.x, em.y, 0, em.x, em.y, em.radius * 3.4);
        grad.addColorStop(0, em.color);
        grad.addColorStop(1, 'rgba(230, 161, 92, 0)');
        ctx.globalAlpha = a * 0.7;
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(em.x, em.y, em.radius * 3.4, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = a;
        ctx.fillStyle = '#FFF2DA';
        ctx.beginPath();
        ctx.arc(em.x, em.y, em.radius * 0.75, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      parentEl?.removeEventListener('pointermove', onPointerMove);
      parentEl?.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[5] h-full w-full"
    />
  );
}
