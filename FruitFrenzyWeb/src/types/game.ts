export type GameMode = 'Slice' | 'Shooter';

export type ScreenId =
  | 'landing'
  | 'menu'
  | 'modes'
  | 'worlds'
  | 'levels'
  | 'playing'
  | 'codex'
  | 'shop'
  | 'achievements'
  | 'stats'
  | 'settings';

export type ObjectiveType =
  | 'SliceCount'
  | 'HitTargets'
  | 'Score'
  | 'Precision'
  | 'SurviveTime'
  | 'Endless'
  | 'DefeatBoss';

export type MovementPattern =
  | 'ArcBallistic'
  | 'BounceArena'
  | 'CircularOrbit'
  | 'FigureEight'
  | 'HorizontalPatrol'
  | 'MirroredPair'
  | 'RandomDrift'
  | 'Stationary'
  | 'VerticalPatrol';

export type SpecialFruitType = 'None' | 'Golden' | 'Frozen' | 'Rainbow' | 'Giant' | 'Mystery';

export type PhysicsModifierType =
  | 'Earthquake'
  | 'Wind'
  | 'ReverseGravity'
  | 'SlowMotion'
  | 'SpeedRush'
  | 'MirrorMovement'
  | 'Darkness'
  | 'Precision'
  | 'Survival'
  | 'Endless';

export type ProjectileType = 'Standard' | 'Split' | 'Piercing' | 'Explosive' | 'Freeze';

export type QualityTier = 'auto' | 'high' | 'balanced' | 'low';

export interface FruitRecord {
  id: string;
  displayName: string;
  family: string;
  specialType: SpecialFruitType;
  radius: number;
  mass: number;
  basePoints: number;
  hitPoints: number;
  speedMultiplier: number;
  sliceImpulse: number;
  skinHex: string;
  juiceHex: string;
  sfxKey: string;
  unlockWorld: number;
  meshWhole: string;
  meshHalfL: string;
  meshHalfR: string;
  description: string;
}

export interface WorldRecord {
  worldId: number;
  name: string;
  themeKey: string;
  musicKey: string;
  skyTopHex: string;
  skyBottomHex: string;
  accentHex: string;
  starsRequired: number;
  description: string;
}

export interface ModifierSpec {
  type: PhysicsModifierType;
  strength: number;
  interval: number;
  duration: number;
}

export interface ObstacleSpec {
  type: 'Barrier' | 'Bumper' | 'Crate' | 'RotatingRing' | 'Shield';
  x: number;
  y: number;
  width: number;
  speed: number;
  range: number;
  rotationSpeed: number;
}

export interface BossSpec {
  bossId: string;
  displayName: string;
  meshName: string;
  totalHp: number;
  phases: number;
  attackInterval: number;
  minionFruit: string;
}

export interface LevelRecord {
  levelId: number;
  worldId: number;
  worldIndex: number;
  name: string;
  mode: GameMode;
  objectiveType: ObjectiveType;
  targetCount: number;
  timeLimitSeconds: number;
  maxAmmo: number;
  maxLives: number;
  difficulty: number;
  starThresholds: [number, number, number];
  movementPattern: MovementPattern;
  fruitPool: string[];
  physicsModifiers: ModifierSpec[];
  obstacles: ObstacleSpec[];
  boss: BossSpec | null;
  specialFruitChance: number;
  coinReward: number;
  description: string;
}

export interface FruitSkinItem {
  id: string;
  name: string;
  cost: number;
  tintHex: string;
  metallic: number;
  smoothness: number;
}

export interface SliceTrailItem {
  id: string;
  name: string;
  cost: number;
  startHex: string;
  endHex: string;
}

export interface LauncherSkinItem {
  id: string;
  name: string;
  cost: number;
  meshName: string;
}

export interface AchievementItem {
  id: string;
  title: string;
  description: string;
  target: number;
  metric: string;
  coinReward: number;
}

export interface DailyChallengeItem {
  id: string;
  title: string;
  metric: string;
  target: number;
  coinReward: number;
}

export interface LevelProgress {
  bestScore: number;
  stars: number;
  cleared: boolean;
  attempts: number;
  bestAccuracy: number;
}

export interface PlayerSettings {
  masterVolume: number;
  sfxVolume: number;
  musicVolume: number;
  muted: boolean;
  hapticsEnabled: boolean;
  qualityTier: QualityTier;
  reducedMotion: boolean;
  showTrajectoryDots: boolean;
  showFps: boolean;
}

export interface PlayerStats {
  totalSlices: number;
  totalCriticals: number;
  totalShotsFired: number;
  totalHits: number;
  totalMisses: number;
  bestCombo: number;
  totalPlaySeconds: number;
  bossesDefeated: string[];
  totalLevelsCleared: number;
  lifetimeCoins: number;
  dailyDate: string;
  dailySlices: number;
  dailyBestCombo: number;
  dailyCriticals: number;
  dailyHits: number;
  dailyThreeStars: number;
  dailySpecials: number;
  dailyLevelsCleared: number;
  claimedDailyIds: string[];
}

export interface SaveData {
  version: number;
  updatedAt: string;
  coins: number;
  unlockedLevelIds: number[];
  levelProgress: Record<string, LevelProgress>;
  discoveredFruits: string[];
  ownedFruitSkins: string[];
  equippedFruitSkin: string;
  ownedSliceTrails: string[];
  equippedSliceTrail: string;
  ownedLauncherSkins: string[];
  equippedLauncherSkin: string;
  claimedAchievements: string[];
  stats: PlayerStats;
  settings: PlayerSettings;
}

export interface HudSnapshot {
  levelId: number;
  worldId: number;
  levelName: string;
  mode: GameMode;
  objectiveType: ObjectiveType;
  score: number;
  progress: number;
  targetCount: number;
  timeRemaining: number;
  timeLimit: number;
  lives: number;
  maxLives: number;
  ammo: number;
  maxAmmo: number;
  shotsFired: number;
  shotsHit: number;
  combo: number;
  multiplier: number;
  comboRatio: number;
  selectedAmmo: ProjectileType;
  activeModifiers: string[];
  freezeRemaining: number;
  rainbowRemaining: number;
  quakeActive: boolean;
  darknessAlpha: number;
  windX: number;
  boss: {
    name: string;
    hp: number;
    maxHp: number;
    phase: number;
  } | null;
  paused: boolean;
  fps: number;
  rendererName: string;
  qualityActive: 'high' | 'balanced' | 'low';
}

export interface LevelEndResult {
  levelId: number;
  won: boolean;
  score: number;
  stars: number;
  coinsEarned: number;
  accuracy: number;
  bestCombo: number;
  slicedOrHit: number;
  criticals: number;
  timeElapsed: number;
  newRecord: boolean;
  bossDefeated: string | null;
  failReason?: string;
}
