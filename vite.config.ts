import { defineConfig } from 'vite';
export default defineConfig({
  server: { port: 5192, strictPort: true, host: '127.0.0.1' },
  build: { target: 'es2023', chunkSizeWarningLimit: 2000 },
});
