export type SoundId =
  | 'rain'
  | 'thunder'
  | 'waves'
  | 'wind'
  | 'stream'
  | 'crickets'
  | 'fireplace'
  | 'cafe'
  | 'train'
  | 'pencil'
  | 'clock'
  | 'vinyl'
  | 'lofi'
  | 'brown';

export type SoundCategory = '자연 · 밤' | '아늑한 공간' | '음악 · 노이즈';

export interface SoundTrackDef {
  id: SoundId;
  name: string;
  subtitle: string;
  category: SoundCategory;
  description: string;
  defaultVolume: number;
  defaultPan: number;
  image?: string;
}

export interface TrackMixState {
  enabled: boolean;
  volume: number; // 0.0 to 1.0
  pan: number; // -1.0 (L) to 1.0 (R)
  autoDrift: boolean;
}

export type MixStateMap = Record<SoundId, TrackMixState>;

export interface MixPreset {
  id: string;
  name: string;
  subtitle: string;
  isBuiltIn: boolean;
  tracks: MixStateMap;
  createdAt?: number;
}

export type TimerMode = 'off' | 'focus' | 'sleep';

export interface TimerState {
  mode: TimerMode;
  durationSeconds: number;
  remainingSeconds: number;
  isRunning: boolean;
  isFadingOut: boolean;
}
