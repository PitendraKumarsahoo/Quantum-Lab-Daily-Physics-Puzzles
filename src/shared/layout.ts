/**
 * Deterministic daily layout generator
 * Uses a simple seeded PRNG so the same date always produces the same layout.
 */

import type { LabLayout, LabModule, ModuleType } from './api';

// ── Mulberry32 PRNG ──────────────────────────────────────────────────────────
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let z = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    z = (z ^ (z + Math.imul(z ^ (z >>> 7), 61 | z))) >>> 0;
    return z / 0xffffffff;
  };
}

/** Convert an ISO date string "YYYY-MM-DD" to a numeric seed */
function dateSeed(date: string): number {
  return date.split('-').reduce((acc, part) => acc * 10000 + parseInt(part, 10), 0);
}

/** Generate the lab layout for a given date */
export function generateLayout(dateStr: string): LabLayout {
  const rand = mulberry32(dateSeed(dateStr));


  const modules: LabModule[] = [];

  // Fixed: 2 magnets + 2 laser-mirrors + 1 gravity-well  (total 5 modules)
  const plan: Array<{ type: ModuleType; count: number }> = [
    { type: 'magnet', count: 2 },
    { type: 'laser-mirror', count: 2 },
    { type: 'gravity-well', count: 1 },
  ];

  // Guard zone – keep modules away from the spawn (top-left) and goal (bottom-right)
  const forbiddenZones: Array<{ cx: number; cy: number; r: number }> = [
    { cx: 0.1, cy: 0.12, r: 0.10 },  // energy-core spawn
    { cx: 0.85, cy: 0.82, r: 0.12 }, // containment zone
  ];

  const isForbidden = (x: number, y: number) =>
    forbiddenZones.some(({ cx, cy, r }) => Math.hypot(x - cx, y - cy) < r);

  let id = 0;
  for (const { type, count } of plan) {
    for (let i = 0; i < count; i++) {
      let x: number, y: number;
      // Rejection-sample until we land outside forbidden zones
      do {
        x = 0.15 + rand() * 0.70;
        y = 0.15 + rand() * 0.70;
      } while (isForbidden(x, y));

      const module: LabModule = {
        id: `${type}-${id++}`,
        type,
        x,
        y,
        angle: Math.round(rand() * 8) * 45, // snap to 45° increments
      };

      if (type === 'magnet') {
        module.polarity = rand() < 0.5 ? 1 : -1;
        module.strength = 2 + rand() * 3; // 2..5
      }
      if (type === 'gravity-well') {
        module.strength = 3 + rand() * 4; // 3..7
      }

      modules.push(module);
    }
  }

  return { seed: dateStr, modules };
}

/** Today's ISO date string in UTC */
export function todayUTC(): string {
  return new Date().toISOString().slice(0, 10);
}
