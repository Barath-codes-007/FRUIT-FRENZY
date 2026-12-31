import type { HudSnapshot, LevelEndResult, LevelRecord, PlayerSettings, ProjectileType } from '../types/game';

export interface ActiveCosmetics {
  fruitTintHex: string;
  trailStartHex: string;
  trailEndHex: string;
  launcherMesh: string;
}

export interface EngineStartPayload {
  level: LevelRecord;
  cosmetics: ActiveCosmetics;
  settings: PlayerSettings;
}

type Listener<T> = (payload: T) => void;

class EventChannel<T> {
  private listeners = new Set<Listener<T>>();
  on(fn: Listener<T>): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
  emit(payload: T): void {
    for (const fn of this.listeners) fn(payload);
  }
}

export interface RunTelemetry {
  shotsFired: number;
  shotsHit: number;
  specialsHit: number;
  discoveredFruits: string[];
}

export const GameBridge = {
  // Engine -> React
  loadProgress: new EventChannel<number>(),
  engineReady: new EventChannel<{ rendererName: string }>(),
  hudUpdate: new EventChannel<HudSnapshot>(),
  levelEnded: new EventChannel<{ result: LevelEndResult; telemetry: RunTelemetry }>(),
  toast: new EventChannel<{ text: string; color?: string }>(),

  // React -> Engine
  startLevel: new EventChannel<EngineStartPayload>(),
  setPaused: new EventChannel<boolean>(),
  selectAmmo: new EventChannel<ProjectileType>(),
  updateSettings: new EventChannel<{ settings: PlayerSettings; cosmetics: ActiveCosmetics }>(),
  stopLevel: new EventChannel<void>(),
};
