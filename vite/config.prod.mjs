import { defineConfig } from 'vite';

/** PLATFORM wins; otherwise `--mode web` picks the portal-free review build (works on Windows shells). */
function resolvePlatform(mode) {
  const raw = process.env.PLATFORM ?? (mode === 'web' ? 'web' : 'mock');
  if (raw !== 'mock' && raw !== 'web') {
    throw new Error(`Unsupported PLATFORM="${raw}". Expected "mock" or "web".`);
  }
  return raw;
}

export default defineConfig(({ mode }) => ({
  base: './',
  logLevel: 'warning',
  define: {
    __PLATFORM__: JSON.stringify(resolvePlatform(mode)),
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
}));
