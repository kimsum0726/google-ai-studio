import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Bookmark, BookmarkPlus, RotateCcw, Shuffle, Sparkles, Trash2 } from 'lucide-react';
import { SOUND_TRACKS } from '../data/tracks';
import { MixPreset, MixStateMap, SoundCategory, SoundId } from '../types/audio';
import { SoundChannelCard } from './SoundChannelCard';

interface SoundMixerSectionProps {
  mix: MixStateMap;
  isPlaying: boolean;
  builtInPresets: MixPreset[];
  customPresets: MixPreset[];
  activePresetId: string | null;
  activeCount: number;
  livePans: Partial<Record<SoundId, number>>;
  onToggleTrack: (id: SoundId) => void;
  onVolumeChange: (id: SoundId, volume: number) => void;
  onPanChange: (id: SoundId, pan: number) => void;
  onToggleDrift: (id: SoundId) => void;
  onSelectPreset: (preset: MixPreset) => void;
  onSavePreset: (name: string) => boolean;
  onDeleteCustomPreset: (id: string) => void;
  onShuffleMix: () => void;
  onResetMix: () => void;
}

type CategoryFilter = '전체' | SoundCategory;
const CATEGORIES: CategoryFilter[] = ['전체', '자연 · 밤', '아늑한 공간', '음악 · 노이즈'];

export function SoundMixerSection({
  mix,
  isPlaying,
  builtInPresets,
  customPresets,
  activePresetId,
  activeCount,
  livePans,
  onToggleTrack,
  onVolumeChange,
  onPanChange,
  onToggleDrift,
  onSelectPreset,
  onSavePreset,
  onDeleteCustomPreset,
  onShuffleMix,
  onResetMix,
}: SoundMixerSectionProps) {
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('전체');
  const [isSaving, setIsSaving] = useState(false);
  const [presetInput, setPresetInput] = useState('');
  const [saveError, setSaveError] = useState<string | null>(null);

  const filteredTracks = useMemo(() => {
    if (categoryFilter === '전체') return SOUND_TRACKS;
    return SOUND_TRACKS.filter((t) => t.category === categoryFilter);
  }, [categoryFilter]);

  const handleConfirmSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = presetInput.trim();
    if (!trimmed) {
      setSaveError('저장할 프리셋 이름을 입력해 주세요.');
      return;
    }
    if (activeCount === 0) {
      setSaveError('최소 1개 이상의 사운드를 켠 뒤 저장해 주세요.');
      return;
    }
    const ok = onSavePreset(trimmed);
    if (ok) {
      setPresetInput('');
      setSaveError(null);
      setIsSaving(false);
    }
  };

  return (
    <section
      id="sound-library"
      className="scroll-mt-[90px] py-10 sm:py-16 lg:py-24 border-b border-[rgba(243,236,225,0.06)]"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 space-y-5 sm:space-y-8">
        {/* Section Header + Global Quick Utilities */}
        <div className="flex flex-col gap-3 sm:gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-1 sm:space-y-1.5 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#E6A15C] font-medium">
              <span>02. 사운드 라이브러리</span>
              <span aria-hidden="true" className="text-[#A8A199]">
                ·
              </span>
              <span className="font-mono-num text-[#D8D1C7]">
                {activeCount} / {SOUND_TRACKS.length} 활성 중
              </span>
              <span aria-hidden="true" className="text-[#A8A199]">
                ·
              </span>
              <span className="text-[#C7BFA9]">모든 카드 이미지는 AI로 생성되었습니다</span>
            </div>
            <h2 className="font-display text-xl sm:text-3xl lg:text-4xl font-semibold tracking-tight text-[#F3ECE1] text-balance">
              포근한 밤을 채우는 14가지 소리
            </h2>
            <p className="text-xs sm:text-base text-[#A8A199] leading-relaxed text-balance">
              <span className="sm:hidden">카드를 터치해 소리를 켜고 볼륨·입체 위치를 조절하세요.</span>
              <span className="hidden sm:inline">
                각 이미지를 눌러 소리를 켜고 볼륨과{' '}
                <span className="whitespace-nowrap">좌우 입체 밸런스(L · C · R)</span>를 조절해
                <br className="desktop-br" />
                {' '}나만의 포근한 <span className="whitespace-nowrap">수면 환경</span>을 완성하세요.
              </span>
            </p>
          </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={onShuffleMix}
            className="btn-tactile inline-flex min-h-[42px] sm:min-h-[48px] items-center gap-1.5 rounded-xl border border-[rgba(243,236,225,0.14)] bg-[#141722]/90 px-3 sm:px-4 text-xs sm:text-sm font-medium text-[#F3ECE1] hover:border-[#E6A15C]/55 whitespace-nowrap cursor-pointer"
          >
            <Shuffle className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#E6A15C]" aria-hidden="true" />
            <span>랜덤 조합</span>
          </button>

          <button
            type="button"
            onClick={onResetMix}
            className="btn-tactile inline-flex min-h-[42px] sm:min-h-[48px] items-center gap-1.5 rounded-xl border border-[rgba(243,236,225,0.14)] bg-[#141722]/90 px-3 sm:px-4 text-xs sm:text-sm font-medium text-[#A8A199] hover:text-[#F3ECE1] whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
            <span>초기화</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsSaving((prev) => !prev);
              setSaveError(null);
            }}
            className="btn-tactile inline-flex min-h-[42px] sm:min-h-[48px] items-center gap-1.5 rounded-xl border border-[#E6A15C]/45 bg-[#E6A15C]/15 px-3 sm:px-4 text-xs sm:text-sm font-semibold text-[#E6A15C] hover:bg-[#E6A15C]/25 whitespace-nowrap cursor-pointer"
          >
            <BookmarkPlus className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
            <span>현재 믹스 저장</span>
          </button>
        </div>
      </div>

      {/* Inline Save Preset Form */}
      {isSaving && (
        <form
          onSubmit={handleConfirmSave}
          className="starlight-glass flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center"
        >
          <label htmlFor="preset-name-input" className="sr-only">
            새 프리셋 이름
          </label>
          <input
            id="preset-name-input"
            type="text"
            maxLength={32}
            value={presetInput}
            onChange={(e) => {
              setPresetInput(e.target.value);
              if (saveError) setSaveError(null);
            }}
            placeholder="프리셋 이름을 입력하세요 (예: 은하수 아래 장작불)"
            className="min-h-[48px] flex-1 rounded-xl border border-[rgba(243,236,225,0.16)] bg-[#0D1017]/90 px-3.5 text-sm text-[#F3ECE1] placeholder:text-[#A8A199]/60 focus:border-[#E6A15C] focus:outline-none"
          />
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="btn-tactile min-h-[48px] rounded-xl bg-[#E6A15C] px-5 text-xs sm:text-sm font-semibold text-[#0D1017] hover:bg-[#eeb06f] whitespace-nowrap cursor-pointer"
            >
              저장하기
            </button>
            <button
              type="button"
              onClick={() => {
                setIsSaving(false);
                setSaveError(null);
              }}
              className="btn-tactile min-h-[48px] rounded-xl border border-[rgba(243,236,225,0.14)] px-4 text-xs sm:text-sm font-medium text-[#A8A199] hover:text-[#F3ECE1] whitespace-nowrap cursor-pointer"
            >
              취소
            </button>
          </div>
          {saveError && <p className="text-xs text-[#F87171] sm:ml-2">{saveError}</p>}
        </form>
      )}

      {/* Curated Scenes & Custom Presets */}
      <div className="space-y-3 sm:space-y-4">
        <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-3">
          {builtInPresets.map((preset) => {
            const isSelected = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreset(preset)}
                className={`btn-tactile group min-h-[58px] sm:min-h-[68px] text-left rounded-2xl p-3 sm:p-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E6A15C] ${
                  isSelected
                    ? 'starlight-glass-active'
                    : 'starlight-glass hover:border-[rgba(243,236,225,0.22)]'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#F3ECE1] group-hover:text-[#E6A15C] transition-colors truncate">
                    <Sparkles className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-[#E6A15C] shrink-0" aria-hidden="true" />
                    <span className="truncate">{preset.name}</span>
                  </span>
                  {isSelected && (
                    <span className="font-mono-num text-[10px] sm:text-[11px] font-semibold text-[#E6A15C] whitespace-nowrap shrink-0">
                      적용됨
                    </span>
                  )}
                </div>
                <p className="mt-1 text-[11px] sm:text-xs text-[#A8A199] truncate">{preset.subtitle}</p>
              </button>
            );
          })}
        </div>

        {customPresets.length > 0 && (
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-xs text-[#A8A199]">
              <Bookmark className="h-3.5 w-3.5 text-[#E6A15C]" aria-hidden="true" />
              <span className="font-medium text-[#F3ECE1]">내가 저장한 밤하늘 조합</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">{customPresets.length}개</span>
            </div>
            <div className="fluid-card-grid gap-3">
              {customPresets.map((preset) => {
                const isSelected = activePresetId === preset.id;
                return (
                  <div
                    key={preset.id}
                    className={`flex min-h-[64px] items-center justify-between gap-2 rounded-2xl p-3.5 ${
                      isSelected ? 'starlight-glass-active' : 'starlight-glass'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectPreset(preset)}
                      className="min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-[#F3ECE1] truncate">
                          {preset.name}
                        </span>
                        {isSelected && (
                          <span className="font-mono-num text-[11px] text-[#E6A15C] shrink-0">
                            적용됨
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-[#A8A199] truncate">{preset.subtitle}</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteCustomPreset(preset.id)}
                      aria-label={`${preset.name} 프리셋 삭제`}
                      className="btn-tactile flex h-11 w-11 items-center justify-center rounded-xl text-[#A8A199] hover:bg-[#0D1017] hover:text-[#F87171] shrink-0 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 border-b border-[rgba(243,236,225,0.1)] pb-2.5 sm:pb-3">
        <div
          role="tablist"
          aria-label="사운드 카테고리 필터"
          className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-[rgba(243,236,225,0.1)] bg-[#10131C] p-1"
        >
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={categoryFilter === cat}
              onClick={() => setCategoryFilter(cat)}
              className={`btn-tactile min-h-[40px] sm:min-h-[44px] rounded-lg px-3 sm:px-4 py-1.5 sm:py-2 text-[11.5px] sm:text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-[#E6A15C] text-[#0D1017] font-semibold'
                  : 'text-[#A8A199] hover:text-[#F3ECE1]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <span className="hidden sm:inline text-xs text-[#A8A199]">
          {filteredTracks.length}개 사운드 표시 중 · 더블클릭으로 팬 중앙 초기화
        </span>
      </div>

      {/* 14-Channel Visual Card Grid (Mobile: 2-Column Compact Grid, Tablet: 2 cols, Desktop: 3 cols) */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3">
        {filteredTracks.map((track, idx) => (
          <motion.div
            key={track.id}
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.12 }}
            transition={{
              duration: 0.48,
              delay: Math.min((idx % 3) * 0.08, 0.24),
              ease: [0.16, 1, 0.3, 1],
            }}
          >
            <SoundChannelCard
              track={track}
              state={mix[track.id]}
              isGlobalPlaying={isPlaying}
              livePan={livePans[track.id]}
              onToggle={onToggleTrack}
              onVolumeChange={onVolumeChange}
              onPanChange={onPanChange}
              onToggleDrift={onToggleDrift}
            />
          </motion.div>
        ))}
        </div>
      </div>
    </section>
  );
}
