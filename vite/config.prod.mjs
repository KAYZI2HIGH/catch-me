import { defineConfig } from 'vite';
import { playgamaBuild } from '../src/platform/playgamaBuild.mjs';

function resolvePlatform() {
  const raw = process.env.PLATFORM ?? 'mock';
  if (raw !== 'mock' && raw !== 'playgama') {
    throw new Error(`Unsupported PLATFORM="${raw}". Expected "mock" or "playgama".`);
  }
  return raw;
}

export default defineConfig({
  base: './',
  plugins: resolvePlatform() === 'playgama' ? [playgamaBuild()] : [],
  logLevel: 'warning',
  define: {
    __PLATFORM__: JSON.stringify(resolvePlatform()),
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          phaser: ['phaser'],
        },
      },
    },
    minify: 'terser',
    terserOptions: {
      compress: {
        passes: 2,
      },
      mangle: true,
      format: {
        comments: false,
      },
    },
  },
  server: {
    port: 8080,
  },
});
