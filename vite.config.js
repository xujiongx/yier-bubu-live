import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    target: 'es2020',
    modulePreload: { polyfill: false },
    rollupOptions: {
      output: { manualChunks: { three: ['three'] } },
    },
  },
});
