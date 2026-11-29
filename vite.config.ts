/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [react()],
  // Las pruebas recorren cientos de variantes por ejercicio: 5 s no bastan en equipos lentos ni en CI.
  test: { testTimeout: 60_000 },
})
