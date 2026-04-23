import { defineConfig } from 'vite';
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
  build: {
    target: 'es2022',
    cssCodeSplit: true,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom'],
          zustand: ['zustand'],
          idb: ['idb'],
        },
      },
    },
  },
  server: { port: 5173, strictPort: true },
});
