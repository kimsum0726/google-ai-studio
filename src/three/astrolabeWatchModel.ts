import * as THREE from 'three';
import {
  CONSTELLATIONS_MAP,
  CONSTELLATION_ORDER,
  ConstellationId,
} from '../data/constellations';
import { buildMoonShadowSvgPath, MoonPhaseInfo } from '../utils/moonPhase';

export type AstrolabeElementId = 'fire' | 'water' | 'air' | 'earth';

export interface ElementThemeSpec {
  id: AstrolabeElementId;
  nameKo: string;
  label: string;
  coreColor: number;
  coreEmissive: number;
  lightColor: number;
  jewelColor: number;
  jewelEmissive: number;
  reliefStarColor: number;
  reliefEmissive: number;
  hexAccent: string;
}

export const ELEMENT_THEMES: Record<AstrolabeElementId, ElementThemeSpec> = {
  fire: {
    id: 'fire',
    nameKo: '불의 원소',
    label: '불의 원소 · 앰버 오렌지 & 루비 골드',
    coreColor: 0xffb357,
    coreEmissive: 0xff6e1a,
    lightColor: 0xff8e36,
    jewelColor: 0xff4554,
    jewelEmissive: 0xb01a24,
    reliefStarColor: 0xffe4a8,
    reliefEmissive: 0xff9234,
    hexAccent: '#FF9840',
  },
  water: {
    id: 'water',
    nameKo: '물의 원소',
    label: '물의 원소 · 문라이트 블루 & 실버 펄',
    coreColor: 0x9bd7ff,
    coreEmissive: 0x3b96ff,
    lightColor: 0x62b4ff,
    jewelColor: 0xd6eeff,
    jewelEmissive: 0x3b76bd,
    reliefStarColor: 0xebf7ff,
    reliefEmissive: 0x67baff,
    hexAccent: '#6EC2FF',
  },
  air: {
    id: 'air',
    nameKo: '바람의 원소',
    label: '바람의 원소 · 오로라 민트 & 샴페인 화이트',
    coreColor: 0xb4fce7,
    coreEmissive: 0x34d9ae,
    lightColor: 0x5ee8c6,
    jewelColor: 0xf7f2e8,
    jewelEmissive: 0x4db59a,
    reliefStarColor: 0xf3fff9,
    reliefEmissive: 0x68e3c4,
    hexAccent: '#65E3C4',
  },
  earth: {
    id: 'earth',
    nameKo: '땅의 원소',
    label: '땅의 원소 · 로즈골드 & 웜 브론즈',
    coreColor: 0xf6bc9b,
    coreEmissive: 0xd1714b,
    lightColor: 0xe38b64,
    jewelColor: 0xeb9278,
    jewelEmissive: 0x913f26,
    reliefStarColor: 0xffe5d1,
    reliefEmissive: 0xd98057,
    hexAccent: '#E69775',
  },
};

export function getConstellationElement(id: ConstellationId): ElementThemeSpec {
  switch (id) {
    case 'aries':
    case 'leo':
    case 'sagittarius':
      return ELEMENT_THEMES.fire;
    case 'cancer':
    case 'scorpius':
    case 'pisces':
      return ELEMENT_THEMES.water;
    case 'gemini':
    case 'libra':
    case 'aquarius':
      return ELEMENT_THEMES.air;
    case 'taurus':
    case 'virgo':
    case 'capricornus':
    default:
      return ELEMENT_THEMES.earth;
  }
}

export interface AstrolabeLayerSpec {
  id: string;
  code: string;
  enName: string;
  koName: string;
  description: string;
  side: 'left' | 'right';
  stageRange: [number, number];
}

export const ASTROLABE_LAYERS: AstrolabeLayerSpec[] = [
  {
    id: 'sapphire-bezel',
    code: '01',
    enName: 'Sapphire Crystal & Bezel',
    koName: '볼록 사파이어 글라스 & 각도 눈금 베젤',
    description:
      '굴절률 1.77의 볼록 사파이어 글라스와 선택된 별자리 기호가 점등·확대되는 12궁 황동 베젤 링입니다.',
    side: 'right',
    stageRange: [0.0, 0.42],
  },
  {
    id: 'hands',
    code: '02',
    enName: 'Astronomical Hands',
    koName: '스켈레톤 시침·분침 & 성도 바늘',
    description:
      '투각된 브레게 스타일 시·분침과 끝단에 초승달·별 장식이 달린 천문 성도 포인터가 선택된 별자리를 가리킵니다.',
    side: 'left',
    stageRange: [0.06, 0.52],
  },
  {
    id: 'zodiac-rete',
    code: '03',
    enName: 'Zodiac Rete & Ecliptic Ring',
    koName: '황도 12궁 편심 궤도 링',
    description:
      '중세 아스트롤라베의 편심 황도 링(Rete) 위에 12개 별자리 기호와 8개의 불꽃 모양 성좌 지시침이 정교하게 세공되어 있습니다.',
    side: 'right',
    stageRange: [0.14, 0.62],
  },
  {
    id: 'moon-dial',
    code: '04',
    enName: 'Moonphase & Star Dial',
    koName: '문페이즈 & 밤하늘 원반',
    description:
      '짙은 미드나잇 블루 에나멜 원반 위에 선택된 생일 별자리의 실제 별 위치와 연결선이 3D 금빛 부조로 떠오릅니다.',
    side: 'left',
    stageRange: [0.26, 0.75],
  },
  {
    id: 'gear-train',
    code: '05',
    enName: 'Precision Gear Train',
    koName: '다단 감속 톱니바퀴 기어 트레인',
    description:
      '서로 맞물려 회전하며 별자리 전환 시 경쾌하게 구동되는 6개의 투각 황동 톱니바퀴와 4원소 보석 베어링 브릿지입니다.',
    side: 'right',
    stageRange: [0.4, 0.88],
  },
  {
    id: 'tourbillon',
    code: '06',
    enName: 'Tourbillon Cage & Balance',
    koName: '투르비옹 케이지 & 밸런스 휠',
    description:
      '초침·타이머 1초 박동에 맞춰 자전하는 3주 투르비옹 케이지와 왕복 진동하는 밸런스 휠, 나선형 헤어스프링입니다.',
    side: 'left',
    stageRange: [0.52, 0.96],
  },
  {
    id: 'caseback-core',
    code: '07',
    enName: 'Skeleton Caseback & Core',
    koName: '오픈워크 투각 케이스백 & 중앙 별빛 코어',
    description:
      '내부 무브먼트가 비치는 투각 케이스백과 선택된 별자리 원소 컬러로 빛나는 중앙 별빛 발광 코어입니다.',
    side: 'right',
    stageRange: [0.58, 1.0],
  },
];

export interface AstrolabeLayerNode {
  id: string;
  group: THREE.Group;
  baseY: number;
  explodeY: number;
  stageStart: number;
  stageEnd: number;
  anchorLocal: THREE.Vector3;
}

export interface GearTrainItem {
  mesh: THREE.Group;
  ratio: number;
}

export interface BezelZodiacMarker {
  id: ConstellationId;
  group: THREE.Group;
  ringMat: THREE.MeshStandardMaterial;
  glyphMat: THREE.MeshStandardMaterial;
  baseY: number;
  angleRad: number;
}

export interface AstrolabeWatchRig {
  root: THREE.Group;
  layers: AstrolabeLayerNode[];
  hourHandGroup: THREE.Group;
  minuteHandGroup: THREE.Group;
  astroPointerGroup: THREE.Group;
  zodiacReteDisc: THREE.Group;
  moonPhasePlate: THREE.Group;
  moonPhaseCanvas: HTMLCanvasElement;
  moonPhaseTex: THREE.CanvasTexture;
  moonShadowDisc: THREE.Mesh;
  constellationReliefGroup: THREE.Group;
  reliefStarMat: THREE.MeshStandardMaterial;
  reliefLineMat: THREE.MeshStandardMaterial;
  bezelZodiacMarkers: BezelZodiacMarker[];
  gears: GearTrainItem[];
  tourbillonCage: THREE.Group;
  balanceWheel: THREE.Group;
  hairSpring: THREE.Mesh;
  escapementWheel: THREE.Group;
  crownKnob: THREE.Group;
  starCoreCrystal: THREE.Mesh;
  starCoreMat: THREE.MeshStandardMaterial;
  jewelBearingMat: THREE.MeshPhysicalMaterial;
  corePointLight: THREE.PointLight;
  textures: THREE.Texture[];
}

export function getZodiacTargetAngle(id: ConstellationId): number {
  const idx = CONSTELLATION_ORDER.indexOf(id);
  const safeIdx = idx >= 0 ? idx : 0;
  return (safeIdx / 12) * Math.PI * 2;
}

const ZODIAC_GLYPHS = ['♒', '♓', '♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑'];

function createBrushedGoldTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#DFBE7E');
  grad.addColorStop(0.5, '#F6DDA6');
  grad.addColorStop(1, '#C69952');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 420; i++) {
    const y = Math.random() * 512;
    ctx.strokeStyle =
      i % 2 === 0 ? 'rgba(255, 250, 234, 0.14)' : 'rgba(92, 62, 24, 0.08)';
    ctx.lineWidth = 0.8 + Math.random() * 1.1;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y + (Math.random() - 0.5) * 2.5);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createBezelAzimuthTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.fillStyle = '#D2A663';
  ctx.fillRect(0, 0, size, size);

  const ringGrad = ctx.createRadialGradient(cx, cy, size * 0.35, cx, cy, size * 0.5);
  ringGrad.addColorStop(0, '#B98842');
  ringGrad.addColorStop(0.45, '#F1D499');
  ringGrad.addColorStop(1, '#9E6E30');
  ctx.fillStyle = ringGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.5, 0, Math.PI * 2);
  ctx.fill();

  for (let deg = 0; deg < 360; deg += 2) {
    const rad = ((deg - 90) * Math.PI) / 180;
    const isCard = deg % 90 === 0;
    const isMajor = deg % 30 === 0;
    const isMid = deg % 10 === 0;

    const rOuter = size * 0.492;
    const rInner = isCard
      ? size * 0.445
      : isMajor
      ? size * 0.455
      : isMid
      ? size * 0.468
      : size * 0.478;

    ctx.strokeStyle = isCard ? '#1C140A' : 'rgba(28, 20, 10, 0.72)';
    ctx.lineWidth = isCard ? 4 : isMajor ? 2.6 : 1.4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(rad) * rInner, cy + Math.sin(rad) * rInner);
    ctx.lineTo(cx + Math.cos(rad) * rOuter, cy + Math.sin(rad) * rOuter);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createZodiacGlyphMedallionTexture(
  glyph: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, size * 0.5);
  grad.addColorStop(0, '#1B2542');
  grad.addColorStop(1, '#0C1222');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.48, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#EBD197';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.44, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#FFE4A8';
  ctx.font = 'bold 58px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(glyph, cx, cy + 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createZodiacReteTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.fillStyle = '#D5A760';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#1B1610';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.47, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.365, 0, Math.PI * 2);
  ctx.stroke();

  const names = [
    'AQUARIUS',
    'PISCES',
    'ARIES',
    'TAURUS',
    'GEMINI',
    'CANCER',
    'LEO',
    'VIRGO',
    'LIBRA',
    'SCORPIO',
    'SAGITTARIUS',
    'CAPRICORN',
  ];

  for (let i = 0; i < 12; i++) {
    const startRad = ((i * 30 - 90) * Math.PI) / 180;
    const midRad = (((i + 0.5) * 30 - 90) * Math.PI) / 180;

    ctx.strokeStyle = 'rgba(27, 22, 16, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(startRad) * size * 0.365, cy + Math.sin(startRad) * size * 0.365);
    ctx.lineTo(cx + Math.cos(startRad) * size * 0.47, cy + Math.sin(startRad) * size * 0.47);
    ctx.stroke();

    for (let d = 5; d < 30; d += 5) {
      const subRad = ((i * 30 + d - 90) * Math.PI) / 180;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(subRad) * size * 0.452, cy + Math.sin(subRad) * size * 0.452);
      ctx.lineTo(cx + Math.cos(subRad) * size * 0.47, cy + Math.sin(subRad) * size * 0.47);
      ctx.stroke();
    }

    ctx.save();
    ctx.translate(cx + Math.cos(midRad) * size * 0.418, cy + Math.sin(midRad) * size * 0.418);
    ctx.rotate(midRad + Math.PI / 2);
    ctx.fillStyle = '#18120B';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ZODIAC_GLYPHS[i], 0, -8);

    ctx.font = '600 12px -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
    ctx.fillText(names[i], 0, 18);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createMoonphaseStarDialTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  const bg = ctx.createRadialGradient(cx, cy, 40, cx, cy, size * 0.5);
  bg.addColorStop(0, '#162A56');
  bg.addColorStop(0.55, '#0E1C3B');
  bg.addColorStop(1, '#081022');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(235, 198, 130, 0.3)';
  ctx.lineWidth = 1.5;
  [0.16, 0.27, 0.37, 0.45].forEach((rFrac) => {
    ctx.beginPath();
    ctx.arc(cx, cy, size * rFrac, 0, Math.PI * 2);
    ctx.stroke();
  });

  for (let a = 0; a < 24; a++) {
    const rad = (a / 24) * Math.PI * 2;
    ctx.strokeStyle = a % 2 === 0 ? 'rgba(235, 198, 130, 0.2)' : 'rgba(235, 198, 130, 0.08)';
    ctx.lineWidth = a % 6 === 0 ? 1.8 : 1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(rad) * size * 0.12, cy + Math.sin(rad) * size * 0.12);
    ctx.lineTo(cx + Math.cos(rad) * size * 0.46, cy + Math.sin(rad) * size * 0.46);
    ctx.stroke();
  }

  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  for (let i = 0; i < 150; i++) {
    const ang = rand() * Math.PI * 2;
    const dist = (0.12 + rand() * 0.34) * size;
    const sx = cx + Math.cos(ang) * dist;
    const sy = cy + Math.sin(ang) * dist;
    const sr = 0.8 + rand() * 1.8;
    ctx.fillStyle = rand() > 0.35 ? 'rgba(247, 224, 174, 0.55)' : 'rgba(182, 212, 255, 0.45)';
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function buildSpokedHorologicalGear(
  outerRadius: number,
  teethCount: number,
  thickness: number,
  spokeCount: number,
  gearMat: THREE.Material,
  hubMat: THREE.Material,
  jewelMat: THREE.Material,
  withJewel: boolean
): THREE.Group {
  const group = new THREE.Group();
  const rootR = outerRadius * 0.85;
  const innerRimR = outerRadius * 0.68;
  const hubR = outerRadius * 0.25;

  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teethCount;
  for (let i = 0; i < teethCount; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.22;
    const a2 = a0 + step * 0.32;
    const a3 = a0 + step * 0.62;
    const a4 = a0 + step * 0.72;
    if (i === 0) {
      shape.moveTo(Math.cos(a0) * rootR, Math.sin(a0) * rootR);
    } else {
      shape.lineTo(Math.cos(a0) * rootR, Math.sin(a0) * rootR);
    }
    shape.lineTo(Math.cos(a1) * rootR, Math.sin(a1) * rootR);
    shape.lineTo(Math.cos(a2) * outerRadius, Math.sin(a2) * outerRadius);
    shape.lineTo(Math.cos(a3) * outerRadius, Math.sin(a3) * outerRadius);
    shape.lineTo(Math.cos(a4) * rootR, Math.sin(a4) * rootR);
  }
  shape.closePath();

  const spokeStep = (Math.PI * 2) / spokeCount;
  const spokeHalfAngle = 0.14;
  for (let s = 0; s < spokeCount; s++) {
    const aStart = s * spokeStep + spokeHalfAngle;
    const aEnd = (s + 1) * spokeStep - spokeHalfAngle;
    if (aEnd <= aStart) continue;
    const hole = new THREE.Path();
    hole.moveTo(Math.cos(aStart) * (hubR + 0.02), Math.sin(aStart) * (hubR + 0.02));
    hole.absarc(0, 0, innerRimR, aStart, aEnd, false);
    hole.absarc(0, 0, hubR + 0.02, aEnd, aStart, true);
    hole.closePath();
    shape.holes.push(hole);
  }

  const gearGeo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: thickness * 0.14,
    bevelSize: thickness * 0.12,
    bevelSegments: 2,
    curveSegments: 10,
  });
  gearGeo.rotateX(-Math.PI / 2);
  gearGeo.translate(0, -thickness * 0.5, 0);

  group.add(new THREE.Mesh(gearGeo, gearMat));

  const collet = new THREE.Mesh(
    new THREE.CylinderGeometry(hubR * 0.72, hubR * 0.72, thickness * 1.6, 20),
    hubMat
  );
  group.add(collet);

  if (withJewel) {
    const jewel = new THREE.Mesh(
      new THREE.CylinderGeometry(hubR * 0.46, hubR * 0.46, thickness * 1.95, 18),
      jewelMat
    );
    group.add(jewel);
  }

  return group;
}

function buildSkeletonHand(
  length: number,
  width: number,
  thickness: number,
  mat: THREE.Material
): THREE.Mesh {
  const s = new THREE.Shape();
  s.moveTo(-width * 0.65, -length * 0.16);
  s.lineTo(width * 0.65, -length * 0.16);
  s.lineTo(width * 0.85, length * 0.25);
  s.lineTo(width * 0.32, length * 0.88);
  s.lineTo(0, length);
  s.lineTo(-width * 0.32, length * 0.88);
  s.lineTo(-width * 0.85, length * 0.25);
  s.closePath();

  const hole = new THREE.Path();
  hole.moveTo(0, length * 0.2);
  hole.lineTo(width * 0.38, length * 0.34);
  hole.lineTo(width * 0.16, length * 0.76);
  hole.lineTo(0, length * 0.84);
  hole.lineTo(-width * 0.16, length * 0.76);
  hole.lineTo(-width * 0.38, length * 0.34);
  hole.closePath();
  s.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: thickness * 0.25,
    bevelSize: thickness * 0.2,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2);
  return new THREE.Mesh(geo, mat);
}

/**
 * Rebuilds the raised 3D relief star pattern & golden connecting rods on Layer 4
 * directly from the selected constellation's astronomical node & edge coordinates.
 */
export function rebuildConstellationRelief(
  rig: AstrolabeWatchRig,
  constellationId: ConstellationId
): void {
  const group = rig.constellationReliefGroup;
  while (group.children.length > 0) {
    const child = group.children[0];
    group.remove(child);
    child.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
    });
  }

  const def = CONSTELLATIONS_MAP[constellationId];
  if (!def) return;

  // Map normalized [0..1] constellation coordinates cleanly onto the central/upper sky dial
  // avoiding the moonphase disc (z = -0.86, r = 0.23) and tourbillon aperture (z = +0.66, r = 0.39)
  const points3D = def.stars.map((s) => {
    const x = (s.x - 0.5) * 1.42;
    const z = (s.y - 0.5) * 0.88 - 0.14;
    return new THREE.Vector3(x, 0.056, z);
  });

  let maxMag = 0;
  let guardianIdx = 0;
  def.stars.forEach((s, idx) => {
    if (s.magnitude > maxMag) {
      maxMag = s.magnitude;
      guardianIdx = idx;
    }
  });

  // Raised 3D Golden Connecting Rods between stars
  const upVec = new THREE.Vector3(0, 1, 0);
  def.edges.forEach(([aIdx, bIdx]) => {
    const pA = points3D[aIdx];
    const pB = points3D[bIdx];
    if (!pA || !pB) return;

    const dir = new THREE.Vector3().subVectors(pB, pA);
    const len = dir.length();
    if (len < 0.005) return;

    const rodGeo = new THREE.CylinderGeometry(0.011, 0.011, len, 10);
    const rodMesh = new THREE.Mesh(rodGeo, rig.reliefLineMat);
    rodMesh.position.copy(pA).addScaledVector(dir, 0.5);
    rodMesh.position.y = 0.048;
    rodMesh.quaternion.setFromUnitVectors(upVec, dir.clone().normalize());
    group.add(rodMesh);
  });

  // Raised 3D Sculpted Star Spheres & Halos
  points3D.forEach((pt, idx) => {
    const starDef = def.stars[idx];
    const isGuardian = idx === guardianIdx;
    const starRadius = isGuardian
      ? 0.055
      : 0.032 + Math.max(0, starDef.magnitude - 1.1) * 0.035;

    const sphereGeo = new THREE.SphereGeometry(starRadius, 20, 16);
    const sphereMesh = new THREE.Mesh(sphereGeo, rig.reliefStarMat);
    sphereMesh.position.copy(pt);
    sphereMesh.position.y = 0.058;
    group.add(sphereMesh);

    const bezelRingGeo = new THREE.TorusGeometry(starRadius * 1.38, 0.008, 8, 22);
    const bezelRing = new THREE.Mesh(bezelRingGeo, rig.reliefLineMat);
    bezelRing.rotation.x = Math.PI / 2;
    bezelRing.position.set(pt.x, 0.047, pt.z);
    group.add(bezelRing);

    if (isGuardian) {
      const crownStarGeo = new THREE.OctahedronGeometry(starRadius * 1.15, 0);
      const crownStar = new THREE.Mesh(crownStarGeo, rig.reliefStarMat);
      crownStar.scale.set(1, 0.45, 1);
      crownStar.position.set(pt.x, 0.072, pt.z);
      group.add(crownStar);
    }
  });
}

export function updateAstrolabeMoonPhase(
  rig: AstrolabeWatchRig,
  moonPhase: MoonPhaseInfo
): void {
  const canvas = rig.moonPhaseCanvas;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const size = canvas.width;
    const cx = size / 2;
    const cy = size / 2;

    const bg = ctx.createRadialGradient(cx, cy, 8, cx, cy, size * 0.5);
    bg.addColorStop(0, '#182C5C');
    bg.addColorStop(1, '#091124');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    // Tiny star specks
    const starCoords = [
      [0.2, 0.24],
      [0.82, 0.22],
      [0.18, 0.72],
      [0.8, 0.76],
      [0.34, 0.14],
      [0.68, 0.86],
    ];
    ctx.fillStyle = 'rgba(255, 232, 184, 0.85)';
    starCoords.forEach(([sx, sy]) => {
      ctx.beginPath();
      ctx.arc(sx * size, sy * size, 2.2, 0, Math.PI * 2);
      ctx.fill();
    });

    // Luminous Gold Moon Circle
    const moonR = size * 0.34;
    const moonGrad = ctx.createRadialGradient(
      cx - moonR * 0.25,
      cy - moonR * 0.25,
      moonR * 0.1,
      cx,
      cy,
      moonR
    );
    moonGrad.addColorStop(0, '#FFF8E3');
    moonGrad.addColorStop(0.6, '#F4CF87');
    moonGrad.addColorStop(1, '#C98E45');
    ctx.fillStyle = moonGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, moonR, 0, Math.PI * 2);
    ctx.fill();

    // Astronomical Shadow Terminator Mask from tonight's ageFrac
    const shadowSvg = buildMoonShadowSvgPath(moonPhase.ageFrac, 50);
    if (shadowSvg) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, moonR + 0.5, 0, Math.PI * 2);
      ctx.clip();

      ctx.translate(cx - moonR, cy - moonR);
      const scaleFactor = (moonR * 2) / 100;
      ctx.scale(scaleFactor, scaleFactor);
      const path2d = new Path2D(shadowSvg);
      ctx.fillStyle = 'rgba(9, 15, 32, 0.9)';
      ctx.fill(path2d);
      ctx.restore();
    }

    ctx.strokeStyle = 'rgba(245, 212, 146, 0.65)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, moonR, 0, Math.PI * 2);
    ctx.stroke();

    rig.moonPhaseTex.needsUpdate = true;
  }

  // Also position the 3D lunar shadow hemisphere disc over the raised 3D moon dome
  const illum = moonPhase.illumination;
  if (illum >= 0.96) {
    rig.moonShadowDisc.visible = false;
  } else {
    rig.moonShadowDisc.visible = true;
    const isWaxing = moonPhase.ageFrac <= 0.5;
    const shift = (isWaxing ? -1 : 1) * (illum * 0.21);
    rig.moonShadowDisc.position.set(shift, 0.017, 0);
    rig.moonShadowDisc.scale.set(1.02 - illum * 0.12, 1, 1.02);
  }

  // Rotate moonphase plate to match tonight's lunar cycle angle (0..2π)
  rig.moonPhasePlate.rotation.y = moonPhase.ageFrac * Math.PI * 2;
}

export function createAstrolabeWatchRig(
  isSoftwareGl: boolean,
  maxAnisotropy: number,
  initialConstellationId: ConstellationId,
  initialMoonPhase: MoonPhaseInfo
): AstrolabeWatchRig {
  const root = new THREE.Group();
  const layers: AstrolabeLayerNode[] = [];
  const gears: GearTrainItem[] = [];
  const bezelZodiacMarkers: BezelZodiacMarker[] = [];
  const extraTextures: THREE.Texture[] = [];

  const initialElem = getConstellationElement(initialConstellationId);

  const brushedGoldTex = createBrushedGoldTexture(maxAnisotropy);
  const bezelTex = createBezelAzimuthTexture(maxAnisotropy);
  const zodiacTex = createZodiacReteTexture(maxAnisotropy);
  const moonDialTex = createMoonphaseStarDialTexture(maxAnisotropy);

  // Luxury Horological PBR Materials
  const champagneGoldMat = new THREE.MeshPhysicalMaterial({
    map: brushedGoldTex,
    color: 0xeed49a,
    metalness: 0.92,
    roughness: 0.16,
    anisotropy: 0.85,
    clearcoat: 0.18,
    clearcoatRoughness: 0.14,
  });

  const brushedBrassMat = new THREE.MeshPhysicalMaterial({
    map: brushedGoldTex,
    color: 0xc99c58,
    metalness: 0.92,
    roughness: 0.19,
    anisotropy: 0.78,
  });

  const roseGoldMat = new THREE.MeshPhysicalMaterial({
    color: 0xe09b79,
    metalness: 0.92,
    roughness: 0.16,
    anisotropy: 0.72,
  });

  const bluedSteelMat = new THREE.MeshPhysicalMaterial({
    color: 0x305899,
    metalness: 0.88,
    roughness: 0.2,
    clearcoat: 0.45,
  });

  const polishedSteelMat = new THREE.MeshStandardMaterial({
    color: 0xdfe7f2,
    metalness: 0.94,
    roughness: 0.14,
  });

  const bezelScaleMat = new THREE.MeshStandardMaterial({
    map: bezelTex,
    metalness: 0.88,
    roughness: 0.22,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const zodiacScaleMat = new THREE.MeshStandardMaterial({
    map: zodiacTex,
    metalness: 0.88,
    roughness: 0.2,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const enamelDialMat = new THREE.MeshPhysicalMaterial({
    map: moonDialTex,
    roughness: 0.14,
    metalness: 0.16,
    clearcoat: 0.92,
    clearcoatRoughness: 0.08,
  });

  // Dynamic Element-Reactive Jewel Bearing Material (starts with initial element colors)
  const jewelBearingMat = new THREE.MeshPhysicalMaterial({
    color: initialElem.jewelColor,
    emissive: initialElem.jewelEmissive,
    emissiveIntensity: 0.65,
    roughness: 0.08,
    metalness: 0.15,
    clearcoat: 1.0,
    ior: 1.76,
  });

  const sapphireGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xeef5ff,
    metalness: 0.0,
    roughness: 0.04,
    transmission: isSoftwareGl ? 0 : 0.9,
    ior: 1.77,
    thickness: 0.55,
    attenuationColor: new THREE.Color(0xdbeafe),
    attenuationDistance: 3.4,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: isSoftwareGl ? 0.32 : 1.0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const starCoreMat = new THREE.MeshStandardMaterial({
    color: initialElem.coreColor,
    emissive: initialElem.coreEmissive,
    emissiveIntensity: 2.1,
    roughness: 0.14,
    metalness: 0.18,
  });

  const reliefStarMat = new THREE.MeshStandardMaterial({
    color: initialElem.reliefStarColor,
    emissive: initialElem.reliefEmissive,
    emissiveIntensity: 1.55,
    roughness: 0.12,
    metalness: 0.65,
  });

  const reliefLineMat = new THREE.MeshStandardMaterial({
    color: 0xf4d48c,
    emissive: initialElem.reliefEmissive,
    emissiveIntensity: 0.85,
    roughness: 0.18,
    metalness: 0.86,
  });

  // =========================================================================
  // LAYER 07: Skeleton Caseback & Central Starlight Core
  // =========================================================================
  const casebackGroup = new THREE.Group();
  const caseBaseY = -0.26;
  casebackGroup.position.set(0, caseBaseY, 0);

  const caseProfile = [
    new THREE.Vector2(1.24, -0.14),
    new THREE.Vector2(1.48, -0.14),
    new THREE.Vector2(1.62, -0.05),
    new THREE.Vector2(1.64, 0.24),
    new THREE.Vector2(1.56, 0.36),
    new THREE.Vector2(1.44, 0.36),
    new THREE.Vector2(1.42, 0.02),
    new THREE.Vector2(1.24, -0.06),
    new THREE.Vector2(1.24, -0.14),
  ];
  const caseBandGeo = new THREE.LatheGeometry(caseProfile, 72);
  caseBandGeo.computeVertexNormals();
  casebackGroup.add(new THREE.Mesh(caseBandGeo, champagneGoldMat));

  const lugShape = new THREE.Shape();
  lugShape.moveTo(-0.16, 0);
  lugShape.lineTo(0.16, 0);
  lugShape.lineTo(0.11, 0.44);
  lugShape.lineTo(-0.11, 0.44);
  lugShape.closePath();
  const lugGeo = new THREE.ExtrudeGeometry(lugShape, {
    depth: 0.18,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  lugGeo.rotateX(Math.PI / 2);

  [
    { x: -0.78, z: -1.42, rotY: 0.12 },
    { x: 0.78, z: -1.42, rotY: -0.12 },
    { x: -0.78, z: 1.42, rotY: Math.PI - 0.12 },
    { x: 0.78, z: 1.42, rotY: Math.PI + 0.12 },
  ].forEach((cfg) => {
    const lug = new THREE.Mesh(lugGeo, champagneGoldMat);
    lug.position.set(cfg.x, 0.14, cfg.z);
    lug.rotation.y = cfg.rotY;
    casebackGroup.add(lug);
  });

  const crownKnob = new THREE.Group();
  crownKnob.position.set(1.74, 0.12, 0);
  const crownStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.065, 0.24, 20),
    polishedSteelMat
  );
  crownStem.rotation.z = Math.PI / 2;
  crownStem.position.x = -0.12;
  crownKnob.add(crownStem);

  const crownBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 0.16, 24),
    roseGoldMat
  );
  crownBody.rotation.z = Math.PI / 2;
  crownKnob.add(crownBody);

  const crownCabochon = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 20, 16),
    jewelBearingMat
  );
  crownCabochon.position.x = 0.08;
  crownKnob.add(crownCabochon);
  casebackGroup.add(crownKnob);

  for (let b = 0; b < 6; b++) {
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.045, 2.52),
      brushedBrassMat
    );
    spoke.position.y = -0.1;
    spoke.rotation.y = (b / 6) * Math.PI;
    casebackGroup.add(spoke);
  }
  const caseBackHubRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.48, 0.038, 12, 42),
    roseGoldMat
  );
  caseBackHubRing.rotation.x = Math.PI / 2;
  caseBackHubRing.position.y = -0.09;
  casebackGroup.add(caseBackHubRing);

  const exhibitionGlassBack = new THREE.Mesh(
    new THREE.CylinderGeometry(1.22, 1.22, 0.03, 48),
    sapphireGlassMat
  );
  exhibitionGlassBack.position.y = -0.12;
  exhibitionGlassBack.renderOrder = 2;
  casebackGroup.add(exhibitionGlassBack);

  const starCoreCrystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24, 1),
    starCoreMat
  );
  starCoreCrystal.position.y = 0.04;
  casebackGroup.add(starCoreCrystal);

  const coreOrbitRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.016, 10, 36),
    champagneGoldMat
  );
  coreOrbitRing.position.y = 0.04;
  coreOrbitRing.rotation.x = 0.6;
  casebackGroup.add(coreOrbitRing);

  const corePointLight = new THREE.PointLight(initialElem.lightColor, 3.4, 10, 1.35);
  corePointLight.position.set(0, 0.16, 0);
  casebackGroup.add(corePointLight);

  root.add(casebackGroup);
  layers.push({
    id: 'caseback-core',
    group: casebackGroup,
    baseY: caseBaseY,
    explodeY: -2.25,
    stageStart: 0.56,
    stageEnd: 1.0,
    anchorLocal: new THREE.Vector3(1.66, 0.05, 0),
  });

  // =========================================================================
  // LAYER 06: Tourbillon Cage & Oscillating Balance Wheel + Hair Spring
  // =========================================================================
  const tourbillonLayer = new THREE.Group();
  const tourbillonBaseY = -0.09;
  tourbillonLayer.position.set(0, tourbillonBaseY, 0);

  const mainplateRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.12, 0.035, 12, 56),
    brushedBrassMat
  );
  mainplateRing.rotation.x = Math.PI / 2;
  tourbillonLayer.add(mainplateRing);

  const tourbillonCarrierBridge = new THREE.Mesh(
    new THREE.BoxGeometry(1.42, 0.032, 0.11),
    champagneGoldMat
  );
  tourbillonCarrierBridge.position.set(0, -0.04, 0.66);
  tourbillonLayer.add(tourbillonCarrierBridge);

  const tourbillonCage = new THREE.Group();
  tourbillonCage.position.set(0, 0.02, 0.66);

  const lowerCageRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.4, 0.022, 12, 42),
    polishedSteelMat
  );
  lowerCageRing.rotation.x = Math.PI / 2;
  lowerCageRing.position.y = -0.04;
  tourbillonCage.add(lowerCageRing);

  const upperCageBridge = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 0.024, 0.07),
    polishedSteelMat
  );
  upperCageBridge.position.y = 0.08;
  tourbillonCage.add(upperCageBridge);

  for (let p = 0; p < 3; p++) {
    const ang = (p / 3) * Math.PI * 2;
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.12, 12),
      polishedSteelMat
    );
    pillar.position.set(Math.cos(ang) * 0.36, 0.02, Math.sin(ang) * 0.36);
    tourbillonCage.add(pillar);
  }

  const tourbillonJewel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.056, 0.056, 0.036, 18),
    jewelBearingMat
  );
  tourbillonJewel.position.y = 0.092;
  tourbillonCage.add(tourbillonJewel);

  const balanceWheel = new THREE.Group();
  balanceWheel.position.y = 0.01;
  const balanceRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.3, 0.02, 12, 42),
    champagneGoldMat
  );
  balanceRim.rotation.x = Math.PI / 2;
  balanceWheel.add(balanceRim);

  for (let s = 0; s < 3; s++) {
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(0.022, 0.014, 0.3),
      champagneGoldMat
    );
    spoke.rotation.y = (s / 3) * Math.PI * 2;
    spoke.position.set(
      Math.sin(spoke.rotation.y) * 0.15,
      0,
      Math.cos(spoke.rotation.y) * 0.15
    );
    balanceWheel.add(spoke);
  }

  for (let w = 0; w < 8; w++) {
    const ang = (w / 8) * Math.PI * 2;
    const screw = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, 0.03, 10),
      roseGoldMat
    );
    screw.rotation.z = Math.PI / 2;
    screw.rotation.y = -ang;
    screw.position.set(Math.cos(ang) * 0.32, 0, Math.sin(ang) * 0.32);
    balanceWheel.add(screw);
  }
  tourbillonCage.add(balanceWheel);

  const springPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 110; i++) {
    const u = i / 110;
    const ang = u * Math.PI * 2 * 4.5;
    const r = 0.04 + u * 0.17;
    springPts.push(new THREE.Vector3(Math.cos(ang) * r, 0.042, Math.sin(ang) * r));
  }
  const hairSpring = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(springPts), 120, 0.007, 6, false),
    bluedSteelMat
  );
  tourbillonCage.add(hairSpring);

  const escapementWheel = buildSpokedHorologicalGear(
    0.18,
    15,
    0.024,
    5,
    roseGoldMat,
    polishedSteelMat,
    jewelBearingMat,
    true
  );
  escapementWheel.position.set(-0.34, 0.0, -0.34);
  tourbillonLayer.add(escapementWheel);
  tourbillonLayer.add(tourbillonCage);

  root.add(tourbillonLayer);
  layers.push({
    id: 'tourbillon',
    group: tourbillonLayer,
    baseY: tourbillonBaseY,
    explodeY: -1.48,
    stageStart: 0.48,
    stageEnd: 0.96,
    anchorLocal: new THREE.Vector3(-1.12, 0.02, 0.2),
  });

  // =========================================================================
  // LAYER 05: Precision 6-Gear Train & Element-Reactive Jewel Bearings
  // =========================================================================
  const gearTrainGroup = new THREE.Group();
  const gearBaseY = 0.02;
  gearTrainGroup.position.set(0, gearBaseY, 0);

  const bridgeA = new THREE.Mesh(
    new THREE.TorusGeometry(0.84, 0.042, 10, 48, Math.PI * 1.15),
    brushedBrassMat
  );
  bridgeA.rotation.x = Math.PI / 2;
  bridgeA.rotation.z = 0.4;
  bridgeA.position.y = 0.036;
  gearTrainGroup.add(bridgeA);

  const bridgeB = new THREE.Mesh(
    new THREE.BoxGeometry(1.78, 0.032, 0.14),
    champagneGoldMat
  );
  bridgeB.position.set(0, 0.038, -0.22);
  bridgeB.rotation.y = 0.28;
  gearTrainGroup.add(bridgeB);

  const gearConfigs = [
    { x: -0.58, z: -0.24, r: 0.4, teeth: 24, spokes: 5, ratio: 1.0, mat: champagneGoldMat },
    { x: -0.02, z: -0.44, r: 0.3, teeth: 18, spokes: 5, ratio: -1.33, mat: roseGoldMat },
    { x: 0.48, z: -0.26, r: 0.25, teeth: 15, spokes: 4, ratio: 1.6, mat: champagneGoldMat },
    { x: 0.68, z: 0.18, r: 0.34, teeth: 20, spokes: 5, ratio: -1.2, mat: roseGoldMat },
    { x: -0.66, z: 0.24, r: 0.26, teeth: 16, spokes: 4, ratio: -1.5, mat: bluedSteelMat },
    { x: 0.0, z: 0.0, r: 0.28, teeth: 18, spokes: 6, ratio: 1.33, mat: champagneGoldMat },
  ];

  gearConfigs.forEach((cfg) => {
    const g = buildSpokedHorologicalGear(
      cfg.r,
      cfg.teeth,
      0.038,
      cfg.spokes,
      cfg.mat,
      polishedSteelMat,
      jewelBearingMat,
      true
    );
    g.position.set(cfg.x, 0, cfg.z);
    gearTrainGroup.add(g);
    gears.push({ mesh: g, ratio: cfg.ratio });
  });

  const screwGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.028, 12);
  const screwInst = new THREE.InstancedMesh(screwGeo, polishedSteelMat, 24);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 24; i++) {
    const ang = (i / 24) * Math.PI * 2;
    dummy.position.set(Math.cos(ang) * 1.24, 0.03, Math.sin(ang) * 1.24);
    dummy.updateMatrix();
    screwInst.setMatrixAt(i, dummy.matrix);
  }
  screwInst.instanceMatrix.needsUpdate = true;
  screwInst.computeBoundingSphere();
  gearTrainGroup.add(screwInst);

  root.add(gearTrainGroup);
  layers.push({
    id: 'gear-train',
    group: gearTrainGroup,
    baseY: gearBaseY,
    explodeY: -0.72,
    stageStart: 0.36,
    stageEnd: 0.88,
    anchorLocal: new THREE.Vector3(1.25, 0.02, 0),
  });

  // =========================================================================
  // LAYER 04: Moonphase & Star Dial + Dynamic 3D Relief Constellation
  // =========================================================================
  const moonDialGroup = new THREE.Group();
  const moonDialBaseY = 0.1;
  moonDialGroup.position.set(0, moonDialBaseY, 0);

  const dialShape = new THREE.Shape();
  dialShape.absarc(0, 0, 1.36, 0, Math.PI * 2, false);
  const tourbillonWindow = new THREE.Path();
  tourbillonWindow.absarc(0, -0.66, 0.39, 0, Math.PI * 2, true);
  dialShape.holes.push(tourbillonWindow);

  const dialGeo = new THREE.ExtrudeGeometry(dialShape, {
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 56,
  });
  dialGeo.rotateX(-Math.PI / 2);
  const posAttr = dialGeo.attributes.position;
  const uvArr = new Float32Array(posAttr.count * 2);
  for (let i = 0; i < posAttr.count; i++) {
    const px = posAttr.getX(i);
    const pz = posAttr.getZ(i);
    uvArr[i * 2] = px / (1.36 * 2) + 0.5;
    uvArr[i * 2 + 1] = 1 - (pz / (1.36 * 2) + 0.5);
  }
  dialGeo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
  moonDialGroup.add(new THREE.Mesh(dialGeo, enamelDialMat));

  // Brass Framing Ring around central 3D constellation relief arena
  const constellationArenaFrame = new THREE.Mesh(
    new THREE.TorusGeometry(0.78, 0.015, 10, 64),
    champagneGoldMat
  );
  constellationArenaFrame.rotation.x = Math.PI / 2;
  constellationArenaFrame.position.set(0, 0.038, -0.14);
  moonDialGroup.add(constellationArenaFrame);

  const tourbillonApertureRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.4, 0.022, 12, 48),
    champagneGoldMat
  );
  tourbillonApertureRim.rotation.x = Math.PI / 2;
  tourbillonApertureRim.position.set(0, 0.032, 0.66);
  moonDialGroup.add(tourbillonApertureRim);

  // Live Astronomical Moonphase Aperture at 12 o'clock (-Z)
  const moonPhaseCanvas = document.createElement('canvas');
  moonPhaseCanvas.width = 256;
  moonPhaseCanvas.height = 256;
  const moonPhaseTex = new THREE.CanvasTexture(moonPhaseCanvas);
  moonPhaseTex.colorSpace = THREE.SRGBColorSpace;
  moonPhaseTex.anisotropy = maxAnisotropy;
  extraTextures.push(moonPhaseTex);

  const moonDiscTopMat = new THREE.MeshStandardMaterial({
    map: moonPhaseTex,
    roughness: 0.22,
    metalness: 0.35,
  });

  const moonShadowMat = new THREE.MeshStandardMaterial({
    color: 0x0a1124,
    roughness: 0.72,
    metalness: 0.1,
    transparent: true,
    opacity: 0.88,
  });

  const moonPhasePlate = new THREE.Group();
  moonPhasePlate.position.set(0, 0.036, -0.96);

  const moonPlateBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.245, 0.245, 0.018, 36),
    [bluedSteelMat, moonDiscTopMat, bluedSteelMat]
  );
  moonPhasePlate.add(moonPlateBase);

  const moonShadowDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.088, 0.088, 0.008, 28),
    moonShadowMat
  );
  moonShadowDisc.position.set(0, 0.017, 0);
  moonPhasePlate.add(moonShadowDisc);
  moonDialGroup.add(moonPhasePlate);

  const moonFrameRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.252, 0.018, 12, 36),
    roseGoldMat
  );
  moonFrameRing.rotation.x = Math.PI / 2;
  moonFrameRing.position.set(0, 0.04, -0.96);
  moonDialGroup.add(moonFrameRing);

  // Dynamic 3D Relief Constellation Group (rebuilt whenever birthday constellation changes!)
  const constellationReliefGroup = new THREE.Group();
  moonDialGroup.add(constellationReliefGroup);

  root.add(moonDialGroup);
  layers.push({
    id: 'moon-dial',
    group: moonDialGroup,
    baseY: moonDialBaseY,
    explodeY: 0.05,
    stageStart: 0.24,
    stageEnd: 0.76,
    anchorLocal: new THREE.Vector3(-1.36, 0.02, 0),
  });

  // =========================================================================
  // LAYER 03: Eccentric Zodiac Rete & Ecliptic Ring
  // =========================================================================
  const zodiacLayerGroup = new THREE.Group();
  const zodiacBaseY = 0.16;
  zodiacLayerGroup.position.set(0, zodiacBaseY, 0);

  const zodiacReteDisc = new THREE.Group();

  const outerTropicRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.26, 0.028, 14, 64),
    champagneGoldMat
  );
  outerTropicRing.rotation.x = Math.PI / 2;
  zodiacReteDisc.add(outerTropicRing);

  [0, Math.PI / 2].forEach((rot) => {
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.022, 2.48),
      brushedBrassMat
    );
    bar.rotation.y = rot;
    zodiacReteDisc.add(bar);
  });

  const eclipticGroup = new THREE.Group();
  eclipticGroup.position.set(0, 0.01, -0.22);

  const eclipticScaleRing = new THREE.Mesh(
    new THREE.RingGeometry(0.76, 0.98, 64),
    zodiacScaleMat
  );
  eclipticScaleRing.rotation.x = -Math.PI / 2;
  eclipticScaleRing.position.y = 0.015;
  eclipticGroup.add(eclipticScaleRing);

  const eclipticOuterBevel = new THREE.Mesh(
    new THREE.TorusGeometry(0.98, 0.022, 12, 64),
    roseGoldMat
  );
  eclipticOuterBevel.rotation.x = Math.PI / 2;
  eclipticGroup.add(eclipticOuterBevel);

  const eclipticInnerBevel = new THREE.Mesh(
    new THREE.TorusGeometry(0.76, 0.02, 12, 64),
    champagneGoldMat
  );
  eclipticInnerBevel.rotation.x = Math.PI / 2;
  eclipticGroup.add(eclipticInnerBevel);

  const pointerShape = new THREE.Shape();
  pointerShape.moveTo(-0.042, 0);
  pointerShape.quadraticCurveTo(0.055, 0.075, 0.01, 0.2);
  pointerShape.quadraticCurveTo(-0.048, 0.095, -0.042, 0);
  const pointerGeo = new THREE.ExtrudeGeometry(pointerShape, {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
  });
  pointerGeo.rotateX(-Math.PI / 2);

  for (let p = 0; p < 8; p++) {
    const ang = (p / 8) * Math.PI * 2 + 0.2;
    const ptr = new THREE.Mesh(pointerGeo, champagneGoldMat);
    ptr.position.set(Math.cos(ang) * 0.76, 0, Math.sin(ang) * 0.76);
    ptr.rotation.y = -ang + Math.PI / 2;
    eclipticGroup.add(ptr);

    const starStud = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.024, 0),
      starCoreMat
    );
    starStud.position.set(Math.cos(ang) * 0.58, 0.02, Math.sin(ang) * 0.58);
    eclipticGroup.add(starStud);
  }

  zodiacReteDisc.add(eclipticGroup);
  zodiacLayerGroup.add(zodiacReteDisc);

  root.add(zodiacLayerGroup);
  layers.push({
    id: 'zodiac-rete',
    group: zodiacLayerGroup,
    baseY: zodiacBaseY,
    explodeY: 0.82,
    stageStart: 0.12,
    stageEnd: 0.62,
    anchorLocal: new THREE.Vector3(1.28, 0.01, 0),
  });

  // =========================================================================
  // LAYER 02: Skeleton Astronomical Hands & Crescent/Star Pointer
  // =========================================================================
  const handsGroup = new THREE.Group();
  const handsBaseY = 0.23;
  handsGroup.position.set(0, handsBaseY, 0);

  const hourHandGroup = new THREE.Group();
  hourHandGroup.add(buildSkeletonHand(0.76, 0.085, 0.02, champagneGoldMat));
  handsGroup.add(hourHandGroup);

  const minuteHandGroup = new THREE.Group();
  minuteHandGroup.position.y = 0.026;
  minuteHandGroup.add(buildSkeletonHand(1.08, 0.068, 0.018, polishedSteelMat));
  handsGroup.add(minuteHandGroup);

  const astroPointerGroup = new THREE.Group();
  astroPointerGroup.position.y = 0.05;

  const astroStem = new THREE.Mesh(
    new THREE.BoxGeometry(0.026, 0.012, 1.82),
    roseGoldMat
  );
  astroStem.position.z = -0.3;
  astroPointerGroup.add(astroStem);

  const crescentShape = new THREE.Shape();
  crescentShape.absarc(0, 0, 0.12, -Math.PI * 0.75, Math.PI * 0.75, false);
  crescentShape.absarc(0.048, 0, 0.092, Math.PI * 0.65, -Math.PI * 0.65, true);
  crescentShape.closePath();
  const crescentGeo = new THREE.ExtrudeGeometry(crescentShape, {
    depth: 0.02,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 2,
  });
  crescentGeo.rotateX(-Math.PI / 2);
  const crescentTip = new THREE.Mesh(crescentGeo, champagneGoldMat);
  crescentTip.position.set(0, -0.006, -1.24);
  crescentTip.rotation.y = Math.PI / 2;
  astroPointerGroup.add(crescentTip);

  const tailStar = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.08, 0),
    starCoreMat
  );
  tailStar.scale.set(1, 0.35, 1);
  tailStar.position.set(0, 0.004, 0.58);
  astroPointerGroup.add(tailStar);

  handsGroup.add(astroPointerGroup);

  const centerPinion = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.1, 0.09, 24),
    champagneGoldMat
  );
  centerPinion.position.y = 0.03;
  handsGroup.add(centerPinion);

  const centerJewel = new THREE.Mesh(
    new THREE.SphereGeometry(0.052, 18, 14),
    jewelBearingMat
  );
  centerJewel.scale.set(1, 0.55, 1);
  centerJewel.position.y = 0.078;
  handsGroup.add(centerJewel);

  root.add(handsGroup);
  layers.push({
    id: 'hands',
    group: handsGroup,
    baseY: handsBaseY,
    explodeY: 1.54,
    stageStart: 0.05,
    stageEnd: 0.52,
    anchorLocal: new THREE.Vector3(-1.05, 0.03, 0),
  });

  // =========================================================================
  // LAYER 01: Convex Sapphire Crystal & 12 Highlightable Zodiac Bezel Markers
  // =========================================================================
  const bezelDomeGroup = new THREE.Group();
  const bezelBaseY = 0.25;
  bezelDomeGroup.position.set(0, bezelBaseY, 0);

  const bezelProfile = [
    new THREE.Vector2(1.36, -0.04),
    new THREE.Vector2(1.6, -0.04),
    new THREE.Vector2(1.63, 0.04),
    new THREE.Vector2(1.54, 0.12),
    new THREE.Vector2(1.36, 0.12),
    new THREE.Vector2(1.36, -0.04),
  ];
  const bezelGeo = new THREE.LatheGeometry(bezelProfile, 72);
  bezelGeo.computeVertexNormals();
  bezelDomeGroup.add(new THREE.Mesh(bezelGeo, champagneGoldMat));

  const bezelScaleRing = new THREE.Mesh(
    new THREE.RingGeometry(1.36, 1.56, 72),
    bezelScaleMat
  );
  bezelScaleRing.rotation.x = -Math.PI / 2;
  bezelScaleRing.position.y = 0.122;
  bezelDomeGroup.add(bezelScaleRing);

  // 12 Physical Zodiac Medallions Around Bezel Rim (Selected one lights up & scales up!)
  CONSTELLATION_ORDER.forEach((cid, idx) => {
    const angleRad = (idx / 12) * Math.PI * 2; // 0 = 12 o'clock (-Z), clockwise around Y
    const markerGroup = new THREE.Group();
    const markerR = 1.46;
    const baseMarkerY = 0.134;
    markerGroup.position.set(
      Math.sin(angleRad) * markerR,
      baseMarkerY,
      -Math.cos(angleRad) * markerR
    );
    markerGroup.rotation.y = -angleRad;

    const glyphTex = createZodiacGlyphMedallionTexture(ZODIAC_GLYPHS[idx], maxAnisotropy);
    extraTextures.push(glyphTex);

    const glyphMat = new THREE.MeshStandardMaterial({
      map: glyphTex,
      emissive: new THREE.Color(initialElem.coreEmissive),
      emissiveMap: glyphTex,
      emissiveIntensity: cid === initialConstellationId ? 2.2 : 0.12,
      roughness: 0.2,
      metalness: 0.45,
    });

    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xeed49a,
      emissive: new THREE.Color(initialElem.coreEmissive),
      emissiveIntensity: cid === initialConstellationId ? 2.0 : 0.08,
      metalness: 0.9,
      roughness: 0.18,
    });

    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.102, 0.11, 0.022, 24),
      glyphMat
    );
    markerGroup.add(disc);

    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.108, 0.015, 10, 24),
      ringMat
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.004;
    markerGroup.add(collar);

    bezelDomeGroup.add(markerGroup);
    bezelZodiacMarkers.push({
      id: cid,
      group: markerGroup,
      ringMat,
      glyphMat,
      baseY: baseMarkerY,
      angleRad,
    });
  });

  const sapphireDome = new THREE.Mesh(
    new THREE.SphereGeometry(1.62, 56, 28, 0, Math.PI * 2, 0, Math.PI * 0.28),
    sapphireGlassMat
  );
  sapphireDome.position.y = -0.92;
  sapphireDome.renderOrder = 6;
  bezelDomeGroup.add(sapphireDome);

  const crystalGasket = new THREE.Mesh(
    new THREE.TorusGeometry(1.36, 0.018, 12, 64),
    roseGoldMat
  );
  crystalGasket.rotation.x = Math.PI / 2;
  crystalGasket.position.y = 0.115;
  bezelDomeGroup.add(crystalGasket);

  root.add(bezelDomeGroup);
  layers.push({
    id: 'sapphire-bezel',
    group: bezelDomeGroup,
    baseY: bezelBaseY,
    explodeY: 2.28,
    stageStart: 0.0,
    stageEnd: 0.42,
    anchorLocal: new THREE.Vector3(1.58, 0.12, 0),
  });

  const rig: AstrolabeWatchRig = {
    root,
    layers,
    hourHandGroup,
    minuteHandGroup,
    astroPointerGroup,
    zodiacReteDisc,
    moonPhasePlate,
    moonPhaseCanvas,
    moonPhaseTex,
    moonShadowDisc,
    constellationReliefGroup,
    reliefStarMat,
    reliefLineMat,
    bezelZodiacMarkers,
    gears,
    tourbillonCage,
    balanceWheel,
    hairSpring,
    escapementWheel,
    crownKnob,
    starCoreCrystal,
    starCoreMat,
    jewelBearingMat,
    corePointLight,
    textures: [brushedGoldTex, bezelTex, zodiacTex, moonDialTex, ...extraTextures],
  };

  // Build initial 3D star constellation relief & tonight's Moon Phase on Layer 4
  rebuildConstellationRelief(rig, initialConstellationId);
  updateAstrolabeMoonPhase(rig, initialMoonPhase);

  return rig;
}
