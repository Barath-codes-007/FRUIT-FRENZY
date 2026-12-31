import Phaser from 'phaser';
import { FruitFrenzyScene } from './FruitFrenzyScene';
import { GameBridge } from './GameBridge';

export class PhaserEngine {
  private game: Phaser.Game | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private host: HTMLElement | null = null;

  mount(container: HTMLElement): void {
    if (this.game) return;
    this.host = container;

    const width = Math.max(320, container.clientWidth || window.innerWidth);
    const height = Math.max(320, container.clientHeight || window.innerHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO, // WebGL primary with automatic Canvas fallback
      parent: container,
      width: Math.round(width * dpr),
      height: Math.round(height * dpr),
      backgroundColor: '#231914',
      transparent: false,
      antialias: true,
      roundPixels: false,
      scale: {
        mode: Phaser.Scale.NONE,
        width,
        height,
      },
      fps: {
        target: 60,
        smoothStep: true,
      },
      physics: {
        default: 'matter',
        matter: {
          gravity: { x: 0, y: 1.2 },
          debug: false,
          enableSleeping: false,
        },
      },
      input: {
        activePointers: 4,
        touch: {
          capture: true,
        },
      },
      scene: [FruitFrenzyScene],
      callbacks: {
        postBoot: (g) => {
          const rendererName = g.renderer.type === Phaser.WEBGL ? 'WebGL' : 'Canvas 2D';
          GameBridge.engineReady.emit({ rendererName });
          this.fitToContainer();
        },
      },
    };

    this.game = new Phaser.Game(config);

    // Ensure canvas fills container cleanly at crisp capped DPR
    this.resizeObserver = new ResizeObserver(() => this.fitToContainer());
    this.resizeObserver.observe(container);
    window.addEventListener('orientationchange', this.handleOrientation);
  }

  private handleOrientation = (): void => {
    window.setTimeout(() => this.fitToContainer(), 160);
  };

  fitToContainer(): void {
    if (!this.game || !this.host) return;
    const w = Math.max(300, Math.round(this.host.clientWidth || window.innerWidth));
    const h = Math.max(300, Math.round(this.host.clientHeight || window.innerHeight));
    this.game.scale.resize(w, h);
    const canvas = this.game.canvas;
    if (canvas) {
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.display = 'block';
      canvas.style.touchAction = 'none';
    }
  }

  destroy(): void {
    window.removeEventListener('orientationchange', this.handleOrientation);
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    if (this.game) {
      this.game.destroy(true);
      this.game = null;
    }
    this.host = null;
  }
}
