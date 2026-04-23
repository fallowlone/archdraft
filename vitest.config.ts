import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react-swc';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      $domain: path.resolve(__dirname, 'src/domain'),
      $persist: path.resolve(__dirname, 'src/persist'),
      $render: path.resolve(__dirname, 'src/render'),
      $stores: path.resolve(__dirname, 'src/stores'),
      $features: path.resolve(__dirname, 'src/features'),
      $ui: path.resolve(__dirname, 'src/ui'),
      $styles: path.resolve(__dirname, 'src/styles'),
      $lib: path.resolve(__dirname, 'src/lib'),
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./vitest.setup.ts'],
    exclude: ['node_modules', 'tests/e2e/**'],
  },
});
