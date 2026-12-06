export type MoonPhaseCategory =
  | 'new'
  | 'waxing-crescent'
  | 'first-quarter'
  | 'full'
  | 'last-quarter'
  | 'waning-crescent';

export interface MoonPhaseInfo {
  ageFrac: number; // 0.0 (New) .. 0.5 (Full) .. 1.0 (New)
  ageDays: number; // 0 .. 29.53
  illumination: number; // 0.0 .. 1.0
  illuminationPct: number; // 0 .. 100
  illuminationPctDecimal: string; // e.g. "42.3"
  daysUntilFullMoon: number; // e.g. 8.4
  category: MoonPhaseCategory;
  phaseKo: string;
  phaseEn: string;
  message: string;
  source: 'usno' | 'astronomical-fallback';
}

const SYNODIC_MONTH_DAYS = 29.53058867;
const SYNODIC_MONTH_MS = SYNODIC_MONTH_DAYS * 86400 * 1000;
// Reference New Moon: 2000-01-06 18:14 UTC
const REF_NEW_MOON_MS = Date.UTC(2000, 0, 6, 18, 14, 0);

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

function classifyKoreanMoon(
  ageFrac: number,
  illumination: number
): Pick<MoonPhaseInfo, 'category' | 'phaseKo' | 'phaseEn' | 'message'> {
  const pct = Math.round(illumination * 100);

  if (pct <= 4 || ageFrac < 0.035 || ageFrac > 0.965) {
    return {
      category: 'new',
      phaseKo: '신월',
      phaseEn: 'New Moon',
      message:
        '달빛마저 고요히 숨을 고르는 짙은 밤이에요. 깊은 어둠 속에서 온전한 쉼을 누려보세요.',
    };
  }
  if (ageFrac < 0.21) {
    return {
      category: 'waxing-crescent',
      phaseKo: '초승달',
      phaseEn: 'Waxing Crescent',
      message:
        '가느다란 초승달이 떠오른 고요한 밤이에요. 하루의 피로를 비워내세요.',
    };
  }
  if (ageFrac < 0.45) {
    return {
      category: 'first-quarter',
      phaseKo: '상현달',
      phaseEn: 'First Quarter',
      message:
        '은은한 상현달이 밤하늘에 차오르는 밤이에요. 따뜻한 소리에 마음을 기대어 보세요.',
    };
  }
  if (ageFrac <= 0.56 || pct >= 95) {
    return {
      category: 'full',
      phaseKo: '보름달',
      phaseEn: 'Full Moon',
      message:
        '둥근 보름달이 밤하늘을 환하게 비추는 밤이에요. 포근한 달빛 아래 편히 쉬어가세요.',
    };
  }
  if (ageFrac < 0.79) {
    return {
      category: 'last-quarter',
      phaseKo: '하현달',
      phaseEn: 'Last Quarter',
      message:
        '부드러운 하현달이 조용히 기우는 밤이에요. 오늘의 생각을 천천히 내려놓으세요.',
    };
  }
  return {
    category: 'waning-crescent',
    phaseKo: '그믐달',
    phaseEn: 'Waning Crescent',
    message:
      '희미한 그믐달이 새벽을 기다리는 밤이에요. 포근한 이불 속에서 깊고 평온한 잠에 드세요.',
  };
}

function computeDaysUntilFullMoon(ageFrac: number): number {
  const fracToFull = ageFrac <= 0.5 ? 0.5 - ageFrac : 1.5 - ageFrac;
  return Math.max(0, Number((fracToFull * SYNODIC_MONTH_DAYS).toFixed(1)));
}

/**
 * Pure astronomical fallback based on the 29.53-day synodic cycle.
 * Works 100% offline with zero external dependencies.
 */
export function calculateLocalMoonPhase(date: Date = new Date()): MoonPhaseInfo {
  const diffMs = date.getTime() - REF_NEW_MOON_MS;
  const ageFrac = (((diffMs / SYNODIC_MONTH_MS) % 1) + 1) % 1;
  const ageDays = ageFrac * SYNODIC_MONTH_DAYS;
  const illumination = clamp01((1 - Math.cos(ageFrac * Math.PI * 2)) * 0.5);
  const illuminationPct = Math.round(illumination * 100);
  const illuminationPctDecimal = (illumination * 100).toFixed(1);
  const daysUntilFullMoon = computeDaysUntilFullMoon(ageFrac);
  const meta = classifyKoreanMoon(ageFrac, illumination);

  return {
    ageFrac,
    ageDays,
    illumination,
    illuminationPct,
    illuminationPctDecimal,
    daysUntilFullMoon,
    ...meta,
    source: 'astronomical-fallback',
  };
}

interface UsnoPhaseEntry {
  phase?: string;
  year?: number;
  month?: number;
  day?: number;
  time?: string;
}

interface UsnoMoonResponse {
  phasedata?: UsnoPhaseEntry[];
}

function getPhaseAnchorFraction(phaseName?: string): number | null {
  if (!phaseName) return null;
  const p = phaseName.toLowerCase();
  if (p.includes('new')) return 0.0;
  if (p.includes('first')) return 0.25;
  if (p.includes('full')) return 0.5;
  if (p.includes('last') || p.includes('third')) return 0.75;
  return null;
}

function formatUtcDateParam(d: Date): string {
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(d.getUTCDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Fetches tonight's live Moon Phase from the USNO Astronomical Applications API
 * (no API key required) and silently falls back to the local 29.53-day synodic
 * formula if offline or blocked in a sandboxed environment.
 */
export async function fetchTodayMoonPhase(): Promise<MoonPhaseInfo> {
  const now = new Date();
  const local = calculateLocalMoonPhase(now);
  const dateStr = formatUtcDateParam(now);
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 3500);

  try {
    const res = await fetch(
      `https://aa.usno.navy.mil/api/moon/phases/date?date=${dateStr}&nump=1`,
      { signal: controller.signal }
    );
    window.clearTimeout(timeoutId);

    if (!res.ok) return local;
    const data = (await res.json()) as UsnoMoonResponse;
    const entry = Array.isArray(data?.phasedata) ? data.phasedata[0] : undefined;
    const anchorFrac = getPhaseAnchorFraction(entry?.phase);
    if (
      !entry ||
      anchorFrac === null ||
      typeof entry.year !== 'number' ||
      typeof entry.month !== 'number' ||
      typeof entry.day !== 'number'
    ) {
      return local;
    }

    const [hhRaw, mmRaw] = (entry.time ?? '00:00').split(':');
    const hh = Number(hhRaw) || 0;
    const mm = Number(mmRaw) || 0;
    const targetUtcMs = Date.UTC(entry.year, entry.month - 1, entry.day, hh, mm);
    const dtDays = (targetUtcMs - now.getTime()) / 86400000;

    if (!Number.isFinite(dtDays) || Math.abs(dtDays) > 12) {
      return local;
    }

    const ageFrac = (((anchorFrac - dtDays / SYNODIC_MONTH_DAYS) % 1) + 1) % 1;
    const ageDays = ageFrac * SYNODIC_MONTH_DAYS;
    const illumination = clamp01((1 - Math.cos(ageFrac * Math.PI * 2)) * 0.5);
    const illuminationPct = Math.round(illumination * 100);
    const illuminationPctDecimal = (illumination * 100).toFixed(1);
    const daysUntilFullMoon =
      anchorFrac === 0.5 && dtDays >= 0
        ? Number(dtDays.toFixed(1))
        : computeDaysUntilFullMoon(ageFrac);
    const meta = classifyKoreanMoon(ageFrac, illumination);

    return {
      ageFrac,
      ageDays,
      illumination,
      illuminationPct,
      illuminationPctDecimal,
      daysUntilFullMoon,
      ...meta,
      source: 'usno',
    };
  } catch {
    window.clearTimeout(timeoutId);
    return local;
  }
}

/**
 * Generates an SVG path (`viewBox="0 0 100 100"`) representing the DARK SHADOW portion
 * over a luminous moon circle centered at (50, 50) with radius `r`.
 */
export function buildMoonShadowSvgPath(ageFrac: number, r = 50): string {
  const cx = 50;
  const cy = 50;
  const topY = cy - r;
  const botY = cy + r;

  // Almost full moon -> zero shadow
  const illum = (1 - Math.cos(ageFrac * Math.PI * 2)) * 0.5;
  if (illum >= 0.98) return '';
  // Almost new moon -> full circle shadow
  if (illum <= 0.02) {
    return `M ${cx} ${topY} A ${r} ${r} 0 1 1 ${cx} ${botY} A ${r} ${r} 0 1 1 ${cx} ${topY} Z`;
  }

  const rx = Math.max(0.5, r * Math.abs(Math.cos(ageFrac * Math.PI * 2)));
  const isWaxing = ageFrac <= 0.5;

  if (isWaxing) {
    // Dark side is on the LEFT half; terminator curves from top to bottom
    const termSweep = ageFrac < 0.25 ? 1 : 0;
    return `M ${cx} ${topY} A ${r} ${r} 0 0 0 ${cx} ${botY} A ${rx.toFixed(2)} ${r} 0 0 ${termSweep} ${cx} ${topY} Z`;
  }

  // Waning: Dark side is on the RIGHT half
  const termSweep = ageFrac < 0.75 ? 1 : 0;
  return `M ${cx} ${topY} A ${r} ${r} 0 0 1 ${cx} ${botY} A ${rx.toFixed(2)} ${r} 0 0 ${termSweep} ${cx} ${topY} Z`;
}
