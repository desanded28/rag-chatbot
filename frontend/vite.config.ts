import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3002,
    proxy: {
      '/upload': {
        target: 'http://localhost:8001',
        changeOrigin: true,
      },
      '/ask': {
        target: 'http://localhost:8001',
        changeOrigin: true,
      },
      '/stats': {
        target: 'http://localhost:8001',
        changeOrigin: true,
      },
      '/collection': {
        target: 'http://localhost:8001',
        changeOrigin: true,
      },
    },
  },
});
