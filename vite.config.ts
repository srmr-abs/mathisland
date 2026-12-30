import { defineConfig, loadEnv } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig(({ mode }) => {
  // Settings come from the shell or from .env.local (see .env.example).
  const env = loadEnv(mode, '.', '');
  const server = {
    host: env.DEV_HOST || 'localhost',
    port: Number(env.PORT) || 5173, // if it is taken, Vite uses the next free one
    allowedHosts: env.DEV_ALLOWED_HOSTS?.split(',').map((name) => name.trim()),
  };

  // `npm run build:page` packs the whole game into one HTML file.
  const onePage = mode === 'page';

  return {
    base: './', // relative paths, so the build works from any folder or host
    server,
    preview: server,
    plugins: onePage ? [viteSingleFile()] : [],
    build: {
      outDir: onePage ? 'dist-page' : 'dist',
      chunkSizeWarningLimit: 2000, // three.js alone is over the default limit
    },
  };
});
