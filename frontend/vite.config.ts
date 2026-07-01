import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      '/auth': process.env.VITE_BACKEND_URL || 'http://localhost:3001',
      '/api': process.env.VITE_BACKEND_URL || 'http://localhost:3001',
    },
  },
});
