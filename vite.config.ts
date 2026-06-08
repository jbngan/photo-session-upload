import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:3000',
      '/upload': 'http://localhost:3000',
      '/admin-api': 'http://localhost:3000'
    }
  },
  build: {
    outDir: 'dist-client'
  }
});
