import { defineConfig } from 'vite';

function resolvePlatform() {
  const raw = process.env.PLATFORM ?? 'mock';
  if (raw !== 'mock' && raw !== 'playgama') {
    throw new Error(`Unsupported PLATFORM="${raw}". Expected "mock" or "playgama".`);
  }
  return raw;
}

export default defineConfig({
  base: './',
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
  },
  server: {
    port: 8080,
    host: true,
  },
});
