import { musicUrl, sfxUrl } from '../data/catalog';
import type { PlayerSettings } from '../types/game';

const PRELOAD_SFX = [
  'sfx_ui_click',
  'sfx_ui_pop',
  'sfx_ui_unlock',
  'sfx_slice_whoosh_1',
  'sfx_slice_whoosh_2',
  'sfx_slice_whoosh_3',
  'sfx_splat_crisp',
  'sfx_splat_juicy',
  'sfx_splat_citrus',
  'sfx_splat_dense',
  'sfx_critical_slice',
  'sfx_launch_thwack',
  'sfx_proj_bounce',
  'sfx_shield_clang',
  'sfx_explosion_juice',
  'sfx_special_golden',
  'sfx_special_frozen',
  'sfx_special_rainbow',
  'sfx_special_mystery',
  'sfx_armor_crack',
  'sfx_boss_hit',
  'sfx_boss_roar',
  'sfx_boss_victory',
  'sfx_earthquake',
  'sfx_level_complete',
  'sfx_level_fail',
  'sfx_star_stamp',
  'sfx_combo_1',
  'sfx_combo_2',
  'sfx_combo_3',
  'sfx_combo_4',
  'sfx_combo_5',
  'sfx_combo_6',
  'sfx_combo_7',
  'sfx_combo_8',
];

class AudioManagerClass {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxBuffers = new Map<string, AudioBuffer>();
  private musicBuffers = new Map<string, AudioBuffer>();
  private currentMusicSource: AudioBufferSourceNode | null = null;
  private currentMusicKey: string | null = null;
  private preloadingSfx = false;
  private lastWhooshTime = 0;
  private settings: PlayerSettings = {
    masterVolume: 0.85,
    sfxVolume: 0.9,
    musicVolume: 0.45,
    muted: false,
    hapticsEnabled: true,
    qualityTier: 'auto',
    reducedMotion: false,
    showTrajectoryDots: true,
    showFps: false,
  };

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();
      this.masterGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain.connect(this.masterGain);
      this.musicGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.applyVolumes();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (!this.preloadingSfx) {
      this.preloadingSfx = true;
      void this.preloadEssentialSfx();
    }
  }

  updateSettings(settings: PlayerSettings): void {
    this.settings = settings;
    this.applyVolumes();
  }

  private applyVolumes(): void {
    if (!this.masterGain || !this.sfxGain || !this.musicGain || !this.ctx) return;
    const now = this.ctx.currentTime;
    const master = this.settings.muted ? 0 : this.settings.masterVolume;
    this.masterGain.gain.setTargetAtTime(master, now, 0.03);
    this.sfxGain.gain.setTargetAtTime(this.settings.sfxVolume, now, 0.03);
    this.musicGain.gain.setTargetAtTime(this.settings.musicVolume, now, 0.08);
  }

  private async preloadEssentialSfx(): Promise<void> {
    const ctx = this.ensureContext();
    if (!ctx) return;
    // Load lightweight batches so main thread stays silky
    for (let i = 0; i < PRELOAD_SFX.length; i += 6) {
      const batch = PRELOAD_SFX.slice(i, i + 6);
      await Promise.all(batch.map((key) => this.loadSfx(key)));
    }
  }

  private async loadSfx(key: string): Promise<AudioBuffer | null> {
    const cached = this.sfxBuffers.get(key);
    if (cached) return cached;
    const ctx = this.ensureContext();
    if (!ctx) return null;
    try {
      const res = await fetch(sfxUrl(key));
      if (!res.ok) return null;
      const arr = await res.arrayBuffer();
      const buf = await ctx.decodeAudioData(arr);
      this.sfxBuffers.set(key, buf);
      return buf;
    } catch {
      return null;
    }
  }

  playSfx(key: string, volume = 0.85, pitchJitter = 0.05): void {
    if (this.settings.muted || this.settings.masterVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const buf = this.sfxBuffers.get(key);
    if (!buf) {
      void this.loadSfx(key).then((loaded) => {
        if (loaded) this.playBuffer(loaded, volume, pitchJitter);
      });
      return;
    }
    this.playBuffer(buf, volume, pitchJitter);
  }

  private playBuffer(buf: AudioBuffer, volume: number, pitchJitter: number): void {
    if (!this.ctx || !this.sfxGain) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    if (pitchJitter > 0) {
      src.playbackRate.value = 1 + (Math.random() * 2 - 1) * pitchJitter;
    }
    const g = this.ctx.createGain();
    g.gain.value = volume;
    src.connect(g);
    g.connect(this.sfxGain);
    src.start();
  }

  playWhoosh(): void {
    const now = performance.now();
    if (now - this.lastWhooshTime < 140) return;
    this.lastWhooshTime = now;
    const idx = 1 + Math.floor(Math.random() * 3);
    this.playSfx(`sfx_slice_whoosh_${idx}`, 0.45, 0.08);
  }

  playCombo(comboCount: number): void {
    const idx = Math.max(1, Math.min(8, Math.floor(comboCount / 1.5)));
    this.playSfx(`sfx_combo_${idx}`, 0.65, 0.02);
  }

  async playMusic(key: string): Promise<void> {
    if (this.currentMusicKey === key && this.currentMusicSource) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain) return;

    this.currentMusicKey = key;
    let buf = this.musicBuffers.get(key);
    if (!buf) {
      try {
        const res = await fetch(musicUrl(key));
        if (!res.ok) return;
        const arr = await res.arrayBuffer();
        buf = await ctx.decodeAudioData(arr);
        this.musicBuffers.set(key, buf);
      } catch {
        return;
      }
    }

    if (this.currentMusicKey !== key) return;
    this.stopMusic();
    this.currentMusicKey = key;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.connect(this.musicGain);
    src.start();
    this.currentMusicSource = src;
  }

  stopMusic(): void {
    if (this.currentMusicSource) {
      try {
        this.currentMusicSource.stop();
        this.currentMusicSource.disconnect();
      } catch {
        // ignore already stopped
      }
      this.currentMusicSource = null;
    }
    this.currentMusicKey = null;
  }

  haptic(pattern: 'light' | 'medium' | 'heavy' | 'success' | 'error'): void {
    if (!this.settings.hapticsEnabled || typeof navigator === 'undefined' || !navigator.vibrate) return;
    try {
      switch (pattern) {
        case 'light':
          navigator.vibrate(10);
          break;
        case 'medium':
          navigator.vibrate(22);
          break;
        case 'heavy':
          navigator.vibrate(38);
          break;
        case 'success':
          navigator.vibrate([18, 36, 26]);
          break;
        case 'error':
          navigator.vibrate([40, 30, 40]);
          break;
      }
    } catch {
      // ignore unsupported devices
    }
  }
}

export const AudioManager = new AudioManagerClass();
