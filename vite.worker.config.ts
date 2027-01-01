import { defineConfig } from 'vite'
export default defineConfig({
  publicDir: false,
  build: {
    outDir: 'public', emptyOutDir: false, minify: true, target: 'es2022',
    lib: { entry: 'src/pose/worker.ts', formats: ['iife'], name: 'poseWorker', fileName: () => 'pose-worker.js' },
  },
})
