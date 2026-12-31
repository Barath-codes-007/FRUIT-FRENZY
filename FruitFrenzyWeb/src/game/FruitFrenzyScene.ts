import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import {
  ALL_SPRITE_KEYS,
  getFruitById,
  getWorldById,
  spriteUrl,
} from '../data/catalog';
import { detectDeviceProfile } from '../input/InputManager';
import { distancePointToSegment, predictTrajectory, reflectVelocity, type Vec2 } from '../physics/GeometryMath';
import { PhysicsModifiers } from '../physics/PhysicsModifiers';
import type {
  FruitRecord,
  LevelEndResult,
  LevelRecord,
  ObstacleSpec,
  PlayerSettings,
  ProjectileType,
  WorldRecord,
} from '../types/game';
import { GameBridge, type ActiveCosmetics, type EngineStartPayload } from './GameBridge';

interface ActiveFruit {
  id: number;
  record: FruitRecord;
  sprite: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Ellipse;
  aura?: Phaser.GameObjects.Arc;
  hp: number;
  maxHp: number;
  radius: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotSpeed: number;
  age: number;
  pattern: string;
  anchorX: number;
  anchorY: number;
  orbitRadius: number;
  phaseOffset: number;
  hitFlash: number;
  hasEnteredArena: boolean;
  isMinion: boolean;
}

interface FlyingHalf {
  sprite: Phaser.GameObjects.Image;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotSpeed: number;
  life: number;
  maxLife: number;
}

interface ActiveProjectile {
  type: ProjectileType;
  sprite: Phaser.GameObjects.Image;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  radius: number;
  bouncesLeft: number;
  hitsIds: Set<number>;
  hitBossCooldown: number;
  life: number;
  hasSplit: boolean;
}

interface ActiveObstacle {
  spec: ObstacleSpec;
  sprite: Phaser.GameObjects.Image;
  originX: number;
  originY: number;
  x: number;
  y: number;
  halfW: number;
  halfH: number;
  age: number;
  hp: number;
  broken: boolean;
}

interface JuiceParticle {
  gfx: Phaser.GameObjects.Arc;
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
}

interface AmbientLeaf {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  spin: number;
  alpha: number;
  color: number;
}

interface TrailPoint {
  x: number;
  y: number;
  age: number;
}

function hexToNum(hex: string): number {
  return parseInt(hex.replace('#', ''), 16) || 0xffffff;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export class FruitFrenzyScene extends Phaser.Scene {
  private level: LevelRecord | null = null;
  private world: WorldRecord | null = null;
  private cosmetics: ActiveCosmetics = {
    fruitTintHex: '#FFFFFF',
    trailStartHex: '#FFFFFF',
    trailEndHex: '#FFEDD5',
    launcherMesh: 'Launcher_Orchard',
  };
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

  private activeQuality: 'high' | 'balanced' | 'low' = 'balanced';
  private deviceProfile = detectDeviceProfile();
  private mods = new PhysicsModifiers();

  // Layers
  private bgGraphics!: Phaser.GameObjects.Graphics;
  private ambientGraphics!: Phaser.GameObjects.Graphics;
  private playLayer!: Phaser.GameObjects.Container;
  private fxLayer!: Phaser.GameObjects.Container;
  private trailGraphics!: Phaser.GameObjects.Graphics;
  private trajectoryGraphics!: Phaser.GameObjects.Graphics;
  private darknessOverlay!: Phaser.GameObjects.Graphics;
  private splashGraphics!: Phaser.GameObjects.Graphics;

  // Dynamic arena metrics (auto-recomputed for ANY viewport/aspect ratio)
  private viewW = 1280;
  private viewH = 720;
  private arena = { left: 40, right: 1240, top: 88, bottom: 640, width: 1200, height: 552, cx: 640, cy: 364 };
  private arenaScale = 1;
  private launcherPos: Vec2 = { x: 640, y: 615 };
  private launcherSprite: Phaser.GameObjects.Image | null = null;
  private launcherBase: Phaser.GameObjects.Image | null = null;
  private launcherAngle = -Math.PI / 2;
  private launcherRecoil = 0;

  // Gameplay entities
  private fruits: ActiveFruit[] = [];
  private halves: FlyingHalf[] = [];
  private projectiles: ActiveProjectile[] = [];
  private obstacles: ActiveObstacle[] = [];
  private particlePool: JuiceParticle[] = [];
  private ambientLeaves: AmbientLeaf[] = [];
  private trail: TrailPoint[] = [];
  private nextFruitUid = 1;

  // Boss state
  private bossSprite: Phaser.GameObjects.Image | null = null;
  private bossRing: Phaser.GameObjects.Arc | null = null;
  private bossHp = 0;
  private bossMaxHp = 0;
  private bossPhase = 1;
  private bossAge = 0;
  private bossAttackTimer = 5;
  private bossFlash = 0;
  private bossPos: Vec2 = { x: 0, y: 0 };
  private bossRadius = 70;

  // Run state
  private running = false;
  private paused = false;
  private ended = false;
  private score = 0;
  private progress = 0;
  private timeRemaining = 60;
  private timeElapsed = 0;
  private lives = 4;
  private ammo = 0;
  private shotsFired = 0;
  private shotsHit = 0;
  private criticals = 0;
  private specialsHit = 0;
  private discoveredFruits = new Set<string>();
  private combo = 0;
  private multiplier = 1;
  private bestCombo = 0;
  private comboTimer = 0;
  private readonly comboWindow = 2.15;
  private selectedAmmo: ProjectileType = 'Standard';
  private spawnTimer = 0.6;
  private waveIndex = 0;
  private hitStopTimer = 0;
  private shakeTimer = 0;
  private shakeAmp = 0;
  private hudEmitAccum = 0;
  private fpsSamples: number[] = [];
  private currentFps = 60;
  private splashMarks: Array<{ x: number; y: number; r: number; color: number; alpha: number }> = [];

  // Input tracking
  private pointerDown = false;
  private lastPointerPos: Vec2 = { x: 0, y: 0 };
  private aimVector: Vec2 = { x: 0, y: -780 };
  private dragOrigin: Vec2 | null = null;
  private isDraggingLauncher = false;
  private pointerLightPos: Vec2 = { x: 640, y: 360 };
  private unsubscribeFns: Array<() => void> = [];

  constructor() {
    super({ key: 'FruitFrenzyScene' });
  }

  preload(): void {
    this.load.on('progress', (value: number) => {
      GameBridge.loadProgress.emit(value);
    });
    for (const key of ALL_SPRITE_KEYS) {
      if (!this.textures.exists(key)) {
        this.load.image(key, spriteUrl(key));
      }
    }
  }

  create(): void {
    this.bgGraphics = this.add.graphics().setDepth(0);
    this.ambientGraphics = this.add.graphics().setDepth(1);
    this.splashGraphics = this.add.graphics().setDepth(2);
    this.playLayer = this.add.container(0, 0).setDepth(10);
    this.trajectoryGraphics = this.add.graphics().setDepth(12);
    this.fxLayer = this.add.container(0, 0).setDepth(20);
    this.trailGraphics = this.add.graphics().setDepth(25);
    this.darknessOverlay = this.add.graphics().setDepth(30);

    this.recomputeLayout(this.scale.width, this.scale.height);
    this.initParticlePool();
    this.initAmbientLeaves();
    this.drawBackground();

    this.scale.on('resize', this.onResize, this);

    // Unified Pointer (Mouse + Touch + Trackpad)
    this.input.on('pointerdown', this.onPointerDown, this);
    this.input.on('pointermove', this.onPointerMove, this);
    this.input.on('pointerup', this.onPointerUp, this);
    this.input.on('pointerupoutside', this.onPointerUp, this);

    // Bridge subscriptions
    this.unsubscribeFns.push(
      GameBridge.startLevel.on((payload) => this.startLevel(payload)),
      GameBridge.setPaused.on((paused) => {
        this.paused = paused;
        this.emitHud();
      }),
      GameBridge.selectAmmo.on((ammo) => {
        this.selectedAmmo = ammo;
        this.emitHud();
      }),
      GameBridge.updateSettings.on(({ settings, cosmetics }) => {
        this.settings = settings;
        this.cosmetics = cosmetics;
        this.applyQualityTier();
        if (this.launcherSprite && this.textures.exists(this.cosmetics.launcherMesh)) {
          this.launcherSprite.setTexture(this.cosmetics.launcherMesh);
        }
      }),
      GameBridge.stopLevel.on(() => this.stopLevel())
    );

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.cleanup, this);
    this.events.once(Phaser.Scenes.Events.DESTROY, this.cleanup, this);

    GameBridge.loadProgress.emit(1);
    this.applyQualityTier();
  }

  private cleanup(): void {
    for (const unsub of this.unsubscribeFns) unsub();
    this.unsubscribeFns = [];
    this.scale.off('resize', this.onResize, this);
    this.input.off('pointerdown', this.onPointerDown, this);
    this.input.off('pointermove', this.onPointerMove, this);
    this.input.off('pointerup', this.onPointerUp, this);
    this.input.off('pointerupoutside', this.onPointerUp, this);
  }

  private applyQualityTier(): void {
    if (this.settings.qualityTier === 'auto') {
      this.activeQuality = this.deviceProfile.recommendedQuality;
    } else {
      this.activeQuality = this.settings.qualityTier;
    }
  }

  private initParticlePool(): void {
    const count = 140;
    for (let i = 0; i < count; i++) {
      const arc = this.add.circle(0, 0, 5, 0xffffff, 1).setVisible(false);
      this.fxLayer.add(arc);
      this.particlePool.push({
        gfx: arc,
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        life: 0,
        maxLife: 0.6,
        size: 5,
      });
    }
  }

  private initAmbientLeaves(): void {
    this.ambientLeaves = [];
    for (let i = 0; i < 16; i++) {
      this.ambientLeaves.push({
        x: Math.random() * this.viewW,
        y: Math.random() * this.viewH,
        vx: 10 + Math.random() * 20,
        vy: 6 + Math.random() * 14,
        size: 3 + Math.random() * 5,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 1.6,
        alpha: 0.14 + Math.random() * 0.2,
        color: 0xffffff,
      });
    }
  }

  private onResize(gameSize: Phaser.Structs.Size): void {
    const prevCx = this.arena.cx;
    const prevCy = this.arena.cy;
    const prevScale = this.arenaScale;
    this.recomputeLayout(gameSize.width, gameSize.height);

    // Keep live fruits & obstacles proportionally framed on orientation / viewport resize
    if (this.running && prevScale > 0) {
      const ratio = this.arenaScale / prevScale;
      for (const f of this.fruits) {
        f.x = this.arena.cx + (f.x - prevCx) * ratio;
        f.y = this.arena.cy + (f.y - prevCy) * ratio;
        f.anchorX = this.arena.cx + (f.anchorX - prevCx) * ratio;
        f.anchorY = this.arena.cy + (f.anchorY - prevCy) * ratio;
        f.radius = f.record.radius * 84 * this.arenaScale;
        f.sprite.setDisplaySize(f.radius * 2.35, f.radius * 2.35);
      }
      for (const o of this.obstacles) {
        const mapped = this.worldToArena(o.spec.x, o.spec.y);
        o.originX = mapped.x;
        o.originY = mapped.y;
        o.x = mapped.x;
        o.y = mapped.y;
        o.sprite.setPosition(mapped.x, mapped.y);
      }
      if (this.launcherSprite && this.launcherBase) {
        this.launcherBase.setPosition(this.launcherPos.x, this.launcherPos.y + 18 * this.arenaScale);
        this.launcherSprite.setPosition(this.launcherPos.x, this.launcherPos.y);
      }
    }

    this.drawBackground();
  }

  private recomputeLayout(w: number, h: number): void {
    this.viewW = Math.max(300, w);
    this.viewH = Math.max(300, h);
    const isPortrait = this.viewH > this.viewW;
    const padX = clamp(this.viewW * (isPortrait ? 0.04 : 0.07), 12, 96);
    const topHud = clamp(this.viewH * (isPortrait ? 0.14 : 0.13), 76, 112);
    const bottomDock = this.level?.mode === 'Shooter'
      ? clamp(this.viewH * 0.2, 134, 168)
      : clamp(this.viewH * 0.06, 28, 64);

    this.arena = {
      left: padX,
      right: this.viewW - padX,
      top: topHud,
      bottom: this.viewH - bottomDock,
      width: Math.max(220, this.viewW - padX * 2),
      height: Math.max(200, this.viewH - topHud - bottomDock),
      cx: this.viewW * 0.5,
      cy: topHud + (this.viewH - topHud - bottomDock) * 0.5,
    };

    // Uniform scale factor anchored to a comfortable reference playfield (prevents giant fruits on 4K or tiny ones on 320x568)
    const refScale = Math.min(this.arena.width / 560, this.arena.height / 480);
    this.arenaScale = clamp(refScale, 0.62, 1.55);

    this.launcherPos = {
      x: this.arena.cx,
      y: this.viewH - clamp(this.viewH * 0.145, 98, 128),
    };
    this.pointerLightPos = { x: this.arena.cx, y: this.arena.cy };
  }

  /** Maps original Unity portrait coordinates (x in [-2.4, 2.4], y in [-3.5, 4.2]) to live responsive arena. */
  private worldToArena(wx: number, wy: number): Vec2 {
    const nx = clamp((wx + 2.5) / 5.0, 0.08, 0.92);
    const ny = clamp(1 - (wy + 2.8) / 7.2, 0.12, 0.82);
    return {
      x: this.arena.left + nx * this.arena.width,
      y: this.arena.top + ny * this.arena.height,
    };
  }

  private drawBackground(): void {
    const g = this.bgGraphics;
    g.clear();
    const w = this.world ?? getWorldById(1);
    const topCol = hexToNum(w.skyTopHex);
    const botCol = hexToNum(w.skyBottomHex);
    const accent = hexToNum(w.accentHex);

    // Smooth vertical sky gradient
    g.fillGradientStyle(topCol, topCol, botCol, botCol, 1, 1, 1, 1);
    g.fillRect(0, 0, this.viewW, this.viewH);

    // Subtle atmospheric depth tailored to world theme
    if (w.themeKey === 'galaxy') {
      g.fillStyle(0xffffff, 0.65);
      for (let i = 0; i < 42; i++) {
        const sx = ((i * 173.3) % 1) * this.viewW;
        const sy = ((i * 97.7) % 1) * this.viewH * 0.85;
        g.fillCircle(sx, sy, (i % 3 === 0 ? 2.1 : 1.1) * this.arenaScale);
      }
      g.lineStyle(2, accent, 0.18);
      g.strokeEllipse(this.arena.cx, this.arena.cy - 20, this.arena.width * 0.85, this.arena.height * 0.5);
    } else if (w.themeKey === 'factory') {
      g.lineStyle(1, 0xffffff, 0.06);
      const step = Math.max(40, Math.round(64 * this.arenaScale));
      for (let x = 0; x < this.viewW; x += step) g.lineBetween(x, 0, x, this.viewH);
      for (let y = 0; y < this.viewH; y += step) g.lineBetween(0, y, this.viewW, y);
      g.fillStyle(accent, 0.18);
      g.fillRect(0, this.viewH - 22, this.viewW, 22);
    } else if (w.themeKey === 'boss') {
      // Dramatic warm solar halo behind boss arena
      g.fillStyle(accent, 0.16);
      g.fillCircle(this.arena.cx, this.arena.top + this.arena.height * 0.34, this.arena.height * 0.44);
      g.fillStyle(0xffffff, 0.08);
      g.fillCircle(this.arena.cx, this.arena.top + this.arena.height * 0.34, this.arena.height * 0.25);
    } else {
      // Soft sun glow & rolling hills for Orchard / Jungle / Bounce Arena
      g.fillStyle(0xfff6d1, 0.36);
      g.fillCircle(this.viewW * 0.82, this.viewH * 0.18, Math.min(this.viewW, this.viewH) * 0.22);
      g.fillStyle(accent, 0.16);
      g.fillEllipse(this.viewW * 0.22, this.viewH * 1.02, this.viewW * 0.85, this.viewH * 0.38);
      g.fillStyle(accent, 0.22);
      g.fillEllipse(this.viewW * 0.82, this.viewH * 1.04, this.viewW * 0.9, this.viewH * 0.32);
    }

    // Subtle grounded playfield deck line for spatial clarity
    g.lineStyle(2, 0x231914, 0.08);
    g.strokeRoundedRect(this.arena.left - 4, this.arena.top - 4, this.arena.width + 8, this.arena.height + 8, 20);
  }

  private clearPlayEntities(): void {
    for (const f of this.fruits) {
      f.sprite.destroy();
      f.shadow.destroy();
      f.aura?.destroy();
    }
    this.fruits = [];

    for (const h of this.halves) h.sprite.destroy();
    this.halves = [];

    for (const p of this.projectiles) p.sprite.destroy();
    this.projectiles = [];

    for (const o of this.obstacles) o.sprite.destroy();
    this.obstacles = [];

    if (this.bossSprite) {
      this.bossSprite.destroy();
      this.bossSprite = null;
    }
    if (this.bossRing) {
      this.bossRing.destroy();
      this.bossRing = null;
    }
    if (this.launcherSprite) {
      this.launcherSprite.destroy();
      this.launcherSprite = null;
    }
    if (this.launcherBase) {
      this.launcherBase.destroy();
      this.launcherBase = null;
    }

    for (const pt of this.particlePool) {
      pt.active = false;
      pt.gfx.setVisible(false);
    }
    this.trail = [];
    this.splashMarks = [];
    this.splashGraphics.clear();
    this.trailGraphics.clear();
    this.trajectoryGraphics.clear();
    this.darknessOverlay.clear();
  }

  private stopLevel(): void {
    this.running = false;
    this.paused = false;
    this.ended = false;
    this.clearPlayEntities();
  }

  private startLevel(payload: EngineStartPayload): void {
    this.clearPlayEntities();
    this.level = payload.level;
    this.world = getWorldById(payload.level.worldId);
    this.cosmetics = payload.cosmetics;
    this.settings = payload.settings;
    this.applyQualityTier();

    this.recomputeLayout(this.scale.width, this.scale.height);
    this.drawBackground();

    this.mods.configure(payload.level);
    this.running = true;
    this.paused = false;
    this.ended = false;
    this.score = 0;
    this.progress = 0;
    this.timeLimitInit();
    this.timeElapsed = 0;
    this.lives = Math.max(1, payload.level.maxLives || 4);
    this.ammo = payload.level.mode === 'Shooter' ? Math.max(payload.level.maxAmmo || 16, payload.level.targetCount + 4) : 0;
    this.shotsFired = 0;
    this.shotsHit = 0;
    this.criticals = 0;
    this.specialsHit = 0;
    this.discoveredFruits = new Set(payload.level.fruitPool.slice(0, 1));
    this.combo = 0;
    this.multiplier = 1;
    this.bestCombo = 0;
    this.comboTimer = 0;
    this.selectedAmmo = 'Standard';
    this.waveIndex = 0;
    this.spawnTimer = 0.35;
    this.hitStopTimer = 0;
    this.shakeTimer = 0;
    this.pointerDown = false;
    this.isDraggingLauncher = false;
    this.aimVector = { x: 0, y: -Math.max(560, this.arena.height * 1.15) };
    this.launcherAngle = -Math.PI / 2;

    // Color ambient leaves to fit world
    const leafCol = this.world.themeKey === 'galaxy' ? 0x67e8f9 : this.world.themeKey === 'boss' ? 0xfde047 : 0xffffff;
    for (const leaf of this.ambientLeaves) leaf.color = leafCol;

    // Spawn obstacles
    for (const obSpec of payload.level.obstacles) {
      this.spawnObstacle(obSpec);
    }

    // Spawn boss if World 6 Boss level
    if (payload.level.boss) {
      this.spawnBoss(payload.level.boss);
    }

    // Mode-specific initial setup
    if (payload.level.mode === 'Shooter') {
      this.setupLauncher();
      if (!payload.level.boss) {
        this.spawnShooterFormation();
      }
    } else {
      // Immediate welcoming fruit launch so action starts in < 0.4s
      this.spawnSliceWave();
    }

    // Start world music loop
    void AudioManager.playMusic(this.world.musicKey);
    this.emitHud();
  }

  private timeLimitInit(): void {
    if (!this.level) return;
    if (this.level.objectiveType === 'Endless') {
      this.timeRemaining = 9999;
    } else {
      this.timeRemaining = Math.max(25, this.level.timeLimitSeconds || 60);
    }
  }

  private setupLauncher(): void {
    const pedestalTex = this.textures.exists('Prop_Pedestal') ? 'Prop_Pedestal' : 'Launcher_Orchard';
    this.launcherBase = this.add
      .image(this.launcherPos.x, this.launcherPos.y + 18 * this.arenaScale, pedestalTex)
      .setDisplaySize(84 * this.arenaScale, 38 * this.arenaScale)
      .setDepth(14);
    const tex = this.textures.exists(this.cosmetics.launcherMesh) ? this.cosmetics.launcherMesh : 'Launcher_Orchard';
    this.launcherSprite = this.add
      .image(this.launcherPos.x, this.launcherPos.y, tex)
      .setDisplaySize(82 * this.arenaScale, 82 * this.arenaScale)
      .setOrigin(0.5, 0.68)
      .setDepth(15);
    this.playLayer.add([this.launcherBase, this.launcherSprite]);
  }

  private spawnObstacle(spec: ObstacleSpec): void {
    const pos = this.worldToArena(spec.x, spec.y);
    const texMap: Record<ObstacleSpec['type'], string> = {
      Barrier: 'Prop_MovingBarrier',
      Bumper: 'Prop_BounceBumper',
      Crate: 'Prop_OrchardCrate',
      RotatingRing: 'Prop_RotatingRing',
      Shield: 'Prop_SteelShield',
    };
    const key = texMap[spec.type] ?? 'Prop_OrchardCrate';
    const wPx = Math.max(46, spec.width * 74 * this.arenaScale);
    const hPx = spec.type === 'Barrier' ? Math.max(26, wPx * 0.28) : wPx;
    const sprite = this.add.image(pos.x, pos.y, key).setDisplaySize(wPx, hPx);
    if (spec.type === 'RotatingRing') sprite.setAlpha(0.72);
    this.playLayer.add(sprite);

    this.obstacles.push({
      spec,
      sprite,
      originX: pos.x,
      originY: pos.y,
      x: pos.x,
      y: pos.y,
      halfW: wPx * 0.45,
      halfH: hPx * 0.45,
      age: Math.random() * 4,
      hp: spec.type === 'Crate' ? 2 : 999,
      broken: false,
    });
  }

  private spawnBoss(boss: NonNullable<LevelRecord['boss']>): void {
    this.bossMaxHp = boss.totalHp;
    this.bossHp = boss.totalHp;
    this.bossPhase = 1;
    this.bossAge = 0;
    this.bossAttackTimer = Math.max(3.6, boss.attackInterval);
    this.bossFlash = 0;
    this.bossRadius = Math.max(56, 86 * this.arenaScale);
    this.bossPos = { x: this.arena.cx, y: this.arena.top + this.arena.height * 0.3 };

    this.bossRing = this.add
      .circle(this.bossPos.x, this.bossPos.y, this.bossRadius * 1.18, 0xf5c542, 0.14)
      .setStrokeStyle(3, 0xf5c542, 0.7);
    this.bossSprite = this.add
      .image(this.bossPos.x, this.bossPos.y, boss.meshName)
      .setDisplaySize(this.bossRadius * 2.25, this.bossRadius * 2.25);
    this.playLayer.add([this.bossRing, this.bossSprite]);

    AudioManager.playSfx('sfx_boss_roar', 0.9, 0.04);
    GameBridge.toast.emit({ text: `${boss.displayName.toUpperCase()} APPEARS!`, color: '#F5C542' });
  }

  private pickFruitRecord(): FruitRecord {
    const pool = this.level?.fruitPool?.length ? this.level.fruitPool : ['apple', 'orange', 'watermelon'];
    const chance = this.level?.specialFruitChance ?? 0.12;
    if (Math.random() < chance) {
      const specials = ['special_golden', 'special_frozen', 'special_rainbow', 'special_giant', 'special_mystery'];
      return getFruitById(specials[Math.floor(Math.random() * specials.length)]);
    }
    const id = pool[Math.floor(Math.random() * pool.length)];
    return getFruitById(id);
  }

  private spawnFruit(rec: FruitRecord, pattern: string, x: number, y: number, vx: number, vy: number, isMinion = false): void {
    const radius = Math.max(28, rec.radius * 84 * this.arenaScale);
    const shadow = this.add.ellipse(x, y + radius * 0.85, radius * 1.35, radius * 0.38, 0x231914, 0.16);
    const sprite = this.add.image(x, y, rec.meshWhole).setDisplaySize(radius * 2.38, radius * 2.38);

    const tint = hexToNum(this.cosmetics.fruitTintHex);
    if (tint !== 0xffffff && rec.specialType === 'None') sprite.setTint(tint);

    let aura: Phaser.GameObjects.Arc | undefined;
    if (rec.specialType !== 'None') {
      aura = this.add.circle(x, y, radius * 1.24, hexToNum(rec.skinHex), 0.18).setStrokeStyle(2.5, hexToNum(rec.skinHex), 0.82);
      this.playLayer.add(aura);
    }

    this.playLayer.add([shadow, sprite]);
    this.fruits.push({
      id: this.nextFruitUid++,
      record: rec,
      sprite,
      shadow,
      aura,
      hp: Math.max(1, rec.hitPoints),
      maxHp: Math.max(1, rec.hitPoints),
      radius,
      x,
      y,
      vx,
      vy,
      rotSpeed: (Math.random() - 0.5) * 4.4,
      age: 0,
      pattern,
      anchorX: x,
      anchorY: y,
      orbitRadius: clamp(this.arena.width * 0.11, 34, 86),
      phaseOffset: Math.random() * Math.PI * 2,
      hitFlash: 0,
      hasEnteredArena: y >= this.arena.top && y <= this.arena.bottom,
      isMinion,
    });
  }

  private spawnSliceWave(): void {
    if (!this.level) return;
    const isMirror = this.mods.mirrorMovement || this.level.movementPattern === 'MirroredPair';
    const count = isMirror
      ? 2
      : Math.min(4, 1 + Math.floor(Math.random() * (1 + Math.floor(this.level.difficulty / 2))));
    const reverseG = this.mods.gravityY < 0;

    for (let i = 0; i < count; i++) {
      const rec = this.pickFruitRecord();
      const spread = count === 1 ? 0 : (i / (count - 1) - 0.5) * Math.min(this.arena.width * 0.55, 340);
      const startX = this.arena.cx + spread + (isMirror ? 0 : (Math.random() - 0.5) * 70);
      const startY = reverseG ? this.arena.top - 52 : this.arena.bottom + 54;
      const targetPeakY = this.arena.top + this.arena.height * (0.2 + Math.random() * 0.25);
      const dy = Math.abs((reverseG ? this.arena.bottom : startY) - targetPeakY);
      const gAbs = Math.max(360, Math.abs(this.mods.gravityY));
      const launchSpeed = Math.sqrt(2 * gAbs * dy) * (0.94 + Math.random() * 0.14);
      const vy = reverseG ? launchSpeed * 0.45 : -launchSpeed;
      const inwardBias = (this.arena.cx - startX) * (0.45 + Math.random() * 0.35);
      const vx = isMirror ? (i === 0 ? 115 : -115) * this.arenaScale : inwardBias + (Math.random() - 0.5) * 80;

      const pat = this.level.movementPattern === 'Stationary' ? 'ArcBallistic' : this.level.movementPattern;
      this.spawnFruit(rec, pat === 'BounceArena' ? 'BounceArena' : 'ArcBallistic', startX, startY, vx, vy);
    }
    this.waveIndex++;
  }

  private spawnShooterFormation(): void {
    if (!this.level) return;
    const desired = Math.min(6, Math.max(3, 3 + Math.floor(this.level.difficulty / 3)));
    const rows = desired > 4 ? 2 : 1;
    const cols = Math.ceil(desired / rows);
    for (let i = 0; i < desired; i++) {
      const r = Math.floor(i / cols);
      const c = i % cols;
      const nx = cols === 1 ? 0.5 : 0.16 + (c / (cols - 1)) * 0.68;
      const ny = rows === 1 ? 0.3 : 0.2 + r * 0.22;
      const x = this.arena.left + nx * this.arena.width;
      const y = this.arena.top + ny * this.arena.height;
      const rec = this.pickFruitRecord();
      this.spawnFruit(rec, this.level.movementPattern, x, y, 0, 0);
    }
  }

  private onPointerDown(ptr: Phaser.Input.Pointer): void {
    AudioManager.unlock();
    if (!this.running || this.paused || this.ended) return;

    const p = { x: ptr.x, y: ptr.y };
    this.pointerDown = true;
    this.lastPointerPos = p;
    this.pointerLightPos = p;

    if (this.level?.mode === 'Slice') {
      this.trail.push({ x: p.x, y: p.y, age: 0 });
      this.checkSliceSegment(p, p);
      return;
    }

    // Shooter mode: drag-to-aim OR direct tap/click anywhere in arena!
    const distLauncher = Math.hypot(p.x - this.launcherPos.x, p.y - this.launcherPos.y);
    if (distLauncher < 96 * this.arenaScale) {
      this.isDraggingLauncher = true;
      this.dragOrigin = p;
    } else {
      this.isDraggingLauncher = false;
      this.updateAimToward(p);
    }
  }

  private onPointerMove(ptr: Phaser.Input.Pointer): void {
    const p = { x: ptr.x, y: ptr.y };
    this.pointerLightPos = p;
    if (!this.running || this.paused || this.ended) return;

    if (this.level?.mode === 'Slice') {
      if (!this.pointerDown) return;
      this.trail.push({ x: p.x, y: p.y, age: 0 });
      const speed = Math.hypot(p.x - this.lastPointerPos.x, p.y - this.lastPointerPos.y);
      if (speed > 20) AudioManager.playWhoosh();
      this.checkSliceSegment(this.lastPointerPos, p);
      this.lastPointerPos = p;
      return;
    }

    // Shooter mode aiming
    if (this.isDraggingLauncher && this.dragOrigin) {
      // Slingshot pull-back vector
      const pullX = this.dragOrigin.x - p.x;
      const pullY = this.dragOrigin.y - p.y;
      const len = Math.max(40, Math.hypot(pullX, pullY));
      const power = clamp(len * 7.2, 460, 1080) * clamp(this.arenaScale, 0.85, 1.3);
      const dirX = pullX / len;
      const dirY = Math.min(-0.18, pullY / len);
      const norm = Math.hypot(dirX, dirY);
      this.aimVector = { x: (dirX / norm) * power, y: (dirY / norm) * power };
      this.launcherAngle = Math.atan2(this.aimVector.y, this.aimVector.x);
    } else {
      this.updateAimToward(p);
    }
  }

  private onPointerUp(ptr: Phaser.Input.Pointer): void {
    if (!this.running || this.paused || this.ended) return;
    const p = { x: ptr.x, y: ptr.y };

    if (this.level?.mode === 'Shooter' && this.pointerDown) {
      if (!this.isDraggingLauncher) this.updateAimToward(p);
      this.fireProjectile();
    }

    this.pointerDown = false;
    this.isDraggingLauncher = false;
    this.dragOrigin = null;
  }

  private updateAimToward(target: Vec2): void {
    const dx = target.x - this.launcherPos.x;
    const dy = Math.min(-36, target.y - this.launcherPos.y);
    const dist = Math.max(40, Math.hypot(dx, dy));
    const power = clamp(680 + dist * 0.65, 620, 1120) * clamp(this.arenaScale, 0.82, 1.28);
    this.aimVector = { x: (dx / dist) * power, y: (dy / dist) * power };
    this.launcherAngle = Math.atan2(this.aimVector.y, this.aimVector.x);
  }

  private fireProjectile(): void {
    if (this.ammo <= 0 || this.ended) return;
    this.ammo--;
    this.shotsFired++;
    this.launcherRecoil = 1;

    AudioManager.playSfx('sfx_launch_thwack', 0.82, 0.06);
    AudioManager.haptic('light');

    const startX = this.launcherPos.x + Math.cos(this.launcherAngle) * 28 * this.arenaScale;
    const startY = this.launcherPos.y + Math.sin(this.launcherAngle) * 28 * this.arenaScale;
    this.spawnSingleProjectile(this.selectedAmmo, startX, startY, this.aimVector.x, this.aimVector.y, false);
    this.spawnBurst(startX, startY, 0xfff4cc, 6, 130);
    this.emitHud();
  }

  private spawnSingleProjectile(
    type: ProjectileType,
    x: number,
    y: number,
    vx: number,
    vy: number,
    hasSplit: boolean
  ): void {
    const texMap: Record<ProjectileType, string> = {
      Standard: 'Fruit_Apple_Whole',
      Split: 'Fruit_Cherry_Whole',
      Piercing: 'Fruit_Lemon_Whole',
      Explosive: 'Fruit_Orange_Whole',
      Freeze: 'Special_Frozen_Whole',
    };
    const r = Math.max(12, 17 * this.arenaScale);
    const sprite = this.add.image(x, y, texMap[type]).setDisplaySize(r * 2.4, r * 2.4);
    this.playLayer.add(sprite);

    this.projectiles.push({
      type,
      sprite,
      x,
      y,
      prevX: x,
      prevY: y,
      vx,
      vy,
      radius: r,
      bouncesLeft: type === 'Piercing' ? 1 : 3,
      hitsIds: new Set(),
      hitBossCooldown: 0,
      life: 3.6,
      hasSplit,
    });
  }

  private checkSliceSegment(a: Vec2, b: Vec2): void {
    const hitPad = this.mods.precisionMode ? 0.88 : 1.15;
    for (let i = this.fruits.length - 1; i >= 0; i--) {
      const f = this.fruits[i];
      const d = distancePointToSegment({ x: f.x, y: f.y }, a, b);
      if (d <= f.radius * hitPad) {
        const isCritical = d <= f.radius * (this.mods.precisionMode ? 0.28 : 0.42);
        this.damageFruit(f, i, isCritical, 1, { x: b.x - a.x, y: b.y - a.y });
      }
    }

    // Also allow slicing Boss!
    if (this.bossSprite && this.bossHp > 0) {
      const d = distancePointToSegment(this.bossPos, a, b);
      if (d <= this.bossRadius * 1.05 && this.bossFlash <= 0) {
        const isCritical = d <= this.bossRadius * 0.42;
        this.damageBoss(isCritical ? 2 : 1, isCritical, b);
      }
    }
  }

  private damageFruit(f: ActiveFruit, index: number, isCritical: boolean, dmg: number, cutVec: Vec2): void {
    f.hp -= dmg;
    f.hitFlash = 0.14;
    this.discoveredFruits.add(f.record.id);

    if (f.hp > 0) {
      AudioManager.playSfx('sfx_armor_crack', 0.72, 0.06);
      AudioManager.haptic('light');
      this.spawnBurst(f.x, f.y, hexToNum(f.record.juiceHex), 8, 190);
      this.spawnFloatingText(f.x, f.y - f.radius * 0.6, `${f.hp} HP`, '#FFF8EC');
      return;
    }

    // Destroy & split into juicy Blender L/R halves!
    this.fruits.splice(index, 1);
    f.sprite.destroy();
    f.shadow.destroy();
    f.aura?.destroy();

    this.combo += isCritical ? 2 : 1;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    this.comboTimer = this.comboWindow;
    const baseMult = clamp(1 + Math.floor(this.combo / 3), 1, 8);
    this.multiplier = this.mods.rainbowRemaining > 0 ? Math.min(16, baseMult * 2) : baseMult;
    if (this.combo >= 2) AudioManager.playCombo(this.combo);

    const critBonus = isCritical ? 2 : 1;
    const gained = f.record.basePoints * critBonus * this.multiplier;
    this.score += gained;
    if (isCritical) this.criticals++;
    if (!f.isMinion) this.progress++;

    // Special fruit powers!
    if (f.record.specialType !== 'None') {
      this.specialsHit++;
      this.triggerSpecialPower(f.record, f.x, f.y);
    } else {
      AudioManager.playSfx(f.record.sfxKey || 'sfx_splat_juicy', 0.85, 0.06);
    }

    if (isCritical) {
      AudioManager.playSfx('sfx_critical_slice', 0.9, 0.04);
      AudioManager.haptic('medium');
      this.hitStopTimer = this.settings.reducedMotion ? 0 : 0.036;
      this.triggerShake(5, 0.14);
    } else {
      AudioManager.haptic('light');
    }

    this.spawnSplitHalves(f, cutVec);
    this.spawnBurst(f.x, f.y, hexToNum(f.record.juiceHex), isCritical ? 18 : 11, isCritical ? 320 : 240);
    this.addSplashMark(f.x, f.y, f.radius * 0.9, hexToNum(f.record.juiceHex));
    this.spawnFloatingText(
      f.x,
      f.y - 12,
      isCritical ? `CRIT! +${gained}` : `+${gained}`,
      isCritical ? '#F5B700' : '#FFF8EC'
    );

    this.checkWinCondition();
  }

  private triggerSpecialPower(rec: FruitRecord, x: number, y: number): void {
    switch (rec.specialType) {
      case 'Golden':
        this.score += 500;
        AudioManager.playSfx('sfx_special_golden', 0.95);
        this.spawnFloatingText(x, y - 34, 'GOLDEN +500!', '#F5B700');
        break;
      case 'Frozen':
        this.mods.triggerFreeze(5.2, 0.42);
        AudioManager.playSfx('sfx_special_frozen', 0.95);
        this.spawnFloatingText(x, y - 34, 'FREEZE 5s!', '#38BDF8');
        break;
      case 'Rainbow':
        this.mods.triggerRainbow(6.5);
        this.comboTimer = this.comboWindow + 2.4;
        AudioManager.playSfx('sfx_special_rainbow', 0.95);
        this.spawnFloatingText(x, y - 34, '2x COMBO!', '#EC4899');
        break;
      case 'Giant':
        this.score += 420;
        this.triggerShake(8, 0.22);
        AudioManager.playSfx('sfx_explosion_juice', 0.95);
        this.spawnFloatingText(x, y - 34, 'TITAN CRACK!', '#86EFAC');
        break;
      case 'Mystery': {
        AudioManager.playSfx('sfx_special_mystery', 0.95);
        const roll = Math.random();
        if (roll < 0.33) {
          this.mods.triggerFreeze(4.2, 0.48);
          this.spawnFloatingText(x, y - 34, 'MYSTERY: SLOW!', '#C084FC');
        } else if (roll < 0.66) {
          this.score += 450;
          this.spawnFloatingText(x, y - 34, 'MYSTERY: +450!', '#FDE047');
        } else {
          this.mods.triggerRainbow(5.5);
          this.spawnFloatingText(x, y - 34, 'MYSTERY: 2x!', '#F472B6');
        }
        break;
      }
      default:
        break;
    }
  }

  private damageBoss(dmg: number, isCritical: boolean, hitPos: Vec2): void {
    if (!this.bossSprite || this.bossHp <= 0) return;
    this.bossHp = Math.max(0, this.bossHp - dmg);
    this.bossFlash = 0.14;
    this.score += isCritical ? 260 : 130;
    if (isCritical) this.criticals++;
    this.shotsHit++;

    AudioManager.playSfx('sfx_boss_hit', 0.9, 0.05);
    AudioManager.haptic('medium');
    this.spawnBurst(hitPos.x, hitPos.y, isCritical ? 0xf5c542 : 0xef4444, 18, 300);
    this.triggerShake(isCritical ? 9 : 5, 0.16);
    this.spawnFloatingText(hitPos.x, hitPos.y - 18, isCritical ? `CRIT -${dmg}` : `-${dmg}`, '#FDE047');

    const totalPhases = this.level?.boss?.phases ?? 3;
    const nextPhase = clamp(1 + Math.floor((1 - this.bossHp / Math.max(1, this.bossMaxHp)) * totalPhases), 1, totalPhases);
    if (nextPhase > this.bossPhase) {
      this.bossPhase = nextPhase;
      AudioManager.playSfx('sfx_armor_crack', 1.0);
      AudioManager.playSfx('sfx_boss_roar', 0.85);
      GameBridge.toast.emit({ text: `PHASE ${this.bossPhase}!`, color: '#F5C542' });
    }

    if (this.bossHp <= 0) {
      AudioManager.playSfx('sfx_boss_victory', 1.0);
      AudioManager.haptic('success');
      this.spawnBurst(this.bossPos.x, this.bossPos.y, 0xf5c542, 42, 420);
      this.triggerShake(14, 0.4);
      this.score += 1500;
      this.bossSprite.destroy();
      this.bossSprite = null;
      this.bossRing?.destroy();
      this.bossRing = null;
      this.finishLevel(true);
    }
  }

  private spawnSplitHalves(f: ActiveFruit, cutVec: Vec2): void {
    const angle = Math.atan2(cutVec.y, cutVec.x);
    const nx = -Math.sin(angle);
    const ny = Math.cos(angle);
    const speed = 135 * this.arenaScale;
    const size = f.radius * 2.25;

    const hl = this.add.image(f.x - nx * 8, f.y - ny * 8, f.record.meshHalfL).setDisplaySize(size, size);
    const hr = this.add.image(f.x + nx * 8, f.y + ny * 8, f.record.meshHalfR).setDisplaySize(size, size);
    this.playLayer.add([hl, hr]);

    this.halves.push(
      { sprite: hl, x: hl.x, y: hl.y, vx: f.vx * 0.45 - nx * speed - 40, vy: f.vy * 0.35 - 140, rotSpeed: -5.2, life: 1.4, maxLife: 1.4 },
      { sprite: hr, x: hr.x, y: hr.y, vx: f.vx * 0.45 + nx * speed + 40, vy: f.vy * 0.35 - 140, rotSpeed: 5.2, life: 1.4, maxLife: 1.4 }
    );
  }

  private spawnBurst(x: number, y: number, color: number, count: number, maxSpeed: number): void {
    const qualityMult = this.activeQuality === 'low' ? 0.45 : this.activeQuality === 'balanced' ? 0.75 : 1.0;
    const target = Math.max(3, Math.round(count * qualityMult));
    let spawned = 0;
    for (const pt of this.particlePool) {
      if (pt.active) continue;
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.65) * maxSpeed * this.arenaScale;
      pt.active = true;
      pt.x = x;
      pt.y = y;
      pt.vx = Math.cos(ang) * spd;
      pt.vy = Math.sin(ang) * spd - 60;
      pt.size = (3 + Math.random() * 4.5) * this.arenaScale;
      pt.maxLife = 0.45 + Math.random() * 0.35;
      pt.life = pt.maxLife;
      pt.gfx.setPosition(x, y).setFillStyle(color, 1).setRadius(pt.size).setVisible(true);
      spawned++;
      if (spawned >= target) break;
    }
  }

  private addSplashMark(x: number, y: number, r: number, color: number): void {
    if (this.activeQuality === 'low') return;
    this.splashMarks.push({ x, y, r, color, alpha: 0.24 });
    if (this.splashMarks.length > 18) this.splashMarks.shift();
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string): void {
    const t = this.add
      .text(x, y, text, {
        fontFamily: "'Bricolage Grotesque', system-ui, sans-serif",
        fontSize: `${Math.round(clamp(20 * this.arenaScale, 15, 28))}px`,
        fontStyle: '800',
        color,
        stroke: '#231914',
        strokeThickness: 4,
      })
      .setOrigin(0.5);
    this.fxLayer.add(t);

    this.tweens.add({
      targets: t,
      y: y - 48 * this.arenaScale,
      alpha: 0,
      scale: 1.12,
      duration: 650,
      ease: 'Cubic.Out',
      onComplete: () => t.destroy(),
    });
  }

  private triggerShake(amp: number, duration: number): void {
    if (this.settings.reducedMotion) return;
    this.shakeAmp = Math.max(this.shakeAmp, amp);
    this.shakeTimer = Math.max(this.shakeTimer, duration);
  }

  update(_time: number, deltaMs: number): void {
    const rawDt = Math.min(0.05, deltaMs / 1000);
    if (deltaMs > 0) {
      this.fpsSamples.push(1000 / deltaMs);
      if (this.fpsSamples.length > 25) this.fpsSamples.shift();
      this.currentFps = Math.round(this.fpsSamples.reduce((a, b) => a + b, 0) / this.fpsSamples.length);
    }

    // Update ambient leaves even on menu backdrop for calm living world
    this.updateAmbientLeaves(rawDt);

    if (!this.running || this.paused || this.ended || !this.level) {
      return;
    }

    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= rawDt;
      return;
    }

    const { quakeStarted } = this.mods.update(rawDt);
    if (quakeStarted) AudioManager.playSfx('sfx_earthquake', 0.45, 0.04);

    // Camera shake + earthquake
    const qOff = this.mods.getQuakeOffset();
    let sx = qOff.x;
    let sy = qOff.y;
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - rawDt);
      sx += (Math.random() * 2 - 1) * this.shakeAmp;
      sy += (Math.random() * 2 - 1) * this.shakeAmp;
      if (this.shakeTimer <= 0) this.shakeAmp = 0;
    }
    this.cameras.main.setScroll(-sx, -sy);

    this.timeElapsed += rawDt;
    if (this.level.objectiveType !== 'Endless') {
      this.timeRemaining = Math.max(0, this.timeRemaining - rawDt);
    }

    // Combo decay
    if (this.combo > 0) {
      this.comboTimer -= rawDt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
        this.multiplier = 1;
      }
    }

    this.updateObstacles(rawDt);
    this.updateBoss(rawDt);
    this.updateFruits(rawDt);
    this.updateProjectiles(rawDt);
    this.updateHalves(rawDt);
    this.updateParticles(rawDt);
    this.updateSplashes(rawDt);
    this.updateTrail(rawDt);
    this.drawTrajectory();
    this.drawDarknessOverlay();
    this.updateLauncherVisual(rawDt);

    // Spawner
    if (this.level.mode === 'Slice') {
      this.spawnTimer -= rawDt;
      if (this.spawnTimer <= 0 && this.fruits.length < 10) {
        this.spawnSliceWave();
        const baseInterval = Math.max(0.95, 2.05 - this.level.difficulty * 0.11);
        this.spawnTimer = baseInterval * (this.mods.speedMultiplier > 1.2 ? 0.85 : 1);
      }
    } else if (!this.level.boss) {
      const nonMinions = this.fruits.filter((f) => !f.isMinion).length;
      if (nonMinions === 0 && this.progress < this.level.targetCount) {
        this.spawnShooterFormation();
      }
    }

    // End conditions
    if (this.level.objectiveType === 'SurviveTime' && this.timeRemaining <= 0 && this.lives > 0) {
      this.finishLevel(true);
    } else if (this.timeRemaining <= 0 && this.level.objectiveType !== 'Endless') {
      this.finishLevel(false, 'Time expired');
    } else if (this.lives <= 0) {
      this.finishLevel(false, 'Out of lives');
    } else if (
      this.level.mode === 'Shooter' &&
      this.ammo <= 0 &&
      this.projectiles.length === 0 &&
      !this.ended &&
      this.level.objectiveType !== 'Endless'
    ) {
      this.finishLevel(false, 'Out of ammo');
    }

    // Throttled HUD updates (~15 Hz keeps React super light)
    this.hudEmitAccum += rawDt;
    if (this.hudEmitAccum >= 0.065) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private updateAmbientLeaves(dt: number): void {
    const g = this.ambientGraphics;
    g.clear();
    if (this.settings.reducedMotion) return;
    for (const l of this.ambientLeaves) {
      l.x += (l.vx + this.mods.windAccelX * 0.2) * dt;
      l.y += l.vy * dt;
      l.angle += l.spin * dt;
      if (l.x > this.viewW + 20) l.x = -20;
      if (l.x < -20) l.x = this.viewW + 20;
      if (l.y > this.viewH + 20) l.y = -20;
      g.fillStyle(l.color, l.alpha);
      g.fillEllipse(l.x, l.y, l.size * 1.9, l.size);
    }
  }

  private updateLauncherVisual(dt: number): void {
    if (!this.launcherSprite) return;
    this.launcherRecoil = Math.max(0, this.launcherRecoil - dt * 6);
    const rot = this.launcherAngle + Math.PI / 2;
    this.launcherSprite.setRotation(rot);
    const squash = 1 - this.launcherRecoil * 0.16;
    this.launcherSprite.setDisplaySize(82 * this.arenaScale * (1 + this.launcherRecoil * 0.1), 82 * this.arenaScale * squash);
  }

  private updateObstacles(dt: number): void {
    for (const o of this.obstacles) {
      if (o.broken) continue;
      o.age += dt * this.mods.speedMultiplier;
      if (Math.abs(o.spec.speed) > 0.01 && o.spec.range > 0.01) {
        o.x = o.originX + Math.sin(o.age * o.spec.speed) * o.spec.range * 74 * this.arenaScale;
        o.x = clamp(o.x, this.arena.left + o.halfW, this.arena.right - o.halfW);
      }
      o.sprite.setPosition(o.x, o.y);
      if (Math.abs(o.spec.rotationSpeed) > 0.01) {
        o.sprite.rotation += (o.spec.rotationSpeed * Math.PI) / 180 * dt;
      }
    }
  }

  private updateBoss(dt: number): void {
    if (!this.bossSprite || !this.bossRing || this.bossHp <= 0 || !this.level?.boss) return;
    const speed = this.mods.speedMultiplier * (1 + (this.bossPhase - 1) * 0.25);
    this.bossAge += dt * speed;
    this.bossPos.x = this.arena.cx + Math.sin(this.bossAge * 0.92) * Math.min(this.arena.width * 0.28, 180);
    this.bossPos.y = this.arena.top + this.arena.height * 0.28 + Math.sin(this.bossAge * 1.85) * 28 * this.arenaScale;
    this.bossSprite.setPosition(this.bossPos.x, this.bossPos.y);
    this.bossSprite.rotation = Math.sin(this.bossAge * 1.1) * 0.16;
    this.bossRing.setPosition(this.bossPos.x, this.bossPos.y);

    if (this.bossFlash > 0) {
      this.bossFlash = Math.max(0, this.bossFlash - dt);
      const s = 1 + this.bossFlash * 1.1;
      this.bossSprite.setDisplaySize(this.bossRadius * 2.25 * s, this.bossRadius * 2.25 * s);
      this.bossSprite.setTint(0xfff0aa);
    } else {
      this.bossSprite.setDisplaySize(this.bossRadius * 2.25, this.bossRadius * 2.25);
      this.bossSprite.clearTint();
    }

    this.bossAttackTimer -= dt;
    if (this.bossAttackTimer <= 0) {
      this.bossAttackTimer = Math.max(2.9, this.level.boss.attackInterval - (this.bossPhase - 1) * 0.85);
      const minion = getFruitById(this.level.boss.minionFruit || 'apple');
      for (const dir of [-1, 1]) {
        this.spawnFruit(
          minion,
          'ArcBallistic',
          this.bossPos.x + dir * 48,
          this.bossPos.y + 32,
          dir * 165 * this.arenaScale,
          -240 * this.arenaScale,
          true
        );
      }
    }
  }

  private updateFruits(dt: number): void {
    const step = dt * this.mods.speedMultiplier;
    for (let i = this.fruits.length - 1; i >= 0; i--) {
      const f = this.fruits[i];
      f.age += step;

      switch (f.pattern) {
        case 'Stationary':
          f.y = f.anchorY + Math.sin(f.age * 2.2 + f.phaseOffset) * 8 * this.arenaScale;
          break;
        case 'HorizontalPatrol':
          f.x = clamp(
            f.anchorX + Math.sin(f.age * 1.5 + f.phaseOffset) * f.orbitRadius * 1.45,
            this.arena.left + f.radius,
            this.arena.right - f.radius
          );
          break;
        case 'VerticalPatrol':
          f.y = clamp(
            f.anchorY + Math.sin(f.age * 1.6 + f.phaseOffset) * f.orbitRadius * 0.9,
            this.arena.top + f.radius,
            this.arena.bottom - f.radius * 1.4
          );
          break;
        case 'CircularOrbit':
          f.x = f.anchorX + Math.cos(f.age * 1.8 + f.phaseOffset) * f.orbitRadius * 0.85;
          f.y = f.anchorY + Math.sin(f.age * 1.8 + f.phaseOffset) * f.orbitRadius * 0.6;
          break;
        case 'FigureEight':
          f.x = f.anchorX + Math.sin(f.age * 1.7 + f.phaseOffset) * f.orbitRadius * 1.15;
          f.y = f.anchorY + Math.sin((f.age * 1.7 + f.phaseOffset) * 2) * f.orbitRadius * 0.42;
          break;
        case 'RandomDrift':
          f.x += Math.sin(f.age * 1.2 + f.phaseOffset) * 48 * step;
          f.y += Math.cos(f.age * 1.4 + f.phaseOffset) * 34 * step;
          f.x = clamp(f.x, this.arena.left + f.radius, this.arena.right - f.radius);
          f.y = clamp(f.y, this.arena.top + f.radius, this.arena.bottom - f.radius * 1.8);
          break;
        case 'BounceArena':
          f.vx += this.mods.windAccelX * step;
          f.vy += this.mods.gravityY * 0.65 * step;
          f.x += f.vx * step;
          f.y += f.vy * step;
          if (f.x < this.arena.left + f.radius) {
            f.x = this.arena.left + f.radius;
            f.vx = Math.abs(f.vx) * 0.92;
          } else if (f.x > this.arena.right - f.radius) {
            f.x = this.arena.right - f.radius;
            f.vx = -Math.abs(f.vx) * 0.92;
          }
          if (f.y < this.arena.top + f.radius) {
            f.y = this.arena.top + f.radius;
            f.vy = Math.abs(f.vy) * 0.9;
          }
          if (f.y > this.arena.bottom - f.radius) {
            f.y = this.arena.bottom - f.radius;
            f.vy = -Math.max(420 * this.arenaScale, Math.abs(f.vy) * 0.95);
          }
          break;
        default: // ArcBallistic
          f.vx += this.mods.windAccelX * step;
          f.vy += this.mods.gravityY * step;
          f.x += f.vx * step;
          f.y += f.vy * step;
          if (f.x < this.arena.left + f.radius) {
            f.x = this.arena.left + f.radius;
            f.vx = Math.abs(f.vx) * 0.85;
          } else if (f.x > this.arena.right - f.radius) {
            f.x = this.arena.right - f.radius;
            f.vx = -Math.abs(f.vx) * 0.85;
          }
          break;
      }

      if (f.y >= this.arena.top && f.y <= this.arena.bottom) {
        f.hasEnteredArena = true;
      }

      f.sprite.setPosition(f.x, f.y);
      f.sprite.rotation += f.rotSpeed * step;
      f.shadow.setPosition(f.x + 4, f.y + f.radius * 0.88);
      if (f.aura) {
        f.aura.setPosition(f.x, f.y);
        f.aura.setScale(1 + Math.sin(f.age * 6) * 0.08);
      }

      if (f.hitFlash > 0) {
        f.hitFlash -= dt;
        f.sprite.setTint(0xffffff);
      } else if (this.mods.freezeRemaining > 0 && f.record.specialType === 'None') {
        f.sprite.setTint(0xb6ebff);
      } else if (f.record.specialType === 'None') {
        const tint = hexToNum(this.cosmetics.fruitTintHex);
        if (tint !== 0xffffff) f.sprite.setTint(tint);
        else f.sprite.clearTint();
      }

      // Out of bounds miss check (Slice mode)
      const reverseG = this.mods.gravityY < 0;
      const exitedBottom = !reverseG && f.y > this.arena.bottom + 110;
      const exitedTop = reverseG && f.y < this.arena.top - 110;
      if (f.hasEnteredArena && (exitedBottom || exitedTop) && f.pattern === 'ArcBallistic') {
        f.sprite.destroy();
        f.shadow.destroy();
        f.aura?.destroy();
        this.fruits.splice(i, 1);

        if (this.level?.mode === 'Slice' && !f.isMinion && f.record.specialType === 'None') {
          if (this.level.objectiveType === 'Endless' || this.level.objectiveType === 'SurviveTime' || this.mods.survivalMode) {
            this.lives = Math.max(0, this.lives - 1);
            AudioManager.haptic('error');
            this.spawnFloatingText(clamp(f.x, 60, this.viewW - 60), this.arena.bottom - 30, 'MISS!', '#E11D48');
          }
        }
      }
    }
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.hitBossCooldown = Math.max(0, p.hitBossCooldown - dt);
      p.prevX = p.x;
      p.prevY = p.y;
      p.vx += this.mods.windAccelX * dt;
      p.vy += this.mods.gravityY * 0.72 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.sprite.setPosition(p.x, p.y);
      p.sprite.rotation += dt * 7;

      // Split ammo automatically forks near apex / mid-flight!
      if (p.type === 'Split' && !p.hasSplit && (p.vy > -120 || p.y < this.arena.cy)) {
        p.hasSplit = true;
        AudioManager.playSfx('sfx_ui_pop', 0.85, 0.08);
        for (const deltaVx of [-175, 175]) {
          this.spawnSingleProjectile('Standard', p.x, p.y, p.vx + deltaVx * this.arenaScale, p.vy - 45, true);
        }
      }

      // Arena walls bounce
      if (p.x < this.arena.left + p.radius) {
        p.x = this.arena.left + p.radius;
        p.vx = Math.abs(p.vx) * 0.88;
        p.bouncesLeft--;
        AudioManager.playSfx('sfx_proj_bounce', 0.65, 0.06);
      } else if (p.x > this.arena.right - p.radius) {
        p.x = this.arena.right - p.radius;
        p.vx = -Math.abs(p.vx) * 0.88;
        p.bouncesLeft--;
        AudioManager.playSfx('sfx_proj_bounce', 0.65, 0.06);
      }
      if (p.y < this.arena.top + p.radius) {
        p.y = this.arena.top + p.radius;
        p.vy = Math.abs(p.vy) * 0.82;
        p.bouncesLeft--;
        AudioManager.playSfx('sfx_proj_bounce', 0.65, 0.06);
      }

      let consume = false;

      // Obstacle collisions
      for (const o of this.obstacles) {
        if (o.broken || o.spec.type === 'RotatingRing') continue;
        if (o.spec.type === 'Bumper' || o.spec.type === 'Shield') {
          const d = distancePointToSegment({ x: o.x, y: o.y }, { x: p.prevX, y: p.prevY }, { x: p.x, y: p.y });
          if (d <= o.halfW + p.radius) {
            const len = Math.max(1, Math.hypot(p.x - o.x, p.y - o.y));
            const refl = reflectVelocity({ x: p.vx, y: p.vy }, { x: (p.x - o.x) / len, y: (p.y - o.y) / len }, o.spec.type === 'Bumper' ? 1.05 : 0.85);
            p.vx = refl.x;
            p.vy = refl.y;
            p.x = o.x + ((p.x - o.x) / len) * (o.halfW + p.radius + 3);
            p.y = o.y + ((p.y - o.y) / len) * (o.halfW + p.radius + 3);
            p.bouncesLeft--;
            AudioManager.playSfx(o.spec.type === 'Bumper' ? 'sfx_proj_bounce' : 'sfx_shield_clang', 0.82, 0.05);
            this.spawnBurst(p.x, p.y, o.spec.type === 'Bumper' ? 0xe06d3b : 0x94a3b8, 8, 190);
          }
        } else if (
          Math.abs(p.x - o.x) <= o.halfW + p.radius &&
          Math.abs(p.y - o.y) <= o.halfH + p.radius
        ) {
          if (o.spec.type === 'Crate') {
            o.hp--;
            if (o.hp <= 0) {
              o.broken = true;
              o.sprite.destroy();
              this.spawnBurst(o.x, o.y, 0x8b5a2b, 14, 240);
            }
          }
          p.vy = -p.vy * 0.82;
          p.bouncesLeft--;
          AudioManager.playSfx('sfx_armor_crack', 0.75, 0.05);
        }
      }

      // Boss hit
      if (this.bossSprite && this.bossHp > 0 && p.hitBossCooldown <= 0) {
        const d = distancePointToSegment(this.bossPos, { x: p.prevX, y: p.prevY }, { x: p.x, y: p.y });
        if (d <= this.bossRadius + p.radius) {
          p.hitBossCooldown = 0.25;
          const isCrit = d <= this.bossRadius * 0.45;
          const dmg = p.type === 'Explosive' ? 3 : isCrit ? 2 : 1;
          this.damageBoss(dmg, isCrit, { x: p.x, y: p.y });
          if (p.type === 'Freeze') this.mods.triggerFreeze(4.0, 0.48);
          if (p.type !== 'Piercing') consume = true;
        }
      }

      // Fruit hits
      for (let j = this.fruits.length - 1; j >= 0; j--) {
        const f = this.fruits[j];
        if (p.hitsIds.has(f.id)) continue;
        const d = distancePointToSegment({ x: f.x, y: f.y }, { x: p.prevX, y: p.prevY }, { x: p.x, y: p.y });
        if (d <= f.radius + p.radius) {
          p.hitsIds.add(f.id);
          this.shotsHit++;
          const isCrit = d <= f.radius * 0.5;
          const dmg = p.type === 'Explosive' ? 3 : p.type === 'Piercing' ? 2 : isCrit ? 2 : 1;
          this.damageFruit(f, j, isCrit, dmg, { x: p.vx, y: p.vy });

          if (p.type === 'Freeze') {
            this.mods.triggerFreeze(4.2, 0.45);
            AudioManager.playSfx('sfx_special_frozen', 0.85);
          }

          if (p.type === 'Explosive') {
            AudioManager.playSfx('sfx_explosion_juice', 0.95);
            this.triggerShake(9, 0.22);
            this.spawnBurst(p.x, p.y, 0xff7a1a, 24, 360);
            const blastR = 135 * this.arenaScale;
            const victimIds = this.fruits
              .filter((other) => other.id !== f.id && Math.hypot(other.x - p.x, other.y - p.y) <= blastR)
              .map((other) => other.id);
            for (const vid of victimIds) {
              const vIdx = this.fruits.findIndex((other) => other.id === vid);
              if (vIdx >= 0) {
                const other = this.fruits[vIdx];
                this.damageFruit(other, vIdx, false, 2, { x: other.x - p.x, y: other.y - p.y });
              }
            }
          }

          if (p.type !== 'Piercing') {
            consume = true;
            break;
          }
        }
      }

      if (consume || p.life <= 0 || p.bouncesLeft < 0 || p.y > this.viewH + 90) {
        p.sprite.destroy();
        this.projectiles.splice(i, 1);
      }
    }
  }

  private updateHalves(dt: number): void {
    for (let i = this.halves.length - 1; i >= 0; i--) {
      const h = this.halves[i];
      h.life -= dt;
      h.vy += 880 * dt;
      h.x += h.vx * dt;
      h.y += h.vy * dt;
      h.sprite.setPosition(h.x, h.y);
      h.sprite.rotation += h.rotSpeed * dt;
      h.sprite.setAlpha(clamp(h.life / (h.maxLife * 0.6), 0, 1));
      if (h.life <= 0 || h.y > this.viewH + 120) {
        h.sprite.destroy();
        this.halves.splice(i, 1);
      }
    }
  }

  private updateParticles(dt: number): void {
    for (const pt of this.particlePool) {
      if (!pt.active) continue;
      pt.life -= dt;
      if (pt.life <= 0) {
        pt.active = false;
        pt.gfx.setVisible(false);
        continue;
      }
      pt.vy += 580 * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.gfx.setPosition(pt.x, pt.y).setAlpha(clamp(pt.life / pt.maxLife, 0, 1));
    }
  }

  private updateSplashes(dt: number): void {
    const g = this.splashGraphics;
    g.clear();
    for (let i = this.splashMarks.length - 1; i >= 0; i--) {
      const s = this.splashMarks[i];
      s.alpha -= dt * 0.09;
      if (s.alpha <= 0) {
        this.splashMarks.splice(i, 1);
        continue;
      }
      g.fillStyle(s.color, s.alpha);
      g.fillCircle(s.x, s.y, s.r);
    }
  }

  private updateTrail(dt: number): void {
    const g = this.trailGraphics;
    g.clear();
    for (let i = this.trail.length - 1; i >= 0; i--) {
      this.trail[i].age += dt;
      if (this.trail[i].age > 0.22) this.trail.splice(i, 1);
    }
    if (this.trail.length < 2) return;

    const startCol = hexToNum(this.cosmetics.trailStartHex);
    const endCol = hexToNum(this.cosmetics.trailEndHex);

    for (let i = 1; i < this.trail.length; i++) {
      const p0 = this.trail[i - 1];
      const p1 = this.trail[i];
      const t = i / this.trail.length;
      const alpha = (1 - p1.age / 0.22) * t;
      const col = t > 0.5 ? startCol : endCol;
      g.lineStyle(Math.max(2, 14 * t * this.arenaScale), col, alpha * 0.85);
      g.lineBetween(p0.x, p0.y, p1.x, p1.y);
    }
  }

  private drawTrajectory(): void {
    const g = this.trajectoryGraphics;
    g.clear();
    if (this.level?.mode !== 'Shooter' || !this.settings.showTrajectoryDots || !this.running) return;
    const pts = predictTrajectory(
      {
        x: this.launcherPos.x + Math.cos(this.launcherAngle) * 28 * this.arenaScale,
        y: this.launcherPos.y + Math.sin(this.launcherAngle) * 28 * this.arenaScale,
      },
      this.aimVector,
      this.mods.gravityY * 0.72,
      this.mods.windAccelX,
      18,
      0.048,
      { left: this.arena.left, right: this.arena.right, top: this.arena.top, bottom: this.arena.bottom }
    );
    pts.forEach((pt, idx) => {
      const alpha = Math.max(0.14, 0.86 - idx * 0.04);
      const r = Math.max(2.5, (5.5 - idx * 0.16) * this.arenaScale);
      g.fillStyle(0x231914, alpha * 0.35);
      g.fillCircle(pt.x, pt.y + 1.5, r + 1.5);
      g.fillStyle(0xfff8ec, alpha);
      g.fillCircle(pt.x, pt.y, r);
    });
  }

  private drawDarknessOverlay(): void {
    const g = this.darknessOverlay;
    g.clear();
    if (this.mods.darknessAlpha < 0.02) return;
    const r = clamp(150 * this.arenaScale, 110, 210);
    g.fillStyle(0x0b0e17, this.mods.darknessAlpha * 0.78);
    // Clean spotlight frame leaving clear window around pointer/blade
    const lx = this.pointerLightPos.x;
    const ly = this.pointerLightPos.y;
    g.fillRect(0, 0, this.viewW, Math.max(0, ly - r));
    g.fillRect(0, ly + r, this.viewW, Math.max(0, this.viewH - (ly + r)));
    g.fillRect(0, Math.max(0, ly - r), Math.max(0, lx - r), r * 2);
    g.fillRect(lx + r, Math.max(0, ly - r), Math.max(0, this.viewW - (lx + r)), r * 2);
    g.lineStyle(3, 0xfff8ec, 0.25);
    g.strokeCircle(lx, ly, r);
  }

  private checkWinCondition(): void {
    if (!this.level || this.ended) return;
    const obj = this.level.objectiveType;
    if (obj === 'DefeatBoss' || obj === 'Endless' || obj === 'SurviveTime') return;

    if (obj === 'Score' && this.score >= this.level.starThresholds[0]) {
      this.finishLevel(true);
    } else if (this.progress >= this.level.targetCount) {
      this.finishLevel(true);
    }
  }

  private finishLevel(won: boolean, failReason?: string): void {
    if (this.ended || !this.level) return;
    this.ended = true;
    this.running = false;
    this.cameras.main.setScroll(0, 0);

    const thr = this.level.starThresholds;
    let stars = 0;
    if (won) {
      stars = this.score >= thr[2] ? 3 : this.score >= thr[1] ? 2 : 1;
      AudioManager.playSfx('sfx_level_complete', 0.9);
      AudioManager.haptic('success');
    } else {
      AudioManager.playSfx('sfx_level_fail', 0.85);
      AudioManager.haptic('error');
    }

    const coinsEarned = won
      ? Math.round(this.level.coinReward * (0.85 + stars * 0.28) + this.specialsHit * 15)
      : Math.max(8, Math.round(this.score / 250));

    const accuracy =
      this.level.mode === 'Shooter'
        ? this.shotsFired > 0
          ? Math.round(Math.min(100, (this.shotsHit / this.shotsFired) * 100))
          : 100
        : Math.round(Math.min(100, 62 + this.criticals * 4));

    const result: LevelEndResult = {
      levelId: this.level.levelId,
      won,
      score: Math.round(this.score),
      stars,
      coinsEarned,
      accuracy,
      bestCombo: this.bestCombo,
      slicedOrHit: this.progress,
      criticals: this.criticals,
      timeElapsed: this.timeElapsed,
      newRecord: false,
      bossDefeated: won && this.level.boss ? this.level.boss.bossId : null,
      failReason,
    };

    GameBridge.levelEnded.emit({
      result,
      telemetry: {
        shotsFired: this.shotsFired,
        shotsHit: this.shotsHit,
        specialsHit: this.specialsHit,
        discoveredFruits: Array.from(this.discoveredFruits),
      },
    });
  }

  private emitHud(): void {
    if (!this.level) return;
    GameBridge.hudUpdate.emit({
      levelId: this.level.levelId,
      worldId: this.level.worldId,
      levelName: this.level.name,
      mode: this.level.mode,
      objectiveType: this.level.objectiveType,
      score: Math.round(this.score),
      progress: this.progress,
      targetCount: this.level.targetCount,
      timeRemaining: this.timeRemaining,
      timeLimit: this.level.timeLimitSeconds,
      lives: this.lives,
      maxLives: this.level.maxLives,
      ammo: this.ammo,
      maxAmmo: Math.max(this.level.maxAmmo || 16, this.level.targetCount + 4),
      shotsFired: this.shotsFired,
      shotsHit: this.shotsHit,
      combo: this.combo,
      multiplier: this.multiplier,
      comboRatio: this.combo > 0 ? clamp(this.comboTimer / this.comboWindow, 0, 1) : 0,
      selectedAmmo: this.selectedAmmo,
      activeModifiers: this.mods.activeLabels(),
      freezeRemaining: this.mods.freezeRemaining,
      rainbowRemaining: this.mods.rainbowRemaining,
      quakeActive: this.mods.quakeIntensity > 0.1,
      darknessAlpha: this.mods.darknessAlpha,
      windX: this.mods.windAccelX,
      boss:
        this.level.boss && this.bossSprite
          ? {
              name: this.level.boss.displayName,
              hp: this.bossHp,
              maxHp: this.bossMaxHp,
              phase: this.bossPhase,
            }
          : null,
      paused: this.paused,
      fps: this.currentFps,
      rendererName: this.game.renderer.type === Phaser.WEBGL ? 'WebGL' : 'Canvas',
      qualityActive: this.activeQuality,
    });
  }
}
