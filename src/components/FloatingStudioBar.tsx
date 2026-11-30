import { useEffect, useRef } from 'react';
import {
  Compass,
  Home,
  Moon,
  Pause,
  Play,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { soundEngine } from '../audio/SoundEngine';
import { TimerMode, TimerState } from '../types/audio';
import { GNB_ITEMS, SectionId } from '../types/navigation';

interface FloatingStudioBarProps {
  activeSection: SectionId;
  onScrollToSection: (sectionId: SectionId) => void;
  isPlaying: boolean;
  nightDimmer: boolean;
  activeCount: number;
  activePresetName: string | null;
  masterVolume: number;
  timer: TimerState;
  onTogglePlay: () => void;
  onToggleNightDimmer: () => void;
  onMasterVolumeChange: (val: number) => void;
  onSelectTimer: (mode: TimerMode, minutes: number) => void;
  onToggleTimerRun: () => void;
  onOpenSleepCare: () => void;
}

function formatClock(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function renderMobileTabIcon(id: SectionId, isActive: boolean) {
  const cls = `h-[18px] w-[18px] transition-colors ${
    isActive ? 'text-[#E6A15C]' : 'text-[#A8A199]'
  }`;
  switch (id) {
    case 'recommended-scenes':
      return <Home className={cls} aria-hidden="true" />;
    case 'sound-library':
      return <SlidersHorizontal className={cls} aria-hidden="true" />;
    case 'musicbox-3d':
      return <Compass className={cls} aria-hidden="true" />;
    case 'birthday-constellation':
      return <Sparkles className={cls} aria-hidden="true" />;
    case 'sleep-care':
      return <Moon className={cls} aria-hidden="true" />;
  }
}

export function FloatingStudioBar({
  activeSection,
  onScrollToSection,
  isPlaying,
  nightDimmer,
  activeCount,
  activePresetName,
  masterVolume,
  timer,
  onTogglePlay,
  onToggleNightDimmer,
  onMasterVolumeChange,
  onToggleTimerRun,
  onOpenSleepCare,
}: FloatingStudioBarProps) {
  const volPercent = Math.round(masterVolume * 100);
  const rippleDesktopRef = useRef<HTMLSpanElement | null>(null);
  const rippleMobileRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const updateRipple = (scale: string, opacity: string) => {
      if (rippleDesktopRef.current) {
        rippleDesktopRef.current.style.transform = scale;
        rippleDesktopRef.current.style.opacity = opacity;
      }
      if (rippleMobileRef.current) {
        rippleMobileRef.current.style.transform = scale;
        rippleMobileRef.current.style.opacity = opacity;
      }
    };

    if (!isPlaying) {
      updateRipple('scale(1)', '0');
      return;
    }

    const fft = new Uint8Array(new ArrayBuffer(128));
    let rafId = 0;
    let smoothed = 0;

    const tick = () => {
      let energy = 0;
      if (soundEngine.getFrequencyData(fft)) {
        let sum = 0;
        for (let i = 0; i < 16; i++) sum += fft[i];
        energy = (sum / (16 * 255)) * masterVolume;
      }
      smoothed += (energy - smoothed) * 0.1;
      updateRipple(
        `scale(${1.04 + smoothed * 0.35})`,
        String(0.2 + smoothed * 0.55)
      );
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, masterVolume]);

  const handleMobileTabClick = (id: SectionId) => {
    if (id === 'recommended-scenes') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      onScrollToSection('recommended-scenes');
      return;
    }
    onScrollToSection(id);
  };

  return (
    <>
      {/* PC & Tablet (>=768px): Right-Docked Studio Control Bar */}
      <aside
        aria-label="PC·태블릿 사운드 스튜디오 컨트롤 바"
        className="hidden md:block fixed right-5 bottom-5 z-40 max-w-[calc(100vw-2.5rem)] pointer-events-none"
      >
        <div className="starlight-glass pointer-events-auto flex items-center gap-3.5 rounded-2xl px-4 py-2.5 shadow-2xl">
          {/* Play / Pause + Preset Info */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative flex h-12 w-12 items-center justify-center shrink-0">
              <span
                ref={rippleDesktopRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-xl border border-[#E6A15C]/65 transition-opacity duration-300"
              />
              <button
                type="button"
                onClick={onTogglePlay}
                aria-label={isPlaying ? '마스터 사운드 일시정지' : '마스터 사운드 재생'}
                className={`btn-tactile relative z-10 flex h-12 w-12 items-center justify-center rounded-xl cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E6A15C] ${
                  isPlaying
                    ? 'bg-[#E6A15C] text-[#0D1017] shadow-[0_0_18px_-2px_rgba(230,161,92,0.6)]'
                    : 'border border-[rgba(243,236,225,0.18)] bg-[#141722] text-[#F3ECE1] hover:border-[#E6A15C]'
                }`}
              >
                {isPlaying ? (
                  <Pause className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Play className="h-5 w-5 translate-x-0.5" aria-hidden="true" />
                )}
              </button>
            </div>

            <div className="min-w-0 max-w-[160px]">
              <div className="truncate text-xs font-semibold text-[#F3ECE1]">
                {activePresetName ?? '나만의 사운드 믹스'}
              </div>
              <div className="text-[11px] text-[#A8A199] truncate">
                {isPlaying ? '재생 중' : '일시정지'}
                <span className="mx-1.5" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono-num text-[#E6A15C]">{activeCount}채널</span>
              </div>
            </div>
          </div>

          {/* Master Volume */}
          <div className="flex items-center gap-2 border-l border-[rgba(243,236,225,0.1)] pl-3 shrink-0">
            <button
              type="button"
              onClick={() => onMasterVolumeChange(masterVolume > 0 ? 0 : 0.75)}
              aria-label={masterVolume === 0 ? '음소거 해제' : '음소거'}
              className="flex h-10 w-10 items-center justify-center rounded-lg text-[#A8A199] hover:text-[#F3ECE1] cursor-pointer"
            >
              {masterVolume === 0 ? (
                <VolumeX className="h-4 w-4 text-[#A8A199]" aria-hidden="true" />
              ) : (
                <Volume2 className="h-4 w-4 text-[#E6A15C]" aria-hidden="true" />
              )}
            </button>

            <div className="relative flex w-24 lg:w-28 items-center">
              <div className="starlight-well pointer-events-none absolute inset-x-0 h-1.5 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#E6A15C]"
                  style={{ width: `${volPercent}%` }}
                />
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={volPercent}
                onChange={(e) => onMasterVolumeChange(Number(e.target.value) / 100)}
                aria-label="마스터 볼륨"
                className="starlight-slider relative z-10 w-full"
              />
            </div>

            <span className="font-mono-num w-9 text-right text-[11px] font-medium text-[#D8D1C7]">
              {volPercent}%
            </span>
          </div>

          {/* Timer Readout & Night Dimmer Quick Actions */}
          <div className="flex items-center gap-2 border-l border-[rgba(243,236,225,0.1)] pl-3 shrink-0">
            <button
              type="button"
              onClick={onOpenSleepCare}
              className="text-left hover:opacity-85 transition-opacity cursor-pointer"
            >
              <div className="text-[10px] text-[#A8A199]">
                {timer.mode === 'sleep' ? '취침 페이드아웃' : '휴식 타이머'}
              </div>
              <div className="font-mono-num text-xs font-semibold text-[#F3ECE1]">
                {formatClock(timer.remainingSeconds)}
              </div>
            </button>

            <button
              type="button"
              onClick={onToggleTimerRun}
              className="btn-tactile min-h-[38px] rounded-xl border border-[rgba(243,236,225,0.16)] bg-[#141722] px-3 text-[11px] font-medium text-[#F3ECE1] hover:border-[#E6A15C] cursor-pointer whitespace-nowrap"
            >
              {timer.isRunning ? '정지' : '시작'}
            </button>

            <button
              type="button"
              onClick={onToggleNightDimmer}
              aria-pressed={nightDimmer}
              aria-label="야간 취침 딤머 토글"
              className={`btn-tactile flex h-10 w-10 items-center justify-center rounded-xl transition-colors cursor-pointer ${
                nightDimmer
                  ? 'bg-[#E6A15C] text-[#0D1017]'
                  : 'border border-[rgba(243,236,225,0.16)] bg-[#141722] text-[#D8D1C7] hover:border-[#E6A15C] hover:text-[#E6A15C]'
              }`}
            >
              <Moon className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile (<768px): Thumb-Friendly Unified Mini Player + 5-Tab Bottom Navigation Bar */}
      <aside
        aria-label="모바일 전용 하단 미니 플레이어 및 탐색 바"
        className="md:hidden fixed inset-x-0 bottom-0 z-40 border-t border-[rgba(243,236,225,0.14)] bg-[#0A0D14]/96 backdrop-blur-md shadow-[0_-12px_32px_rgba(3,5,12,0.75)]"
      >
        {/* Top Row: Integrated Mini Player */}
        <div className="flex items-center justify-between gap-2.5 border-b border-[rgba(243,236,225,0.08)] px-3 py-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="relative flex h-12 w-12 items-center justify-center shrink-0">
              <span
                ref={rippleMobileRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-xl border border-[#E6A15C]/65 transition-opacity duration-300"
              />
              <button
                type="button"
                onClick={onTogglePlay}
                aria-label={isPlaying ? '마스터 사운드 일시정지' : '마스터 사운드 재생'}
                className={`btn-tactile relative z-10 flex h-12 w-12 items-center justify-center rounded-xl cursor-pointer ${
                  isPlaying
                    ? 'bg-[#E6A15C] text-[#0D1017] shadow-[0_0_16px_-2px_rgba(230,161,92,0.55)]'
                    : 'border border-[rgba(243,236,225,0.18)] bg-[#141722] text-[#F3ECE1]'
                }`}
              >
                {isPlaying ? (
                  <Pause className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Play className="h-5 w-5 translate-x-0.5" aria-hidden="true" />
                )}
              </button>
            </div>

            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-[#F3ECE1]">
                {activePresetName ?? '나만의 사운드 믹스'}
              </div>
              <div className="text-[11px] text-[#A8A199] truncate">
                {isPlaying ? '재생 중' : '일시정지'} ·{' '}
                <span className="font-mono-num text-[#E6A15C]">{activeCount}채널</span>
                {timer.isRunning && (
                  <span className="font-mono-num ml-1.5 text-[#D8D1C7]">
                    ({formatClock(timer.remainingSeconds)})
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onMasterVolumeChange(masterVolume > 0 ? 0 : 0.75)}
              aria-label={masterVolume === 0 ? '음소거 해제' : '음소거'}
              className="flex h-12 w-12 items-center justify-center rounded-xl border border-[rgba(243,236,225,0.12)] bg-[#121622] text-[#D8D1C7] cursor-pointer"
            >
              {masterVolume === 0 ? (
                <VolumeX className="h-4 w-4 text-[#A8A199]" aria-hidden="true" />
              ) : (
                <Volume2 className="h-4 w-4 text-[#E6A15C]" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={onToggleNightDimmer}
              aria-pressed={nightDimmer}
              aria-label="야간 취침 딤머 토글"
              className={`inline-flex h-12 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold whitespace-nowrap cursor-pointer ${
                nightDimmer
                  ? 'bg-[#E6A15C] text-[#0D1017]'
                  : 'border border-[rgba(243,236,225,0.14)] bg-[#121622] text-[#F3ECE1]'
              }`}
            >
              <Moon className="h-4 w-4" aria-hidden="true" />
              <span>딤머</span>
            </button>
          </div>
        </div>

        {/* Bottom Row: 5-Tab Mobile Fixed Navigation (홈 · 사운드 · 3D · 별자리 · 수면케어) */}
        <nav
          aria-label="모바일 하단 섹션 탭"
          className="grid grid-cols-5 items-stretch px-1 pb-[env(safe-area-inset-bottom)]"
        >
          {GNB_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleMobileTabClick(item.id)}
                className={`relative flex min-h-[54px] flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#E6A15C] font-semibold'
                    : 'text-[#A8A199] hover:text-[#F3ECE1]'
                }`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 inset-x-3 h-[2px] rounded-full bg-[#E6A15C]"
                  />
                )}
                {renderMobileTabIcon(item.id, isActive)}
                <span className="whitespace-nowrap">{item.mobileLabel}</span>
              </button>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
