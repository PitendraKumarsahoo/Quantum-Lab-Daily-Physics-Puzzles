/**
 * QuantumLab – the main gameplay scene for Quantum Lab
 *
 * Responsibilities:
 *  - Fetch today's lab layout from /api/layout
 *  - Spawn the Energy Core as a dynamic Matter circle
 *  - Place lab modules (Magnet, LaserMirror, GravityWell) at seeded positions
 *  - Apply module forces each physics frame
 *  - Detect when the core enters the Containment Zone (stabilisation)
 *  - Show win / suggestion overlay on stabilisation
 */

import { Scene } from 'phaser';
import * as Phaser from 'phaser';
import { Magnet }      from '../objects/Magnet';
import { LaserMirror } from '../objects/LaserMirror';
import { GravityWell } from '../objects/GravityWell';
import type { LabLayout, LabModule, GetLayoutResponse } from '../../shared/api';

// ── Constants ─────────────────────────────────────────────────────────────────
const CORE_RADIUS      = 18;
const ZONE_RADIUS      = 50;
const SETTLE_THRESHOLD = 2.5;   // speed below which we consider the core "stable"
const SETTLE_FRAMES    = 60;    // consecutive frames below threshold to win


export class QuantumLab extends Scene {
  // ── Physics bodies ───────────────────────────────────────────────────────
  private coreBody!: MatterJS.BodyType;
  private coreGfx!: Phaser.GameObjects.Container;

  // ── Lab modules ──────────────────────────────────────────────────────────
  private magnets:      Magnet[]      = [];
  private gravityWells: GravityWell[] = [];
  private mirrors:      LaserMirror[] = [];

  // ── Containment zone ─────────────────────────────────────────────────────
  private zoneX = 0;
  private zoneY = 0;
  private zoneGfx!: Phaser.GameObjects.Container;

  // ── UI ───────────────────────────────────────────────────────────────────
  private statusText!: Phaser.GameObjects.Text;
  private infoPanel!: Phaser.GameObjects.Text;

  // ── State ────────────────────────────────────────────────────────────────
  private layout: LabLayout | null = null;
  private username = 'anonymous';
  private stabilised = false;
  private settleCount = 0;

  constructor() {
    super('QuantumLab');
  }

  // ── Lifecycle ─────────────────────────────────────────────────────────────

  async create() {
    const { width, height } = this.scale;

    // Background
    this.cameras.main.setBackgroundColor(0x050a1a);
    this.drawGrid(width, height);

    // Status text (top centre)
    this.statusText = this.add.text(width / 2, 24, 'Fetching today\'s lab…', {
      fontSize: '16px',
      color: '#88ccff',
      fontFamily: 'monospace',
    }).setOrigin(0.5, 0);

    // Info panel (bottom left)
    this.infoPanel = this.add.text(12, height - 12, '', {
      fontSize: '13px',
      color: '#aaaacc',
      fontFamily: 'monospace',
      lineSpacing: 4,
    }).setOrigin(0, 1).setDepth(10);

    // Responsive resize
    this.scale.on('resize', (size: Phaser.Structs.Size) => {
      this.handleResize(size.width, size.height);
    });

    // Fetch layout from server
    try {
      const resp = await fetch('/api/layout');
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = (await resp.json()) as GetLayoutResponse;
      this.layout   = data.layout;
      this.username = data.username;
      this.buildLab(data.layout, width, height);
    } catch (err) {
      console.error('Failed to fetch layout:', err);
      // Fall back to local generation so the game is still playable
      const { generateLayout, todayUTC } = await import('../../shared/layout');
      const fallback = generateLayout(todayUTC());
      this.layout = fallback;
      this.buildLab(fallback, width, height);
    }
  }

  override update() {
    if (!this.coreBody || this.stabilised) return;

    // ── Apply module forces ───────────────────────────────────────────────
    for (const m of this.magnets)      m.applyForce(this.coreBody);
    for (const g of this.gravityWells) g.applyForce(this.coreBody);

    // ── Sync core graphics to physics body ───────────────────────────────
    this.coreGfx.setPosition(this.coreBody.position.x, this.coreBody.position.y);

    // ── Check stabilisation ───────────────────────────────────────────────
    const speed = Math.sqrt(
      this.coreBody.velocity.x ** 2 + this.coreBody.velocity.y ** 2,
    );
    const dx = this.coreBody.position.x - this.zoneX;
    const dy = this.coreBody.position.y - this.zoneY;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < ZONE_RADIUS && speed < SETTLE_THRESHOLD) {
      this.settleCount++;
      if (this.settleCount >= SETTLE_FRAMES) {
        void this.onStabilised();
      }
    } else {
      this.settleCount = 0;
    }

    // ── HUD ───────────────────────────────────────────────────────────────
    const vx = this.coreBody.velocity.x.toFixed(2);
    const vy = this.coreBody.velocity.y.toFixed(2);
    this.infoPanel.setText(
      `Core velocity: (${vx}, ${vy})  |  speed: ${speed.toFixed(2)}\n` +
      `Distance to zone: ${dist.toFixed(0)}px  |  date: ${this.layout?.seed ?? '—'}`,
    );
  }

  // ── Lab construction ──────────────────────────────────────────────────────

  private buildLab(layout: LabLayout, W: number, H: number) {
    this.statusText.setText(`Quantum Lab  —  ${layout.seed}`);

    // ── Containment zone (target) ─────────────────────────────────────────
    this.zoneX = W * 0.85;
    this.zoneY = H * 0.82;
    this.buildContainmentZone(this.zoneX, this.zoneY);

    // ── Energy Core spawn ─────────────────────────────────────────────────
    const spawnX = W * 0.10;
    const spawnY = H * 0.12;
    this.spawnCore(spawnX, spawnY);

    // ── Lab modules ───────────────────────────────────────────────────────
    for (const mod of layout.modules) {
      this.placeModule(mod, W, H);
    }
  }

  private buildContainmentZone(x: number, y: number) {
    // Clean up previous if resized
    this.zoneGfx?.destroy();

    const container = this.add.container(x, y);

    // Outer glow ring
    container.add(this.add.arc(0, 0, ZONE_RADIUS + 12, 0, 360, false, 0x00ff88, 0.08));
    // Zone circle
    container.add(
      this.add.arc(0, 0, ZONE_RADIUS, 0, 360, false, 0x00ff88, 0.18)
        .setStrokeStyle(2, 0x00ff88),
    );
    // Label
    container.add(
      this.add.text(0, 0, '⚛', {
        fontSize: '28px',
        color: '#00ff88',
        fontStyle: 'bold',
      }).setOrigin(0.5),
    );

    this.zoneGfx = container;

    // Pulse animation
    this.tweens.add({
      targets: this.zoneGfx,
      scaleX: 1.08,
      scaleY: 1.08,
      duration: 1000,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private spawnCore(x: number, y: number) {
    // Destroy previous body if any
    if (this.coreBody) {
      this.matter.world.remove(this.coreBody);
    }
    this.coreGfx?.destroy();

    // Matter physics circle
    this.coreBody = (this.matter.add.circle(x, y, CORE_RADIUS, {
      restitution: 0.6,
      friction: 0.005,
      frictionAir: 0.008,
      mass: 1,
      label: 'energy-core',
    }) as unknown) as MatterJS.BodyType;

    // Give the core a slight initial nudge toward the centre of the field
    const { width, height } = this.scale;
    const nudgeX = (width * 0.5 - x) / 8000;
    const nudgeY = (height * 0.5 - y) / 8000;
    this.matter.body.applyForce(
      this.coreBody,
      { x, y },
      { x: nudgeX, y: nudgeY },
    );

    // Visual container synced in update()
    const c = this.add.container(x, y);

    // Outer aura
    c.add(this.add.arc(0, 0, CORE_RADIUS + 10, 0, 360, false, 0xffe066, 0.15));
    // Core body
    const coreCircle = this.add.arc(0, 0, CORE_RADIUS, 0, 360, false, 0xffe066, 1)
      .setStrokeStyle(2, 0xffffff);
    c.add(coreCircle);
    // Inner glow
    c.add(this.add.arc(0, 0, CORE_RADIUS * 0.4, 0, 360, false, 0xffffff, 0.8));

    // Pulse animation on the aura
    this.tweens.add({
      targets: c.list[0],
      scaleX: 1.4,
      scaleY: 1.4,
      alpha: 0.05,
      duration: 700,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.coreGfx = c;

    // Static boundary walls so the core can't escape the viewport
    this.addWalls(this.scale.width, this.scale.height);
  }

  private addWalls(W: number, H: number) {
    const thickness = 20;
    const opts = { isStatic: true, label: 'wall' };
    this.matter.add.rectangle(W / 2, -thickness / 2, W, thickness, opts);
    this.matter.add.rectangle(W / 2, H + thickness / 2, W, thickness, opts);
    this.matter.add.rectangle(-thickness / 2, H / 2, thickness, H, opts);
    this.matter.add.rectangle(W + thickness / 2, H / 2, thickness, H, opts);
  }

  private placeModule(mod: LabModule, W: number, H: number) {
    const x = mod.x * W;
    const y = mod.y * H;

    switch (mod.type) {
      case 'magnet': {
        const mg = new Magnet(this, x, y, {
          polarity: mod.polarity ?? 1,
          strength: mod.strength ?? 3,
          radius:   80,
        });
        mg.animatePulse();
        this.magnets.push(mg);
        break;
      }
      case 'laser-mirror': {
        const lm = new LaserMirror(this, x, y, mod.angle);
        lm.animateShimmer();
        this.mirrors.push(lm);
        break;
      }
      case 'gravity-well': {
        const gw = new GravityWell(this, x, y, {
          strength: mod.strength ?? 4,
          radius:   110,
        });
        gw.animateVortex();
        this.gravityWells.push(gw);
        break;
      }
    }
  }

  // ── Win condition ──────────────────────────────────────────────────────────

  private async onStabilised() {
    this.stabilised = true;

    // Freeze the core
    this.matter.body.setVelocity(this.coreBody, { x: 0, y: 0 });
    this.matter.body.setStatic(this.coreBody, true);

    // Notify server
    try {
      await fetch('/api/stabilized', { method: 'POST' });
    } catch {
      /* non-fatal */
    }

    // Victory overlay
    this.showVictoryOverlay();
  }

  private showVictoryOverlay() {
    const { width, height } = this.scale;

    // Dim background
    this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.62).setDepth(20);

    // Title
    this.add.text(width / 2, height * 0.30, '⚛️ Core Stabilised!', {
      fontSize: '36px',
      color: '#00ff88',
      fontFamily: 'monospace',
      fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(21);

    this.add.text(width / 2, height * 0.42,
      `Great work, ${this.username}!\nCome back tomorrow for a new lab.`, {
      fontSize: '18px',
      color: '#aaffcc',
      fontFamily: 'monospace',
      align: 'center',
    }).setOrigin(0.5).setDepth(21);

    // Suggestion prompt
    this.add.text(width / 2, height * 0.56,
      '💡 Suggest a new lab module for tomorrow!\nType your idea in the comments below.', {
      fontSize: '15px',
      color: '#88aaff',
      fontFamily: 'monospace',
      align: 'center',
    }).setOrigin(0.5).setDepth(21);

    // Play Again button (resets the scene)
    const btn = this.add.text(width / 2, height * 0.72, '[ Play Again ]', {
      fontSize: '22px',
      color: '#ffe066',
      fontFamily: 'monospace',
      backgroundColor: '#1a2a1a',
      padding: { x: 24, y: 10 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setDepth(21);

    btn.on('pointerover', () => btn.setStyle({ color: '#ffffff' }));
    btn.on('pointerout',  () => btn.setStyle({ color: '#ffe066' }));
    btn.on('pointerdown', () => {
      this.stabilised  = false;
      this.settleCount = 0;
      this.magnets      = [];
      this.gravityWells = [];
      this.mirrors      = [];
      this.scene.restart();
    });
  }

  // ── Utility ───────────────────────────────────────────────────────────────

  private drawGrid(W: number, H: number) {
    const g = this.add.graphics();
    g.lineStyle(1, 0x1a2a4a, 0.5);
    const step = 48;
    for (let x = 0; x <= W; x += step) g.lineBetween(x, 0, x, H);
    for (let y = 0; y <= H; y += step) g.lineBetween(0, y, W, y);
  }

  private handleResize(W: number, H: number) {
    // Rebuild scene on resize for a clean layout
    this.zoneX = W * 0.85;
    this.zoneY = H * 0.82;
    this.buildContainmentZone(this.zoneX, this.zoneY);
    this.statusText.setPosition(W / 2, 24);
    this.infoPanel.setPosition(12, H - 12);
  }
}
