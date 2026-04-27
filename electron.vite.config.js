import { defineConfig, externalizeDepsPlugin } from 'electron-vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

export default defineConfig({
  main: {
    plugins: [externalizeDepsPlugin()],
    build: {
      lib: {
        entry: resolve('electron/main/index.js'),
      },
      sourcemap: true,
      outDir: 'out/main',
    },
  },
  preload: {
    plugins: [externalizeDepsPlugin()],
    build: {
      lib: {
        entry: resolve('electron/preload/index.js'),
      },
      sourcemap: true,
      outDir: 'out/preload',
    },
  },
  renderer: {
    root: resolve('src'),
    build: {
      outDir: resolve('out/renderer'),
      assetsDir: 'assets',
      sourcemap: true,
      rollupOptions: {
        input: resolve('src/index.html'),
      },
    },
    resolve: {
      alias: { '@': resolve('src') },
    },
    plugins: [react()],
    css: {
      postcss: resolve('postcss.config.js'),
    },
  },
});
