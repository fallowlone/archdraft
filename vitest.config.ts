import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import path from 'node:path';

export default defineConfig({
  plugins: [svelte({ hot: false })],
  resolve: {
    alias: {
      $domain: path.resolve(__dirname, 'src/domain'),
      $persist: path.resolve(__dirname, 'src/persist'),
      $render: path.resolve(__dirname, 'src/render'),
      $stores: path.resolve(__dirname, 'src/stores'),
      $features: path.resolve(__dirname, 'src/features'),
      $ui: path.resolve(__dirname, 'src/ui'),
      $styles: path.resolve(__dirname, 'src/styles'),
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./vitest.setup.ts'],
    exclude: ['node_modules', 'tests/e2e/**'],
  },
});
