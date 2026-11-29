/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { defineConfig } from 'vite'
import type { Plugin } from 'vite'

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? walk(path) : [path]
  })

/** Escribe en el service worker todos los archivos de la app y una versión según su contenido. */
function precache(): Plugin {
  let out = 'dist'
  return {
    name: 'precache',
    apply: 'build',
    configResolved(config) {
      out = resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      const sw = join(out, 'sw.js')
      // Los navegadores actuales usan woff2: las otras copias de las fuentes no hacen falta.
      const files = walk(out).filter((f) => f !== sw && !/\.(woff|ttf|map)$/.test(f)).sort()
      const hash = createHash('sha256')
      for (const f of files) hash.update(relative(out, f)).update(readFileSync(f))
      const list = files.map((f) => './' + relative(out, f).replaceAll('\\', '/')).filter((f) => f !== './index.html')
      const source = readFileSync(sw, 'utf8')
      if (!source.includes('__VERSION__') || !source.includes('/*__FILES__*/')) throw new Error('sw.js sin marcas de precarga')
      writeFileSync(sw, source.replace('__VERSION__', hash.digest('hex').slice(0, 10)).replace(' /*__FILES__*/', list.map((f) => `, ${JSON.stringify(f)}`).join('')))
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [react(), precache()],
  // Las pruebas recorren cientos de variantes por ejercicio: 5 s no bastan en equipos lentos ni en CI.
  test: { testTimeout: 60_000 },
})
