import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const base = process.env.BASE_PATH || '/';

export default defineConfig({
  root: 'src',
  publicDir: '../public',
  base,
  plugins: [react()],
  build: {
    outDir: '../dist',
    emptyOutDir: true,
  },
  test: {
    environment: 'node',
    include: ['game/**/*.test.ts'],
  },
});