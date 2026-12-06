interface EqualizerWaveProps {
  active: boolean;
  tone?: 'gold' | 'dark';
  size?: 'sm' | 'md';
}

const BARS = [
  { delay: '0s', duration: '0.88s', idleHeight: '35%' },
  { delay: '0.18s', duration: '0.72s', idleHeight: '55%' },
  { delay: '0.34s', duration: '0.96s', idleHeight: '42%' },
  { delay: '0.12s', duration: '0.78s', idleHeight: '62%' },
];

export function EqualizerWave({
  active,
  tone = 'gold',
  size = 'sm',
}: EqualizerWaveProps) {
  const containerSize = size === 'md' ? 'h-4 gap-[3px]' : 'h-3 gap-[2px]';
  const barWidth = size === 'md' ? 'w-[3px]' : 'w-[2px]';
  const colorClass = tone === 'dark' ? 'bg-[#0D1017]' : 'bg-[#E6A15C]';

  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-end ${containerSize} shrink-0`}
    >
      {BARS.map((bar, idx) => (
        <span
          key={idx}
          className={`${barWidth} rounded-full origin-bottom transition-opacity duration-200 ${colorClass} ${
            active ? 'animate-eq-bar opacity-100' : 'opacity-45'
          }`}
          style={{
            height: active ? '100%' : bar.idleHeight,
            animationDelay: active ? bar.delay : undefined,
            animationDuration: active ? bar.duration : undefined,
          }}
        />
      ))}
    </span>
  );
}
