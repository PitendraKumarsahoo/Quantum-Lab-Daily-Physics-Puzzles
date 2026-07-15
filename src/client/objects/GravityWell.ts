/**
 * GravityWell lab module
 *
 * A pulsing vortex that applies a configurable gravity-well pull to every
 * Matter body within its event-horizon radius.  Unlike Magnet (which can
 * attract OR repel), a GravityWell always pulls.
 */
import * as Phaser from 'phaser';

export type GravityWellOptions = {
  strength?: number;  // pull force magnitude
  radius?: number;    // event horizon in pixels
};

export class GravityWell extends Phaser.GameObjects.Container {
  readonly strength: number;
  readonly radius: number;

  private ring1: Phaser.GameObjects.Arc;
  private ring2: Phaser.GameObjects.Arc;
  private core: Phaser.GameObjects.Arc;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    opts: GravityWellOptions = {},
  ) {
    super(scene, x, y);
    this.strength = opts.strength ?? 4;
    this.radius   = opts.radius   ?? 110;

    // Outer ring (event horizon visualisation)
    this.ring1 = scene.add.arc(0, 0, this.radius, 0, 360, false, 0x440066, 0.10);
    this.add(this.ring1);

    // Mid ring
    this.ring2 = scene.add.arc(0, 0, this.radius * 0.55, 0, 360, false, 0x8800cc, 0.18);
    this.add(this.ring2);

    // Core dot
    this.core = scene.add.arc(0, 0, 14, 0, 360, false, 0xcc44ff, 0.9);
    this.add(this.core);

    scene.add.existing(this);
  }

  /**
   * Call each physics frame.
   * Applies a pull impulse toward this well's centre.
   */
  applyForce(body: MatterJS.BodyType): void {
    const bx = body.position.x;
    const by = body.position.y;
    const dx = this.x - bx;
    const dy = this.y - by;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < 1 || dist > this.radius) return;

    // Stronger pull as the body gets closer (1/dist)
    const magnitude = this.strength / (dist * dist) * 6000;
    const fx = (dx / dist) * magnitude;
    const fy = (dy / dist) * magnitude;

    this.scene.matter.body.applyForce(
      body,
      { x: body.position.x, y: body.position.y },
      { x: fx, y: fy },
    );
  }

  /** Spinning-vortex tween on the rings */
  animateVortex(): void {
    this.scene.tweens.add({
      targets: this.ring2,
      angle: 360,
      duration: 2500,
      repeat: -1,
      ease: 'Linear',
    });
    this.scene.tweens.add({
      targets: this.ring1,
      alpha: { from: 0.06, to: 0.18 },
      duration: 1200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    // Core pulse
    this.scene.tweens.add({
      targets: this.core,
      scaleX: 1.3,
      scaleY: 1.3,
      duration: 800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }
}
