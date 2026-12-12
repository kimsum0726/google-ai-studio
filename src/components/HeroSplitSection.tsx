import { useState } from 'react';
import { ArrowRight, Play, Pause, Sparkles } from 'lucide-react';
import { EmberCanvas } from './EmberCanvas';
import { HERO_SPLIT_IMAGE_PATH } from '../data/tracks';
import { SectionId } from '../types/navigation';
import { MoonPhaseInfo } from '../utils/moonPhase';
import { KoreanCopy } from './KoreanCopy';
import { LunarLiveBadge } from './LunarLiveBadge';
import { MoonPhaseGlyph } from './MoonPhaseGlyph';

interface HeroSplitSectionProps {
  isPlaying: boolean;
  moonPhase: MoonPhaseInfo;
  onStartSound: () => void;
  onScrollToSection: (sectionId: SectionId) => void;
}

function getNightGreeting(): string {
  const hr = new Date().getHours();
  if (hr >= 22 || hr < 4) {
    return '깊어가는 밤, 불빛을 낮추고 모닥불과 오르골 선율로 하루의 피로를 천천히 내려놓으세요.';
  }
  if (hr >= 4 && hr < 9) {
    return '고요한 새벽녘, 부드러운 빗소리와 시냇물 소리로 평온한 아침 휴식을 이어가세요.';
  }
  if (hr >= 18 && hr < 22) {
    return '해가 저문 저녁, 따뜻한 사운드와 별빛 속에서 나만의 편안한 밤을 준비하세요.';
  }
  return '언제든 잠시 숨을 고를 수 있는 아늑한 휴식 공간. 자연의 소리와 별자리가 곁을 지킵니다.';
}

export function HeroSplitSection({
  isPlaying,
  moonPhase,
  onStartSound,
  onScrollToSection,
}: HeroSplitSectionProps) {
  const [greeting] = useState(getNightGreeting);

  return (
    <section
      id="top"
      className="relative w-full overflow-x-clip border-b border-[rgba(243,236,225,0.08)] bg-[#080B12]"
    >
      <div className="mx-auto max-w-[1600px] grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[420px] lg:min-h-[650px]">
        {/* Left 55% (7 cols): Full-Bleed Cinematic Music Box + Campfire Visual */}
        <div className="relative min-h-[210px] sm:min-h-[380px] lg:col-span-7 lg:min-h-[650px] overflow-hidden bg-[#0E131F]">
          <img
            src={HERO_SPLIT_IMAGE_PATH}
            alt="은하수 밤하늘과 따뜻한 벽난로 모닥불 곁에 놓인 빈티지 천체 오르골"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />

          {/* Interactive Campfire Embers */}
          <EmberCanvas />

          {/* Smooth edge blending scrims */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-transparent to-[#080B12]/90 hidden lg:block"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080B12] via-transparent to-transparent lg:hidden"
          />

          {/* Clear AI-Generated Image Disclosure Caption */}
          <div className="pointer-events-none absolute bottom-3 left-3 sm:bottom-5 sm:left-5 z-10 inline-flex items-center gap-1.5 rounded-lg border border-[rgba(243,236,225,0.16)] bg-[#0A0D14]/82 px-2.5 py-1 text-[11px] font-medium text-[#E9E0D2] backdrop-blur-sm">
            <Sparkles className="h-3 w-3 text-[#E6A15C] shrink-0" aria-hidden="true" />
            <span>AI 생성 이미지 (AI-Generated)</span>
          </div>
        </div>

        {/* Right 45% (5 cols): Editorial Brand Typography & Clean CTAs */}
        <div className="relative z-10 flex flex-col justify-center px-4 py-6 sm:px-10 sm:py-10 lg:col-span-5 lg:px-10 xl:px-12 bg-[#080B12]">
          <div className="w-full max-w-2xl space-y-4 sm:space-y-6">
            <div className="space-y-2 sm:space-y-3">
              <p className="text-xs sm:text-sm font-medium tracking-wide text-[#E6A15C]">
                Nightly Sleep Edition
              </p>

              <h1
                className="font-display font-bold tracking-tight text-[#F3ECE1] text-balance leading-[1.12]"
                style={{ fontSize: 'clamp(1.85rem, 3.8vw, 3.5rem)' }}
              >
                Soundscape Studio <span className="text-[#E6A15C]/90 font-normal">|</span> Midnight
              </h1>

              <p className="text-sm sm:text-lg font-medium text-[#E9E0D2] leading-snug text-balance">
                오늘 밤, 가장 포근한 <span className="whitespace-nowrap">소리와 별빛</span>을 덮고 잠드세요
              </p>
            </div>

            <p className="hidden sm:block text-[13px] xl:text-sm leading-relaxed text-[#A8A199] break-keep">
              <KoreanCopy preserveParagraph text={greeting} />
            </p>

            {/* Live Moon Phase Astronomical Status */}
            <div className="border-l-2 border-[#E6A15C]/65 pl-3 sm:pl-3.5 py-0.5 space-y-1 sm:space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 text-xs sm:text-sm font-medium text-[#F6D593]">
                <span className="inline-flex items-center gap-2">
                  <MoonPhaseGlyph ageFrac={moonPhase.ageFrac} size={18} />
                  <span>
                    오늘 밤의 달 · {moonPhase.phaseKo} (밝기 {moonPhase.illuminationPct}%)
                  </span>
                </span>
                <LunarLiveBadge moonPhase={moonPhase} popoverAlign="left" />
              </div>
              <p className="hidden sm:block text-xs leading-relaxed text-[#C7BFA9] text-balance">
                <KoreanCopy text={moonPhase.message} />
              </p>
            </div>

            {/* Two Contrasting Editorial CTAs: Text Link + Capsule Primary Button */}
            <div className="flex flex-wrap items-center gap-4 sm:gap-6 pt-1 sm:pt-2">
              <button
                type="button"
                onClick={onStartSound}
                className="btn-tactile inline-flex min-h-[46px] sm:min-h-[48px] items-center gap-2.5 rounded-full bg-[#E6A15C] px-6 sm:px-7 py-2.5 sm:py-3 text-sm font-semibold text-[#0D1017] shadow-[0_12px_32px_-8px_rgba(230,161,92,0.5)] hover:bg-[#f0b373] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-4 w-4" aria-hidden="true" />
                    <span>사운드 일시정지</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 fill-[#0D1017]" aria-hidden="true" />
                    <span>사운드 시작하기</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onScrollToSection('recommended-scenes')}
                className="group inline-flex min-h-[46px] sm:min-h-[48px] items-center gap-1.5 text-sm font-medium text-[#F3ECE1] underline underline-offset-8 decoration-[rgba(243,236,225,0.35)] hover:text-[#E6A15C] hover:decoration-[#E6A15C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>더 알아보기</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
