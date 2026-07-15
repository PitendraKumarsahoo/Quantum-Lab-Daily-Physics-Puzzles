/**
 * LaserMirror lab module
 *
 * A static diamond-shaped obstacle that deflects the energy core on contact.
 * In Day-1 physics this is achieved by making it a static Matter body with
 * high restitution (bounciness) and setting its angle.
 *
 * In a future iteration a real laser beam can be rendered along the reflected
 * vector using Phaser's Graphics line primitives.
 */
import * as Phaser from 'phaser';

export class LaserMirror extends Phaser.GameObjects.Container {
  readonly matterBody: MatterJS.BodyType;

  private mirrorGfx: Phaser.GameObjects.Rectangle;
  private glowEmitter: Phaser.GameObjects.Arc;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    angleDeg: number = 45,
  ) {
    super(scene, x, y);

    // Visual: rotated rectangle
    this.mirrorGfx = scene.add.rectangle(0, 0, 10, 60, 0xaadfff)
      .setStrokeStyle(2, 0xffffff);
    this.add(this.mirrorGfx);

    // Glow dot at centre
    this.glowEmitter = scene.add.arc(0, 0, 8, 0, 360, false, 0x44eeff, 0.7);
    this.add(this.glowEmitter);

    // Rotate container so label and visuals share the same angle
    this.setAngle(angleDeg);

    scene.add.existing(this);

    // Static Matter body — a thin rectangle at the same angle
    const angleRad = Phaser.Math.DegToRad(angleDeg);
    this.matterBody = (scene.matter.add.rectangle(x, y, 10, 60, {
      isStatic: true,
      restitution: 1.0,   // perfectly elastic bounce
      friction: 0,
      frictionAir: 0,
      angle: angleRad,
      label: 'laser-mirror',
    }) as unknown) as MatterJS.BodyType;
  }

  /** Shimmer tween */
  animateShimmer(): void {
    this.scene.tweens.add({
      targets: this.glowEmitter,
      alpha: { from: 0.4, to: 1 },
      duration: 600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }
}
