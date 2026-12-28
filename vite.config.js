import { defineConfig } from 'vite';

// Relative base keeps the same build usable from a domain root or a GitHub Pages project path.
export default defineConfig({
  base: './',
  publicDir: 'public',
  build: {
    target: 'es2020',
    cssTarget: 'chrome90',
    sourcemap: false,
    assetsInlineLimit: 0,
  },
  server: {
    host: '127.0.0.1',
    port: 4173,
  },
});
