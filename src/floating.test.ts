/* Regla de los flotantes: nada flota sobre el contenido salvo la bolita de herramientas (celular) y
   «Volver arriba» (computador). Los paneles y diálogos (agente, menú, glosario, teclado, vista previa)
   ocupan su propio espacio y no cuentan como botones flotantes. */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const walk = (dir: string): string[] => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]))
const css = walk('src').filter((f) => f.endsWith('.css'))

const ALLOWED = [
  '.fab-radial', // la bolita (celular)
  '.fab-veil', // el velo que la acompaña al abrirse
  '.to-top', // volver arriba (computador)
  '.agent', // el panel del agente
  '.pc-drawer-back', // el panel del glosario
  '.keypad-dock', // el teclado, como el del teléfono
  '.bar-menu-pop', // el menú de la barra de pasos, dentro de la barra
  '.pv', // la vista previa del PDF (pantalla completa)
  '.print-preview',
  '.ws-tip', // el globo con el nombre de un icono de Graficar: no se toca (pointer-events: none) ni tapa botones
]

describe('flotantes', () => {
  it('solo los permitidos usan position: fixed', () => {
    const bad: string[] = []
    for (const f of css) {
      const src = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
      for (const m of src.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        if (!/position\s*:\s*fixed/.test(m[2])) continue
        const sel = m[1].trim()
        if (!ALLOWED.some((a) => sel.includes(a))) bad.push(`${f}: ${sel}`)
      }
    }
    expect(bad).toEqual([])
  })

  it('el botón flotante del glosario ya no existe', () => {
    const all = walk('src').filter((f) => /\.(css|tsx)$/.test(f))
    expect(all.filter((f) => readFileSync(f, 'utf8').includes('pc-gloss-btn'))).toEqual([])
  })
})
