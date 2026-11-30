import { motion } from 'motion/react';
import { Moon, Pause, Play, Sparkles } from 'lucide-react';
import { MixPreset } from '../types/audio';
import { SectionId } from '../types/navigation';
import { KoreanCopy } from './KoreanCopy';

interface RecommendedScenesSectionProps {
  builtInPresets: MixPreset[];
  activePresetId: string | null;
  isPlaying: boolean;
  onSelectPreset: (preset: MixPreset) => void;
  onActivateSleepMode: () => void;
  onScrollToSection: (sectionId: SectionId) => void;
}

export function RecommendedScenesSection({
  builtInPresets,
  activePresetId,
  isPlaying,
  onSelectPreset,
  onActivateSleepMode,
  onScrollToSection,
}: RecommendedScenesSectionProps) {
  return (
    <section
      id="recommended-scenes"
      className="scroll-mt-16 md:scroll-mt-28 py-10 sm:py-16 lg:py-24 border-b border-[rgba(243,236,225,0.06)]"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 space-y-5 sm:space-y-10">
        <div className="flex flex-col gap-3 sm:gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-1.5 sm:space-y-2 max-w-3xl">
            <div className="text-xs font-medium text-[#E6A15C]">
              01. 추천 수면 씬
            </div>
            <h2 className="font-display text-xl sm:text-3xl lg:text-4xl font-semibold tracking-tight text-[#F3ECE1] text-balance">
              오늘 밤 기분에 맞춘 에디터 추천 사운드 씬
            </h2>
            <p className="text-xs sm:text-base leading-relaxed text-[#A8A199] text-balance">
              <span className="sm:hidden">원클릭으로 엄선된 수면 사운드 조합을 바로 재생하세요.</span>
              <span className="hidden sm:inline">
                복잡한 설정 없이 단 한 번의 클릭으로{' '}
                <span className="whitespace-nowrap">비 오는 심야 카페</span>부터{' '}
                <span className="whitespace-nowrap">은하수 밤기차</span>까지
                <br className="desktop-br" />
                {' '}완성도 높은{' '}
                <span className="whitespace-nowrap">수면 사운드 조합</span>을 즉시 감상할 수 있습니다.
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={onActivateSleepMode}
              className="btn-tactile inline-flex min-h-[42px] sm:min-h-[48px] items-center gap-2 rounded-full border border-[#E6A15C]/55 bg-[#E6A15C]/14 px-4 sm:px-5 text-xs sm:text-sm font-semibold text-[#E6A15C] hover:bg-[#E6A15C]/24 cursor-pointer whitespace-nowrap"
            >
              <Moon className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
              <span>꿀잠 취침 딤머 바로 켜기</span>
            </button>
            <button
              type="button"
              onClick={() => onScrollToSection('sound-library')}
              className="inline-flex min-h-[42px] sm:min-h-[48px] items-center text-xs sm:text-sm font-medium text-[#D8D1C7] hover:text-[#E6A15C] underline underline-offset-4 cursor-pointer whitespace-nowrap"
            >
              14개 채널 직접 믹싱하기 →
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3">
          {builtInPresets.map((preset, idx) => {
            const isActive = activePresetId === preset.id && isPlaying;
            return (
              <motion.button
                key={preset.id}
                type="button"
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.45, delay: idx * 0.08, ease: [0.16, 1, 0.3, 1] }}
                onClick={() => onSelectPreset(preset)}
                className={`btn-tactile group flex min-h-[108px] sm:min-h-[146px] flex-col justify-between rounded-2xl p-3.5 sm:p-6 text-left cursor-pointer ${
                  isActive
                    ? 'starlight-glass-active'
                    : 'starlight-glass hover:border-[rgba(243,236,225,0.24)]'
                }`}
              >
                <div className="flex items-start justify-between gap-1.5 sm:gap-2">
                  <div className="space-y-1 sm:space-y-1.5 min-w-0">
                    <span className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-medium text-[#E6A15C]">
                      <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>SCENE 0{idx + 1}</span>
                    </span>
                    <h3 className="font-display text-sm sm:text-lg font-semibold text-[#F3ECE1] group-hover:text-[#E6A15C] transition-colors text-balance">
                      <KoreanCopy text={preset.name} />
                    </h3>
                  </div>

                  <span
                    className={`flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-full shrink-0 transition-colors ${
                      isActive
                        ? 'bg-[#E6A15C] text-[#0D1017]'
                        : 'border border-[rgba(243,236,225,0.16)] bg-[#10141F] text-[#D8D1C7] group-hover:border-[#E6A15C]/60'
                    }`}
                  >
                    {isActive ? (
                      <Pause className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                    ) : (
                      <Play className="h-3.5 w-3.5 sm:h-4 sm:w-4 translate-x-0.5" aria-hidden="true" />
                    )}
                  </span>
                </div>

                <p className="text-[11px] sm:text-xs leading-relaxed text-[#A8A199] truncate sm:whitespace-normal text-balance">
                  {preset.subtitle}
                </p>
              </motion.button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
