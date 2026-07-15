/**
 * local-api-server.mjs
 *
 * Minimal Node.js HTTP server that mocks /api/layout for local dev.
 * Run via:  node local-api-server.mjs
 * Listens on http://localhost:5174
 */
import { createServer } from 'node:http';
import { createRequire } from 'node:module';

// ── Mulberry32 PRNG (mirrors src/shared/layout.ts) ─────────────────────────
function mulberry32(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let z = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    z = (z ^ (z + Math.imul(z ^ (z >>> 7), 61 | z))) >>> 0;
    return z / 0xffffffff;
  };
}

function dateSeed(date) {
  return date.split('-').reduce((acc, p) => acc * 10000 + parseInt(p, 10), 0);
}

function todayUTC() {
  return new Date().toISOString().slice(0, 10);
}

function generateLayout(dateStr) {
  const rand = mulberry32(dateSeed(dateStr));
  const modules = [];
  const forbidden = [
    { cx: 0.1, cy: 0.12, r: 0.10 },
    { cx: 0.85, cy: 0.82, r: 0.12 },
  ];
  const isForbidden = (x, y) => forbidden.some(({ cx, cy, r }) => Math.hypot(x - cx, y - cy) < r);

  const plan = [
    { type: 'magnet', count: 2 },
    { type: 'laser-mirror', count: 2 },
    { type: 'gravity-well', count: 1 },
  ];

  let id = 0;
  for (const { type, count } of plan) {
    for (let i = 0; i < count; i++) {
      let x, y;
      do { x = 0.15 + rand() * 0.70; y = 0.15 + rand() * 0.70; } while (isForbidden(x, y));
      const mod = { id: `${type}-${id++}`, type, x, y, angle: Math.round(rand() * 8) * 45 };
      if (type === 'magnet')       { mod.polarity = rand() < 0.5 ? 1 : -1; mod.strength = 2 + rand() * 3; }
      if (type === 'gravity-well') { mod.strength = 3 + rand() * 4; }
      modules.push(mod);
    }
  }
  return { seed: dateStr, modules };
}

// ── HTTP server ──────────────────────────────────────────────────────────────
const server = createServer((req, res) => {
  const url = new URL(req.url, `http://localhost:5174`);

  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Content-Type', 'application/json');

  if (url.pathname === '/api/layout') {
    const date = url.searchParams.get('date') ?? todayUTC();
    const layout = generateLayout(date);
    const body = JSON.stringify({
      type: 'layout',
      layout,
      username: 'local-dev-user',
      postId: 'local-0000',
    });
    res.writeHead(200);
    res.end(body);
    console.log(`[mock-api] GET /api/layout → ${date} (${layout.modules.length} modules)`);
    return;
  }

  if (url.pathname === '/api/stabilized' && req.method === 'POST') {
    const date = todayUTC();
    res.writeHead(200);
    res.end(JSON.stringify({ type: 'stabilized', date, username: 'local-dev-user' }));
    console.log(`[mock-api] POST /api/stabilized ✓`);
    return;
  }

  res.writeHead(404);
  res.end(JSON.stringify({ status: 'error', message: 'Not found' }));
});

const PORT = 5174;
server.listen(PORT, () => {
  console.log(`\n🔬 Quantum Lab mock API running at http://localhost:${PORT}`);
  console.log(`   GET  http://localhost:${PORT}/api/layout`);
  console.log(`   POST http://localhost:${PORT}/api/stabilized\n`);
});
