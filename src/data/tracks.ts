import heroCampfireImg from '../assets/images/hero_midnight_campfire_1795420046974.jpg';
import heroMusicboxCampfireImg from '../assets/images/hero_musicbox_campfire_1795959511992.jpg';
import soundCampfireImg from '../assets/images/sound_campfire_crackle_1795420046628.jpg';
import soundBrownImg from '../assets/images/sound_deep_brown_noise_1795420047705.jpg';
import soundThunderImg from '../assets/images/sound_distant_thunder_1795420046482.jpg';
import soundWindImg from '../assets/images/sound_forest_wind_1795420046430.jpg';
import soundCafeImg from '../assets/images/sound_midnight_cafe_1796023944318.jpg';
import soundStreamImg from '../assets/images/sound_mountain_stream_1795420045955.jpg';
import soundCricketsImg from '../assets/images/sound_night_crickets_1795420046254.jpg';
import soundTrainImg from '../assets/images/sound_night_train_1795420046031.jpg';
import soundWavesImg from '../assets/images/sound_ocean_waves_1795420045788.jpg';
import soundPencilImg from '../assets/images/sound_pencil_writing_1796023945235.jpg';
import soundRainImg from '../assets/images/sound_rain_window_1795420046964.jpg';
import soundLofiImg from '../assets/images/sound_starlight_rhodes_1795420046247.jpg';
import soundClockImg from '../assets/images/sound_vintage_clock_1795420046447.jpg';
import soundVinylImg from '../assets/images/sound_vinyl_crackle_1795420045930.jpg';
import { MixPreset, MixStateMap, SoundId, SoundTrackDef } from '../types/audio';

export const HERO_IMAGE_PATH = heroCampfireImg;
export const HERO_SPLIT_IMAGE_PATH = heroMusicboxCampfireImg;

export const SOUND_TRACKS: SoundTrackDef[] = [
  // 1. 자연 & 밤하늘 (6종)
  {
    id: 'rain',
    name: '빗소리',
    subtitle: 'Rain on Window',
    category: '자연 · 밤',
    description: '창문을 두드리는 부드러운 밤비와 은은한 물방울 소리',
    defaultVolume: 0.65,
    defaultPan: -0.25,
    image: soundRainImg,
  },
  {
    id: 'thunder',
    name: '먼 천둥',
    subtitle: 'Distant Thunder',
    category: '자연 · 밤',
    description: '밤구름 너머에서 고요히 울려 퍼지는 깊은 저음의 천둥',
    defaultVolume: 0.35,
    defaultPan: -0.15,
    image: soundThunderImg,
  },
  {
    id: 'waves',
    name: '밤바다 파도',
    subtitle: 'Ocean Waves',
    category: '자연 · 밤',
    description: '달빛 아래 일정한 호흡으로 밀려왔다 빠져나가는 밤바다',
    defaultVolume: 0.55,
    defaultPan: 0.0,
    image: soundWavesImg,
  },
  {
    id: 'wind',
    name: '숲속 밤바람',
    subtitle: 'Night Forest Wind',
    category: '자연 · 밤',
    description: '별빛이 내리는 고요한 침엽수림 사이를 스치는 밤바람',
    defaultVolume: 0.4,
    defaultPan: -0.45,
    image: soundWindImg,
  },
  {
    id: 'stream',
    name: '계곡 물소리',
    subtitle: 'Mountain Stream',
    category: '자연 · 밤',
    description: '이끼 낀 바위 사이로 맑게 흘러내리는 한밤의 산골 시냇물',
    defaultVolume: 0.5,
    defaultPan: 0.25,
    image: soundStreamImg,
  },
  {
    id: 'crickets',
    name: '귀뚜라미와 풀벌레',
    subtitle: 'Night Crickets',
    category: '자연 · 밤',
    description: '반딧불이 노니는 밤 풀밭에서 들려오는 정겨운 풀벌레 합창',
    defaultVolume: 0.35,
    defaultPan: 0.4,
    image: soundCricketsImg,
  },

  // 2. 아늑한 공간 (5종)
  {
    id: 'fireplace',
    name: '모닥불 장작 소리',
    subtitle: 'Campfire Crackle',
    category: '아늑한 공간',
    description: '별빛 아래 피어오르는 모닥불과 타닥거리는 장작 불꽃',
    defaultVolume: 0.6,
    defaultPan: 0.25,
    image: soundCampfireImg,
  },
  {
    id: 'cafe',
    name: '심야 카페 소음',
    subtitle: 'Late Night Cafe',
    category: '아늑한 공간',
    description: '자정 무렵 조용한 카페의 따뜻한 온기와 잔잔한 찻잔 소리',
    defaultVolume: 0.45,
    defaultPan: 0.2,
    image: soundCafeImg,
  },
  {
    id: 'train',
    name: '밤기차 레일 소리',
    subtitle: 'Night Train',
    category: '아늑한 공간',
    description: '밤산길을 달리는 침대 열차의 규칙적이고 포근한 레일 울림',
    defaultVolume: 0.5,
    defaultPan: -0.15,
    image: soundTrainImg,
  },
  {
    id: 'pencil',
    name: '연필 사각거리는 소리',
    subtitle: 'Pencil Writing',
    category: '아늑한 공간',
    description: '은은한 스탠드 불빛 아래 종이 위에 사각사각 적어 내려가는 소리',
    defaultVolume: 0.45,
    defaultPan: 0.35,
    image: soundPencilImg,
  },
  {
    id: 'clock',
    name: '빈티지 벽시계 초침',
    subtitle: 'Vintage Clock',
    category: '아늑한 공간',
    description: '조용한 서재의 시간을 일정하게 새기는 앤티크 시계 초침',
    defaultVolume: 0.32,
    defaultPan: -0.4,
    image: soundClockImg,
  },

  // 3. 음악 & 텍스처 (3종)
  {
    id: 'vinyl',
    name: '바이닐 LP 노이즈',
    subtitle: 'Vinyl Crackle',
    category: '음악 · 노이즈',
    description: '레코드 바늘 끝에서 피어오르는 아날로그 바이닐의 정겨운 잡음',
    defaultVolume: 0.42,
    defaultPan: 0.0,
    image: soundVinylImg,
  },
  {
    id: 'lofi',
    name: '로파이 오르골 & 피아노 화음',
    subtitle: 'Starlight Rhodes',
    category: '음악 · 노이즈',
    description: '별빛이 스미는 따뜻한 로파이 일렉트릭 피아노와 오르골 화음',
    defaultVolume: 0.55,
    defaultPan: 0.0,
    image: soundLofiImg,
  },
  {
    id: 'brown',
    name: '딥 브라운 노이즈',
    subtitle: 'Deep Brown Noise',
    category: '음악 · 노이즈',
    description: '주변 소음을 포근히 덮어주어 깊은 몰입을 돕는 저역 노이즈',
    defaultVolume: 0.42,
    defaultPan: 0.0,
    image: soundBrownImg,
  },
];

export function createDefaultMixState(): MixStateMap {
  return {
    rain: { enabled: false, volume: 0.65, pan: -0.25, autoDrift: false },
    thunder: { enabled: false, volume: 0.35, pan: -0.15, autoDrift: false },
    waves: { enabled: false, volume: 0.55, pan: 0.0, autoDrift: false },
    wind: { enabled: false, volume: 0.4, pan: -0.45, autoDrift: true },
    stream: { enabled: false, volume: 0.5, pan: 0.25, autoDrift: false },
    crickets: { enabled: false, volume: 0.35, pan: 0.4, autoDrift: true },
    fireplace: { enabled: false, volume: 0.6, pan: 0.25, autoDrift: false },
    cafe: { enabled: false, volume: 0.45, pan: 0.2, autoDrift: false },
    train: { enabled: false, volume: 0.5, pan: -0.15, autoDrift: false },
    pencil: { enabled: false, volume: 0.45, pan: 0.35, autoDrift: false },
    clock: { enabled: false, volume: 0.32, pan: -0.4, autoDrift: false },
    vinyl: { enabled: false, volume: 0.42, pan: 0.0, autoDrift: false },
    lofi: { enabled: false, volume: 0.55, pan: 0.0, autoDrift: false },
    brown: { enabled: false, volume: 0.42, pan: 0.0, autoDrift: false },
  };
}

function buildPresetTracks(
  overrides: Partial<Record<SoundId, Partial<MixStateMap[SoundId]>>>
): MixStateMap {
  const base = createDefaultMixState();
  (Object.keys(overrides) as SoundId[]).forEach((id) => {
    const patch = overrides[id];
    if (patch) {
      base[id] = { ...base[id], ...patch };
    }
  });
  return base;
}

export const BUILT_IN_PRESETS: MixPreset[] = [
  {
    id: 'scene-cozy-sleep',
    name: '꿀잠 수면 믹스',
    subtitle: '빗소리 · 모닥불 · 잔잔한 오르골',
    isBuiltIn: true,
    tracks: buildPresetTracks({
      rain: { enabled: true, volume: 0.58, pan: -0.25, autoDrift: false },
      fireplace: { enabled: true, volume: 0.62, pan: 0.2, autoDrift: false },
      lofi: { enabled: true, volume: 0.45, pan: 0.0, autoDrift: false },
    }),
  },
  {
    id: 'scene-rainy-midnight-cafe',
    name: '비 오는 심야 카페',
    subtitle: '빗소리 · 심야 카페 · 바이닐 LP',
    isBuiltIn: true,
    tracks: buildPresetTracks({
      rain: { enabled: true, volume: 0.66, pan: -0.45, autoDrift: false },
      cafe: { enabled: true, volume: 0.45, pan: 0.4, autoDrift: false },
      vinyl: { enabled: true, volume: 0.38, pan: 0.0, autoDrift: false },
      lofi: { enabled: true, volume: 0.48, pan: 0.0, autoDrift: false },
    }),
  },
  {
    id: 'scene-midnight-train',
    name: '은하수 밤기차 여행',
    subtitle: '밤기차 · 빗소리 · 연필 사각거림',
    isBuiltIn: true,
    tracks: buildPresetTracks({
      train: { enabled: true, volume: 0.62, pan: -0.15, autoDrift: false },
      rain: { enabled: true, volume: 0.42, pan: -0.5, autoDrift: false },
      pencil: { enabled: true, volume: 0.38, pan: 0.35, autoDrift: false },
    }),
  },
  {
    id: 'scene-dawn-study',
    name: '자정의 깊은 서재',
    subtitle: '벽시계 · 시냇물 · 딥 브라운',
    isBuiltIn: true,
    tracks: buildPresetTracks({
      clock: { enabled: true, volume: 0.3, pan: -0.45, autoDrift: false },
      stream: { enabled: true, volume: 0.48, pan: 0.35, autoDrift: false },
      brown: { enabled: true, volume: 0.46, pan: 0.0, autoDrift: false },
    }),
  },
];
