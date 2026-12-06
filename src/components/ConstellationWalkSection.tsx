import {
  FormEvent,
  MutableRefObject,
  PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ArrowUpRight,
  CalendarHeart,
  Check,
  ChevronLeft,
  ChevronRight,
  Headphones,
  RotateCcw,
  Send,
  Sparkles,
  Star,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { soundEngine } from '../audio/SoundEngine';
import {
  CONSTELLATION_ORDER,
  CONSTELLATIONS,
  CONSTELLATIONS_MAP,
  ConstellationDef,
  ConstellationId,
  findBirthdayConstellationId,
  getNeighborConstellationIds,
  SkyGaze,
} from '../data/constellations';
import { SectionId } from '../types/navigation';
import { KoreanCopy } from './KoreanCopy';

const STORAGE_ATLAS_KEY = 'soundscape_birthday_atlas_v1';
const STORAGE_WISH_KEY = 'soundscape_wish_stars_v1';

const PATCH_W_DEG = 20;
const PATCH_H_DEG = 18;
const LOCK_ON_RADIUS_DEG = 13.5;

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  wishText?: string;
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  radius: number;
  color: string;
}

interface CelestialBgStar {
  az: number;
  el: number;
  r: number;
  depth: number;
  color: string;
  baseAlpha: number;
  phase: number;
  speed: number;
}

interface SavedWishItem {
  id: string;
  text: string;
  signName: string;
  createdAt: string;
}

function loadCompletedIds(): ConstellationId[] {
  try {
    const raw = localStorage.getItem(STORAGE_ATLAS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is ConstellationId => id in CONSTELLATIONS_MAP);
  } catch {
    return [];
  }
}

function loadSavedWishes(): SavedWishItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_WISH_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedWishItem[]) : [];
  } catch {
    return [];
  }
}

function wrapDegDelta(targetDeg: number, originDeg: number): number {
  return ((targetDeg - originDeg + 540) % 360) - 180;
}

function normalizeAzimuth(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

function getStarSkyCoords(c: ConstellationDef, starIdx: number) {
  const st = c.stars[starIdx];
  return {
    az: normalizeAzimuth(c.skyAzimuth + (st.x - 0.5) * PATCH_W_DEG),
    el: c.skyElevation + (0.5 - st.y) * PATCH_H_DEG,
  };
}

interface ConstellationWalkSectionProps {
  skyGazeRef: MutableRefObject<SkyGaze>;
  activeConstellationId: ConstellationId;
  onSelectConstellationId: (id: ConstellationId) => void;
  birthMonth: number;
  birthDay: number;
  onChangeBirthday: (month: number, day: number) => void;
  onSelectPresetById: (presetId: string) => void;
  onScrollToSection: (sectionId: SectionId) => void;
}

export function ConstellationWalkSection({
  skyGazeRef,
  activeConstellationId,
  onSelectConstellationId,
  birthMonth,
  birthDay,
  onChangeBirthday,
  onSelectPresetById,
  onScrollToSection,
}: ConstellationWalkSectionProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [connectedById, setConnectedById] = useState<Partial<Record<ConstellationId, number>>>({});
  const [completedIds, setCompletedIds] = useState<ConstellationId[]>(loadCompletedIds);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [wishDraft, setWishDraft] = useState('');
  const [wishInputFocused, setWishInputFocused] = useState(false);
  const [savedWishes, setSavedWishes] = useState<SavedWishItem[]>(loadSavedWishes);
  const [lastStarNote, setLastStarNote] = useState<string>(
    '생일을 입력하거나 12궁 버튼을 누르면 해당 별자리로 밤하늘이 정확히 이동합니다'
  );

  // Refs synced to authoritative state
  const activeIdRef = useRef<ConstellationId>(activeConstellationId);
  const completedIdsRef = useRef<ConstellationId[]>(completedIds);
  const connectedByIdRef = useRef<Partial<Record<ConstellationId, number>>>(connectedById);
  const autoAdvanceRef = useRef(autoAdvance);
  const wishBlockingRef = useRef(false);

  // Guard flag: prevents intermediate constellations during programmatic glide from hijacking ID
  const programmaticGlideTargetRef = useRef<ConstellationId | null>(null);
  const userHasPannedRef = useRef(false);

  const targetGazeRef = useRef<SkyGaze>({
    azimuth: CONSTELLATIONS_MAP[activeConstellationId].skyAzimuth,
    elevation: CONSTELLATIONS_MAP[activeConstellationId].skyElevation,
    fov: skyGazeRef.current.fov,
  });
  const panVelocityRef = useRef<{ az: number; el: number }>({ az: 0, el: 0 });
  const dragModeRef = useRef<'none' | 'sky-pan' | 'star-connect'>('none');
  const lastPointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const pointerPosRef = useRef<{ x: number; y: number } | null>(null);
  const parallaxTargetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const parallaxCurRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const shootingStarsRef = useRef<ShootingStar[]>([]);
  const particlesRef = useRef<SparkParticle[]>([]);
  const lockWaveRef = useRef<{ active: boolean; life: number }>({ active: false, life: 0 });
  const autoAdvanceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    wishBlockingRef.current = wishInputFocused || wishDraft.trim().length > 0;
  }, [wishInputFocused, wishDraft]);

  useEffect(() => {
    completedIdsRef.current = completedIds;
    try {
      localStorage.setItem(STORAGE_ATLAS_KEY, JSON.stringify(completedIds));
    } catch {
      // ignore storage errors
    }
  }, [completedIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_WISH_KEY, JSON.stringify(savedWishes));
    } catch {
      // ignore
    }
  }, [savedWishes]);

  useEffect(() => {
    connectedByIdRef.current = connectedById;
  }, [connectedById]);

  useEffect(() => {
    autoAdvanceRef.current = autoAdvance;
  }, [autoAdvance]);

  // Whenever activeConstellationId changes externally (header search, birthday input, 3D selector),
  // glide smoothly to that exact ID without letting intermediate sky objects overwrite it.
  useEffect(() => {
    activeIdRef.current = activeConstellationId;
    const c = CONSTELLATIONS_MAP[activeConstellationId];
    if (!c) return;
    programmaticGlideTargetRef.current = activeConstellationId;
    panVelocityRef.current = { az: 0, el: 0 };
    targetGazeRef.current = {
      ...targetGazeRef.current,
      azimuth: c.skyAzimuth,
      elevation: c.skyElevation,
    };
    lockWaveRef.current = { active: true, life: 1 };
  }, [activeConstellationId]);

  useEffect(() => {
    return () => {
      if (autoAdvanceTimerRef.current !== null) {
        window.clearTimeout(autoAdvanceTimerRef.current);
      }
    };
  }, []);

  // 520 Serene Warm-Night Background Stars
  const ambientStars = useMemo<CelestialBgStar[]>(() => {
    const palette = ['#F3ECE1', '#F3ECE1', '#D4E2FA', '#FFE2B0', '#FFF2DC'];
    return Array.from({ length: 520 }, (_, idx) => {
      const tier = idx % 22 === 0 ? 1 : idx % 8 === 0 ? 2 : idx % 3 === 0 ? 3 : 4;
      const r =
        tier === 1
          ? 2.1 + (idx % 3) * 0.25
          : tier === 2
          ? 1.5 + (idx % 2) * 0.2
          : tier === 3
          ? 1.0 + (idx % 2) * 0.15
          : 0.55 + (idx % 3) * 0.14;
      const baseAlpha =
        tier === 1 ? 0.9 : tier === 2 ? 0.7 : tier === 3 ? 0.48 : 0.3;
      const depth = tier === 1 ? 1.0 : tier === 2 ? 0.68 : tier === 3 ? 0.42 : 0.22;

      return {
        az: (idx * 137.508 + 19) % 360,
        el: 6 + ((idx * 53.7 + 11) % 76),
        r,
        depth,
        color: palette[idx % palette.length],
        baseAlpha,
        phase: idx * 0.61,
        speed: 0.5 + (idx % 5) * 0.22,
      };
    });
  }, []);

  const spawnBurst = useCallback((px: number, py: number, count: number, color = '#E6A15C') => {
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.35;
      const spd = 0.7 + Math.random() * 2.2;
      particlesRef.current.push({
        x: px,
        y: py,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 1,
        maxLife: 0.7 + Math.random() * 0.45,
        radius: 1.3 + Math.random() * 1.9,
        color,
      });
    }
  }, []);

  const spawnShootingStar = useCallback(
    (width: number, height: number, wishText?: string) => {
      shootingStarsRef.current.push({
        x: width * (wishText ? 0.14 : 0.1 + Math.random() * 0.55),
        y: height * (wishText ? 0.24 : 0.08 + Math.random() * 0.25),
        vx: wishText ? 5.2 : 6.8 + Math.random() * 3.8,
        vy: wishText ? 1.5 : 2.6 + Math.random() * 2.0,
        life: wishText ? 1.45 : 1,
        wishText,
      });
    },
    []
  );

  const glideToConstellationId = useCallback(
    (id: ConstellationId) => {
      if (autoAdvanceTimerRef.current !== null) {
        window.clearTimeout(autoAdvanceTimerRef.current);
        autoAdvanceTimerRef.current = null;
      }
      const c = CONSTELLATIONS_MAP[id];
      if (!c) return;
      programmaticGlideTargetRef.current = id;
      userHasPannedRef.current = false;
      panVelocityRef.current = { az: 0, el: 0 };
      targetGazeRef.current = {
        ...targetGazeRef.current,
        azimuth: c.skyAzimuth,
        elevation: c.skyElevation,
      };
      activeIdRef.current = id;
      onSelectConstellationId(id);
      soundEngine.playConstellationLockOn(c.stars[0].freqHz);
      setLastStarNote(`${c.name} (${c.shortDate}) 밤하늘로 부드럽게 이동했습니다`);
    },
    [onSelectConstellationId]
  );

  const glideToNextIncompleteSign = useCallback(
    (fromId: ConstellationId) => {
      const doneSet = new Set(completedIdsRef.current);
      const fromIdx = CONSTELLATION_ORDER.indexOf(fromId);
      for (let offset = 1; offset <= CONSTELLATION_ORDER.length; offset++) {
        const candidateId = CONSTELLATION_ORDER[(fromIdx + offset) % CONSTELLATION_ORDER.length];
        if (!doneSet.has(candidateId)) {
          glideToConstellationId(candidateId);
          return;
        }
      }
      const { nextId } = getNeighborConstellationIds(fromId);
      glideToConstellationId(nextId);
    },
    [glideToConstellationId]
  );

  const handleFindMyBirthday = () => {
    const id = findBirthdayConstellationId(birthMonth, birthDay);
    onChangeBirthday(birthMonth, birthDay);
    glideToConstellationId(id);
  };

  const handleResetCurrent = () => {
    if (autoAdvanceTimerRef.current !== null) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
    const c = CONSTELLATIONS_MAP[activeConstellationId];
    if (!c) return;
    setConnectedById((prev) => ({ ...prev, [c.id]: 0 }));
    setCompletedIds((prev) => prev.filter((id) => id !== c.id));
    setLastStarNote(`${c.name}의 별빛 선율을 처음부터 다시 이어 보세요`);
  };

  const adjustZoom = (deltaFov: number) => {
    const nextFov = Math.max(42, Math.min(90, targetGazeRef.current.fov + deltaFov));
    targetGazeRef.current.fov = nextFov;
  };

  const handleLaunchWishStar = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = wishDraft.trim();
    if (!trimmed) return;

    const canvas = canvasRef.current;
    const rect = canvas?.getBoundingClientRect();
    const w = rect?.width ?? 640;
    const h = rect?.height ?? 420;

    spawnShootingStar(w, h, trimmed);
    soundEngine.playWishStarChime();

    const curSign = CONSTELLATIONS_MAP[activeIdRef.current];
    const d = new Date();
    const stamp = `${d.getMonth() + 1}.${d.getDate()} ${String(d.getHours()).padStart(
      2,
      '0'
    )}:${String(d.getMinutes()).padStart(2, '0')}`;

    setSavedWishes((prev) => [
      {
        id: `wish-${Date.now()}`,
        text: trimmed,
        signName: curSign.name,
        createdAt: stamp,
      },
      ...prev.slice(0, 5),
    ]);
    setWishDraft('');
    setLastStarNote(`“${trimmed}” — 별똥별이 밤하늘 위로 날아갔습니다`);
  };

  const projectPoint = useCallback(
    (az: number, el: number, width: number, height: number, gaze: SkyGaze) => {
      const pxPerDeg = Math.min(width, height * 1.4) / gaze.fov;
      const azScale = 0.68 + 0.32 * Math.cos((el * Math.PI) / 180);
      return {
        x: width * 0.5 + wrapDegDelta(az, gaze.azimuth) * azScale * pxPerDeg,
        y: height * 0.5 - (el - gaze.elevation) * pxPerDeg,
      };
    },
    []
  );

  // Direct ID-based star connection handler
  const tryInteractConstellationStar = useCallback(
    (clientX: number, clientY: number, isDragMove: boolean): boolean => {
      const canvas = canvasRef.current;
      if (!canvas) return false;
      const rect = canvas.getBoundingClientRect();
      const px = clientX - rect.left;
      const py = clientY - rect.top;
      pointerPosRef.current = { x: px, y: py };

      const gaze = skyGazeRef.current;
      const hitRadius = Math.max(34, Math.min(rect.width, rect.height) * 0.075);

      const candidateIds: ConstellationId[] = [activeIdRef.current];
      CONSTELLATIONS.forEach((c) => {
        if (c.id === activeIdRef.current) return;
        const dAz = Math.abs(wrapDegDelta(c.skyAzimuth, gaze.azimuth));
        const dEl = Math.abs(c.skyElevation - gaze.elevation);
        if (dAz <= gaze.fov * 0.65 && dEl <= gaze.fov * 0.5) {
          candidateIds.push(c.id);
        }
      });

      for (const cId of candidateIds) {
        const curC = CONSTELLATIONS_MAP[cId];
        if (!curC || completedIdsRef.current.includes(curC.id)) continue;

        const curEdgeIdx = connectedByIdRef.current[curC.id] ?? 0;
        if (curEdgeIdx >= curC.edges.length) continue;

        const [fromStarIdx, toStarIdx] = curC.edges[curEdgeIdx];
        const fromSky = getStarSkyCoords(curC, fromStarIdx);
        const toSky = getStarSkyCoords(curC, toStarIdx);
        const fromPt = projectPoint(fromSky.az, fromSky.el, rect.width, rect.height, gaze);
        const toPt = projectPoint(toSky.az, toSky.el, rect.width, rect.height, gaze);

        const distFrom = Math.hypot(px - fromPt.x, py - fromPt.y);
        const distTo = Math.hypot(px - toPt.x, py - toPt.y);

        if (!isDragMove && curEdgeIdx === 0 && distFrom <= hitRadius) {
          const pan = Math.max(-0.7, Math.min(0.7, (fromPt.x / rect.width - 0.5) * 1.2));
          soundEngine.playConstellationNote(curC.stars[fromStarIdx].freqHz, pan, false, false);
          spawnBurst(fromPt.x, fromPt.y, 10);
          if (activeIdRef.current !== curC.id) {
            activeIdRef.current = curC.id;
            onSelectConstellationId(curC.id);
          }
          setLastStarNote(
            `${curC.name} · ${curC.stars[fromStarIdx].label} → ${curC.stars[toStarIdx].label} 별을 이어 보세요`
          );
          return true;
        }

        if (distTo <= hitRadius) {
          const nextCount = curEdgeIdx + 1;
          const justCompleted = nextCount >= curC.edges.length;
          const pan = Math.max(-0.7, Math.min(0.7, (toPt.x / rect.width - 0.5) * 1.2));

          soundEngine.playConstellationNote(
            curC.stars[toStarIdx].freqHz,
            pan,
            justCompleted,
            false
          );
          spawnBurst(toPt.x, toPt.y, justCompleted ? 24 : 12, '#E6A15C');

          if (activeIdRef.current !== curC.id) {
            activeIdRef.current = curC.id;
            onSelectConstellationId(curC.id);
          }
          connectedByIdRef.current = { ...connectedByIdRef.current, [curC.id]: nextCount };
          setConnectedById((prev) => ({ ...prev, [curC.id]: nextCount }));

          if (justCompleted) {
            dragModeRef.current = 'none';
            spawnShootingStar(rect.width, rect.height);
            window.setTimeout(() => spawnShootingStar(rect.width, rect.height), 340);

            setCompletedIds((prev) => (prev.includes(curC.id) ? prev : [...prev, curC.id]));
            setLastStarNote(
              `${curC.name} 완성! 아래에서 오늘 밤 별똥별 소원을 띄워 보세요`
            );

            if (autoAdvanceTimerRef.current !== null) {
              window.clearTimeout(autoAdvanceTimerRef.current);
            }
            autoAdvanceTimerRef.current = window.setTimeout(() => {
              if (
                autoAdvanceRef.current &&
                dragModeRef.current === 'none' &&
                !wishBlockingRef.current
              ) {
                glideToNextIncompleteSign(curC.id);
              }
            }, 3400);
          } else {
            const [, upcomingIdx] = curC.edges[nextCount];
            const upcomingStar = curC.stars[upcomingIdx];
            setLastStarNote(
              `${curC.stars[toStarIdx].label} 연결됨 · 다음 별: ${upcomingStar.label}`
            );
          }
          return true;
        }
      }
      return false;
    },
    [
      glideToNextIncompleteSign,
      onSelectConstellationId,
      projectPoint,
      skyGazeRef,
      spawnBurst,
      spawnShootingStar,
    ]
  );

  // Ambient Meteor Shower Timer
  useEffect(() => {
    const id = window.setInterval(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 100 && Math.random() > 0.3) {
        spawnShootingStar(rect.width, rect.height);
      }
    }, 4200);
    return () => window.clearInterval(id);
  }, [spawnShootingStar]);

  // Main Wide-Panorama Canvas 2D Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = parent.clientWidth;
      height = parent.clientHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    const draw = (nowMs: number) => {
      const t = nowMs / 1000;

      if (dragModeRef.current !== 'sky-pan') {
        targetGazeRef.current.azimuth = normalizeAzimuth(
          targetGazeRef.current.azimuth + panVelocityRef.current.az
        );
        targetGazeRef.current.elevation = Math.max(
          16,
          Math.min(68, targetGazeRef.current.elevation + panVelocityRef.current.el)
        );
        panVelocityRef.current.az *= 0.91;
        panVelocityRef.current.el *= 0.91;
      }

      const curGaze = skyGazeRef.current;
      const tgtGaze = targetGazeRef.current;
      const azDelta = wrapDegDelta(tgtGaze.azimuth, curGaze.azimuth);
      curGaze.azimuth = normalizeAzimuth(curGaze.azimuth + azDelta * 0.16);
      curGaze.elevation += (tgtGaze.elevation - curGaze.elevation) * 0.16;
      curGaze.fov += (tgtGaze.fov - curGaze.fov) * 0.14;

      parallaxCurRef.current.x += (parallaxTargetRef.current.x - parallaxCurRef.current.x) * 0.08;
      parallaxCurRef.current.y += (parallaxTargetRef.current.y - parallaxCurRef.current.y) * 0.08;

      // Clear programmatic glide guard once arrived
      if (programmaticGlideTargetRef.current) {
        const dest = CONSTELLATIONS_MAP[programmaticGlideTargetRef.current];
        const distToDest = Math.hypot(
          wrapDegDelta(dest.skyAzimuth, curGaze.azimuth),
          dest.skyElevation - curGaze.elevation
        );
        if (distToDest < 2.2) {
          programmaticGlideTargetRef.current = null;
        }
      }

      // Only detect sky-center lock during manual sky panning
      let bestLockId: ConstellationId | null = null;
      let bestLockDist = Infinity;
      CONSTELLATIONS.forEach((c) => {
        const d = Math.hypot(
          wrapDegDelta(c.skyAzimuth, curGaze.azimuth),
          c.skyElevation - curGaze.elevation
        );
        if (d < bestLockDist) {
          bestLockDist = d;
          bestLockId = c.id;
        }
      });

      const activeLockId =
        programmaticGlideTargetRef.current !== null
          ? programmaticGlideTargetRef.current
          : bestLockDist <= LOCK_ON_RADIUS_DEG
          ? bestLockId
          : null;

      if (
        userHasPannedRef.current &&
        programmaticGlideTargetRef.current === null &&
        activeLockId !== null &&
        activeLockId !== activeIdRef.current
      ) {
        activeIdRef.current = activeLockId;
        onSelectConstellationId(activeLockId);
        lockWaveRef.current = { active: true, life: 1 };
        const lockedC = CONSTELLATIONS_MAP[activeLockId];
        const isAlreadyDone = completedIdsRef.current.includes(lockedC.id);
        setLastStarNote(
          isAlreadyDone
            ? `${lockedC.name} (${lockedC.shortDate}) · 이미 완성한 생일 별자리입니다`
            : `${lockedC.name} (${lockedC.shortDate}) · 빛나는 별을 눌러 선율을 이어 보세요`
        );
      }

      ctx.clearRect(0, 0, width, height);

      // 1. Cozy Midnight Sky Gradient
      const skyGrad = ctx.createRadialGradient(
        width * 0.5 + parallaxCurRef.current.x * 12,
        height * 0.45 + parallaxCurRef.current.y * 10,
        24,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.9
      );
      skyGrad.addColorStop(0, '#171E33');
      skyGrad.addColorStop(0.58, '#0D121F');
      skyGrad.addColorStop(1, '#070910');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, height);

      // 2. Soft Diagonal Milky Way Mist
      const mwShift = (wrapDegDelta(275, curGaze.azimuth) / 180) * width * 0.65;
      ctx.save();
      ctx.translate(width * 0.5 + mwShift * 0.4, height * 0.5);
      ctx.rotate(-0.32);
      const bandGrad = ctx.createLinearGradient(0, -height * 0.48, 0, height * 0.48);
      bandGrad.addColorStop(0, 'rgba(130, 165, 225, 0)');
      bandGrad.addColorStop(0.35, 'rgba(105, 145, 215, 0.065)');
      bandGrad.addColorStop(0.5, 'rgba(230, 161, 92, 0.085)');
      bandGrad.addColorStop(0.65, 'rgba(105, 145, 215, 0.065)');
      bandGrad.addColorStop(1, 'rgba(130, 165, 225, 0)');
      ctx.fillStyle = bandGrad;
      ctx.fillRect(-width * 2, -height * 0.48, width * 4, height * 0.96);
      ctx.restore();

      // 3. 520 Twinkling Background Stars
      for (const s of ambientStars) {
        const dAz = wrapDegDelta(s.az, curGaze.azimuth);
        if (Math.abs(dAz) > curGaze.fov * 0.95) continue;
        const p = projectPoint(s.az, s.el, width, height, curGaze);
        const sx = p.x + parallaxCurRef.current.x * 14 * s.depth;
        const sy = p.y + parallaxCurRef.current.y * 10 * s.depth;
        if (sx < -6 || sx > width + 6 || sy < -6 || sy > height + 6) continue;

        const tw = s.baseAlpha * (0.52 + 0.48 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase)));
        ctx.globalAlpha = tw;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 4. All 12 Birthday Constellations (ID-matched)
      CONSTELLATIONS.forEach((c, cIdx) => {
        const dAz = wrapDegDelta(c.skyAzimuth, curGaze.azimuth);
        const dEl = c.skyElevation - curGaze.elevation;
        if (Math.abs(dAz) > curGaze.fov * 0.95 || Math.abs(dEl) > curGaze.fov * 0.78) {
          return;
        }

        const isCompleted = completedIdsRef.current.includes(c.id);
        const isLocked = activeIdRef.current === c.id;
        const curConnected = isCompleted
          ? c.edges.length
          : connectedByIdRef.current[c.id] ?? 0;

        const centerPt = projectPoint(c.skyAzimuth, c.skyElevation, width, height, curGaze);
        const pts = c.stars.map((_, sIdx) => {
          const skyCoord = getStarSkyCoords(c, sIdx);
          return projectPoint(skyCoord.az, skyCoord.el, width, height, curGaze);
        });

        const auraRadius = isLocked || isCompleted ? 135 : 95;
        const auraPulse = 0.85 + 0.15 * Math.sin(t * 1.4 + cIdx);
        const auraGrad = ctx.createRadialGradient(
          centerPt.x,
          centerPt.y,
          8,
          centerPt.x,
          centerPt.y,
          auraRadius * auraPulse
        );
        auraGrad.addColorStop(
          0,
          isCompleted
            ? 'rgba(230, 161, 92, 0.18)'
            : isLocked
            ? 'rgba(230, 161, 92, 0.14)'
            : 'rgba(230, 161, 92, 0.08)'
        );
        auraGrad.addColorStop(1, 'rgba(230, 161, 92, 0)');
        ctx.fillStyle = auraGrad;
        ctx.beginPath();
        ctx.arc(centerPt.x, centerPt.y, auraRadius * auraPulse, 0, Math.PI * 2);
        ctx.fill();

        c.edges.forEach(([aIdx, bIdx], eIdx) => {
          if (eIdx < curConnected) return;
          const pA = pts[aIdx];
          const pB = pts[bIdx];
          ctx.save();
          ctx.setLineDash([4, 6]);
          ctx.strokeStyle =
            isLocked && eIdx === curConnected
              ? 'rgba(230, 161, 92, 0.56)'
              : isLocked
              ? 'rgba(243, 236, 225, 0.22)'
              : 'rgba(230, 161, 92, 0.16)';
          ctx.lineWidth = isLocked && eIdx === curConnected ? 1.8 : 1.1;
          ctx.beginPath();
          ctx.moveTo(pA.x, pA.y);
          ctx.lineTo(pB.x, pB.y);
          ctx.stroke();
          ctx.restore();
        });

        if (
          dragModeRef.current === 'star-connect' &&
          pointerPosRef.current &&
          isLocked &&
          curConnected < c.edges.length
        ) {
          const [fromIdx] = c.edges[curConnected];
          const pFrom = pts[fromIdx];
          ctx.save();
          ctx.strokeStyle = 'rgba(230, 161, 92, 0.68)';
          ctx.lineWidth = 2.2;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.moveTo(pFrom.x, pFrom.y);
          ctx.lineTo(pointerPosRef.current.x, pointerPosRef.current.y);
          ctx.stroke();
          ctx.restore();
        }

        for (let eIdx = 0; eIdx < curConnected && eIdx < c.edges.length; eIdx++) {
          const [aIdx, bIdx] = c.edges[eIdx];
          const pA = pts[aIdx];
          const pB = pts[bIdx];
          ctx.save();
          ctx.shadowColor = 'rgba(230, 161, 92, 0.8)';
          ctx.shadowBlur = isCompleted ? 16 : 12;
          ctx.strokeStyle = isCompleted ? '#E6A15C' : '#F4C687';
          ctx.lineWidth = isCompleted ? 2.8 : 2.3;
          ctx.beginPath();
          ctx.moveTo(pA.x, pA.y);
          ctx.lineTo(pB.x, pB.y);
          ctx.stroke();
          ctx.restore();
        }

        const nextEdge =
          !isCompleted && curConnected < c.edges.length ? c.edges[curConnected] : null;
        const litSet = new Set<number>();
        for (let i = 0; i < curConnected; i++) {
          litSet.add(c.edges[i][0]);
          litSet.add(c.edges[i][1]);
        }

        c.stars.forEach((star, sIdx) => {
          const p = pts[sIdx];
          const isTargetNext = isLocked && nextEdge !== null && nextEdge[1] === sIdx;
          const isAnchorStart =
            isLocked && nextEdge !== null && curConnected === 0 && nextEdge[0] === sIdx;
          const isLit = isCompleted || litSet.has(sIdx);

          if (isTargetNext || isAnchorStart) {
            const beacon = (t * 0.9) % 1;
            ctx.strokeStyle = isTargetNext
              ? `rgba(230, 161, 92, ${(1 - beacon) * 0.85})`
              : `rgba(243, 236, 225, ${(1 - beacon) * 0.72})`;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.arc(p.x, p.y, 10 + beacon * 16, 0, Math.PI * 2);
            ctx.stroke();
          }

          const sr = (isLocked || isCompleted ? 4.3 : 3.3) * star.magnitude;
          const glowGrad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, sr * 4.4);
          glowGrad.addColorStop(
            0,
            isLit || isLocked ? 'rgba(230, 161, 92, 0.78)' : 'rgba(230, 161, 92, 0.36)'
          );
          glowGrad.addColorStop(1, 'rgba(230, 161, 92, 0)');
          ctx.fillStyle = glowGrad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, sr * 4.4, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = isLit || isLocked ? '#FFF7E8' : '#E9DEC9';
          ctx.beginPath();
          ctx.arc(p.x, p.y, sr, 0, Math.PI * 2);
          ctx.fill();

          if (isLit || isTargetNext || isAnchorStart) {
            ctx.strokeStyle = 'rgba(243, 236, 225, 0.78)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(p.x - sr * 2.1, p.y);
            ctx.lineTo(p.x + sr * 2.1, p.y);
            ctx.moveTo(p.x, p.y - sr * 2.1);
            ctx.lineTo(p.x, p.y + sr * 2.1);
            ctx.stroke();
          }

          if (isLocked || isCompleted) {
            ctx.font = '500 11px -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
            ctx.fillStyle = isTargetNext
              ? '#E6A15C'
              : isLit
              ? '#F3ECE1'
              : 'rgba(216, 209, 199, 0.8)';
            ctx.textAlign = 'center';
            ctx.fillText(star.label, p.x, p.y + sr + 15);
          }
        });

        ctx.font =
          isLocked || isCompleted
            ? '600 12.5px -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif'
            : '500 11px -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
        ctx.fillStyle =
          isCompleted || isLocked ? 'rgba(230, 161, 92, 0.95)' : 'rgba(243, 236, 225, 0.55)';
        ctx.textAlign = 'center';
        ctx.fillText(
          `${c.name} · ${c.shortDate}`,
          centerPt.x,
          Math.max(54, centerPt.y - 84)
        );
      });

      const cx = width * 0.5;
      const cy = height * 0.5;
      if (lockWaveRef.current.active) {
        lockWaveRef.current.life -= 0.025;
        if (lockWaveRef.current.life <= 0) {
          lockWaveRef.current.active = false;
        } else {
          const prog = 1 - lockWaveRef.current.life;
          ctx.strokeStyle = `rgba(230, 161, 92, ${lockWaveRef.current.life * 0.55})`;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(cx, cy, 40 + prog * 56, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Top-Center Direction Strip
      const compassW = Math.min(280, width * 0.56);
      const compassX = cx - compassW / 2;
      const compassY = 14;
      ctx.save();
      ctx.fillStyle = 'rgba(13, 16, 23, 0.78)';
      ctx.strokeStyle = 'rgba(243, 236, 225, 0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(compassX, compassY, compassW, 28, 10);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.rect(compassX + 8, compassY, compassW - 16, 28);
      ctx.clip();

      const dirs = [
        { deg: 0, label: '북쪽 하늘' },
        { deg: 90, label: '동쪽 하늘' },
        { deg: 180, label: '남쪽 하늘' },
        { deg: 270, label: '서쪽 하늘' },
      ];
      const compassPxPerDeg = compassW / 120;
      for (const dir of dirs) {
        const delta = wrapDegDelta(dir.deg, curGaze.azimuth);
        if (Math.abs(delta) > 65) continue;
        const tx = cx + delta * compassPxPerDeg;
        ctx.font = '600 10.5px -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
        ctx.fillStyle = '#E6A15C';
        ctx.textAlign = 'center';
        ctx.fillText(dir.label, tx, compassY + 18);
      }
      ctx.restore();

      const { prevId, nextId } = getNeighborConstellationIds(activeIdRef.current);
      const prevSign = CONSTELLATIONS_MAP[prevId];
      const nextSign = CONSTELLATIONS_MAP[nextId];
      ctx.save();
      ctx.font = '500 11px -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
      ctx.fillStyle = 'rgba(230, 161, 92, 0.75)';
      ctx.textAlign = 'left';
      ctx.fillText(`← ${prevSign.name}`, 16, height - 18);
      ctx.textAlign = 'right';
      ctx.fillText(`${nextSign.name} →`, width - 16, height - 18);
      ctx.restore();

      particlesRef.current = particlesRef.current.filter((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.96;
        p.vy *= 0.96;
        p.life -= 0.024 / p.maxLife;
        if (p.life <= 0) return false;
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius * p.life, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        return true;
      });

      shootingStarsRef.current = shootingStarsRef.current.filter((st) => {
        st.x += st.vx;
        st.y += st.vy;
        st.life -= st.wishText ? 0.011 : 0.016;
        if (st.life <= 0) return false;
        const alpha = Math.min(1, st.life);
        const tailLen = st.wishText ? 18 : 12;
        const tailGrad = ctx.createLinearGradient(
          st.x,
          st.y,
          st.x - st.vx * tailLen,
          st.y - st.vy * tailLen
        );
        tailGrad.addColorStop(0, `rgba(255, 248, 232, ${alpha})`);
        tailGrad.addColorStop(0.45, `rgba(230, 161, 92, ${alpha * 0.85})`);
        tailGrad.addColorStop(1, 'rgba(230, 161, 92, 0)');
        ctx.strokeStyle = tailGrad;
        ctx.lineWidth = st.wishText ? 3.2 : 2.3;
        ctx.beginPath();
        ctx.moveTo(st.x, st.y);
        ctx.lineTo(st.x - st.vx * tailLen, st.y - st.vy * tailLen);
        ctx.stroke();

        if (st.wishText) {
          ctx.save();
          ctx.fillStyle = `rgba(255, 240, 212, ${alpha})`;
          ctx.beginPath();
          ctx.arc(st.x, st.y, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.font = '600 13px -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
          ctx.fillStyle = `rgba(243, 236, 225, ${alpha})`;
          ctx.textAlign = 'right';
          ctx.fillText(`✦ ${st.wishText}`, st.x - 16, st.y - 12);
          ctx.restore();
        }
        return true;
      });

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [ambientStars, onSelectConstellationId, projectPoint, skyGazeRef]);

  const handlePointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    lastPointerRef.current = { x: e.clientX, y: e.clientY };

    const hitStar = tryInteractConstellationStar(e.clientX, e.clientY, false);
    if (hitStar) {
      dragModeRef.current = 'star-connect';
      panVelocityRef.current = { az: 0, el: 0 };
    } else {
      dragModeRef.current = 'sky-pan';
      programmaticGlideTargetRef.current = null;
      userHasPannedRef.current = true;
      if (autoAdvanceTimerRef.current !== null) {
        window.clearTimeout(autoAdvanceTimerRef.current);
        autoAdvanceTimerRef.current = null;
      }
    }
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    parallaxTargetRef.current = { x: nx, y: ny };

    if (dragModeRef.current === 'star-connect') {
      tryInteractConstellationStar(e.clientX, e.clientY, true);
      return;
    }

    if (dragModeRef.current === 'sky-pan') {
      const dx = e.clientX - lastPointerRef.current.x;
      const dy = e.clientY - lastPointerRef.current.y;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };

      const degPerPx =
        skyGazeRef.current.fov / Math.max(240, Math.min(rect.width, rect.height * 1.4));
      const dAz = -dx * degPerPx;
      const dEl = dy * degPerPx * 0.8;

      targetGazeRef.current.azimuth = normalizeAzimuth(targetGazeRef.current.azimuth + dAz);
      targetGazeRef.current.elevation = Math.max(
        16,
        Math.min(68, targetGazeRef.current.elevation + dEl)
      );
      panVelocityRef.current = { az: dAz * 0.35, el: dEl * 0.35 };
    }
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (canvas && canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
    dragModeRef.current = 'none';
    pointerPosRef.current = null;
  };

  const focusedConstellation = CONSTELLATIONS_MAP[activeConstellationId];
  const { prevId, nextId } = getNeighborConstellationIds(activeConstellationId);
  const isFocusedCompleted = completedIds.includes(focusedConstellation.id);
  const currentConnected = isFocusedCompleted
    ? focusedConstellation.edges.length
    : connectedById[focusedConstellation.id] ?? 0;

  return (
    <section
      id="birthday-constellation"
      className="scroll-mt-[90px] py-10 sm:py-16 lg:py-24 border-b border-[rgba(243,236,225,0.06)]"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 space-y-5 sm:space-y-8">
        {/* Section Header */}
        <div className="flex flex-col gap-3 sm:gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-1.5 sm:space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#E6A15C] font-medium">
              <span>04. 생일 별자리 &amp; 밤하늘 산책</span>
              <span aria-hidden="true" className="text-[#A8A199]">
                ·
              </span>
              <span className="font-mono-num text-[#D8D1C7]">
                완성한 별자리 {completedIds.length} / {CONSTELLATIONS.length}
              </span>
            </div>
            <h2 className="font-display text-xl sm:text-3xl lg:text-4xl font-semibold tracking-tight text-[#F3ECE1] text-balance">
              내 생일 별자리를 찾아 밤하늘을 이어 보세요
            </h2>
            <p className="max-w-[660px] break-keep text-[13px] sm:text-base leading-[1.75] text-[#A8A199]">
              <KoreanCopy
                preserveParagraph
                text="태어난 월·일을 선택하거나 아래 12궁 별자리를 누르면 밤하늘의 해당 별자리로 부드럽게 이동합니다. 반짝이는 별을 하나씩 이을 때마다 잔잔한 오르골 선율이 흐르고, 별자리를 모두 완성하면 밤하늘 위로 나만의 별똥별 소원을 띄워 보낼 수 있습니다."
              />
            </p>
          </div>

          <label className="inline-flex min-h-[42px] sm:min-h-[48px] items-center gap-2 rounded-xl border border-[rgba(243,236,225,0.14)] bg-[#141722] px-3.5 text-xs font-medium text-[#D8D1C7] cursor-pointer shrink-0 self-start lg:self-auto">
            <input
              type="checkbox"
              checked={autoAdvance}
              onChange={(e) => setAutoAdvance(e.target.checked)}
              className="h-4 w-4 accent-[#E6A15C]"
            />
            <span>완성 후 다음 별자리 자동 이동</span>
          </label>
        </div>

        {/* Birthday Finder + 12-Sign ID Selector Grid */}
        <div className="starlight-glass rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#F3ECE1]">
              <CalendarHeart className="h-4 w-4 text-[#E6A15C]" aria-hidden="true" />
              <span>내 생일로 별자리 1:1 찾기</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="생일 월"
                value={birthMonth}
                onChange={(e) => onChangeBirthday(Number(e.target.value), birthDay)}
                className="min-h-[48px] md:min-h-[44px] rounded-xl border border-[rgba(243,236,225,0.16)] bg-[#0D1017] px-3 text-xs text-[#F3ECE1] focus:border-[#E6A15C] focus:outline-none"
              >
                {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                  <option key={m} value={m}>
                    {m}월
                  </option>
                ))}
              </select>
              <select
                aria-label="생일 일"
                value={birthDay}
                onChange={(e) => onChangeBirthday(birthMonth, Number(e.target.value))}
                className="min-h-[48px] md:min-h-[44px] rounded-xl border border-[rgba(243,236,225,0.16)] bg-[#0D1017] px-3 text-xs text-[#F3ECE1] focus:border-[#E6A15C] focus:outline-none"
              >
                {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                  <option key={d} value={d}>
                    {d}일
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleFindMyBirthday}
                className="btn-tactile min-h-[48px] md:min-h-[44px] rounded-xl bg-[#E6A15C] px-4 text-xs font-semibold text-[#0D1017] hover:bg-[#eeb06f] cursor-pointer whitespace-nowrap"
              >
                내 생일 별자리 찾기
              </button>
            </div>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1 sm:grid sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 sm:overflow-visible">
            {CONSTELLATIONS.map((c) => {
              const isSelected = activeConstellationId === c.id;
              const isDone = completedIds.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => glideToConstellationId(c.id)}
                  aria-pressed={isSelected}
                  className={`btn-tactile flex min-h-[50px] shrink-0 flex-col justify-center rounded-xl border px-3.5 py-2 text-left cursor-pointer ${
                    isSelected
                      ? 'border-[#E6A15C] bg-[#E6A15C]/18 text-[#F3ECE1]'
                      : 'border-[rgba(243,236,225,0.12)] bg-[#10131C] text-[#D8D1C7] hover:border-[#E6A15C]/45'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span
                      className={`text-xs sm:text-sm font-semibold whitespace-nowrap ${
                        isSelected ? 'text-[#E6A15C]' : 'text-[#F3ECE1]'
                      }`}
                    >
                      {c.name}
                    </span>
                    {isDone && (
                      <Check className="h-3.5 w-3.5 text-[#E6A15C] shrink-0" aria-label="완성됨" />
                    )}
                  </div>
                  <span className="font-mono-num text-[10.5px] text-[#A8A199] whitespace-nowrap">
                    {c.shortDate}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-2 border-t border-[rgba(243,236,225,0.08)] pt-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-center gap-2 text-[11.5px] sm:text-xs text-[#A8A199] break-keep leading-relaxed">
              <span
                aria-hidden="true"
                className="animate-live-gold h-2 w-2 rounded-full bg-[#E6A15C] shrink-0"
              />
              <span>
                <KoreanCopy
                  preserveParagraph
                  text="선택한 별자리가 3D 천문 아스트롤라베의 황도 12궁 궤도에도 실시간으로 반영됩니다"
                />
              </span>
            </p>
            <button
              type="button"
              onClick={() => onScrollToSection('musicbox-3d')}
              className="btn-tactile inline-flex min-h-[38px] items-center gap-1 self-start sm:self-auto rounded-lg border border-[#E6A15C]/45 bg-[#E6A15C]/12 px-3 py-1.5 text-[11.5px] font-semibold text-[#E6A15C] hover:bg-[#E6A15C]/22 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>3D 아스트롤라베 바로 확인하기</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Panoramic Night Sky Walk Canvas */}
        <div
          id="starlight-walk"
          className="starlight-glass overflow-hidden rounded-2xl p-2 sm:p-3.5 space-y-2.5 sm:space-y-3 scroll-mt-20"
        >
          <div className="relative h-[280px] min-h-[280px] sm:h-[440px] sm:min-h-[440px] lg:h-[510px] lg:min-h-[510px] w-full overflow-hidden rounded-xl border border-[rgba(243,236,225,0.12)] bg-[#070910]">
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              aria-label="12개 생일 별자리가 빛나는 파노라마 밤하늘 캔버스"
              className="block h-full w-full touch-none cursor-grab active:cursor-grabbing"
            />

            <div className="absolute top-3 right-3 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => adjustZoom(-10)}
                aria-label="밤하늘 확대"
                className="flex h-12 w-12 md:h-11 md:w-11 items-center justify-center rounded-xl border border-[rgba(243,236,225,0.16)] bg-[#0D1017]/85 text-[#F3ECE1] hover:border-[#E6A15C] cursor-pointer"
              >
                <ZoomIn className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => adjustZoom(10)}
                aria-label="밤하늘 축소"
                className="flex h-12 w-12 md:h-11 md:w-11 items-center justify-center rounded-xl border border-[rgba(243,236,225,0.16)] bg-[#0D1017]/85 text-[#F3ECE1] hover:border-[#E6A15C] cursor-pointer"
              >
                <ZoomOut className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Live Note Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[#D8D1C7]">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[#E6A15C] shrink-0" aria-hidden="true" />
              <span>{lastStarNote}</span>
            </span>
            <span className="font-mono-num text-[#E6A15C] shrink-0">
              연결 진행도 {currentConnected} / {focusedConstellation.edges.length}
            </span>
          </div>

          {/* Wish Shooting Star Input */}
          <form
            onSubmit={handleLaunchWishStar}
            className={`flex flex-col gap-2 rounded-xl border p-3 sm:flex-row sm:items-center ${
              isFocusedCompleted
                ? 'border-[#E6A15C]/45 bg-[#E6A15C]/10'
                : 'border-[rgba(243,236,225,0.1)] bg-[#10131C]/80'
            }`}
          >
            <input
              type="text"
              maxLength={32}
              value={wishDraft}
              onFocus={() => setWishInputFocused(true)}
              onBlur={() => setWishInputFocused(false)}
              onChange={(e) => setWishDraft(e.target.value)}
              placeholder={
                isFocusedCompleted
                  ? `${focusedConstellation.name} 완성 기념 · 오늘 밤 소원을 적어 별똥별로 띄워 보세요`
                  : '오늘 밤 기분이나 작은 바람을 적고 별똥별로 띄워 보세요'
              }
              aria-label="밤하늘 별똥별 한 줄 소원 입력"
              className="min-h-[48px] md:min-h-[44px] flex-1 rounded-xl border border-[rgba(243,236,225,0.14)] bg-[#0D1017] px-3.5 text-xs sm:text-sm text-[#F3ECE1] placeholder:text-[#7D776F] focus:border-[#E6A15C] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!wishDraft.trim()}
              className="btn-tactile inline-flex min-h-[48px] md:min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#E6A15C] px-4 text-xs sm:text-sm font-semibold text-[#0D1017] hover:bg-[#eeb06f] disabled:opacity-45 cursor-pointer whitespace-nowrap"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>별똥별 띄우기</span>
            </button>
          </form>
        </div>

        {/* Exact ID-Matched Constellation Info Card */}
        <div className="starlight-glass rounded-2xl p-5 sm:p-7 space-y-5">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-2.5 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#E6A15C]">
                  <Star className="h-3.5 w-3.5 fill-[#E6A15C]" aria-hidden="true" />
                  <span>{focusedConstellation.dateRange}</span>
                </span>
                <span aria-hidden="true" className="text-[#A8A199]">
                  ·
                </span>
                <span className="text-[#A8A199]">
                  수호별:{' '}
                  <strong className="font-medium text-[#F3ECE1]">
                    {focusedConstellation.guardianStar}
                  </strong>
                </span>
              </div>

              <div className="flex flex-wrap items-baseline gap-2.5">
                <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#F3ECE1]">
                  {focusedConstellation.name}
                </h3>
                <span className="text-xs font-medium text-[#A8A199]">
                  {focusedConstellation.englishName} · {focusedConstellation.season}
                </span>
              </div>

              <p className="text-xs sm:text-sm text-[#A8A199] leading-relaxed text-balance">
                <KoreanCopy text={focusedConstellation.lore} />
              </p>

              <div className="rounded-xl border border-[#E6A15C]/30 bg-[#E6A15C]/10 px-4 py-3 text-sm leading-relaxed text-[#F3ECE1] text-balance">
                “<KoreanCopy text={focusedConstellation.healingMessage} />”
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => onSelectPresetById(focusedConstellation.recommendedPresetId)}
                className="btn-tactile inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#E6A15C]/55 bg-[#E6A15C]/15 px-4 text-xs sm:text-sm font-semibold text-[#E6A15C] hover:bg-[#E6A15C]/25 cursor-pointer"
              >
                <Headphones className="h-4 w-4" aria-hidden="true" />
                <span>{focusedConstellation.recommendedSoundLabel} 듣기</span>
              </button>

              <button
                type="button"
                onClick={() => glideToConstellationId(prevId)}
                className="btn-tactile inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-[rgba(243,236,225,0.16)] bg-[#10131C] px-4 text-xs sm:text-sm font-medium text-[#F3ECE1] hover:border-[#E6A15C] cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                <span>이전</span>
              </button>

              <button
                type="button"
                onClick={handleResetCurrent}
                className="btn-tactile inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-[rgba(243,236,225,0.16)] bg-[#10131C] px-4 text-xs sm:text-sm font-medium text-[#A8A199] hover:text-[#F3ECE1] cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>다시 잇기</span>
              </button>

              <button
                type="button"
                onClick={() => glideToConstellationId(nextId)}
                className="btn-tactile inline-flex min-h-[48px] items-center gap-1.5 rounded-xl bg-[#E6A15C] px-4 text-xs sm:text-sm font-semibold text-[#0D1017] hover:bg-[#eeb06f] cursor-pointer"
              >
                <span>다음</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {savedWishes.length > 0 && (
            <div className="border-t border-[rgba(243,236,225,0.08)] pt-4 space-y-2">
              <div className="text-xs font-medium text-[#A8A199]">
                최근 밤하늘에 띄운 별똥별 소원
              </div>
              <div className="flex flex-wrap gap-2">
                {savedWishes.map((w) => (
                  <div
                    key={w.id}
                    className="starlight-well rounded-xl border border-[rgba(243,236,225,0.1)] px-3 py-1.5 text-xs text-[#F3ECE1]"
                  >
                    <span className="text-[#E6A15C] mr-1.5">✦</span>
                    <span>{w.text}</span>
                    <span className="ml-2 text-[10.5px] text-[#7D776F]">
                      {w.signName} · {w.createdAt}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
