export type SectionId =
  | 'recommended-scenes'
  | 'sound-library'
  | 'musicbox-3d'
  | 'birthday-constellation'
  | 'sleep-care';

export type PageId = SectionId | 'home' | 'sounds' | 'mechanism' | 'starlight' | 'sleep';

export interface GnbSubLink {
  label: string;
  description: string;
  sectionId: SectionId;
}

export interface GnbMenuItem {
  id: SectionId;
  label: string;
  mobileLabel: string;
  summary: string;
  subLinks: GnbSubLink[];
}

export const GNB_ITEMS: GnbMenuItem[] = [
  {
    id: 'recommended-scenes',
    label: '추천 수면 씬',
    mobileLabel: '홈',
    summary: '밤의 무드에 맞춰 조합한 오늘 밤 에디터 큐레이션 사운드 씬',
    subLinks: [
      {
        label: '꿀잠 수면 믹스',
        description: '빗소리 · 모닥불 · 잔잔한 오르골',
        sectionId: 'recommended-scenes',
      },
      {
        label: '비 오는 심야 카페',
        description: '빗소리 · 심야 카페 · 바이닐 LP',
        sectionId: 'recommended-scenes',
      },
      {
        label: '은하수 밤기차 여행',
        description: '밤기차 · 빗소리 · 연필 사각거림',
        sectionId: 'recommended-scenes',
      },
      {
        label: '자정의 깊은 서재',
        description: '벽시계 · 시냇물 · 딥 브라운 노이즈',
        sectionId: 'recommended-scenes',
      },
    ],
  },
  {
    id: 'sound-library',
    label: '사운드 라이브러리',
    mobileLabel: '사운드',
    summary: '14가지 자연·공간 사운드와 좌우 입체 패닝 스튜디오',
    subLinks: [
      {
        label: '자연 · 밤 (6종)',
        description: '빗소리, 먼 천둥, 밤바다 파도, 숲속 밤바람 외',
        sectionId: 'sound-library',
      },
      {
        label: '아늑한 공간 (5종)',
        description: '모닥불 장작, 심야 카페, 밤기차, 연필, 벽시계',
        sectionId: 'sound-library',
      },
      {
        label: '음악 · 노이즈 (3종)',
        description: '바이닐 LP 노이즈, 로파이 오르골, 딥 브라운',
        sectionId: 'sound-library',
      },
    ],
  },
  {
    id: 'musicbox-3d',
    label: '3D 아스트롤라베',
    mobileLabel: '3D',
    summary: '샴페인 골드·사파이어 글라스·루비 베어링이 어우러진 7층 아스트롤라베 투르비옹 시계',
    subLinks: [
      {
        label: '1단계: 다이얼 개방',
        description: '볼록 사파이어 글라스 · 스켈레톤 바늘 · 황도 12궁 링',
        sectionId: 'musicbox-3d',
      },
      {
        label: '2단계: 기어 · 투르비옹 해부',
        description: '6련 정밀 기어 트레인 · 루비 베어링 · 1초 박동 투르비옹',
        sectionId: 'musicbox-3d',
      },
      {
        label: '전체 정밀 분해 (7-Layer)',
        description: '투각 케이스백과 중앙 별빛 코어까지 7층 입체 분해',
        sectionId: 'musicbox-3d',
      },
    ],
  },
  {
    id: 'birthday-constellation',
    label: '생일 별자리',
    mobileLabel: '별자리',
    summary: '황도 12궁 생일 매칭과 파노라마 밤하늘 별자리 잇기 산책',
    subLinks: [
      {
        label: '내 생일 별자리 찾기',
        description: '월/일 선택 즉시 1:1 ID 매핑으로 별자리 이동',
        sectionId: 'birthday-constellation',
      },
      {
        label: '파노라마 밤하늘 별자리 잇기',
        description: '빛나는 별을 이어 오르골 선율과 별똥별 소원 띄우기',
        sectionId: 'birthday-constellation',
      },
    ],
  },
  {
    id: 'sleep-care',
    label: '수면 호흡 케어',
    mobileLabel: '수면케어',
    summary: '실시간 4-7-8 달빛 호흡 가이드와 10초 자동 페이드아웃',
    subLinks: [
      {
        label: '4-7-8 달빛 호흡 (19.0s)',
        description: '들이마시기 4초 · 멈춤 7초 · 내쉬기 8초 실시간 동기화',
        sectionId: 'sleep-care',
      },
      {
        label: '수면 페이드아웃 타이머',
        description: '15분~60분 후 10초간 서서히 소리 끄기',
        sectionId: 'sleep-care',
      },
    ],
  },
];

export const NAV_ITEMS = GNB_ITEMS;
