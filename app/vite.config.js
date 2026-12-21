import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Source lives in app/. The built site goes to the repo root, which GitHub Pages serves.
export default defineConfig({
  plugins: [react()],
  base: './',
  build: { outDir: '..', emptyOutDir: false, assetsDir: 'assets', chunkSizeWarningLimit: 1500 }
});
