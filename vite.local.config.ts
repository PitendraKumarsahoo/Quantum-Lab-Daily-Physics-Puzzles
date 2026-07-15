/**
 * vite.local.config.ts
 *
 * Stripped-down Vite config for LOCAL PHYSICS TESTING only.
 * Does NOT use the @devvit/start plugin (build-only), so `vite dev` works.
 *
 * Usage:  npm run dev:local
 *         → opens http://localhost:5173/game.html
 *
 * The game's QuantumLab scene will fall back to the local Mulberry32 layout
 * generator when /api/layout returns 404, so all physics still works.
 */
import { defineConfig } from 'vite';
import { resolve } from 'path';
import { fileURLToPath } from 'node:url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  // Serve from src/client so game.html is at the root
  root: resolve(__dirname, 'src/client'),

  // Make public/assets accessible as /assets/...
  publicDir: resolve(__dirname, 'public'),

  server: {
    port: 5173,
    open: '/game.html',
    // Proxy /api calls to a local mock so we get real layout data
    // (without this the game still works via its built-in fallback)
    proxy: {
      '/api/layout': {
        target: 'http://localhost:5174',
        changeOrigin: true,
      },
    },
  },

  resolve: {
    alias: {
      // Ensure shared/ resolves correctly relative to project root
      '../../shared': resolve(__dirname, 'src/shared'),
      '../../../shared': resolve(__dirname, 'src/shared'),
    },
  },

  optimizeDeps: {
    include: ['phaser'],
  },
});
