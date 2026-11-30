import { buildMoonShadowSvgPath } from '../utils/moonPhase';

interface MoonPhaseGlyphProps {
  ageFrac: number;
  size?: number;
  className?: string;
}

export function MoonPhaseGlyph({
  ageFrac,
  size = 18,
  className = '',
}: MoonPhaseGlyphProps) {
  const shadowPath = buildMoonShadowSvgPath(ageFrac, 46);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      aria-hidden="true"
      className={className}
    >
      <circle
        cx="50"
        cy="50"
        r="46"
        fill="#F6D593"
        stroke="rgba(255, 243, 214, 0.55)"
        strokeWidth="3"
      />
      {shadowPath && (
        <path d={shadowPath} fill="#12182B" fillOpacity="0.88" />
      )}
    </svg>
  );
}
