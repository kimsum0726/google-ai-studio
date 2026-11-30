import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { TimerState } from '../types/audio';

interface NightDimmerOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  isPlaying: boolean;
  activeMixTitle: string;
  timer: TimerState;
}

function formatClock(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function NightDimmerOverlay({
  isOpen,
  onClose,
  isPlaying,
  activeMixTitle,
  timer,
}: NightDimmerOverlayProps) {
  const [nowStr, setNowStr] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const update = () => {
      const d = new Date();
      setNowStr(
        `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
      );
    };
    update();
    const id = window.setInterval(update, 15000);
    return () => window.clearInterval(id);
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="야간 취침 딤머 모드"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#040302]/93 px-6 text-center transition-opacity duration-500"
    >
      <div className="max-w-sm space-y-6">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#E6A15C]/30 bg-[#E6A15C]/10 text-[#E6A15C]/80">
          <Moon className="h-5 w-5" aria-hidden="true" />
        </div>

        <div className="space-y-1">
          <div className="font-mono-num text-6xl font-semibold tracking-tight text-[#E6A15C]/80">
            {nowStr || '00:00'}
          </div>
          <div className="text-xs text-[#8A7D6B]">
            {isPlaying ? `${activeMixTitle} 재생 중` : '일시정지 상태'}
          </div>
        </div>

        <div className="rounded-2xl border border-[#E6A15C]/20 bg-[#0D0A08]/90 px-5 py-4 space-y-1">
          <div className="text-[11px] text-[#8A7D6B]">
            {timer.isRunning ? '남은 수면 타이머' : '수면 타이머 대기'}
          </div>
          <div className="font-mono-num text-2xl font-semibold text-[#D69B5C]/85">
            {formatClock(timer.remainingSeconds)}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="btn-tactile inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#E6A15C]/35 bg-[#14100C] px-6 text-xs sm:text-sm font-medium text-[#E6A15C]/90 hover:bg-[#1E1711] cursor-pointer"
        >
          <Sun className="h-4 w-4" aria-hidden="true" />
          <span>취침 딤머 해제</span>
        </button>
      </div>
    </div>
  );
}
