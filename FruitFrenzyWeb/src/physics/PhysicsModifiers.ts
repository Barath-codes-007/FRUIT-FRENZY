import type { LevelRecord, ModifierSpec, PhysicsModifierType } from '../types/game';

/**
 * Runtime solver for all 10 special physics modifiers matching the original Unity engine:
 * Earthquake, Wind, ReverseGravity, SlowMotion, SpeedRush, MirrorMovement,
 * Darkness, Precision, Survival, and Endless.
 */
export class PhysicsModifiers {
  readonly baseGravityY = 740; // px/s^2 downward in screen coordinates

  private specs: ModifierSpec[] = [];
  private elapsed = 0;
  private gravityScale = 1;
  private speedScale = 1;
  private freezeFactor = 1;
  private freezeTimer = 0;
  private rainbowTimer = 0;
  private quakePhase = 0;

  windAccelX = 0;
  mirrorMovement = false;
  precisionMode = false;
  survivalMode = false;
  endlessMode = false;
  darknessAlpha = 0;
  quakeIntensity = 0;

  get gravityY(): number {
    return this.baseGravityY * this.gravityScale;
  }

  get speedMultiplier(): number {
    return this.speedScale * this.freezeFactor;
  }

  get freezeRemaining(): number {
    return this.freezeTimer;
  }

  get rainbowRemaining(): number {
    return this.rainbowTimer;
  }

  configure(level: LevelRecord): void {
    this.specs = level.physicsModifiers ? [...level.physicsModifiers] : [];
    this.elapsed = 0;
    this.gravityScale = 1;
    this.speedScale = 1;
    this.freezeFactor = 1;
    this.freezeTimer = 0;
    this.rainbowTimer = 0;
    this.windAccelX = 0;
    this.mirrorMovement = false;
    this.precisionMode = false;
    this.survivalMode = false;
    this.endlessMode = false;
    this.darknessAlpha = 0;
    this.quakeIntensity = 0;

    for (const spec of this.specs) {
      switch (spec.type) {
        case 'Wind':
          this.windAccelX = spec.strength * 42;
          break;
        case 'ReverseGravity':
          // Original Unity uses negative multiplier to invert upward gravity
          this.gravityScale = Math.abs(spec.strength) > 0.01 ? -Math.abs(spec.strength) : -0.55;
          break;
        case 'SpeedRush':
          this.speedScale = Math.max(0.5, Math.min(2.0, spec.strength));
          break;
        case 'SlowMotion':
          if (spec.interval <= 0) {
            this.speedScale = Math.max(0.35, Math.min(1, spec.strength));
          }
          break;
        case 'MirrorMovement':
          this.mirrorMovement = true;
          break;
        case 'Darkness':
          if (spec.interval <= 0) {
            this.darknessAlpha = Math.max(0, Math.min(0.86, spec.strength));
          }
          break;
        case 'Precision':
          this.precisionMode = true;
          break;
        case 'Survival':
          this.survivalMode = true;
          break;
        case 'Endless':
          this.endlessMode = true;
          break;
        default:
          break;
      }
    }
  }

  triggerFreeze(duration = 5.0, factor = 0.42): void {
    this.freezeTimer = Math.max(this.freezeTimer, duration);
    this.freezeFactor = Math.max(0.28, Math.min(0.85, factor));
  }

  triggerRainbow(duration = 6.5): void {
    this.rainbowTimer = Math.max(this.rainbowTimer, duration);
  }

  update(dt: number): { quakeStarted: boolean } {
    this.elapsed += dt;
    let quakeStarted = false;

    if (this.freezeTimer > 0) {
      this.freezeTimer = Math.max(0, this.freezeTimer - dt);
      if (this.freezeTimer <= 0) this.freezeFactor = 1;
    }

    if (this.rainbowTimer > 0) {
      this.rainbowTimer = Math.max(0, this.rainbowTimer - dt);
    }

    let targetQuake = 0;
    let targetSpeed = 1;
    let targetDark = 0;

    for (const spec of this.specs) {
      switch (spec.type) {
        case 'Earthquake':
          if (this.isPulseActive(spec.interval, spec.duration)) {
            if (this.quakeIntensity < 0.02) quakeStarted = true;
            targetQuake = Math.max(targetQuake, spec.strength);
          }
          break;
        case 'SlowMotion':
          if (spec.interval <= 0 || this.isPulseActive(spec.interval, spec.duration)) {
            targetSpeed = Math.min(targetSpeed, Math.max(0.35, Math.min(1, spec.strength)));
          }
          break;
        case 'SpeedRush':
          targetSpeed = Math.max(targetSpeed, Math.max(0.5, Math.min(2.0, spec.strength)));
          break;
        case 'Darkness':
          if (spec.interval <= 0 || this.isPulseActive(spec.interval, spec.duration)) {
            targetDark = Math.max(targetDark, Math.max(0, Math.min(0.86, spec.strength)));
          }
          break;
        default:
          break;
      }
    }

    this.speedScale = targetSpeed;
    this.quakeIntensity += (targetQuake - this.quakeIntensity) * Math.min(1, dt * 6);
    this.darknessAlpha += (targetDark - this.darknessAlpha) * Math.min(1, dt * 3.5);
    this.quakePhase += dt * 34;

    return { quakeStarted };
  }

  private isPulseActive(interval: number, duration: number): boolean {
    if (interval <= 0) return true;
    const mod = this.elapsed % interval;
    return mod >= interval - Math.max(0.6, duration);
  }

  getQuakeOffset(): { x: number; y: number } {
    if (this.quakeIntensity < 0.01) return { x: 0, y: 0 };
    const amp = this.quakeIntensity * 14;
    return {
      x: Math.sin(this.quakePhase) * amp,
      y: Math.cos(this.quakePhase * 1.37) * amp * 0.72,
    };
  }

  has(type: PhysicsModifierType): boolean {
    return this.specs.some((s) => s.type === type);
  }

  activeLabels(): string[] {
    return Array.from(new Set(this.specs.map((s) => s.type)));
  }
}
