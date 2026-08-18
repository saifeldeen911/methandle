import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  root: resolve(__dirname, 'demo/shop'),
  build: {
    outDir: resolve(__dirname, 'demo/shop/dist'),
    emptyOutDir: true,
  },
});
