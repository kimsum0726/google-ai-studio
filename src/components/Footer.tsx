import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { GNB_ITEMS, SectionId } from '../types/navigation';

interface FooterProps {
  activeSection: SectionId;
  onScrollToSection: (sectionId: SectionId) => void;
  onResetAllSettings: () => void;
}

export function Footer({
  activeSection,
  onScrollToSection,
  onResetAllSettings,
}: FooterProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <footer className="border-t border-[rgba(243,236,225,0.1)] bg-[#0A0C12]/85 pt-8 pb-24 sm:pt-12 md:pb-28">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 space-y-6 sm:space-y-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:items-start">
          {/* Brand Slogan */}
          <div className="space-y-2.5 md:col-span-5">
            <div className="font-display text-lg font-bold tracking-[0.04em] text-[#F3ECE1]">
              SOUNDSCAPE
            </div>
            <p className="text-xs sm:text-sm leading-relaxed text-[#A8A199] max-w-lg text-balance">
              깊은 밤하늘의 별빛과 따뜻한 모닥불, 실시간 입체 사운드가 어우러지는
              <br className="desktop-br" />
              {' '}감성 수면·휴식 브랜드 스튜디오입니다.
            </p>
            <p className="text-[11px] text-[#7D776F]">
              Web Audio API 실시간 오디오 합성 엔진 · 외부 스트리밍 지연 없이 즉시 재생
            </p>
          </div>

          {/* Quick Section Links */}
          <div className="space-y-2.5 md:col-span-4">
            <div className="text-xs font-semibold text-[#F3ECE1]">섹션 바로가기</div>
            <nav aria-label="푸터 섹션 이동" className="grid grid-cols-2 gap-y-2 gap-x-4 text-xs">
              {GNB_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onScrollToSection(item.id)}
                  className={`text-left transition-colors cursor-pointer ${
                    activeSection === item.id
                      ? 'text-[#E6A15C] font-semibold'
                      : 'text-[#A8A199] hover:text-[#F3ECE1]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>
          </div>

          {/* Settings Reset Control */}
          <div className="space-y-2.5 md:col-span-3 md:text-right">
            <div className="text-xs font-semibold text-[#F3ECE1]">스튜디오 데이터</div>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="btn-tactile inline-flex min-h-[48px] md:min-h-[44px] items-center gap-1.5 rounded-xl border border-[rgba(243,236,225,0.14)] bg-[#141722] px-4 text-xs font-medium text-[#A8A199] hover:border-[#E6A15C]/50 hover:text-[#F3ECE1] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>설정 초기화</span>
              </button>
            ) : (
              <div className="inline-flex flex-wrap items-center gap-2 md:justify-end">
                <button
                  type="button"
                  onClick={() => {
                    onResetAllSettings();
                    setConfirmReset(false);
                  }}
                  className="btn-tactile min-h-[48px] md:min-h-[44px] rounded-xl bg-[#E6A15C] px-3.5 text-xs font-semibold text-[#0D1017] cursor-pointer"
                >
                  초기화 확인
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="btn-tactile min-h-[48px] md:min-h-[44px] rounded-xl border border-[rgba(243,236,225,0.14)] px-3.5 text-xs text-[#A8A199] hover:text-[#F3ECE1] cursor-pointer"
                >
                  취소
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="border-t border-[rgba(243,236,225,0.08)] pt-5 flex flex-col gap-1.5 text-[11px] text-[#7D776F] sm:flex-row sm:items-center sm:justify-between">
          <span>© 2026 Soundscape Studio. All nights reserved.</span>
          <span className="text-[#9E978D]">
            Lunar Phase Data synced via Farmsense Astronomy API
          </span>
        </div>
      </div>
    </footer>
  );
}
