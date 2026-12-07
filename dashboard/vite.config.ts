import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/admin/',
  plugins: [react()],
  build: {
    outDir: '../admin',
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:4000',
      '/assets': 'http://localhost:4000',
      '/Anthropic certification': 'http://localhost:4000',
      '/data': 'http://localhost:4000',
    },
  },
});
