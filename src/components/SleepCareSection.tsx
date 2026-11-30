import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Moon, Pause, Play, RotateCcw, Waves, Wind } from 'lucide-react';
import { soundEngine } from '../audio/SoundEngine';
import { TimerMode, TimerState } from '../types/audio';
import { buildMoonShadowSvgPath, MoonPhaseInfo } from '../utils/moonPhase';
import { KoreanCopy } from './KoreanCopy';
import { LunarLiveBadge } from './LunarLiveBadge';
import { MoonPhaseGlyph } from './MoonPhaseGlyph';

interface SleepCareSectionProps {
  timer: TimerState;
  nightDimmer: boolean;
  isPlaying: boolean;
  moonPhase: MoonPhaseInfo;
  onSelectTimer: (mode: TimerMode, minutes: number) => void;
  onToggleTimerRun: () => void;
  onResetTimer: () => void;
  onToggleNightDimmer: () => void;
  onActivateSleepMode: () => void;
}

const SLEEP_DURATIONS = [15, 30, 45, 60];
const FOCUS_DURATIONS = [15, 25, 45, 60];

const CYCLE_TOTAL = 19.0; // 4.0s Inhale + 7.0s Hold + 8.0s Exhale
const RING_RADIUS = 96;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

type BreathPhase = 'idle' | 'inhale' | 'hold' | 'exhale';

interface BreathSample {
  phase: BreathPhase;
  label: string;
  hint: string;
  countdown: number;
  scale: number;
  glowOpacity: number;
  audioGain: number;
  phaseProgress: number; // 0..1 within current phase
  cycleSeconds: number;
}

interface FireflyParticle {
  angle: number;
  baseRadius: number;
  curRadius: number;
  orbitSpeed: number;
  size: number;
  twinklePhase: number;
  twinkleSpeed: number;
  hue: 'gold' | 'violet' | 'ivory';
  seedDriftX: number;
  seedDriftY: number;
}

interface BgStar {
  nx: number;
  ny: number;
  r: number;
  phase: number;
  speed: number;
}

function formatClock(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/**
 * Single real-time source of truth driven strictly by elapsedSeconds from performance.now().
 * Zero separate CSS animation lengths or setInterval timers that can drift out of sync.
 */
function computeBreathSample(elapsedSeconds: number): BreathSample {
  const cycleSeconds = ((elapsedSeconds % CYCLE_TOTAL) + CYCLE_TOTAL) % CYCLE_TOTAL;

  if (cycleSeconds < 4.0) {
    const p = cycleSeconds / 4.0;
    const ease = 0.5 - 0.5 * Math.cos(p * Math.PI);
    return {
      phase: 'inhale',
      label: '숨 들이마시기',
      hint: '코로 천천히 맑은 밤공기를 4초간 들이마십니다',
      countdown: Math.max(1, Math.min(4, Math.ceil(4.0 - cycleSeconds))),
      scale: 0.74 + ease * 0.42,
      glowOpacity: 0.36 + ease * 0.54,
      audioGain: 0.78 + ease * 0.34,
      phaseProgress: p,
      cycleSeconds,
    };
  }

  if (cycleSeconds < 11.0) {
    const holdElapsed = cycleSeconds - 4.0;
    const p = holdElapsed / 7.0;
    return {
      phase: 'hold',
      label: '잠시 멈추기',
      hint: '들숨의 온기가 몸 안에 고요히 머무는 7초입니다',
      countdown: Math.max(1, Math.min(7, Math.ceil(7.0 - holdElapsed))),
      scale: 1.16,
      glowOpacity: 0.9,
      audioGain: 1.12,
      phaseProgress: p,
      cycleSeconds,
    };
  }

  const exElapsed = cycleSeconds - 11.0;
  const p = exElapsed / 8.0;
  const ease = 0.5 - 0.5 * Math.cos(p * Math.PI);
  return {
    phase: 'exhale',
    label: '길게 내쉬기',
    hint: '하루의 긴장을 8초 동안 길고 부드럽게 내쉬세요',
    countdown: Math.max(1, Math.min(8, Math.ceil(8.0 - exElapsed))),
    scale: 1.16 - ease * 0.42,
    glowOpacity: 0.88 - ease * 0.52,
    audioGain: 1.12 - ease * 0.38,
    phaseProgress: p,
    cycleSeconds,
  };
}

function createFireflies(count: number): FireflyParticle[] {
  const list: FireflyParticle[] = [];
  for (let i = 0; i < count; i++) {
    const hueRoll = i % 7;
    list.push({
      angle: (i / count) * Math.PI * 2 + Math.random() * 0.4,
      baseRadius: 72 + Math.random() * 140,
      curRadius: 95 + Math.random() * 120,
      orbitSpeed: (0.14 + Math.random() * 0.24) * (i % 2 === 0 ? 1 : -0.7),
      size: 1.3 + Math.random() * 2.4,
      twinklePhase: Math.random() * Math.PI * 2,
      twinkleSpeed: 1.4 + Math.random() * 2.1,
      hue: hueRoll === 0 ? 'violet' : hueRoll <= 2 ? 'ivory' : 'gold',
      seedDriftX: (Math.random() - 0.5) * 0.35,
      seedDriftY: (Math.random() - 0.5) * 0.35,
    });
  }
  return list;
}

function createBgStars(count: number): BgStar[] {
  const stars: BgStar[] = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      nx: Math.random(),
      ny: Math.random() * 0.72,
      r: 0.55 + Math.random() * 1.25,
      phase: Math.random() * Math.PI * 2,
      speed: 0.7 + Math.random() * 1.8,
    });
  }
  return stars;
}

export function SleepCareSection({
  timer,
  nightDimmer,
  isPlaying,
  moonPhase,
  onSelectTimer,
  onToggleTimerRun,
  onResetTimer,
  onToggleNightDimmer,
  onActivateSleepMode,
}: SleepCareSectionProps) {
  const [breathingActive, setBreathingActive] = useState(false);
  const [syncAudioWave, setSyncAudioWave] = useState(true);
  const [breathText, setBreathText] = useState({
    label: '4-7-8 달빛 호흡',
    hint: '시작을 누르면 실시간 시계와 동기화된 4초·7초·8초 호흡을 안내합니다',
    countdown: 4,
  });

  const sanctuaryRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const moonStageRef = useRef<HTMLDivElement | null>(null);
  const orbRef = useRef<HTMLDivElement | null>(null);
  const haloRef = useRef<HTMLDivElement | null>(null);
  const ring1Ref = useRef<HTMLDivElement | null>(null);
  const ring2Ref = useRef<HTMLDivElement | null>(null);
  const ring3Ref = useRef<HTMLDivElement | null>(null);
  const arcRef = useRef<SVGCircleElement | null>(null);
  const cycleSecRef = useRef<HTMLSpanElement | null>(null);

  const breathingActiveRef = useRef(breathingActive);
  useEffect(() => {
    breathingActiveRef.current = breathingActive;
  }, [breathingActive]);

  // Initial static imperative reset when paused
  useLayoutEffect(() => {
    if (!breathingActive) {
      if (orbRef.current) orbRef.current.style.transform = 'scale(0.86)';
      if (haloRef.current) haloRef.current.style.opacity = '0.45';
      if (ring1Ref.current) {
        ring1Ref.current.style.transform = 'scale(0.88)';
        ring1Ref.current.style.opacity = '0.32';
      }
      if (ring2Ref.current) {
        ring2Ref.current.style.transform = 'scale(0.96)';
        ring2Ref.current.style.opacity = '0.22';
      }
      if (ring3Ref.current) {
        ring3Ref.current.style.transform = 'scale(1.04)';
        ring3Ref.current.style.opacity = '0.14';
      }
      if (arcRef.current) arcRef.current.style.strokeDashoffset = String(RING_CIRCUMFERENCE);
      if (cycleSecRef.current) cycleSecRef.current.textContent = '0.0s / 19.0s';
    }
  }, [breathingActive]);

  // Unified single-clock rAF loop for Aurora Sky, Fireflies, Lake Shimmer, Aura Rings, Moon Orb, and Audio
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = sanctuaryRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const fireflies = createFireflies(68);
    const bgStars = createBgStars(76);

    let width = container.clientWidth || 560;
    let height = container.clientHeight || 540;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = Math.max(container.clientWidth, 280);
      height = Math.max(container.clientHeight, 360);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const startTimeMs = performance.now();
    let prevNowMs = startTimeMs;
    let rafId = 0;
    let lastLabel = '';
    let lastCount = -1;

    if (!breathingActive) {
      soundEngine.setBreathEnvelope(1.0);
      setBreathText({
        label: '4-7-8 달빛 호흡',
        hint: '시작을 누르면 실시간 시계와 동기화된 4초·7초·8초 호흡을 안내합니다',
        countdown: 4,
      });
    }

    const renderFrame = (nowMs: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - prevNowMs) / 1000));
      prevNowMs = nowMs;
      const elapsedSec = Math.max(0, (nowMs - startTimeMs) / 1000);

      const isActive = breathingActiveRef.current;
      const sample: BreathSample = isActive
        ? computeBreathSample(elapsedSec)
        : {
            phase: 'idle',
            label: '4-7-8 달빛 호흡',
            hint: '시작을 누르면 실시간 시계와 동기화된 4초·7초·8초 호흡을 안내합니다',
            countdown: 4,
            scale: 0.86 + Math.sin(elapsedSec * 0.9) * 0.02,
            glowOpacity: 0.44 + Math.sin(elapsedSec * 0.9) * 0.06,
            audioGain: 1.0,
            phaseProgress: 0,
            cycleSeconds: 0,
          };

      // 1. Update DOM Orb, Layered Aura Rings, SVG Ring & Timer Readout
      if (isActive) {
        if (orbRef.current) {
          orbRef.current.style.transform = `scale(${sample.scale.toFixed(4)})`;
        }
        if (haloRef.current) {
          haloRef.current.style.opacity = sample.glowOpacity.toFixed(3);
        }

        // 3 staggered translucent moonlight aura rings blooming like petals
        const p1 = sample.scale;
        const p2 = 0.92 + (sample.scale - 0.74) * 1.15 + Math.sin(elapsedSec * 1.6) * 0.025;
        const p3 = 1.02 + (sample.scale - 0.74) * 1.42 + Math.cos(elapsedSec * 1.2) * 0.03;

        if (ring1Ref.current) {
          ring1Ref.current.style.transform = `scale(${p1.toFixed(4)})`;
          ring1Ref.current.style.opacity = (0.28 + sample.glowOpacity * 0.34).toFixed(3);
        }
        if (ring2Ref.current) {
          ring2Ref.current.style.transform = `scale(${p2.toFixed(4)})`;
          ring2Ref.current.style.opacity = (0.18 + sample.glowOpacity * 0.28).toFixed(3);
        }
        if (ring3Ref.current) {
          ring3Ref.current.style.transform = `scale(${p3.toFixed(4)})`;
          ring3Ref.current.style.opacity = (0.1 + sample.glowOpacity * 0.22).toFixed(3);
        }

        if (arcRef.current) {
          arcRef.current.style.strokeDashoffset = String(
            RING_CIRCUMFERENCE * (1 - sample.phaseProgress)
          );
        }
        if (cycleSecRef.current) {
          cycleSecRef.current.textContent = `${sample.cycleSeconds.toFixed(1)}s / 19.0s`;
        }

        if (syncAudioWave && isPlaying) {
          soundEngine.setBreathEnvelope(sample.audioGain);
        } else {
          soundEngine.setBreathEnvelope(1.0);
        }

        if (sample.label !== lastLabel || sample.countdown !== lastCount) {
          lastLabel = sample.label;
          lastCount = sample.countdown;
          setBreathText({
            label: sample.label,
            hint: sample.hint,
            countdown: sample.countdown,
          });
        }
      }

      // Compute exact Moon Orb center relative to sanctuary card
      let moonCx = width * 0.5;
      let moonCy = height * 0.45;
      if (moonStageRef.current) {
        const cRect = container.getBoundingClientRect();
        const mRect = moonStageRef.current.getBoundingClientRect();
        moonCx = mRect.left - cRect.left + mRect.width * 0.5;
        moonCy = mRect.top - cRect.top + mRect.height * 0.5;
      }

      // 2. Render Atmospheric Night Sky + Flowing Aurora Borealis + Fireflies + Lake Shimmer
      ctx.clearRect(0, 0, width, height);

      const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
      skyGrad.addColorStop(0, '#091024');
      skyGrad.addColorStop(0.45, '#121936');
      skyGrad.addColorStop(0.76, '#171C38');
      skyGrad.addColorStop(1, '#0A101E');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, height);

      // Breath-Synced Aurora Borealis Ribbons (Midnight Blue -> Twilight Violet -> Warm Amber)
      const auroraIntensity =
        sample.phase === 'inhale'
          ? 0.45 + sample.phaseProgress * 0.5
          : sample.phase === 'hold'
            ? 0.95
            : sample.phase === 'exhale'
              ? 0.95 - sample.phaseProgress * 0.45
              : 0.52;

      const drawAuroraRibbon = (
        baseY: number,
        amp: number,
        freq: number,
        speed: number,
        c1: string,
        c2: string
      ) => {
        ctx.save();
        const ribbonGrad = ctx.createLinearGradient(0, baseY - 120, width, baseY + 110);
        ribbonGrad.addColorStop(0, 'rgba(59, 130, 246, 0)');
        ribbonGrad.addColorStop(0.28, c1);
        ribbonGrad.addColorStop(0.68, c2);
        ribbonGrad.addColorStop(1, 'rgba(230, 161, 92, 0)');
        ctx.fillStyle = ribbonGrad;
        ctx.globalCompositeOperation = 'screen';

        ctx.beginPath();
        ctx.moveTo(0, baseY + 120);
        for (let x = 0; x <= width; x += 24) {
          const wave =
            Math.sin(x * freq + elapsedSec * speed) * amp +
            Math.cos(x * freq * 1.7 - elapsedSec * speed * 0.65) * (amp * 0.45);
          ctx.lineTo(x, baseY + wave);
        }
        ctx.lineTo(width, baseY + 140);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      };

      drawAuroraRibbon(
        height * 0.24,
        24,
        0.009,
        prefersReducedMotion ? 0 : 0.45,
        `rgba(56, 124, 246, ${(0.22 * auroraIntensity).toFixed(3)})`,
        `rgba(147, 94, 244, ${(0.2 * auroraIntensity).toFixed(3)})`
      );
      drawAuroraRibbon(
        height * 0.34,
        20,
        0.011,
        prefersReducedMotion ? 0 : -0.35,
        `rgba(45, 212, 191, ${(0.12 * auroraIntensity).toFixed(3)})`,
        `rgba(236, 168, 96, ${(0.18 * auroraIntensity).toFixed(3)})`
      );

      // Twinkling Distant Starfield
      for (let i = 0; i < bgStars.length; i++) {
        const s = bgStars[i];
        const tw = prefersReducedMotion
          ? 0.55
          : 0.32 + 0.68 * (0.5 + 0.5 * Math.sin(elapsedSec * s.speed + s.phase));
        ctx.fillStyle = `rgba(244, 238, 228, ${(tw * 0.72).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.nx * width, s.ny * height, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Breath-Synced Fireflies & Stardust Particles
      const maxSpan = Math.min(width, height) * 0.48;
      for (let i = 0; i < fireflies.length; i++) {
        const p = fireflies[i];
        if (!prefersReducedMotion) {
          p.angle += p.orbitSpeed * dt * (sample.phase === 'hold' ? 1.15 : 0.85);
        }

        let targetR = p.baseRadius;
        if (sample.phase === 'inhale') {
          // Gather inward smoothly toward the full moon orb
          const gatherEase = 0.5 - 0.5 * Math.cos(sample.phaseProgress * Math.PI);
          targetR = (p.baseRadius * 1.12) * (1 - gatherEase) + (68 + (i % 7) * 8) * gatherEase;
        } else if (sample.phase === 'hold') {
          // Orbit softly around the moon halo
          targetR = 72 + (i % 9) * 8 + Math.sin(elapsedSec * 1.5 + i) * 6;
        } else if (sample.phase === 'exhale') {
          // Float outward across the sky and down over the lake like dandelion seeds
          const releaseEase = 0.5 - 0.5 * Math.cos(sample.phaseProgress * Math.PI);
          const startR = 72 + (i % 9) * 8;
          const endR = Math.min(maxSpan * 1.08, p.baseRadius * 1.25);
          targetR = startR + (endR - startR) * releaseEase;
        } else {
          targetR = p.baseRadius + Math.sin(elapsedSec * 0.6 + i) * 8;
        }

        p.curRadius += (targetR - p.curRadius) * Math.min(1, dt * 4.5);

        const px =
          moonCx +
          Math.cos(p.angle) * p.curRadius +
          (sample.phase === 'exhale' ? p.seedDriftX * 42 * sample.phaseProgress : 0);
        const py =
          moonCy +
          Math.sin(p.angle) * p.curRadius * 0.88 +
          (sample.phase === 'exhale' ? p.seedDriftY * 36 * sample.phaseProgress : 0);

        const twinkle = prefersReducedMotion
          ? 0.7
          : 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(elapsedSec * p.twinkleSpeed + p.twinklePhase));
        const alpha =
          twinkle *
          (sample.phase === 'hold' ? 0.92 : sample.phase === 'inhale' ? 0.84 : 0.68);

        const rgb =
          p.hue === 'gold'
            ? '255, 206, 126'
            : p.hue === 'violet'
              ? '185, 160, 255'
              : '248, 240, 224';

        // Soft firefly outer halo
        ctx.fillStyle = `rgba(${rgb}, ${(alpha * 0.28).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, p.size * 2.7, 0, Math.PI * 2);
        ctx.fill();

        // Crisp bright firefly core
        ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // Serene Hold-Phase Expanding Starlight Wave
      if (sample.phase === 'hold' && !prefersReducedMotion) {
        const pulseWave = (elapsedSec * 0.55) % 1;
        const waveR = 76 + pulseWave * 115;
        ctx.strokeStyle = `rgba(255, 214, 148, ${((1 - pulseWave) * 0.28).toFixed(3)})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(moonCx, moonCy, waveR, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 3. Lake Horizon Reflection & Live Moonlight Ripples (달빛 윤슬)
      const lakeTop = height * 0.77;
      const lakeGrad = ctx.createLinearGradient(0, lakeTop, 0, height);
      lakeGrad.addColorStop(0, 'rgba(13, 21, 44, 0.72)');
      lakeGrad.addColorStop(0.45, 'rgba(10, 16, 33, 0.92)');
      lakeGrad.addColorStop(1, 'rgba(7, 11, 22, 0.98)');
      ctx.fillStyle = lakeGrad;
      ctx.fillRect(0, lakeTop, width, height - lakeTop);

      // Moon shimmer column on the lake synced to breathing scale & glow
      const shimmerStrength = 0.45 + sample.glowOpacity * 0.55;
      const reflectionSpread = 28 + (sample.scale - 0.74) * 58;
      for (let row = 0; row < 14; row++) {
        const t = row / 13;
        const ry = lakeTop + 8 + t * (height - lakeTop - 16);
        const waveOffset = prefersReducedMotion
          ? 0
          : Math.sin(elapsedSec * (1.8 + sample.glowOpacity) + row * 0.9) * (6 + t * 10);
        const barW = Math.max(14, reflectionSpread * (1 - t * 0.45) + Math.sin(row * 2.1 + elapsedSec * 2.2) * 10);
        const barAlpha = (1 - t * 0.65) * 0.34 * shimmerStrength;

        ctx.fillStyle = `rgba(255, 212, 142, ${barAlpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.roundRect(moonCx - barW * 0.5 + waveOffset, ry, barW, 2.2, 2);
        ctx.fill();
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      soundEngine.setBreathEnvelope(1.0);
    };
  }, [breathingActive, syncAudioWave, isPlaying]);

  const activeMinutes = Math.round(timer.durationSeconds / 60);
  const durationOptions = timer.mode === 'sleep' ? SLEEP_DURATIONS : FOCUS_DURATIONS;
  const moonShadowPath = buildMoonShadowSvgPath(moonPhase.ageFrac, 50);
  const isMoonCenterShadowed = moonPhase.illuminationPct < 52;

  return (
    <section id="sleep-care" className="scroll-mt-16 md:scroll-mt-28 py-10 sm:py-16 lg:py-24">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 space-y-5 sm:space-y-10">
        <div className="space-y-1.5 sm:space-y-2 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 text-xs font-medium text-[#E6A15C]">
            <span>05. 수면 호흡 케어</span>
            <span aria-hidden="true" className="text-[#A8A199]">
              ·
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#F6D593]">
              <MoonPhaseGlyph ageFrac={moonPhase.ageFrac} size={15} />
              <span>
                오늘 밤의 달 · {moonPhase.phaseKo} (밝기 {moonPhase.illuminationPct}%)
              </span>
            </span>
            <LunarLiveBadge moonPhase={moonPhase} popoverAlign="left" />
          </div>
          <h2 className="font-display text-xl sm:text-3xl lg:text-4xl font-semibold tracking-tight text-[#F3ECE1] text-balance">
            오로라 밤하늘 아래서 숨을 고르고 깊은 잠에 드는 시간
          </h2>
          <p className="text-xs sm:text-base text-[#A8A199] leading-relaxed text-balance">
            <span className="sm:hidden">실시간 4-7-8 호흡 가이드와 10초 자동 페이드아웃 타이머를 제공합니다.</span>
            <span className="hidden sm:inline">
              실시간 마스터 클록과 동기화된{' '}
              <span className="whitespace-nowrap">4-7-8 달빛 호흡</span>에 맞춰 별빛과 반딧불이가 숨 쉬듯 오갑니다.
              <br className="desktop-br" />
              {' '}잠든 뒤에는 10초{' '}
              <span className="whitespace-nowrap">자동 페이드아웃</span>{' '}
              <span className="whitespace-nowrap">수면 타이머</span>로 포근한 밤을 마무리합니다.
            </span>
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-12">
          {/* Left: Luminous Aurora Night-Sky & Moonlit Lake 4-7-8 Breathing Sanctuary */}
          <div
            ref={sanctuaryRef}
            className="relative overflow-hidden rounded-2xl border border-[rgba(243,236,225,0.16)] bg-[#091024] p-4 sm:p-8 flex flex-col items-center justify-between text-center gap-4 sm:gap-6 lg:col-span-6 shadow-2xl min-h-[410px] sm:min-h-[540px]"
          >
            {/* Real-Time Aurora, Twinkling Stars, Breath-Synced Fireflies & Lake Shimmer Canvas */}
            <canvas
              ref={canvasRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full"
            />

            {/* Distant Mountain Ridges & Conifer Forest Silhouette Framing the Moonlit Lake */}
            <svg
              aria-hidden="true"
              viewBox="0 0 800 180"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-x-0 bottom-[21%] h-24 w-full opacity-90"
            >
              {/* Distant Twilight Ridge */}
              <path
                d="M0,155 Q120,108 240,136 T490,118 T720,132 L800,122 L800,180 L0,180 Z"
                fill="#0D142A"
              />
              {/* Left Conifer Pine Grove Silhouette */}
              <path
                d="M0,180 L0,138 L16,105 L28,136 L44,86 L58,130 L74,94 L90,138 L108,108 L124,145 L146,122 L164,154 L205,165 L240,174 L240,180 Z"
                fill="#070C1A"
              />
              {/* Right Conifer Pine Grove Silhouette */}
              <path
                d="M565,180 L588,166 L622,148 L644,114 L662,146 L680,98 L698,138 L718,88 L738,134 L756,102 L774,136 L788,112 L800,135 L800,180 Z"
                fill="#070C1A"
              />
            </svg>

            {/* Bottom Legibility Gradient Scrim over Lake Surface */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#070B16]/90 via-[#070B16]/45 to-transparent"
            />

            {/* Header Copy */}
            <div className="relative z-10 space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F5D39E]">
                <Wind className="h-3.5 w-3.5" aria-hidden="true" />
                <span>4-7-8 달빛 오로라 호흡 가이드 · {moonPhase.phaseKo}</span>
              </div>
              <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#F8F3EB]">
                {breathText.label}
              </h3>
              <p className="text-xs sm:text-sm text-[#CBD2E6] max-w-md mx-auto text-balance">
                <KoreanCopy text={breathingActive ? breathText.hint : moonPhase.message} />
              </p>
            </div>

            {/* Central Full Moon Orb + 3-Layer Staggered Moonlight Aura Rings + SVG Phase Progress */}
            <div
              ref={moonStageRef}
              className="relative z-10 flex h-52 w-52 sm:h-64 sm:w-64 items-center justify-center"
            >
              {/* Soft Ambient Moon Corona */}
              <div
                ref={haloRef}
                aria-hidden="true"
                className="pointer-events-none absolute -inset-4 rounded-full"
                style={{
                  background:
                    'radial-gradient(circle, rgba(255, 212, 138, 0.36) 0%, rgba(167, 139, 250, 0.14) 44%, transparent 72%)',
                }}
              />

              {/* 3 Staggered Translucent Moonlight Aura Rings */}
              <div
                ref={ring3Ref}
                aria-hidden="true"
                className="pointer-events-none absolute h-52 w-52 rounded-full border border-[#A78BFA]/35 will-change-transform"
              />
              <div
                ref={ring2Ref}
                aria-hidden="true"
                className="pointer-events-none absolute h-44 w-44 rounded-full border border-[#F5D39E]/45 will-change-transform"
              />
              <div
                ref={ring1Ref}
                aria-hidden="true"
                className="pointer-events-none absolute h-36 w-36 rounded-full border border-[#FFF3D6]/55 bg-[#FFD89A]/8 will-change-transform"
              />

              {/* Single-Clock SVG Phase Progress Ring */}
              <svg
                className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
                viewBox="0 0 220 220"
                aria-hidden="true"
              >
                <circle
                  cx="110"
                  cy="110"
                  r={RING_RADIUS}
                  fill="none"
                  stroke="rgba(243, 236, 225, 0.14)"
                  strokeWidth="2"
                />
                <circle
                  ref={arcRef}
                  cx="110"
                  cy="110"
                  r={RING_RADIUS}
                  fill="none"
                  stroke="#F7C77E"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeDasharray={RING_CIRCUMFERENCE}
                  strokeDashoffset={RING_CIRCUMFERENCE}
                />
              </svg>

              {/* Luminous True-Phase Moon Orb (transform driven solely via orbRef in rAF) */}
              <div
                ref={orbRef}
                className="relative flex h-36 w-36 items-center justify-center rounded-full border border-[#FFF5DF]/70 shadow-[0_0_52px_-4px_rgba(255,214,142,0.7)] will-change-transform overflow-hidden"
                style={{
                  background:
                    'radial-gradient(circle at 34% 30%, #FFFDF8 0%, #FCE5BD 50%, #E7B371 86%, #C48244 100%)',
                }}
              >
                {/* Subtle Lunar Mare Texture */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-2 -right-3 h-14 w-14 rounded-full bg-[#B97B40]/14 blur-[2px]"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-3 left-2 h-10 w-12 rounded-full bg-[#9D6430]/14 blur-[2px]"
                />

                {/* Astronomical Moon Shadow Terminator Overlay */}
                {moonShadowPath && (
                  <svg
                    viewBox="0 0 100 100"
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 h-full w-full"
                  >
                    <path d={moonShadowPath} fill="rgba(9, 14, 30, 0.84)" />
                  </svg>
                )}

                <div className="relative z-10 space-y-0.5">
                  <div
                    className={`font-mono-num text-3xl font-bold ${
                      isMoonCenterShadowed
                        ? 'text-[#FFF4DF] drop-shadow-[0_1px_4px_rgba(7,10,20,0.9)]'
                        : 'text-[#1B130D]'
                    }`}
                  >
                    {breathingActive ? breathText.countdown : '4·7·8'}
                  </div>
                  <div
                    className={`text-[11px] font-semibold ${
                      isMoonCenterShadowed
                        ? 'text-[#EBD8B7] drop-shadow-[0_1px_3px_rgba(7,10,20,0.9)]'
                        : 'text-[#4B311B]'
                    }`}
                  >
                    {breathingActive ? breathText.label : '19초 주기'}
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Controls */}
            <div className="relative z-10 w-full space-y-3">
              <div className="flex items-center justify-between text-[11px] text-[#CBD2E6] px-1">
                <span>실시간 호흡 주기 동기화</span>
                <span ref={cycleSecRef} className="font-mono-num font-semibold text-[#F5D39E]">
                  0.0s / 19.0s
                </span>
              </div>

              <button
                type="button"
                onClick={() => setBreathingActive((prev) => !prev)}
                className="btn-tactile inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#E6A15C] px-5 text-sm font-semibold text-[#0D1017] hover:bg-[#eeb06f] cursor-pointer shadow-lg"
              >
                {breathingActive ? (
                  <>
                    <Pause className="h-4 w-4" aria-hidden="true" />
                    <span>호흡 가이드 멈추기</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" aria-hidden="true" />
                    <span>달빛 호흡 시작하기</span>
                  </>
                )}
              </button>

              <label className="inline-flex min-h-[44px] items-center justify-center gap-2 text-xs text-[#E4DFD6] cursor-pointer">
                <input
                  type="checkbox"
                  checked={syncAudioWave}
                  onChange={(e) => setSyncAudioWave(e.target.checked)}
                  className="h-4 w-4 accent-[#E6A15C]"
                />
                <Waves className="h-3.5 w-3.5 text-[#E6A15C]" aria-hidden="true" />
                <span>호흡에 맞춰 배경 사운드 볼륨 파도 연동</span>
              </label>
            </div>
          </div>

          {/* Right: Sleep Fade-Out Timer + Night Dimmer Mode */}
          <div className="starlight-glass rounded-2xl p-4 sm:p-8 flex flex-col justify-between gap-4 sm:gap-6 lg:col-span-6">
            <div className="space-y-4">
              <div className="space-y-1">
                <div className="text-xs font-medium text-[#E6A15C]">
                  자동 페이드아웃 수면 타이머
                </div>
                <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#F3ECE1]">
                  잠든 뒤에는 10초 동안 조용히 꺼집니다
                </h3>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onSelectTimer('sleep', timer.mode === 'sleep' ? activeMinutes : 30)
                  }
                  className={`btn-tactile min-h-[48px] rounded-xl border px-3.5 text-xs font-semibold cursor-pointer ${
                    timer.mode === 'sleep'
                      ? 'border-[#E6A15C] bg-[#E6A15C]/18 text-[#E6A15C]'
                      : 'border-[rgba(243,236,225,0.14)] bg-[#10131C] text-[#A8A199]'
                  }`}
                >
                  수면 페이드아웃
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onSelectTimer('focus', timer.mode === 'focus' ? activeMinutes : 25)
                  }
                  className={`btn-tactile min-h-[48px] rounded-xl border px-3.5 text-xs font-semibold cursor-pointer ${
                    timer.mode === 'focus'
                      ? 'border-[#E6A15C] bg-[#E6A15C]/18 text-[#E6A15C]'
                      : 'border-[rgba(243,236,225,0.14)] bg-[#10131C] text-[#A8A199]'
                  }`}
                >
                  명상 · 휴식 알람
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {durationOptions.map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => onSelectTimer(timer.mode, mins)}
                    className={`btn-tactile min-h-[48px] rounded-xl border text-sm font-semibold font-mono-num cursor-pointer ${
                      activeMinutes === mins
                        ? 'border-[#E6A15C] bg-[#E6A15C] text-[#0D1017]'
                        : 'border-[rgba(243,236,225,0.14)] bg-[#10131C] text-[#F3ECE1] hover:border-[#E6A15C]/55'
                    }`}
                  >
                    {mins}분
                  </button>
                ))}
              </div>
            </div>

            <div className="starlight-well rounded-2xl border border-[rgba(243,236,225,0.1)] p-5 text-center space-y-4">
              <div className="font-mono-num text-5xl font-semibold text-[#F3ECE1]">
                {formatClock(timer.remainingSeconds)}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onToggleTimerRun}
                  className="btn-tactile inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#E6A15C] px-4 text-sm font-semibold text-[#0D1017] hover:bg-[#eeb06f] cursor-pointer"
                >
                  {timer.isRunning ? (
                    <>
                      <Pause className="h-4 w-4" aria-hidden="true" />
                      <span>일시정지</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" aria-hidden="true" />
                      <span>타이머 시작</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onResetTimer}
                  className="btn-tactile inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-[rgba(243,236,225,0.16)] bg-[#141722] px-4 text-xs font-medium text-[#D8D1C7] cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>초기화</span>
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={onToggleNightDimmer}
                className="btn-tactile inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#E6A15C]/55 bg-[#E6A15C]/14 px-5 text-sm font-semibold text-[#E6A15C] hover:bg-[#E6A15C]/24 cursor-pointer"
              >
                <Moon className="h-4 w-4" aria-hidden="true" />
                <span>
                  {nightDimmer
                    ? '야간 취침 딤머 모드 해제'
                    : '야간 취침 딤머 모드 켜기 (눈부심 차단)'}
                </span>
              </button>

              <button
                type="button"
                onClick={onActivateSleepMode}
                className="btn-tactile inline-flex min-h-[48px] w-full items-center justify-center rounded-xl border border-[rgba(243,236,225,0.14)] bg-[#10131C] px-4 text-xs font-medium text-[#D8D1C7] hover:border-[#E6A15C]/50 cursor-pointer"
              >
                꿀잠 사운드 믹스 + 30분 타이머 + 딤머 한 번에 켜기
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
