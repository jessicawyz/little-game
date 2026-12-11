import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => ({
  base: mode === 'pages' ? '/little-game/' : '/',
  server: { host: '0.0.0.0' },
  build: { target: 'es2022' },
}));
