import { Scene } from 'phaser';

export class Preloader extends Scene {
  constructor() {
    super('Preloader');
  }

  init() {
    const { width, height } = this.scale;

    this.cameras.main.setBackgroundColor(0x050a1a);

    this.add.text(width / 2, height * 0.40, '⚛️ Quantum Lab', {
      fontSize: '32px',
      color: '#00ffcc',
      fontFamily: 'monospace',
    }).setOrigin(0.5);

    // Progress bar outline
    this.add.rectangle(width / 2, height * 0.55, 468, 32)
      .setStrokeStyle(1, 0x44aaff);

    // Progress bar fill
    const bar = this.add.rectangle(
      width / 2 - 230,
      height * 0.55,
      4, 28,
      0x00ffcc,
    ).setOrigin(0, 0.5);

    this.load.on('progress', (progress: number) => {
      bar.width = 4 + 460 * progress;
    });
  }

  preload() {
    // No external assets needed — everything is drawn with Phaser primitives.
    // Keeping the path set in case we add sprites later.
    this.load.setPath('../assets');
  }

  create() {
    this.scene.start('MainMenu');
  }
}
