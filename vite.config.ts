import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const base = process.env.BASE_PATH || '/';

export default defineConfig({
  base,
  plugins: [react()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});