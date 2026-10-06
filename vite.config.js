import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The React source lives in web/, the build goes to dist/ and is served by index.php
// (so it works under any folder: /aura_store/ on XAMPP, / on the PHP dev server).
// In `npm run dev`, API and media requests are proxied to the PHP server (`npm run php`).
const php = 'http://127.0.0.1:8090';

export default defineConfig({
  root: 'web',
  base: './',
  plugins: [react()],
  publicDir: 'public',
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    target: 'es2020',
    cssCodeSplit: true,
    assetsInlineLimit: 2048,
    rollupOptions: {
      output: {
        // motion is left to Rollup so <LazyMotion> can load its animation features in a separate, deferred chunk
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          query: ['@tanstack/react-query'],
        },
      },
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': php,
      '/media': php,
      '/public': php,
      '/uploads': php,
      '/Assets': php,
    },
  },
});
