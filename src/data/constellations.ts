export type ConstellationId =
  | 'aquarius'
  | 'pisces'
  | 'aries'
  | 'taurus'
  | 'gemini'
  | 'cancer'
  | 'leo'
  | 'virgo'
  | 'libra'
  | 'scorpius'
  | 'sagittarius'
  | 'capricornus';

export interface SkyGaze {
  azimuth: number; // 0..360 deg
  elevation: number; // 14..70 deg
  fov: number; // 42..90 deg
}

export interface StarNode {
  id: string;
  label: string;
  x: number; // Normalized 0.0 .. 1.0 within patch
  y: number; // Normalized 0.0 .. 1.0 within patch
  freqHz: number;
  magnitude: number;
}

export interface ConstellationDef {
  id: ConstellationId;
  name: string;
  englishName: string;
  dateRange: string;
  shortDate: string;
  season: string;
  guardianStar: string;
  lore: string;
  healingMessage: string;
  recommendedPresetId: string;
  recommendedSoundLabel: string;
  skyAzimuth: number;
  skyElevation: number;
  stars: StarNode[];
  edges: Array<[number, number]>;
}

/**
 * Resolve any calendar month (1..12) and day (1..31) directly to its exact ConstellationId.
 * Zero array-index indirection so UI cards, birthday finder, and canvas always match 1:1.
 */
export function findBirthdayConstellationId(month: number, day: number): ConstellationId {
  const md = month * 100 + day;
  if (md >= 120 && md <= 218) return 'aquarius';
  if (md >= 219 && md <= 320) return 'pisces';
  if (md >= 321 && md <= 419) return 'aries';
  if (md >= 420 && md <= 520) return 'taurus';
  if (md >= 521 && md <= 621) return 'gemini';
  if (md >= 622 && md <= 722) return 'cancer';
  if (md >= 723 && md <= 822) return 'leo';
  if (md >= 823 && md <= 922) return 'virgo';
  if (md >= 923 && md <= 1022) return 'libra';
  if (md >= 1023 && md <= 1122) return 'scorpius';
  if (md >= 1123 && md <= 1221) return 'sagittarius';
  return 'capricornus';
}

// Warm D-Major Pentatonic Lullaby Kalimba scale
const P = {
  D4: 293.66,
  E4: 329.63,
  Fs4: 369.99,
  A4: 440.0,
  B4: 493.88,
  D5: 587.33,
  E5: 659.25,
  Fs5: 739.99,
  A5: 880.0,
};

export const CONSTELLATION_ORDER: ConstellationId[] = [
  'aquarius',
  'pisces',
  'aries',
  'taurus',
  'gemini',
  'cancer',
  'leo',
  'virgo',
  'libra',
  'scorpius',
  'sagittarius',
  'capricornus',
];

export const CONSTELLATIONS_MAP: Record<ConstellationId, ConstellationDef> = {
  aquarius: {
    id: 'aquarius',
    name: '물병자리',
    englishName: 'Aquarius',
    dateRange: '1월 20일 ~ 2월 18일',
    shortDate: '1/20~2/18',
    season: '겨울의 맑은 샘물',
    guardianStar: '사달수드 (행운 중의 행운)',
    lore: '물병에서 쏟아지는 별빛 물줄기처럼 맑고 자유로운 영혼을 비추는 별자리입니다.',
    healingMessage:
      '오늘 하루 애쓴 마음이 잔잔한 물결처럼 고요해지길, 당신의 내일은 맑은 별빛으로 채워질 거예요.',
    recommendedPresetId: 'scene-dawn-study',
    recommendedSoundLabel: '시냇물 · 벽시계 · 딥 브라운',
    skyAzimuth: 15,
    skyElevation: 38,
    stars: [
      { id: 'aq1', label: '사달멜리크', x: 0.48, y: 0.28, freqHz: P.D4, magnitude: 1.25 },
      { id: 'aq2', label: '사달수드', x: 0.28, y: 0.42, freqHz: P.Fs4, magnitude: 1.35 },
      { id: 'aq3', label: '사다크비아', x: 0.58, y: 0.42, freqHz: P.A4, magnitude: 1.15 },
      { id: 'aq4', label: '스카트', x: 0.68, y: 0.62, freqHz: P.B4, magnitude: 1.2 },
      { id: 'aq5', label: '포말하우트 곁별', x: 0.62, y: 0.78, freqHz: P.D5, magnitude: 1.25 },
    ],
    edges: [
      [1, 0],
      [0, 2],
      [2, 3],
      [3, 4],
    ],
  },
  pisces: {
    id: 'pisces',
    name: '물고기자리',
    englishName: 'Pisces',
    dateRange: '2월 19일 ~ 3월 20일',
    shortDate: '2/19~3/20',
    season: '봄을 부르는 잔물결',
    guardianStar: '알레샤 (이어진 리본의 별)',
    lore: '두 마리 물고기가 다정한 리본으로 이어진 채 밤바다 같은 은하수를 헤엄치는 별자리입니다.',
    healingMessage:
      '다정하고 섬세한 마음을 가진 당신, 오늘 밤엔 아무 걱정 내려놓고 깊은 밤바다처럼 평온히 잠드세요.',
    recommendedPresetId: 'scene-cozy-sleep',
    recommendedSoundLabel: '밤비 · 모닥불 · 오르골',
    skyAzimuth: 45,
    skyElevation: 44,
    stars: [
      { id: 'pi1', label: '서쪽 고리 θ', x: 0.24, y: 0.52, freqHz: P.D4, magnitude: 1.15 },
      { id: 'pi2', label: '오메가', x: 0.36, y: 0.64, freqHz: P.E4, magnitude: 1.15 },
      { id: 'pi3', label: '알레샤', x: 0.52, y: 0.68, freqHz: P.A4, magnitude: 1.35 },
      { id: 'pi4', label: '에타', x: 0.66, y: 0.46, freqHz: P.D5, magnitude: 1.25 },
      { id: 'pi5', label: '북쪽 물고기 τ', x: 0.74, y: 0.26, freqHz: P.Fs5, magnitude: 1.2 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
    ],
  },
  aries: {
    id: 'aries',
    name: '양자리',
    englishName: 'Aries',
    dateRange: '3월 21일 ~ 4월 19일',
    shortDate: '3/21~4/19',
    season: '새봄의 첫 불씨',
    guardianStar: '하말 (따뜻한 선두의 별)',
    lore: '황도 12궁의 시작을 여는 별자리로, 포근한 양털 구름처럼 아늑한 밤하늘을 수놓습니다.',
    healingMessage:
      '언제나 씩씩하게 앞장서느라 수고 많았어요. 이 밤만큼은 따뜻한 양털 이불처럼 포근한 쉼을 선물할게요.',
    recommendedPresetId: 'scene-cozy-sleep',
    recommendedSoundLabel: '빗소리 · 모닥불 · 오르골',
    skyAzimuth: 75,
    skyElevation: 36,
    stars: [
      { id: 'ar1', label: '하말', x: 0.28, y: 0.36, freqHz: P.D4, magnitude: 1.4 },
      { id: 'ar2', label: '셰라탄', x: 0.48, y: 0.42, freqHz: P.Fs4, magnitude: 1.25 },
      { id: 'ar3', label: '메사르팀', x: 0.62, y: 0.54, freqHz: P.A4, magnitude: 1.1 },
      { id: 'ar4', label: '아리에티스 41', x: 0.74, y: 0.68, freqHz: P.D5, magnitude: 1.1 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
    ],
  },
  taurus: {
    id: 'taurus',
    name: '황소자리',
    englishName: 'Taurus',
    dateRange: '4월 20일 ~ 5월 20일',
    shortDate: '4/20~5/20',
    season: '초여름 전의 붉은 난로',
    guardianStar: '알데바란 (지켜보는 눈동자)',
    lore: '따뜻한 모닥불 빛을 닮은 붉은 별 알데바란과 좀생이별(플레이아데스)을 품고 있습니다.',
    healingMessage:
      '묵묵히 자기 자리를 지켜온 든든한 당신에게, 붉은 알데바란의 온기가 포근한 잠을 안겨줄 거예요.',
    recommendedPresetId: 'scene-rainy-midnight-cafe',
    recommendedSoundLabel: '밤비 · 심야 카페 · 바이닐',
    skyAzimuth: 105,
    skyElevation: 42,
    stars: [
      { id: 'ta1', label: '알나트', x: 0.24, y: 0.26, freqHz: P.D4, magnitude: 1.25 },
      { id: 'ta2', label: '아인', x: 0.44, y: 0.46, freqHz: P.E4, magnitude: 1.15 },
      { id: 'ta3', label: '히아데스 γ', x: 0.54, y: 0.56, freqHz: P.A4, magnitude: 1.1 },
      { id: 'ta4', label: '알데바란', x: 0.44, y: 0.64, freqHz: P.D5, magnitude: 1.5 },
      { id: 'ta5', label: '제타 타우리', x: 0.24, y: 0.74, freqHz: P.E5, magnitude: 1.2 },
      { id: 'ta6', label: '알키오네', x: 0.76, y: 0.34, freqHz: P.A5, magnitude: 1.25 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [2, 5],
    ],
  },
  gemini: {
    id: 'gemini',
    name: '쌍둥이자리',
    englishName: 'Gemini',
    dateRange: '5월 21일 ~ 6월 21일',
    shortDate: '5/21~6/21',
    season: '초여름 은하수 들목',
    guardianStar: '폴룩스 & 카스토르 (다정한 쌍둥이)',
    lore: '우애 깊은 두 형제별 카스토르와 폴룩스가 나란히 손잡고 밤하늘을 비춥니다.',
    healingMessage:
      '호기심 가득한 하루를 보낸 당신, 두 별이 나란히 밤을 지켜주니 마음 편히 꿈나라로 떠나보세요.',
    recommendedPresetId: 'scene-midnight-train',
    recommendedSoundLabel: '밤기차 · 밤비 · 연필 사각거림',
    skyAzimuth: 135,
    skyElevation: 48,
    stars: [
      { id: 'ge1', label: '카스토르', x: 0.34, y: 0.22, freqHz: P.D4, magnitude: 1.35 },
      { id: 'ge2', label: '메브수타', x: 0.32, y: 0.46, freqHz: P.Fs4, magnitude: 1.15 },
      { id: 'ge3', label: '테자트', x: 0.26, y: 0.72, freqHz: P.A4, magnitude: 1.15 },
      { id: 'ge4', label: '알헤나', x: 0.56, y: 0.76, freqHz: P.B4, magnitude: 1.25 },
      { id: 'ge5', label: '와사트', x: 0.58, y: 0.5, freqHz: P.D5, magnitude: 1.15 },
      { id: 'ge6', label: '폴룩스', x: 0.65, y: 0.25, freqHz: P.Fs5, magnitude: 1.45 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [1, 4],
      [4, 3],
      [4, 5],
    ],
  },
  cancer: {
    id: 'cancer',
    name: '게자리',
    englishName: 'Cancer',
    dateRange: '6월 22일 ~ 7월 22일',
    shortDate: '6/22~7/22',
    season: '한여름의 아늑한 둥지',
    guardianStar: '알타르프 (지붕을 감싸는 별)',
    lore: '벌집 성단(프레세페)의 포근한 별빛 무리를 가운데 품고 다정히 감싸 안은 별자리입니다.',
    healingMessage:
      '소중한 사람들을 다정히 챙기던 오늘, 이제는 이 별빛 둥지 안에서 당신 자신이 가장 먼저 쉬어가세요.',
    recommendedPresetId: 'scene-cozy-sleep',
    recommendedSoundLabel: '빗소리 · 모닥불 · 오르골',
    skyAzimuth: 165,
    skyElevation: 38,
    stars: [
      { id: 'ca1', label: '이오타', x: 0.48, y: 0.24, freqHz: P.D4, magnitude: 1.15 },
      { id: 'ca2', label: '아셀루스 북별', x: 0.5, y: 0.45, freqHz: P.E4, magnitude: 1.25 },
      { id: 'ca3', label: '아셀루스 남별', x: 0.52, y: 0.58, freqHz: P.A4, magnitude: 1.25 },
      { id: 'ca4', label: '아쿠벤스', x: 0.72, y: 0.74, freqHz: P.D5, magnitude: 1.2 },
      { id: 'ca5', label: '알타르프', x: 0.28, y: 0.74, freqHz: P.E5, magnitude: 1.35 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [2, 4],
    ],
  },
  leo: {
    id: 'leo',
    name: '사자자리',
    englishName: 'Leo',
    dateRange: '7월 23일 ~ 8월 22일',
    shortDate: '7/23~8/22',
    season: '한여름 밤의 별빛 왕관',
    guardianStar: '레굴루스 (작은 왕의 심장)',
    lore: '물음표(?) 모양의 갈기와 당당히 반짝이는 심장별 레굴루스가 밤하늘을 환하게 밝힙니다.',
    healingMessage:
      '반짝이는 열정으로 낮을 살아낸 당신, 밤에는 왕관을 잠시 내려놓고 가장 포근한 꿈을 꾸길 바라요.',
    recommendedPresetId: 'scene-rainy-midnight-cafe',
    recommendedSoundLabel: '밤비 · 심야 카페 · 오르골',
    skyAzimuth: 195,
    skyElevation: 40,
    stars: [
      { id: 'le1', label: '알게누비', x: 0.26, y: 0.28, freqHz: P.D4, magnitude: 1.2 },
      { id: 'le2', label: '아다페라', x: 0.38, y: 0.24, freqHz: P.Fs4, magnitude: 1.2 },
      { id: 'le3', label: '알기에바', x: 0.42, y: 0.41, freqHz: P.A4, magnitude: 1.35 },
      { id: 'le4', label: '레굴루스', x: 0.34, y: 0.65, freqHz: P.D5, magnitude: 1.5 },
      { id: 'le5', label: '코르트', x: 0.64, y: 0.61, freqHz: P.E5, magnitude: 1.2 },
      { id: 'le6', label: '조스마', x: 0.68, y: 0.44, freqHz: P.Fs5, magnitude: 1.25 },
      { id: 'le7', label: '데네볼라', x: 0.82, y: 0.55, freqHz: P.A5, magnitude: 1.35 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
    ],
  },
  virgo: {
    id: 'virgo',
    name: '처녀자리',
    englishName: 'Virgo',
    dateRange: '8월 23일 ~ 9월 22일',
    shortDate: '8/23~9/22',
    season: '초가을 수확의 달빛',
    guardianStar: '스피카 (순백의 진주별)',
    lore: '이슬처럼 맑은 1등성 스피카가 보리 이삭 같은 부드러운 곡선 끝에서 고요히 빛납니다.',
    healingMessage:
      '세심하게 오늘을 정돈한 당신의 마음이 스피카의 순백 별빛처럼 맑고 가벼워지는 밤이 되기를.',
    recommendedPresetId: 'scene-dawn-study',
    recommendedSoundLabel: '시냇물 · 벽시계 · 딥 브라운',
    skyAzimuth: 225,
    skyElevation: 34,
    stars: [
      { id: 'vi1', label: '빈데미아트릭스', x: 0.28, y: 0.26, freqHz: P.D4, magnitude: 1.25 },
      { id: 'vi2', label: '아우바', x: 0.44, y: 0.4, freqHz: P.E4, magnitude: 1.15 },
      { id: 'vi3', label: '포리마', x: 0.56, y: 0.48, freqHz: P.A4, magnitude: 1.25 },
      { id: 'vi4', label: '자비자바', x: 0.74, y: 0.38, freqHz: P.B4, magnitude: 1.15 },
      { id: 'vi5', label: '스피카', x: 0.48, y: 0.74, freqHz: P.D5, magnitude: 1.55 },
      { id: 'vi6', label: '헤제', x: 0.3, y: 0.62, freqHz: P.Fs5, magnitude: 1.15 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [2, 4],
      [4, 5],
    ],
  },
  libra: {
    id: 'libra',
    name: '천칭자리',
    englishName: 'Libra',
    dateRange: '9월 23일 ~ 10월 22일',
    shortDate: '9/23~10/22',
    season: '가을의 고요한 균형',
    guardianStar: '주벤에샤말리 (조화의 별)',
    lore: '낮과 밤의 길이가 같아지는 추분 무렵, 온화한 균형의 저울처럼 밤하늘에 걸리는 별자리입니다.',
    healingMessage:
      '흔들리던 생각들이 고요히 중심을 되찾는 시간. 다정한 균형 속에서 편안한 숨을 내쉬어 보세요.',
    recommendedPresetId: 'scene-midnight-train',
    recommendedSoundLabel: '은하수 밤기차 · 빗소리',
    skyAzimuth: 255,
    skyElevation: 32,
    stars: [
      { id: 'li1', label: '주벤에샤말리', x: 0.5, y: 0.24, freqHz: P.D4, magnitude: 1.35 },
      { id: 'li2', label: '주벤엘게누비', x: 0.3, y: 0.46, freqHz: P.Fs4, magnitude: 1.3 },
      { id: 'li3', label: '브라키움', x: 0.72, y: 0.48, freqHz: P.A4, magnitude: 1.2 },
      { id: 'li4', label: '우프실론', x: 0.36, y: 0.74, freqHz: P.D5, magnitude: 1.15 },
      { id: 'li5', label: '타우 리브라', x: 0.64, y: 0.74, freqHz: P.E5, magnitude: 1.15 },
    ],
    edges: [
      [0, 1],
      [0, 2],
      [1, 3],
      [2, 4],
    ],
  },
  scorpius: {
    id: 'scorpius',
    name: '전갈자리',
    englishName: 'Scorpius',
    dateRange: '10월 23일 ~ 11월 22일',
    shortDate: '10/23~11/22',
    season: '깊은 은하수의 촛불',
    guardianStar: '안타레스 (깊은 붉은 심장)',
    lore: '은하수 한가운데서 따뜻하게 타오르는 붉은 별 안타레스와 아름다운 S자 꼬리가 빛납니다.',
    healingMessage:
      '깊은 속마음을 누구보다 진심으로 품어온 당신, 안타레스의 온기가 지친 마음을 부드럽게 안아줄 거예요.',
    recommendedPresetId: 'scene-cozy-sleep',
    recommendedSoundLabel: '모닥불 · 밤비 · 오르골',
    skyAzimuth: 285,
    skyElevation: 30,
    stars: [
      { id: 'sc1', label: '그라피아스', x: 0.24, y: 0.26, freqHz: P.D4, magnitude: 1.25 },
      { id: 'sc2', label: '주바', x: 0.31, y: 0.38, freqHz: P.E4, magnitude: 1.2 },
      { id: 'sc3', label: '안타레스', x: 0.42, y: 0.44, freqHz: P.A4, magnitude: 1.55 },
      { id: 'sc4', label: '라르와그', x: 0.52, y: 0.62, freqHz: P.B4, magnitude: 1.2 },
      { id: 'sc5', label: '사르가스', x: 0.64, y: 0.76, freqHz: P.D5, magnitude: 1.3 },
      { id: 'sc6', label: '샤울라', x: 0.77, y: 0.68, freqHz: P.Fs5, magnitude: 1.35 },
      { id: 'sc7', label: '레사트', x: 0.74, y: 0.58, freqHz: P.A5, magnitude: 1.2 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
    ],
  },
  sagittarius: {
    id: 'sagittarius',
    name: '사수자리',
    englishName: 'Sagittarius',
    dateRange: '11월 23일 ~ 12월 21일',
    shortDate: '11/23~12/21',
    season: '초겨울의 따뜻한 주전자',
    guardianStar: '눈키 & 카우스 오스트랄리스',
    lore: '밤하늘에서 김이 모락모락 나는 찻주전자(Teapot) 모양으로 친숙한 은하수 중심의 별자리입니다.',
    healingMessage:
      '따뜻한 차 한 잔이 스며들듯 포근한 휴식이 찾아오는 밤, 내일의 모험을 위해 푹 쉬어 가세요.',
    recommendedPresetId: 'scene-rainy-midnight-cafe',
    recommendedSoundLabel: '심야 카페 · 밤비 · 바이닐',
    skyAzimuth: 315,
    skyElevation: 34,
    stars: [
      { id: 'sg1', label: '카우스 북별', x: 0.48, y: 0.26, freqHz: P.D4, magnitude: 1.25 },
      { id: 'sg2', label: '카우스 중별', x: 0.38, y: 0.44, freqHz: P.Fs4, magnitude: 1.25 },
      { id: 'sg3', label: '카우스 남별', x: 0.32, y: 0.68, freqHz: P.A4, magnitude: 1.35 },
      { id: 'sg4', label: '아스켈라', x: 0.54, y: 0.66, freqHz: P.D5, magnitude: 1.25 },
      { id: 'sg5', label: '눈키', x: 0.66, y: 0.44, freqHz: P.E5, magnitude: 1.35 },
      { id: 'sg6', label: '타우', x: 0.74, y: 0.58, freqHz: P.A5, magnitude: 1.15 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 0],
      [4, 5],
    ],
  },
  capricornus: {
    id: 'capricornus',
    name: '염소자리',
    englishName: 'Capricornus',
    dateRange: '12월 22일 ~ 1월 19일',
    shortDate: '12/22~1/19',
    season: '한겨울의 고요한 닻',
    guardianStar: '데네브 알게디 (새해를 여는 별)',
    lore: '차분한 미소 같은 큰 역삼각형 모양으로 한 해의 끝과 새로운 시작을 잇는 별자리입니다.',
    healingMessage:
      '묵묵하고 성실한 걸음으로 한 해를 밝힌 당신, 오늘 밤엔 아무런 책임 없이 깊은 숙면에 빠져드세요.',
    recommendedPresetId: 'scene-dawn-study',
    recommendedSoundLabel: '자정의 서재 · 시냇물 · 브라운 노이즈',
    skyAzimuth: 345,
    skyElevation: 38,
    stars: [
      { id: 'cp1', label: '알게디', x: 0.25, y: 0.34, freqHz: P.D4, magnitude: 1.2 },
      { id: 'cp2', label: '다비흐', x: 0.32, y: 0.44, freqHz: P.E4, magnitude: 1.25 },
      { id: 'cp3', label: '나쉬라', x: 0.62, y: 0.58, freqHz: P.A4, magnitude: 1.2 },
      { id: 'cp4', label: '데네브 알게디', x: 0.76, y: 0.38, freqHz: P.D5, magnitude: 1.35 },
      { id: 'cp5', label: '오메가', x: 0.48, y: 0.72, freqHz: P.Fs5, magnitude: 1.15 },
    ],
    edges: [
      [0, 1],
      [1, 4],
      [4, 2],
      [2, 3],
      [3, 0],
    ],
  },
};

export const CONSTELLATIONS: ConstellationDef[] = CONSTELLATION_ORDER.map(
  (id) => CONSTELLATIONS_MAP[id]
);

export function getConstellationGaze(id: ConstellationId): SkyGaze {
  const c = CONSTELLATIONS_MAP[id];
  return {
    azimuth: c.skyAzimuth,
    elevation: c.skyElevation,
    fov: 68,
  };
}

export function getNeighborConstellationIds(id: ConstellationId): {
  prevId: ConstellationId;
  nextId: ConstellationId;
} {
  const idx = CONSTELLATION_ORDER.indexOf(id);
  const len = CONSTELLATION_ORDER.length;
  return {
    prevId: CONSTELLATION_ORDER[(idx - 1 + len) % len],
    nextId: CONSTELLATION_ORDER[(idx + 1) % len],
  };
}
