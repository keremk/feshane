import { writeFile, mkdir } from 'node:fs/promises';
import { defineConfig, type Plugin } from 'vite';

// While developing, the page may keep what it has measured or photographed: the light in public/, pictures in renders/
const keep: Plugin = {
  name: 'keep',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use('/keep/', (req, res) => {
      const name = (req.url ?? '').slice(1),
        to = name === 'light.bin' ? 'public' : /^[a-z0-9-]+\.(jpg|png)$/.test(name) ? 'renders' : '';
      if (req.method !== 'POST' || !to) return void ((res.statusCode = 400), res.end());
      const parts: Buffer[] = [];
      req.on('data', (d: Buffer) => parts.push(d));
      req.on('end', async () => {
        try {
          await mkdir(to, { recursive: true });
          await writeFile(`${to}/${name}`, Buffer.concat(parts));
          res.end('kept');
        } catch (error) {
          // A full disk should stop at the failed frame and return control
          // to the camera. Keep the development server and prior frames alive.
          res.statusCode = error && typeof error === 'object' && 'code' in error && error.code === 'ENOSPC' ? 507 : 500;
          res.end('Could not write ' + name);
        }
      });
    });
  },
};
export default defineConfig({
  plugins: [keep],
  // Ignore files the preview itself writes. Keep watching the camera
  // utilities so a fresh tab always imports the current capture code.
  server: { port: 5192, strictPort: true, host: '127.0.0.1', watch: { ignored: ['**/renders/**', '**/public/light.bin'] } },
  build: { target: 'es2023', chunkSizeWarningLimit: 2000 },
});
