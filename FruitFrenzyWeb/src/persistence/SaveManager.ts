import { ACHIEVEMENTS, DAILY_CHALLENGES, LEVELS, STANDARD_FRUITS, WORLDS } from '../data/catalog';
import type { LevelEndResult, PlayerSettings, SaveData } from '../types/game';
import { LocalOnlyCloudAdapter, type CloudSaveAdapter } from './CloudSaveAdapter';

const STORAGE_KEY = 'fruit_frenzy_web_save';
const BACKUP_KEY = 'fruit_frenzy_web_save_bak';
const CURRENT_VERSION = 2;

interface SaveEnvelope {
  schemaVersion: number;
  checksum: string;
  payload: string;
}

function todayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

/** Fast deterministic integrity hash (FNV-1a 64-bit style hex) safe across HTTP & HTTPS offline contexts. */
function computeChecksum(str: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0xcbf29ce4;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c ^ (i & 0xff);
    h2 = Math.imul(h2, 0x5bd1e995);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function createDefaultSave(): SaveData {
  return {
    version: CURRENT_VERSION,
    updatedAt: new Date().toISOString(),
    coins: 120,
    unlockedLevelIds: [1, 2],
    levelProgress: {},
    discoveredFruits: ['apple', 'orange'],
    ownedFruitSkins: ['skin_classic'],
    equippedFruitSkin: 'skin_classic',
    ownedSliceTrails: ['trail_ivory'],
    equippedSliceTrail: 'trail_ivory',
    ownedLauncherSkins: ['launcher_orchard'],
    equippedLauncherSkin: 'launcher_orchard',
    claimedAchievements: [],
    stats: {
      totalSlices: 0,
      totalCriticals: 0,
      totalShotsFired: 0,
      totalHits: 0,
      totalMisses: 0,
      bestCombo: 0,
      totalPlaySeconds: 0,
      bossesDefeated: [],
      totalLevelsCleared: 0,
      lifetimeCoins: 120,
      dailyDate: todayKey(),
      dailySlices: 0,
      dailyBestCombo: 0,
      dailyCriticals: 0,
      dailyHits: 0,
      dailyThreeStars: 0,
      dailySpecials: 0,
      dailyLevelsCleared: 0,
      claimedDailyIds: [],
    },
    settings: {
      masterVolume: 0.85,
      sfxVolume: 0.9,
      musicVolume: 0.45,
      muted: false,
      hapticsEnabled: true,
      qualityTier: 'auto',
      reducedMotion: prefersReducedMotion(),
      showTrajectoryDots: true,
      showFps: false,
    },
  };
}

function migrateSave(raw: Partial<SaveData>): SaveData {
  const base = createDefaultSave();
  const merged: SaveData = {
    ...base,
    ...raw,
    version: CURRENT_VERSION,
    updatedAt: raw.updatedAt ?? new Date().toISOString(),
    unlockedLevelIds: Array.isArray(raw.unlockedLevelIds)
      ? Array.from(new Set([1, 2, ...raw.unlockedLevelIds]))
      : base.unlockedLevelIds,
    levelProgress: raw.levelProgress && typeof raw.levelProgress === 'object' ? { ...raw.levelProgress } : {},
    discoveredFruits: Array.isArray(raw.discoveredFruits)
      ? Array.from(new Set(raw.discoveredFruits))
      : base.discoveredFruits,
    ownedFruitSkins: Array.isArray(raw.ownedFruitSkins)
      ? Array.from(new Set(['skin_classic', ...raw.ownedFruitSkins]))
      : base.ownedFruitSkins,
    ownedSliceTrails: Array.isArray(raw.ownedSliceTrails)
      ? Array.from(new Set(['trail_ivory', ...raw.ownedSliceTrails]))
      : base.ownedSliceTrails,
    ownedLauncherSkins: Array.isArray(raw.ownedLauncherSkins)
      ? Array.from(new Set(['launcher_orchard', ...raw.ownedLauncherSkins]))
      : base.ownedLauncherSkins,
    claimedAchievements: Array.isArray(raw.claimedAchievements) ? [...raw.claimedAchievements] : [],
    stats: {
      ...base.stats,
      ...(raw.stats ?? {}),
      bossesDefeated: Array.isArray(raw.stats?.bossesDefeated) ? [...raw.stats.bossesDefeated] : [],
      claimedDailyIds: Array.isArray(raw.stats?.claimedDailyIds) ? [...raw.stats.claimedDailyIds] : [],
    },
    settings: {
      ...base.settings,
      ...(raw.settings ?? {}),
    },
  };

  // Reset daily counters cleanly if date changed
  const today = todayKey();
  if (merged.stats.dailyDate !== today) {
    merged.stats.dailyDate = today;
    merged.stats.dailySlices = 0;
    merged.stats.dailyBestCombo = 0;
    merged.stats.dailyCriticals = 0;
    merged.stats.dailyHits = 0;
    merged.stats.dailyThreeStars = 0;
    merged.stats.dailySpecials = 0;
    merged.stats.dailyLevelsCleared = 0;
    merged.stats.claimedDailyIds = [];
  }

  return merged;
}

class SaveManagerClass {
  private cloudAdapter: CloudSaveAdapter = new LocalOnlyCloudAdapter();

  setCloudAdapter(adapter: CloudSaveAdapter): void {
    this.cloudAdapter = adapter;
  }

  getCloudAdapter(): CloudSaveAdapter {
    return this.cloudAdapter;
  }

  private tryReadKey(key: string): SaveData | null {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return null;
      const env = JSON.parse(raw) as Partial<SaveEnvelope>;
      if (env && typeof env.payload === 'string' && typeof env.checksum === 'string') {
        if (computeChecksum(env.payload) !== env.checksum) {
          console.warn(`[SaveManager] Checksum mismatch for ${key}; attempting fallback.`);
          return null;
        }
        const parsed = JSON.parse(env.payload) as Partial<SaveData>;
        return migrateSave(parsed);
      }
      // Legacy un-enveloped format migration
      return migrateSave(env as Partial<SaveData>);
    } catch {
      return null;
    }
  }

  load(): SaveData {
    if (typeof window === 'undefined') return createDefaultSave();
    const primary = this.tryReadKey(STORAGE_KEY);
    if (primary) return primary;
    const backup = this.tryReadKey(BACKUP_KEY);
    if (backup) {
      this.save(backup);
      return backup;
    }
    const fresh = createDefaultSave();
    this.save(fresh);
    return fresh;
  }

  save(data: SaveData): void {
    if (typeof window === 'undefined') return;
    try {
      const stamped: SaveData = { ...data, version: CURRENT_VERSION, updatedAt: new Date().toISOString() };
      const payload = JSON.stringify(stamped);
      const env: SaveEnvelope = {
        schemaVersion: CURRENT_VERSION,
        checksum: computeChecksum(payload),
        payload,
      };
      const serialized = JSON.stringify(env);
      const existing = window.localStorage.getItem(STORAGE_KEY);
      if (existing) {
        window.localStorage.setItem(BACKUP_KEY, existing);
      }
      window.localStorage.setItem(STORAGE_KEY, serialized);
      void this.cloudAdapter.push(stamped);
    } catch (err) {
      console.warn('[SaveManager] Failed to persist save:', err);
    }
  }

  reset(): SaveData {
    const fresh = createDefaultSave();
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(BACKUP_KEY);
      } catch {
        // ignore
      }
    }
    this.save(fresh);
    return fresh;
  }

  exportJson(data: SaveData): string {
    return JSON.stringify(data, null, 2);
  }

  importJson(raw: string): SaveData | null {
    try {
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      if (!parsed || typeof parsed !== 'object') return null;
      const migrated = migrateSave(parsed);
      this.save(migrated);
      return migrated;
    } catch {
      return null;
    }
  }

  updateSettings(data: SaveData, patch: Partial<PlayerSettings>): SaveData {
    const next: SaveData = {
      ...data,
      settings: { ...data.settings, ...patch },
    };
    this.save(next);
    return next;
  }

  getTotalStars(data: SaveData): number {
    return Object.values(data.levelProgress).reduce((sum, p) => sum + (p.stars || 0), 0);
  }

  getHighestUnlockedWorld(data: SaveData): number {
    const stars = this.getTotalStars(data);
    let highest = 1;
    for (const w of WORLDS) {
      if (stars >= w.starsRequired) highest = Math.max(highest, w.worldId);
    }
    return highest;
  }

  isWorldUnlocked(data: SaveData, worldId: number): boolean {
    const w = WORLDS.find((item) => item.worldId === worldId);
    if (!w) return false;
    return this.getTotalStars(data) >= w.starsRequired;
  }

  isLevelUnlocked(data: SaveData, levelId: number): boolean {
    const level = LEVELS.find((l) => l.levelId === levelId);
    if (!level) return false;
    if (!this.isWorldUnlocked(data, level.worldId)) return false;
    if (level.worldIndex === 1) return true;
    return data.unlockedLevelIds.includes(levelId) || Boolean(data.levelProgress[String(levelId)]?.cleared);
  }

  getMetricValue(data: SaveData, metric: string): number {
    const s = data.stats;
    switch (metric) {
      case 'totalSlices':
        return s.totalSlices;
      case 'totalCriticals':
        return s.totalCriticals;
      case 'totalHits':
        return s.totalHits;
      case 'bestCombo':
        return s.bestCombo;
      case 'totalStars':
        return this.getTotalStars(data);
      case 'highestWorld':
        return this.getHighestUnlockedWorld(data);
      case 'bossesDefeated':
        return s.bossesDefeated.length;
      case 'fruitsDiscovered':
        return STANDARD_FRUITS.filter((f) => data.discoveredFruits.includes(f.id)).length;
      case 'lifetimeCoins':
        return s.lifetimeCoins;
      case 'dailySlices':
        return s.dailySlices;
      case 'dailyBestCombo':
        return s.dailyBestCombo;
      case 'dailyCriticals':
        return s.dailyCriticals;
      case 'dailyHits':
        return s.dailyHits;
      case 'dailyThreeStars':
        return s.dailyThreeStars;
      case 'dailySpecials':
        return s.dailySpecials;
      case 'dailyLevelsCleared':
        return s.dailyLevelsCleared;
      default:
        return 0;
    }
  }

  countClaimableRewards(data: SaveData): number {
    let count = 0;
    for (const a of ACHIEVEMENTS) {
      if (!data.claimedAchievements.includes(a.id) && this.getMetricValue(data, a.metric) >= a.target) {
        count++;
      }
    }
    for (const d of DAILY_CHALLENGES) {
      if (!data.stats.claimedDailyIds.includes(d.id) && this.getMetricValue(data, d.metric) >= d.target) {
        count++;
      }
    }
    return count;
  }

  applyLevelResult(
    data: SaveData,
    result: LevelEndResult,
    meta: {
      mode: 'Slice' | 'Shooter';
      shotsFired: number;
      shotsHit: number;
      specialsHit: number;
      discoveredThisRun: string[];
    }
  ): SaveData {
    const key = String(result.levelId);
    const prev = data.levelProgress[key] ?? {
      bestScore: 0,
      stars: 0,
      cleared: false,
      attempts: 0,
      bestAccuracy: 0,
    };

    const nextProgress = {
      ...data.levelProgress,
      [key]: {
        bestScore: Math.max(prev.bestScore, result.score),
        stars: result.won ? Math.max(prev.stars, result.stars) : prev.stars,
        cleared: prev.cleared || result.won,
        attempts: prev.attempts + 1,
        bestAccuracy: Math.max(prev.bestAccuracy, result.accuracy),
      },
    };

    const nextUnlocked = new Set(data.unlockedLevelIds);
    if (result.won) {
      const idx = LEVELS.findIndex((l) => l.levelId === result.levelId);
      if (idx >= 0 && idx + 1 < LEVELS.length) {
        nextUnlocked.add(LEVELS[idx + 1].levelId);
      }
    }

    const nextBosses = new Set(data.stats.bossesDefeated);
    if (result.won && result.bossDefeated) {
      nextBosses.add(result.bossDefeated);
    }

    const nextFruits = new Set(data.discoveredFruits);
    for (const fid of meta.discoveredThisRun) {
      nextFruits.add(fid);
    }

    const gainedCoins = Math.max(0, Math.round(result.coinsEarned));
    const isSlice = meta.mode === 'Slice';

    const next: SaveData = {
      ...data,
      coins: data.coins + gainedCoins,
      unlockedLevelIds: Array.from(nextUnlocked),
      levelProgress: nextProgress,
      discoveredFruits: Array.from(nextFruits),
      stats: {
        ...data.stats,
        totalSlices: data.stats.totalSlices + (isSlice ? result.slicedOrHit : 0),
        totalCriticals: data.stats.totalCriticals + result.criticals,
        totalShotsFired: data.stats.totalShotsFired + meta.shotsFired,
        totalHits: data.stats.totalHits + meta.shotsHit,
        totalMisses: data.stats.totalMisses + Math.max(0, meta.shotsFired - meta.shotsHit),
        bestCombo: Math.max(data.stats.bestCombo, result.bestCombo),
        totalPlaySeconds: Math.round(data.stats.totalPlaySeconds + result.timeElapsed),
        bossesDefeated: Array.from(nextBosses),
        totalLevelsCleared: data.stats.totalLevelsCleared + (result.won ? 1 : 0),
        lifetimeCoins: data.stats.lifetimeCoins + gainedCoins,
        dailySlices: data.stats.dailySlices + (isSlice ? result.slicedOrHit : 0),
        dailyBestCombo: Math.max(data.stats.dailyBestCombo, result.bestCombo),
        dailyCriticals: data.stats.dailyCriticals + result.criticals,
        dailyHits: data.stats.dailyHits + meta.shotsHit,
        dailyThreeStars: data.stats.dailyThreeStars + (result.won && result.stars === 3 ? 1 : 0),
        dailySpecials: data.stats.dailySpecials + meta.specialsHit,
        dailyLevelsCleared: data.stats.dailyLevelsCleared + (result.won ? 1 : 0),
      },
    };

    this.save(next);
    return next;
  }
}

export const SaveManager = new SaveManagerClass();
