/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/pruebas/setup.ts'],
    env: { TZ: 'Asia/Tokyo' },
    // Las mediciones de rendimiento no son confiables si otros archivos compiten por la CPU.
    fileParallelism: false,
  },
})
