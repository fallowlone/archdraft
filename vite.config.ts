import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import path from 'node:path';

export default defineConfig({
  plugins: [svelte()],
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
  server: { port: 5173, strictPort: true },
});
