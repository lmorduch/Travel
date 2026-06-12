// ABOUTME: Vite config — proxies /api to backend in dev
// ABOUTME: Mirrors the Plants frontend setup

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': { target: 'http://localhost:3001', changeOrigin: true },
    },
  },
});
