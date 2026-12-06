import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from './audio/SoundEngine';
import { ConstellationWalkSection } from './components/ConstellationWalkSection';
import { FloatingStudioBar } from './components/FloatingStudioBar';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HeroSplitSection } from './components/HeroSplitSection';
import { MechanismShowcaseSection } from './components/MechanismShowcaseSection';
import { NightDimmerOverlay } from './components/NightDimmerOverlay';
import { RecommendedScenesSection } from './components/RecommendedScenesSection';
import { SleepCareSection } from './components/SleepCareSection';
import { SoundMixerSection } from './components/SoundMixerSection';
import { StarlightField } from './components/StarlightField';
import {
  CONSTELLATIONS_MAP,
  ConstellationId,
  findBirthdayConstellationId,
  getConstellationGaze,
  SkyGaze,
} from './data/constellations';
import { BUILT_IN_PRESETS, createDefaultMixState, SOUND_TRACKS } from './data/tracks';
import {
  MixPreset,
  MixStateMap,
  SoundId,
  TimerMode,
  TimerState,
} from './types/audio';
import { SectionId } from './types/navigation';
import {
  calculateLocalMoonPhase,
  fetchTodayMoonPhase,
  MoonPhaseInfo,
} from './utils/moonPhase';

const STORAGE_CUSTOM_PRESETS_KEY = 'soundscape_custom_presets_v2';
const STORAGE_LAST_MIX_KEY = 'soundscape_last_mix_v2';
const STORAGE_MASTER_VOL_KEY = 'soundscape_master_vol_v2';
const STORAGE_BIRTHDAY_KEY = 'soundscape_birthday_v1';

const SECTION_IDS: SectionId[] = [
  'recommended-scenes',
  'sound-library',
  'musicbox-3d',
  'birthday-constellation',
  'sleep-care',
];

function loadSavedMix(): MixStateMap {
  try {
    const raw = localStorage.getItem(STORAGE_LAST_MIX_KEY);
    if (!raw) return BUILT_IN_PRESETS[0].tracks;
    const parsed = JSON.parse(raw) as Partial<MixStateMap>;
    const base = createDefaultMixState();
    (Object.keys(base) as SoundId[]).forEach((id) => {
      if (parsed[id]) {
        base[id] = { ...base[id], ...parsed[id] };
      }
    });
    return base;
  } catch {
    return BUILT_IN_PRESETS[0].tracks;
  }
}

function loadMasterVolume(): number {
  try {
    const raw = localStorage.getItem(STORAGE_MASTER_VOL_KEY);
    if (!raw) return 0.75;
    const num = Number(raw);
    return Number.isFinite(num) ? Math.min(1, Math.max(0, num)) : 0.75;
  } catch {
    return 0.75;
  }
}

function loadCustomPresets(): MixPreset[] {
  try {
    const raw = localStorage.getItem(STORAGE_CUSTOM_PRESETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return (parsed as MixPreset[]).map((p) => {
      const merged = createDefaultMixState();
      (Object.keys(merged) as SoundId[]).forEach((id) => {
        if (p.tracks?.[id]) {
          merged[id] = { ...merged[id], ...p.tracks[id] };
        }
      });
      return { ...p, tracks: merged };
    });
  } catch {
    return [];
  }
}

function loadBirthday(): { month: number; day: number } {
  try {
    const raw = localStorage.getItem(STORAGE_BIRTHDAY_KEY);
    if (!raw) return { month: 1, day: 28 };
    const parsed = JSON.parse(raw) as { month?: number; day?: number };
    const month = Math.min(12, Math.max(1, Number(parsed.month) || 1));
    const day = Math.min(31, Math.max(1, Number(parsed.day) || 28));
    return { month, day };
  } catch {
    return { month: 1, day: 28 };
  }
}

export default function App() {
  const initialBday = useMemo(() => loadBirthday(), []);
  const initialConstellationId = useMemo(
    () => findBirthdayConstellationId(initialBday.month, initialBday.day),
    [initialBday.day, initialBday.month]
  );

  const [activeSection, setActiveSection] = useState<SectionId>('recommended-scenes');
  const [mix, setMix] = useState<MixStateMap>(loadSavedMix);
  const [masterVolume, setMasterVolume] = useState<number>(loadMasterVolume);
  const [isPlaying, setIsPlaying] = useState(false);
  const [nightDimmer, setNightDimmer] = useState(false);
  const [customPresets, setCustomPresets] = useState<MixPreset[]>(loadCustomPresets);
  const [activePresetId, setActivePresetId] = useState<string | null>(BUILT_IN_PRESETS[0].id);
  const [livePans, setLivePans] = useState<Partial<Record<SoundId, number>>>({});
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [birthMonth, setBirthMonth] = useState(initialBday.month);
  const [birthDay, setBirthDay] = useState(initialBday.day);
  const [activeConstellationId, setActiveConstellationId] =
    useState<ConstellationId>(initialConstellationId);
  const [moonPhase, setMoonPhase] = useState<MoonPhaseInfo>(() =>
    calculateLocalMoonPhase(new Date())
  );

  const skyGazeRef = useRef<SkyGaze>(getConstellationGaze(initialConstellationId));
  const ambientGlowRef = useRef<HTMLDivElement | null>(null);
  const scrollTimerRef = useRef<number | null>(null);

  const [timer, setTimer] = useState<TimerState>({
    mode: 'sleep',
    durationSeconds: 30 * 60,
    remainingSeconds: 30 * 60,
    isRunning: false,
    isFadingOut: false,
  });

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 3400);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LAST_MIX_KEY, JSON.stringify(mix));
    } catch {
      // ignore storage errors
    }
  }, [mix]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_MASTER_VOL_KEY, String(masterVolume));
    } catch {
      // ignore
    }
  }, [masterVolume]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CUSTOM_PRESETS_KEY, JSON.stringify(customPresets));
    } catch {
      // ignore
    }
  }, [customPresets]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_BIRTHDAY_KEY,
        JSON.stringify({ month: birthMonth, day: birthDay })
      );
    } catch {
      // ignore
    }
  }, [birthMonth, birthDay]);

  useEffect(() => {
    if (isPlaying) {
      soundEngine.syncMix(mix, masterVolume);
    }
  }, [mix, masterVolume, isPlaying]);

  useEffect(() => {
    return soundEngine.subscribeLivePan((pans) => {
      setLivePans(pans);
    });
  }, []);

  useEffect(() => {
    let active = true;
    void fetchTodayMoonPhase().then((info) => {
      if (active) setMoonPhase(info);
    });
    return () => {
      active = false;
      if (scrollTimerRef.current !== null) {
        window.clearTimeout(scrollTimerRef.current);
      }
      soundEngine.dispose();
    };
  }, []);

  // Track visible homepage section accurately by scroll position for real-time GNB & bottom-tab sync
  useEffect(() => {
    let rafId = 0;

    const updateActiveFromScroll = () => {
      rafId = 0;
      const isDesktop = window.innerWidth >= 768;
      const headerEl =
        document.getElementById('site-header') ?? document.querySelector('header');
      const headerHeight =
        headerEl instanceof HTMLElement ? headerEl.offsetHeight : isDesktop ? 92 : 62;
      const activationLine = headerHeight + 36;

      const nearBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 40;
      if (nearBottom) {
        setActiveSection(SECTION_IDS[SECTION_IDS.length - 1]);
        return;
      }

      let current: SectionId = SECTION_IDS[0];
      for (const id of SECTION_IDS) {
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= activationLine) {
          current = id;
        }
      }
      setActiveSection(current);
    };

    const scheduleUpdate = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(updateActiveFromScroll);
    };

    updateActiveFromScroll();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });
    return () => {
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
    };
  }, []);

  // Gentle audio-reactive candlelight / starlight radial glow
  useEffect(() => {
    const glowEl = ambientGlowRef.current;
    if (!glowEl) return;

    const fft = new Uint8Array(new ArrayBuffer(128));
    let rafId = 0;
    let smoothed = 0;

    const tickGlow = () => {
      let target = 0;
      if (isPlaying && soundEngine.getFrequencyData(fft)) {
        let bassSum = 0;
        for (let i = 0; i < 16; i++) {
          bassSum += fft[i];
        }
        target = (bassSum / (16 * 255)) * masterVolume;
      }
      smoothed += (target - smoothed) * 0.12;
      glowEl.style.opacity = String(0.68 + smoothed * 0.28);
      glowEl.style.transform = `scale(${1 + smoothed * 0.03})`;
      rafId = requestAnimationFrame(tickGlow);
    };

    rafId = requestAnimationFrame(tickGlow);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, masterVolume]);

  const activeCount = useMemo(
    () => (Object.values(mix) as Array<MixStateMap[SoundId]>).filter((t) => t.enabled).length,
    [mix]
  );

  const activePresetName = useMemo(() => {
    if (!activePresetId) return null;
    const all = [...BUILT_IN_PRESETS, ...customPresets];
    return all.find((p) => p.id === activePresetId)?.name ?? null;
  }, [activePresetId, customPresets]);

  const handleScrollToSection = useCallback((sectionId: SectionId) => {
    setActiveSection(sectionId);
    if (scrollTimerRef.current !== null) {
      window.clearTimeout(scrollTimerRef.current);
    }

    scrollTimerRef.current = window.setTimeout(() => {
      scrollTimerRef.current = null;
      window.requestAnimationFrame(() => {
        const targetSection = document.getElementById(sectionId);
        if (!targetSection) return;
        const headerEl =
          document.getElementById('site-header') ?? document.querySelector('header');
        const headerHeight =
          headerEl instanceof HTMLElement ? headerEl.offsetHeight : 0;
        const targetPosition = Math.max(
          0,
          targetSection.getBoundingClientRect().top + window.scrollY - headerHeight - 16
        );
        window.scrollTo({ top: targetPosition, behavior: 'smooth' });
      });
    }, 50);
  }, []);

  const handleSelectConstellationId = useCallback((id: ConstellationId) => {
    if (!(id in CONSTELLATIONS_MAP)) return;
    setActiveConstellationId(id);
  }, []);

  const handleChangeBirthday = useCallback(
    (month: number, day: number) => {
      setBirthMonth(month);
      setBirthDay(day);
      const matchedId = findBirthdayConstellationId(month, day);
      setActiveConstellationId(matchedId);
      const c = CONSTELLATIONS_MAP[matchedId];
      if (c) {
        showToast(`${month}월 ${day}일 수호 별자리 '${c.name}'으로 이동합니다.`);
      }
    },
    [showToast]
  );

  const handleSelectBirthdayFromHeader = useCallback(
    (month: number, day: number, id: ConstellationId) => {
      setBirthMonth(month);
      setBirthDay(day);
      if (id in CONSTELLATIONS_MAP) {
        setActiveConstellationId(id);
        const c = CONSTELLATIONS_MAP[id];
        showToast(`'${c.name}' 별자리로 이동했습니다.`);
      }
    },
    [showToast]
  );

  const handleTogglePlay = useCallback(async () => {
    if (!isPlaying) {
      let nextMix = mix;
      if (activeCount === 0) {
        nextMix = JSON.parse(JSON.stringify(BUILT_IN_PRESETS[0].tracks)) as MixStateMap;
        setMix(nextMix);
        setActivePresetId(BUILT_IN_PRESETS[0].id);
      }
      setIsPlaying(true);
      await soundEngine.setPlaying(true, nextMix, masterVolume);
    } else {
      setIsPlaying(false);
      await soundEngine.setPlaying(false, mix, masterVolume);
    }
  }, [isPlaying, mix, masterVolume, activeCount]);

  // 1-Click Honey-Sleep Mode (Activates Rain + Campfire + Rhodes Sleep Mix, opens dimmer, starts sleep timer)
  const activateSleepMode = useCallback(async () => {
    const cozyPreset = BUILT_IN_PRESETS[0];
    const cloned = JSON.parse(JSON.stringify(cozyPreset.tracks)) as MixStateMap;
    setMix(cloned);
    setActivePresetId(cozyPreset.id);
    setNightDimmer(true);
    setIsPlaying(true);
    await soundEngine.setPlaying(true, cloned, masterVolume);

    setTimer((prev) => {
      const mins = prev.mode === 'sleep' ? Math.round(prev.durationSeconds / 60) : 30;
      const secs = mins * 60;
      return {
        mode: 'sleep',
        durationSeconds: secs,
        remainingSeconds: secs,
        isRunning: true,
        isFadingOut: false,
      };
    });

    showToast('꿀잠 취침 모드가 켜졌습니다. 화면을 어둡게 낮추고 수면 타이머를 시작합니다.');
  }, [masterVolume, showToast]);

  const handleToggleNightDimmer = useCallback(() => {
    setNightDimmer((prev) => {
      const next = !prev;
      showToast(
        next ? '야간 취침 딤머 모드를 켰습니다.' : '야간 취침 딤머 모드를 해제했습니다.'
      );
      return next;
    });
  }, [showToast]);

  // Spacebar shortcut for Play/Pause, Escape for Night Dimmer
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape' && nightDimmer) {
        setNightDimmer(false);
        return;
      }
      const target = e.target as HTMLElement | null;
      if (
        e.code === 'Space' &&
        target &&
        !['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'CANVAS'].includes(target.tagName)
      ) {
        e.preventDefault();
        void handleTogglePlay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTogglePlay, nightDimmer]);

  // Sleep & Relaxation Timer Loop (Gentle 10s fade-out before stopping)
  useEffect(() => {
    if (!timer.isRunning) return;

    const interval = window.setInterval(() => {
      setTimer((prev) => {
        if (!prev.isRunning) return prev;
        const nextRemaining = prev.remainingSeconds - 1;

        if (prev.mode === 'sleep' && nextRemaining === 10 && isPlaying) {
          soundEngine.fadeMasterOut(10);
        }

        if (nextRemaining <= 0) {
          if (prev.mode === 'sleep') {
            setIsPlaying(false);
            setNightDimmer(false);
            void soundEngine.setPlaying(false, mix, masterVolume);
            showToast('수면 타이머가 종료되어 사운드를 부드럽게 정지했습니다. 안녕히 주무세요.');
          } else {
            soundEngine.playCompletionChime();
            showToast('휴식 타이머 세션이 완료되었습니다.');
          }
          return {
            ...prev,
            remainingSeconds: prev.durationSeconds,
            isRunning: false,
            isFadingOut: false,
          };
        }

        return {
          ...prev,
          remainingSeconds: nextRemaining,
          isFadingOut: prev.mode === 'sleep' && nextRemaining <= 10 && isPlaying,
        };
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [timer.isRunning, isPlaying, mix, masterVolume, showToast]);

  const handleToggleTrack = async (id: SoundId) => {
    const willEnable = !mix[id].enabled;
    const nextMix: MixStateMap = {
      ...mix,
      [id]: { ...mix[id], enabled: willEnable },
    };
    setMix(nextMix);
    setActivePresetId(null);

    if (willEnable && !isPlaying) {
      setIsPlaying(true);
      await soundEngine.setPlaying(true, nextMix, masterVolume);
    }
  };

  const handleTrackVolumeChange = async (id: SoundId, volume: number) => {
    const shouldAutoEnable = volume > 0 && !mix[id].enabled;
    const nextMix: MixStateMap = {
      ...mix,
      [id]: {
        ...mix[id],
        volume,
        enabled: shouldAutoEnable ? true : mix[id].enabled,
      },
    };
    setMix(nextMix);
    setActivePresetId(null);

    if (shouldAutoEnable && !isPlaying) {
      setIsPlaying(true);
      await soundEngine.setPlaying(true, nextMix, masterVolume);
    }
  };

  const handleTrackPanChange = (id: SoundId, pan: number) => {
    setMix((prev) => ({
      ...prev,
      [id]: { ...prev[id], pan, autoDrift: false },
    }));
    setActivePresetId(null);
  };

  const handleToggleDrift = (id: SoundId) => {
    setMix((prev) => ({
      ...prev,
      [id]: { ...prev[id], autoDrift: !prev[id].autoDrift },
    }));
    setActivePresetId(null);
  };

  const handleSelectPreset = useCallback(
    async (preset: MixPreset) => {
      const cloned = JSON.parse(JSON.stringify(preset.tracks)) as MixStateMap;
      setMix(cloned);
      setActivePresetId(preset.id);
      if (!isPlaying) {
        setIsPlaying(true);
        await soundEngine.setPlaying(true, cloned, masterVolume);
      }
      showToast(`'${preset.name}' 씬을 불러왔습니다.`);
    },
    [isPlaying, masterVolume, showToast]
  );

  const handleSelectPresetById = useCallback(
    (presetId: string) => {
      const found =
        BUILT_IN_PRESETS.find((p) => p.id === presetId) ?? BUILT_IN_PRESETS[0];
      void handleSelectPreset(found);
    },
    [handleSelectPreset]
  );

  const handleSavePreset = (name: string): boolean => {
    const activeNames = SOUND_TRACKS.filter((t) => mix[t.id].enabled).map((t) => t.name);
    const subtitle = activeNames.slice(0, 3).join(' · ') + (activeNames.length > 3 ? ' 외' : '');

    const newPreset: MixPreset = {
      id: `custom-${Date.now()}`,
      name,
      subtitle,
      isBuiltIn: false,
      tracks: JSON.parse(JSON.stringify(mix)) as MixStateMap,
      createdAt: Date.now(),
    };

    setCustomPresets((prev) => [newPreset, ...prev]);
    setActivePresetId(newPreset.id);
    showToast(`'${name}' 프리셋이 저장되었습니다.`);
    return true;
  };

  const handleDeleteCustomPreset = (id: string) => {
    setCustomPresets((prev) => prev.filter((p) => p.id !== id));
    if (activePresetId === id) {
      setActivePresetId(null);
    }
    showToast('저장된 프리셋을 삭제했습니다.');
  };

  const handleResetMix = async () => {
    const empty = createDefaultMixState();
    setMix(empty);
    setActivePresetId(null);
    if (isPlaying) {
      setIsPlaying(false);
      await soundEngine.setPlaying(false, empty, masterVolume);
    }
    showToast('모든 사운드 채널을 초기화했습니다.');
  };

  const handleShuffleMix = async () => {
    const next = createDefaultMixState();
    const ids = SOUND_TRACKS.map((t) => t.id);
    const shuffled = [...ids].sort(() => Math.random() - 0.5);
    const pickCount = 3 + Math.floor(Math.random() * 2);

    shuffled.slice(0, pickCount).forEach((id) => {
      next[id] = {
        enabled: true,
        volume: Number((0.35 + Math.random() * 0.45).toFixed(2)),
        pan: Number((Math.random() * 1.4 - 0.7).toFixed(2)),
        autoDrift: Math.random() > 0.65,
      };
    });

    setMix(next);
    setActivePresetId(null);
    if (!isPlaying) {
      setIsPlaying(true);
      await soundEngine.setPlaying(true, next, masterVolume);
    }
    showToast('새로운 밤하늘 사운드 조합을 생성했습니다.');
  };

  const handleSelectTimer = (mode: TimerMode, minutes: number) => {
    setTimer({
      mode,
      durationSeconds: minutes * 60,
      remainingSeconds: minutes * 60,
      isRunning: false,
      isFadingOut: false,
    });
  };

  const handleToggleTimerRun = async () => {
    if (!timer.isRunning && !isPlaying) {
      let nextMix = mix;
      if (activeCount === 0) {
        nextMix = JSON.parse(JSON.stringify(BUILT_IN_PRESETS[0].tracks)) as MixStateMap;
        setMix(nextMix);
        setActivePresetId(BUILT_IN_PRESETS[0].id);
      }
      setIsPlaying(true);
      await soundEngine.setPlaying(true, nextMix, masterVolume);
    }
    setTimer((prev) => ({ ...prev, isRunning: !prev.isRunning }));
  };

  const handleResetTimer = () => {
    setTimer((prev) => ({
      ...prev,
      remainingSeconds: prev.durationSeconds,
      isRunning: false,
      isFadingOut: false,
    }));
  };

  const handleResetAllSettings = async () => {
    try {
      [
        STORAGE_CUSTOM_PRESETS_KEY,
        STORAGE_LAST_MIX_KEY,
        STORAGE_MASTER_VOL_KEY,
        STORAGE_BIRTHDAY_KEY,
        'soundscape_birthday_atlas_v1',
        'soundscape_wish_stars_v1',
      ].forEach((k) => localStorage.removeItem(k));
    } catch {
      // ignore
    }

    const defaultMix = JSON.parse(JSON.stringify(BUILT_IN_PRESETS[0].tracks)) as MixStateMap;
    const defaultId = findBirthdayConstellationId(1, 28);
    setMix(defaultMix);
    setCustomPresets([]);
    setActivePresetId(BUILT_IN_PRESETS[0].id);
    setMasterVolume(0.75);
    setNightDimmer(false);
    setBirthMonth(1);
    setBirthDay(28);
    setActiveConstellationId(defaultId);
    skyGazeRef.current = getConstellationGaze(defaultId);
    setTimer({
      mode: 'sleep',
      durationSeconds: 30 * 60,
      remainingSeconds: 30 * 60,
      isRunning: false,
      isFadingOut: false,
    });
    if (isPlaying) {
      setIsPlaying(false);
      await soundEngine.setPlaying(false, defaultMix, 0.75);
    }
    showToast('스튜디오의 모든 저장 설정을 초기 상태로 되돌렸습니다.');
  };

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#0D1017] text-[#F3ECE1] flex flex-col">
      {/* Global Twinkling Night-Sky Starfield */}
      <StarlightField isPlaying={isPlaying} />

      {/* Warm Candlelight / Starlight Radial Ambient Glow */}
      <div
        ref={ambientGlowRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 origin-top transition-opacity duration-300"
        style={{
          background:
            'radial-gradient(ellipse 72% 46% at 50% 0%, rgba(230, 161, 92, 0.14) 0%, rgba(28, 36, 62, 0.16) 46%, rgba(13, 16, 23, 0) 78%), radial-gradient(circle at 12% 82%, rgba(56, 82, 134, 0.12) 0%, transparent 50%)',
        }}
      />

      {/* Full-Screen Night Dimmer Mode Overlay */}
      <NightDimmerOverlay
        isOpen={nightDimmer}
        onClose={() => setNightDimmer(false)}
        isPlaying={isPlaying}
        activeMixTitle={activePresetName ?? '나만의 사운드 믹스'}
        timer={timer}
      />

      <div className="relative z-10 flex min-h-screen flex-col">
        <Header
          activeSection={activeSection}
          onScrollToSection={handleScrollToSection}
          nightDimmer={nightDimmer}
          onToggleNightDimmer={handleToggleNightDimmer}
          isPlaying={isPlaying}
          onTogglePlay={() => void handleTogglePlay()}
          birthMonth={birthMonth}
          birthDay={birthDay}
          onSelectBirthdayConstellation={handleSelectBirthdayFromHeader}
          builtInPresets={BUILT_IN_PRESETS}
          customPresets={customPresets}
          activePresetId={activePresetId}
          onSelectPreset={(preset) => void handleSelectPreset(preset)}
          onResetAllSettings={() => void handleResetAllSettings()}
        />

        <main className="w-full flex-1">
          <HeroSplitSection
            isPlaying={isPlaying}
            moonPhase={moonPhase}
            onStartSound={() => void handleTogglePlay()}
            onScrollToSection={handleScrollToSection}
          />

          <RecommendedScenesSection
            builtInPresets={BUILT_IN_PRESETS}
            activePresetId={activePresetId}
            isPlaying={isPlaying}
            onSelectPreset={(preset) => void handleSelectPreset(preset)}
            onActivateSleepMode={() => void activateSleepMode()}
            onScrollToSection={handleScrollToSection}
          />

          <SoundMixerSection
            mix={mix}
            isPlaying={isPlaying}
            builtInPresets={BUILT_IN_PRESETS}
            customPresets={customPresets}
            activePresetId={activePresetId}
            activeCount={activeCount}
            livePans={livePans}
            onToggleTrack={(id) => void handleToggleTrack(id)}
            onVolumeChange={(id, vol) => void handleTrackVolumeChange(id, vol)}
            onPanChange={handleTrackPanChange}
            onToggleDrift={handleToggleDrift}
            onSelectPreset={(preset) => void handleSelectPreset(preset)}
            onSavePreset={handleSavePreset}
            onDeleteCustomPreset={handleDeleteCustomPreset}
            onShuffleMix={() => void handleShuffleMix()}
            onResetMix={() => void handleResetMix()}
          />

          <MechanismShowcaseSection
            isPlaying={isPlaying}
            isSleepTimerRunning={timer.isRunning}
            activeConstellationId={activeConstellationId}
            birthMonth={birthMonth}
            birthDay={birthDay}
            moonPhase={moonPhase}
            onChangeBirthday={handleChangeBirthday}
            onSelectConstellationId={handleSelectConstellationId}
          />

          <ConstellationWalkSection
            skyGazeRef={skyGazeRef}
            activeConstellationId={activeConstellationId}
            onSelectConstellationId={handleSelectConstellationId}
            birthMonth={birthMonth}
            birthDay={birthDay}
            onChangeBirthday={handleChangeBirthday}
            onSelectPresetById={handleSelectPresetById}
            onScrollToSection={handleScrollToSection}
          />

          <SleepCareSection
            timer={timer}
            nightDimmer={nightDimmer}
            isPlaying={isPlaying}
            moonPhase={moonPhase}
            onSelectTimer={handleSelectTimer}
            onToggleTimerRun={() => void handleToggleTimerRun()}
            onResetTimer={handleResetTimer}
            onToggleNightDimmer={handleToggleNightDimmer}
            onActivateSleepMode={() => void activateSleepMode()}
          />
        </main>

        <Footer
          activeSection={activeSection}
          onScrollToSection={handleScrollToSection}
          onResetAllSettings={() => void handleResetAllSettings()}
        />

        <FloatingStudioBar
          activeSection={activeSection}
          onScrollToSection={handleScrollToSection}
          isPlaying={isPlaying}
          nightDimmer={nightDimmer}
          activeCount={activeCount}
          activePresetName={activePresetName}
          masterVolume={masterVolume}
          timer={timer}
          onTogglePlay={() => void handleTogglePlay()}
          onToggleNightDimmer={handleToggleNightDimmer}
          onMasterVolumeChange={setMasterVolume}
          onSelectTimer={handleSelectTimer}
          onToggleTimerRun={() => void handleToggleTimerRun()}
          onOpenSleepCare={() => handleScrollToSection('sleep-care')}
        />

        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="starlight-solid fixed bottom-20 md:bottom-24 right-4 sm:right-6 z-50 rounded-xl border border-[#E6A15C]/45 px-4 py-2.5 text-xs font-medium text-[#F3ECE1] shadow-xl"
          >
            {toastMessage}
          </div>
        )}
      </div>
    </div>
  );
}
