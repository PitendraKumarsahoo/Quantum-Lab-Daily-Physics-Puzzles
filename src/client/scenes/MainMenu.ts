import { Scene } from 'phaser';

export class MainMenu extends Scene {
  constructor() {
    super('MainMenu');
  }

  create() {
    const { width, height } = this.scale;

    this.cameras.main.setBackgroundColor(0x050a1a);

    // Subtle grid
    const g = this.add.graphics();
    g.lineStyle(1, 0x112244, 0.6);
    const step = 48;
    for (let x = 0; x <= width; x += step)  g.lineBetween(x, 0, x, height);
    for (let y = 0; y <= height; y += step)  g.lineBetween(0, y, width, y);

    // Title
    this.add.text(width / 2, height * 0.22, '⚛️', {
      fontSize: '64px',
    }).setOrigin(0.5);

    this.add.text(width / 2, height * 0.35, 'QUANTUM LAB', {
      fontSize: '48px',
      color: '#00ffcc',
      fontFamily: 'monospace',
      fontStyle: 'bold',
      stroke: '#003322',
      strokeThickness: 6,
    }).setOrigin(0.5);

    this.add.text(width / 2, height * 0.46, 'Daily Physics Puzzle', {
      fontSize: '20px',
      color: '#88aacc',
      fontFamily: 'monospace',
    }).setOrigin(0.5);

    this.add.text(width / 2, height * 0.56,
      'Guide the energy core into the containment zone\nusing magnets, laser-mirrors, and gravity wells.', {
      fontSize: '15px',
      color: '#667788',
      fontFamily: 'monospace',
      align: 'center',
    }).setOrigin(0.5);

    // Start button
    const btn = this.add.text(width / 2, height * 0.72, '[ Enter the Lab ]', {
      fontSize: '26px',
      color: '#ffe066',
      fontFamily: 'monospace',
      backgroundColor: '#1a1a0a',
      padding: { x: 30, y: 12 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    btn.on('pointerover', () => btn.setStyle({ color: '#ffffff', backgroundColor: '#2a2a1a' }));
    btn.on('pointerout',  () => btn.setStyle({ color: '#ffe066', backgroundColor: '#1a1a0a' }));
    btn.on('pointerdown', () => this.scene.start('QuantumLab'));

    // Entrance animation
    this.tweens.add({
      targets: btn,
      scaleX: 1.04,
      scaleY: 1.04,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }
}
