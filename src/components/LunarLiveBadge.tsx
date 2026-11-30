import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { MoonPhaseInfo } from '../utils/moonPhase';
import { KoreanCopy } from './KoreanCopy';
import { MoonPhaseGlyph } from './MoonPhaseGlyph';

interface LunarLiveBadgeProps {
  moonPhase: MoonPhaseInfo;
  popoverAlign?: 'left' | 'right';
}

export function LunarLiveBadge({
  moonPhase,
  popoverAlign = 'left',
}: LunarLiveBadgeProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  const clearCloseTimer = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
      clearCloseTimer();
    };
  }, []);

  const handleMouseEnter = () => {
    clearCloseTimer();
    setOpen(true);
  };

  const handleMouseLeave = () => {
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setOpen(false);
    }, 160);
  };

  const fullMoonLabel =
    moonPhase.daysUntilFullMoon < 0.3
      ? '오늘 밤 (0.0일)'
      : `${moonPhase.daysUntilFullMoon.toFixed(1)}일`;

  return (
    <div
      ref={containerRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className="relative inline-flex items-center"
    >
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label="실시간 밤하늘 달 위상 천문 데이터 열기"
        className="inline-flex items-center gap-1.5 rounded-full border border-[#E6A15C]/40 bg-[#141926]/90 px-2.5 py-1 text-[10px] sm:text-[11px] font-medium tracking-wide text-[#F6D593] hover:border-[#E6A15C]/80 hover:bg-[#1B2133] transition-colors cursor-pointer"
      >
        <span
          aria-hidden="true"
          className="animate-live-gold inline-block h-1.5 w-1.5 rounded-full bg-[#F5C66D]"
        />
        <span className="whitespace-nowrap">LIVE SYNC · 오늘 실제 밤하늘 동기화</span>
        <ChevronDown
          className={`h-3 w-3 text-[#E6A15C] transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="오늘 밤 달 위상 천문 데이터"
          className={`starlight-glass absolute top-full z-40 mt-2 w-[min(312px,calc(100vw-2.5rem))] rounded-2xl p-4 text-left shadow-2xl ${
            popoverAlign === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          <div className="flex items-start justify-between gap-3 border-b border-[rgba(243,236,225,0.1)] pb-3">
            <div className="flex items-center gap-2.5">
              <MoonPhaseGlyph
                ageFrac={moonPhase.ageFrac}
                size={34}
                className="shrink-0"
              />
              <div>
                <div className="text-[10px] font-mono-num uppercase tracking-wider text-[#E6A15C]">
                  Lunar Telemetry
                </div>
                <div className="text-sm font-semibold text-[#F3ECE1]">
                  {moonPhase.phaseKo}{' '}
                  <span className="text-xs font-normal text-[#A8A199]">
                    ({moonPhase.phaseEn})
                  </span>
                </div>
              </div>
            </div>
            <span className="text-[10px] font-medium text-[#96B8FF] whitespace-nowrap">
              {moonPhase.source === 'farmsense' ? 'Farmsense Live' : '천문 연산 동기화'}
            </span>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2">
            <div className="rounded-xl border border-[rgba(243,236,225,0.08)] bg-[#0E121D]/85 px-2.5 py-2">
              <div className="text-[10px] text-[#A8A199]">달 밝기 비율</div>
              <div className="mt-0.5 font-mono-num text-sm font-semibold text-[#F6D593]">
                {moonPhase.illuminationPctDecimal}%
              </div>
            </div>
            <div className="rounded-xl border border-[rgba(243,236,225,0.08)] bg-[#0E121D]/85 px-2.5 py-2">
              <div className="text-[10px] text-[#A8A199]">현재 월령</div>
              <div className="mt-0.5 font-mono-num text-sm font-semibold text-[#F3ECE1]">
                {moonPhase.ageDays.toFixed(1)}일
              </div>
            </div>
            <div className="rounded-xl border border-[rgba(243,236,225,0.08)] bg-[#0E121D]/85 px-2.5 py-2">
              <div className="text-[10px] text-[#A8A199]">다음 보름달</div>
              <div className="mt-0.5 font-mono-num text-xs sm:text-sm font-semibold text-[#E6A15C]">
                {fullMoonLabel}
              </div>
            </div>
          </div>

          <p className="mt-2.5 text-[11px] leading-relaxed text-[#C7BFA9] text-balance">
            <KoreanCopy text={moonPhase.message} />
          </p>
        </div>
      )}
    </div>
  );
}
