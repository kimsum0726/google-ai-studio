import { useState } from 'react';
import { MoveHorizontal, Power, Volume2 } from 'lucide-react';
import { SoundId, SoundTrackDef, TrackMixState } from '../types/audio';
import { EqualizerWave } from './EqualizerWave';
import { KoreanCopy } from './KoreanCopy';

interface SoundChannelCardProps {
  track: SoundTrackDef;
  state: TrackMixState;
  isGlobalPlaying: boolean;
  livePan?: number;
  onToggle: (id: SoundId) => void;
  onVolumeChange: (id: SoundId, volume: number) => void;
  onPanChange: (id: SoundId, pan: number) => void;
  onToggleDrift: (id: SoundId) => void;
}

const RAIN_DROPS = [
  { left: '14%', delay: '0s', duration: '1.6s' },
  { left: '29%', delay: '0.45s', duration: '1.85s' },
  { left: '46%', delay: '0.2s', duration: '1.55s' },
  { left: '63%', delay: '0.8s', duration: '1.9s' },
  { left: '78%', delay: '0.35s', duration: '1.7s' },
  { left: '89%', delay: '1.05s', duration: '1.65s' },
];

function formatPanLabel(pan: number): string {
  const pct = Math.round(pan * 100);
  if (Math.abs(pct) <= 3) return 'CENTER';
  return pct < 0 ? `L ${Math.abs(pct)}` : `R ${pct}`;
}

/**
 * Bespoke Midnight Starlight SVG artwork for cafe & pencil cards (plus graceful fallback if any img fails)
 */
function FallbackSceneArt({ id }: { id: SoundId }) {
  if (id === 'cafe') {
    return (
      <svg
        viewBox="0 0 320 200"
        className="h-full w-full"
        aria-hidden="true"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id="cafeBg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0E1320" />
            <stop offset="100%" stopColor="#1E1A22" />
          </linearGradient>
          <radialGradient id="cafeLamp" cx="50%" cy="30%" r="45%">
            <stop offset="0%" stopColor="#E8A856" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#E8A856" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="320" height="200" fill="url(#cafeBg)" />
        <rect width="320" height="200" fill="url(#cafeLamp)" />
        <circle cx="52" cy="36" r="1.4" fill="#F4EFE6" opacity="0.7" />
        <circle cx="92" cy="24" r="1" fill="#F4EFE6" opacity="0.5" />
        <circle cx="268" cy="40" r="1.5" fill="#E8A856" opacity="0.8" />
        <line x1="160" y1="0" x2="160" y2="52" stroke="#A7AFC0" strokeWidth="1.5" opacity="0.4" />
        <path d="M144 52 Q160 40 176 52 Z" fill="#2A2420" stroke="#E8A856" strokeWidth="1" />
        <circle cx="160" cy="59" r="7" fill="#E8A856" opacity="0.9" />
        <rect x="0" y="150" width="320" height="50" fill="#181312" />
        <path d="M132 130 h44 v18 a18 18 0 0 1 -44 0 z" fill="#F4EFE6" opacity="0.92" />
        <path d="M176 135 a7 7 0 0 1 0 12" fill="none" stroke="#F4EFE6" strokeWidth="3" opacity="0.9" />
        <ellipse cx="154" cy="167" rx="34" ry="5" fill="#E8A856" opacity="0.22" />
        <path d="M146 122 q-4 -10 2 -18" fill="none" stroke="#E8A856" strokeWidth="1.5" opacity="0.5" strokeLinecap="round" />
        <path d="M158 120 q4 -12 -1 -20" fill="none" stroke="#F4EFE6" strokeWidth="1.4" opacity="0.4" strokeLinecap="round" />
      </svg>
    );
  }

  if (id === 'pencil') {
    return (
      <svg
        viewBox="0 0 320 200"
        className="h-full w-full"
        aria-hidden="true"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id="deskBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#101524" />
            <stop offset="100%" stopColor="#1A1822" />
          </linearGradient>
          <radialGradient id="lampGlow" cx="72%" cy="28%" r="55%">
            <stop offset="0%" stopColor="#E8A856" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#E8A856" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="320" height="200" fill="url(#deskBg)" />
        <rect width="320" height="200" fill="url(#lampGlow)" />
        <rect x="64" y="54" width="170" height="122" rx="8" fill="#F4EFE6" opacity="0.92" transform="rotate(-6 150 115)" />
        <line x1="92" y1="84" x2="206" y2="72" stroke="#94A3B8" strokeWidth="1" opacity="0.5" />
        <line x1="94" y1="104" x2="208" y2="92" stroke="#94A3B8" strokeWidth="1" opacity="0.5" />
        <line x1="96" y1="124" x2="180" y2="115" stroke="#94A3B8" strokeWidth="1" opacity="0.5" />
        <g transform="translate(154 114) rotate(-28)">
          <rect x="-65" y="-5" width="115" height="10" rx="2" fill="#E8A856" />
          <polygon points="50,-5 66,0 50,5" fill="#F4EFE6" />
          <polygon points="60,-2 66,0 60,2" fill="#1E293B" />
          <rect x="-74" y="-5" width="10" height="10" rx="2" fill="#D97757" />
        </g>
      </svg>
    );
  }

  return (
    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#131724] via-[#1B2030] to-[#12151F]">
      <Volume2 className="h-8 w-8 text-[#E8A856]/60" aria-hidden="true" />
    </div>
  );
}

export function SoundChannelCard({
  track,
  state,
  isGlobalPlaying,
  livePan,
  onToggle,
  onVolumeChange,
  onPanChange,
  onToggleDrift,
}: SoundChannelCardProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const volumePercent = Math.round(state.volume * 100);
  const displayedPan =
    state.enabled && state.autoDrift && livePan !== undefined ? livePan : state.pan;
  const panSliderValue = Math.round(displayedPan * 100);
  const isActivelySounding = state.enabled && isGlobalPlaying;

  return (
    <article
      className={`group relative flex flex-col overflow-hidden rounded-2xl transition-all duration-200 ${
        state.enabled
          ? 'starlight-glass-active'
          : 'starlight-glass hover:border-[rgba(243,236,225,0.22)]'
      }`}
    >
      {/* Slow Audio-Reactive Sound Ripple Ring around Active Card */}
      {isActivelySounding && (
        <span
          aria-hidden="true"
          className="animate-sound-ripple pointer-events-none absolute inset-0 rounded-2xl border border-[#E6A15C]/45"
        />
      )}

      {/* Top Visual Image Slot (Clickable to toggle channel) */}
      <button
        type="button"
        onClick={() => onToggle(track.id)}
        aria-pressed={state.enabled}
        aria-label={`${track.name} ${state.enabled ? '끄기' : '켜기'}`}
        className="relative h-24 min-h-[96px] sm:h-auto sm:min-h-[160px] sm:aspect-[4/3] w-full overflow-hidden text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#E6A15C]"
      >
        {track.image && !imgFailed ? (
          <img
            src={track.image}
            alt={`${track.name} 분위기 배경 이미지`}
            width={640}
            height={480}
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className={`h-full w-full object-cover transition-transform duration-500 ${
              state.enabled ? 'scale-105 brightness-105' : 'group-hover:scale-105 brightness-75'
            }`}
          />
        ) : (
          <div className="h-full w-full transition-transform duration-500 group-hover:scale-105">
            <FallbackSceneArt id={track.id} />
          </div>
        )}

        {/* Ambient Falling Raindrops on Active Rain Card */}
        {state.enabled && (track.id === 'rain' || track.id === 'stream') && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            {RAIN_DROPS.map((drop, i) => (
              <span
                key={i}
                className="animate-rain-drop absolute top-0 h-8 w-[1.5px] rounded-full bg-gradient-to-b from-transparent via-[#F3ECE1]/65 to-transparent"
                style={{
                  left: drop.left,
                  animationDelay: drop.delay,
                  animationDuration: drop.duration,
                }}
              />
            ))}
          </div>
        )}

        {/* Breathing Warm Amber Campfire Glow on Active Fireplace Card */}
        {state.enabled && track.id === 'fireplace' && (
          <div
            aria-hidden="true"
            className="animate-campfire-glow pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 68%, rgba(230, 161, 92, 0.42) 0%, rgba(255, 130, 50, 0.14) 48%, transparent 75%)',
            }}
          />
        )}

        {/* Measured Gradient Scrim for 4.5:1+ Legibility */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#10131C] via-[#10131C]/42 to-transparent"
        />

        {/* Top-Left AI Image Disclosure Label */}
        <span className="pointer-events-none absolute top-2 left-2 sm:top-3 sm:left-3 rounded-md border border-[rgba(243,236,225,0.16)] bg-[#0A0D14]/78 px-1.5 py-0.5 text-[9.5px] sm:text-[10px] font-medium text-[#D8D1C7]">
          AI 이미지
        </span>

        {/* Top-Right Power & Live Wave Indicator Button */}
        <div
          className={`absolute top-2 right-2 sm:top-3 sm:right-3 inline-flex min-h-[26px] sm:min-h-[32px] items-center gap-1.5 rounded-lg px-2 py-0.5 sm:px-2.5 sm:py-1 text-[10px] sm:text-[11px] font-semibold transition-colors ${
            state.enabled
              ? 'bg-[#E6A15C] text-[#0D1017] shadow-[0_0_18px_rgba(230,161,92,0.62)]'
              : 'bg-[#0D1017]/82 text-[#D8D1C7] border border-[rgba(243,236,225,0.16)]'
          }`}
        >
          {state.enabled ? (
            <EqualizerWave active={isActivelySounding} tone="dark" size="sm" />
          ) : (
            <Power className="h-2.5 w-2.5 sm:h-3 sm:w-3" aria-hidden="true" />
          )}
          <span>{state.enabled ? '재생 중' : '켜기'}</span>
        </div>

        {/* Bottom Overlay Title & Unboxed Category Metadata */}
        <div className="absolute inset-x-0 bottom-0 p-2.5 sm:p-4">
          <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] text-[#D8D1C7]">
            <span className="truncate">{track.category}</span>
            <span aria-hidden="true" className="hidden sm:inline">
              ·
            </span>
            <span className="hidden sm:inline truncate">{track.subtitle}</span>
          </div>
          <h3 className="mt-0.5 font-display text-xs sm:text-base font-semibold text-[#F3ECE1] truncate">
            {track.name}
          </h3>
        </div>
      </button>

      {/* Card Body & Mixer Controls */}
      <div className="flex flex-1 flex-col justify-between p-2.5 pt-2 sm:p-4 sm:pt-3 space-y-2 sm:space-y-3">
        <p className="hidden sm:block text-xs leading-relaxed text-[#A8A199] text-balance">
          <KoreanCopy text={track.description} />
        </p>

        <div className="space-y-2 sm:space-y-3.5 sm:border-t sm:border-[rgba(243,236,225,0.08)] sm:pt-3">
          {/* Volume Slider */}
          <div className="space-y-0.5 sm:space-y-1">
            <div className="flex items-center justify-between text-[11px] sm:text-xs">
              <label htmlFor={`vol-${track.id}`} className="text-[#A8A199]">
                볼륨
              </label>
              <span
                className={`font-mono-num font-semibold ${
                  state.enabled ? 'text-[#E6A15C]' : 'text-[#A8A199]'
                }`}
              >
                {volumePercent}%
              </span>
            </div>

            <div className="relative flex min-h-[36px] sm:min-h-[32px] items-center">
              <div className="starlight-well pointer-events-none absolute inset-x-0 h-1.5 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-75 ${
                    state.enabled ? 'bg-[#E6A15C]' : 'bg-[#475569]'
                  }`}
                  style={{ width: `${volumePercent}%` }}
                />
              </div>
              <input
                id={`vol-${track.id}`}
                type="range"
                min={0}
                max={100}
                value={volumePercent}
                onChange={(e) => onVolumeChange(track.id, Number(e.target.value) / 100)}
                aria-label={`${track.name} 볼륨`}
                className="starlight-slider relative z-10 w-full"
              />
            </div>
          </div>

          {/* Stereo Panning & Auto-Drift */}
          <div className="space-y-0.5 sm:space-y-1.5">
            <div className="flex items-center justify-between gap-1 text-[11px] sm:text-xs">
              <div className="flex items-center gap-1 sm:gap-2 min-w-0">
                <label htmlFor={`pan-${track.id}`} className="hidden sm:inline text-[#A8A199]">
                  입체 위치
                </label>
                <button
                  type="button"
                  onClick={() => onPanChange(track.id, 0)}
                  title="중앙으로 초기화"
                  className="font-mono-num inline-flex min-h-[32px] sm:min-h-[28px] items-center px-1 sm:px-1.5 text-[10.5px] sm:text-[11px] font-medium text-[#F3ECE1] hover:text-[#E6A15C] transition-colors cursor-pointer whitespace-nowrap"
                >
                  {formatPanLabel(displayedPan)}
                </button>
              </div>

              <button
                type="button"
                onClick={() => onToggleDrift(track.id)}
                aria-pressed={state.autoDrift}
                className={`btn-tactile inline-flex min-h-[32px] sm:min-h-[34px] items-center justify-center gap-1 sm:gap-1.5 rounded-lg px-2 sm:px-3 py-0.5 sm:py-1 text-[10.5px] sm:text-[11px] font-medium whitespace-nowrap cursor-pointer shrink-0 ${
                  state.autoDrift
                    ? 'bg-[#E6A15C]/20 text-[#E6A15C] border border-[#E6A15C]/45'
                    : 'text-[#A8A199] hover:text-[#F3ECE1] border border-[rgba(243,236,225,0.1)] bg-[#0D1017]/75'
                }`}
              >
                <MoveHorizontal className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                <span className="sm:hidden">순환</span>
                <span className="hidden sm:inline">공간 순환</span>
              </button>
            </div>

            <div className="relative flex min-h-[34px] sm:min-h-[28px] items-center gap-1.5 sm:gap-2">
              <span className="font-mono-num text-[10px] text-[#A8A199]">L</span>
              <div className="relative flex-1 flex items-center">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-1/2 h-2.5 w-px -translate-x-1/2 -translate-y-1/2 bg-[rgba(230,161,92,0.4)]"
                />
                <input
                  id={`pan-${track.id}`}
                  type="range"
                  min={-100}
                  max={100}
                  value={panSliderValue}
                  onChange={(e) => onPanChange(track.id, Number(e.target.value) / 100)}
                  onDoubleClick={() => onPanChange(track.id, 0)}
                  aria-label={`${track.name} 좌우 입체 위치`}
                  className="pan-slider relative z-10 w-full"
                />
              </div>
              <span className="font-mono-num text-[10px] text-[#A8A199]">R</span>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
