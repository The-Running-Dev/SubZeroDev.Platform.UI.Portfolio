import { defineConfig } from 'vite';

// The base path and the work route belong to this site; C12 changes both and nothing else.
export default defineConfig({
  base: process.env.CLIENT_BASE ?? '/client-demo/',
  define: { __WORK_PATH__: JSON.stringify(process.env.CLIENT_WORK_PATH ?? '/work') },
  esbuild: { jsx: 'automatic' },
  build: { manifest: true, rollupOptions: { input: ['index.html', 'plain.html'] } },
});
