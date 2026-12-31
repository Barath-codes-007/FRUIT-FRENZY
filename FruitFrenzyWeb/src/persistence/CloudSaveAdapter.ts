import type { SaveData } from '../types/game';

/**
 * Pluggable cloud-save interface prepared for future backend synchronization
 * (e.g., Supabase, Firebase, Cloudflare KV, or custom REST API).
 */
export interface CloudSaveResult {
  ok: boolean;
  message: string;
  remoteSave?: SaveData;
}

export interface CloudSaveAdapter {
  readonly providerName: string;
  readonly isConfigured: boolean;
  push(data: SaveData): Promise<CloudSaveResult>;
  pull(): Promise<CloudSaveResult>;
}

/**
 * Default offline-first adapter: keeps gameplay 100% functional without internet
 * while preserving the exact async sync contract for future expansion.
 */
export class LocalOnlyCloudAdapter implements CloudSaveAdapter {
  readonly providerName = 'Local Browser Storage';
  readonly isConfigured = false;

  async push(_data: SaveData): Promise<CloudSaveResult> {
    return { ok: true, message: 'Saved locally (cloud sync not configured).' };
  }

  async pull(): Promise<CloudSaveResult> {
    return { ok: false, message: 'Cloud sync is not configured for this deployment.' };
  }
}

export function resolveNewerSave(local: SaveData, remote: SaveData): SaveData {
  const localTime = Date.parse(local.updatedAt) || 0;
  const remoteTime = Date.parse(remote.updatedAt) || 0;
  if (remoteTime > localTime) {
    return remote;
  }
  return local;
}
