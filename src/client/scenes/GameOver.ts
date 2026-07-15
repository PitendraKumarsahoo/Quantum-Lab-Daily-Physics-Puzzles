import { Scene } from 'phaser';

export class GameOver extends Scene {
  constructor() {
    super('GameOver');
  }

  create() {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor(0x050a1a);

    this.add.text(width / 2, height * 0.35, 'Core Destabilised', {
      fontSize: '38px',
      color: '#ff4444',
      fontFamily: 'monospace',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    this.add.text(width / 2, height * 0.50,
      'The energy core escaped containment.\nTry again with a different approach!', {
      fontSize: '18px',
      color: '#aaaacc',
      fontFamily: 'monospace',
      align: 'center',
    }).setOrigin(0.5);

    const btn = this.add.text(width / 2, height * 0.65, '[ Retry ]', {
      fontSize: '24px',
      color: '#ffe066',
      fontFamily: 'monospace',
      backgroundColor: '#1a1a0a',
      padding: { x: 28, y: 10 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    btn.on('pointerover', () => btn.setStyle({ color: '#ffffff' }));
    btn.on('pointerout',  () => btn.setStyle({ color: '#ffe066' }));
    btn.on('pointerdown', () => this.scene.start('QuantumLab'));
  }
}
