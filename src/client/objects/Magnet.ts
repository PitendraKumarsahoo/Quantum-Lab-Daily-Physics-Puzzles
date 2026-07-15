/**
 * Magnet lab module
 *
 * Renders a magnet symbol and applies a configurable attract / repel force to
 * any Matter body that enters its field radius each physics frame.
 *
 * Usage (inside a Phaser scene that has Matter.js enabled):
 *   const m = new Magnet(scene, x, y, { polarity: 1, strength: 4 });
 *   // each frame: m.applyForce(core.body);
 */
import * as Phaser from 'phaser';

export type MagnetOptions = {
  polarity?: 1 | -1;   // 1 = attract, -1 = repel
  strength?: number;   // base force magnitude
  radius?: number;     // field radius in pixels
};

export class Magnet extends Phaser.GameObjects.Container {
  readonly polarity: 1 | -1;
  readonly strength: number;
  readonly radius: number;

  private fieldCircle: Phaser.GameObjects.Arc;
  private icon: Phaser.GameObjects.Text;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    opts: MagnetOptions = {},
  ) {
    super(scene, x, y);
    this.polarity = opts.polarity ?? 1;
    this.strength = opts.strength ?? 3;
    this.radius   = opts.radius   ?? 80;

    // Field visualisation
    this.fieldCircle = scene.add.arc(0, 0, this.radius, 0, 360, false, 0x3399ff, 0.08);
    this.add(this.fieldCircle);

    // Magnet body (coloured rectangle)
    const body = scene.add.rectangle(0, 0, 40, 40,
      this.polarity === 1 ? 0x00c8ff : 0xff4444,
    ).setStrokeStyle(2, 0xffffff);
    this.add(body);

    // Polarity icon
    const label = this.polarity === 1 ? '⊕' : '⊖';
    this.icon = scene.add.text(0, 0, label, {
      fontSize: '20px',
      color: '#ffffff',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    this.add(this.icon);

    scene.add.existing(this);
  }

  /**
   * Call each physics `update()` frame.
   * Applies an attract or repel impulse to `body` if it is within this.radius.
   */
  applyForce(body: MatterJS.BodyType): void {
    const bx = body.position.x;
    const by = body.position.y;
    const dx = this.x - bx;
    const dy = this.y - by;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < 1 || dist > this.radius) return;

    // Force falls off with distance (inverse-square-ish)
    const magnitude = (this.strength * this.polarity) / (dist * dist) * 5000;
    const fx = (dx / dist) * magnitude;
    const fy = (dy / dist) * magnitude;

    this.scene.matter.body.applyForce(
      body,
      { x: body.position.x, y: body.position.y },
      { x: fx, y: fy },
    );
  }

  /** Pulse animation to make the field visible */
  animatePulse(): void {
    this.scene.tweens.add({
      targets: this.fieldCircle,
      alpha: { from: 0.05, to: 0.18 },
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }
}
