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
        await mkdir(to, { recursive: true });
        await writeFile(`${to}/${name}`, Buffer.concat(parts));
        res.end('kept');
      });
    });
  },
};
export default defineConfig({
  plugins: [keep],
  // the light is written by the page itself; that is no reason to load it again
  server: { port: 5192, strictPort: true, host: '127.0.0.1', watch: { ignored: ['**/renders/**', '**/tools/**'] } },
  build: { target: 'es2023', chunkSizeWarningLimit: 2000 },
});
