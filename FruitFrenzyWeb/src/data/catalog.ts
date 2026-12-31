import fruitsRaw from './fruits.json';
import levelsRaw from './levels.json';
import progressionRaw from './progression.json';
import type {
  AchievementItem,
  DailyChallengeItem,
  FruitRecord,
  FruitSkinItem,
  LauncherSkinItem,
  LevelRecord,
  SliceTrailItem,
  WorldRecord,
} from '../types/game';

export const FRUITS: FruitRecord[] = fruitsRaw.fruits as FruitRecord[];
export const STANDARD_FRUITS: FruitRecord[] = FRUITS.filter((f) => f.specialType === 'None');
export const SPECIAL_FRUITS: FruitRecord[] = FRUITS.filter((f) => f.specialType !== 'None');
export const FRUIT_MAP: Map<string, FruitRecord> = new Map(FRUITS.map((f) => [f.id, f]));

export const WORLDS: WorldRecord[] = levelsRaw.worlds as WorldRecord[];
export const WORLD_MAP: Map<number, WorldRecord> = new Map(WORLDS.map((w) => [w.worldId, w]));

export const LEVELS: LevelRecord[] = levelsRaw.levels as LevelRecord[];
export const LEVEL_MAP: Map<number, LevelRecord> = new Map(LEVELS.map((l) => [l.levelId, l]));

export const FRUIT_SKINS: FruitSkinItem[] = progressionRaw.fruitSkins as FruitSkinItem[];
export const SLICE_TRAILS: SliceTrailItem[] = progressionRaw.sliceTrails as SliceTrailItem[];
export const LAUNCHER_SKINS: LauncherSkinItem[] = progressionRaw.launcherSkins as LauncherSkinItem[];
export const ACHIEVEMENTS: AchievementItem[] = progressionRaw.achievements as AchievementItem[];
export const DAILY_CHALLENGES: DailyChallengeItem[] = progressionRaw.dailyChallenges as DailyChallengeItem[];

export const ALL_SPRITE_KEYS: string[] = Array.from(
  new Set([
    ...FRUITS.flatMap((f) => [f.meshWhole, f.meshHalfL, f.meshHalfR]),
    ...LAUNCHER_SKINS.map((l) => l.meshName),
    'Boss_MegaWatermelon',
    'Boss_RoyalPineapple',
    'Boss_DragonSovereign',
    'Prop_BounceBumper',
    'Prop_MovingBarrier',
    'Prop_OrchardCrate',
    'Prop_RotatingRing',
    'Prop_SteelShield',
    'Prop_FencePost',
    'Prop_Pedestal',
  ])
);

export function spriteUrl(meshName: string): string {
  return `./assets/sprites/${meshName}.webp`;
}

export function sfxUrl(key: string): string {
  return `./assets/audio/sfx/${key}.wav`;
}

export function musicUrl(key: string): string {
  return `./assets/audio/music/${key}.wav`;
}

export function getLevelsForWorld(worldId: number): LevelRecord[] {
  return LEVELS.filter((l) => l.worldId === worldId);
}

export function getFruitById(id: string): FruitRecord {
  return FRUIT_MAP.get(id) ?? FRUITS[0];
}

export function getWorldById(worldId: number): WorldRecord {
  return WORLD_MAP.get(worldId) ?? WORLDS[0];
}

export function getLevelById(levelId: number): LevelRecord {
  return LEVEL_MAP.get(levelId) ?? LEVELS[0];
}

export function getFruitSkinById(id: string): FruitSkinItem {
  return FRUIT_SKINS.find((s) => s.id === id) ?? FRUIT_SKINS[0];
}

export function getSliceTrailById(id: string): SliceTrailItem {
  return SLICE_TRAILS.find((t) => t.id === id) ?? SLICE_TRAILS[0];
}

export function getLauncherSkinById(id: string): LauncherSkinItem {
  return LAUNCHER_SKINS.find((l) => l.id === id) ?? LAUNCHER_SKINS[0];
}

export const MODIFIER_LABELS: Record<string, { label: string; short: string; color: string }> = {
  Earthquake: { label: 'Earthquake', short: 'Quake', color: '#D97706' },
  Wind: { label: 'Crosswind', short: 'Wind', color: '#0EA5E9' },
  ReverseGravity: { label: 'Reverse Gravity', short: 'Rev-G', color: '#7C3AED' },
  SlowMotion: { label: 'Slow Motion', short: 'Slow-Mo', color: '#0284C7' },
  SpeedRush: { label: 'Speed Rush', short: 'Rush', color: '#E11D48' },
  MirrorMovement: { label: 'Mirror Pairs', short: 'Mirror', color: '#EC4899' },
  Darkness: { label: 'Eclipse', short: 'Dark', color: '#334155' },
  Precision: { label: 'Precision Only', short: 'Precise', color: '#CA8A04' },
  Survival: { label: 'Survival', short: 'Survive', color: '#DC2626' },
  Endless: { label: 'Endless Run', short: 'Endless', color: '#16A34A' },
};
