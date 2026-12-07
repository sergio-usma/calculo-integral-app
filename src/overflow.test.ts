/* Regla de la app: ningún contenedor se desplaza por dentro; solo la página. Las únicas excepciones son
   los paneles que ocupan todo el alto de la pantalla y cuyo contenido crece sin límite. */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const walk = (dir: string): string[] => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]))
const files = walk('src')

/** Selectores que pueden desplazarse por dentro, con su razón. */
const EXCEPTIONS = [
  '.agent-body', // la conversación del agente
  '.agent-hist', // el historial de conversaciones
  '.menu-sheet', // la hoja del menú en el celular
  '.pc-drawer', // el panel del glosario
  '.pv-stage', // la vista previa del PDF (las hojas)
  '.pv-bar', // las opciones de la vista previa en computador
  '.ws-fill .ws-panel', // el panel de Graficar · Sólido: la mesa mide el alto de la ventana y lo que crece (teclado, funciones) se desplaza dentro
  '.ws-keyed .gi', // la lista de funciones de Graficar junto al teclado fijo: crece por dentro, la mesa no cambia de alto
  'math-field::part(content)', // una fórmula de Graficar más ancha que el campo aun a 26 px se corre con el cursor, sin barra
]

function rulesWith(css: string, re: RegExp) {
  const out: { selector: string; body: string }[] = []
  for (const m of css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)) if (re.test(m[2])) out.push({ selector: m[1].trim(), body: m[2] })
  return out
}

describe('sin contenedores con barras de desplazamiento', () => {
  it('ninguna hoja de estilos usa overflow auto o scroll fuera de las excepciones', () => {
    const bad: string[] = []
    for (const f of files.filter((x) => x.endsWith('.css'))) {
      for (const r of rulesWith(readFileSync(f, 'utf8'), /overflow(-[xy])?\s*:\s*(auto|scroll)/)) {
        if (!EXCEPTIONS.some((e) => r.selector.includes(e))) bad.push(`${f}: ${r.selector}`)
      }
    }
    expect(bad).toEqual([])
  })

  it('ningún componente lo pone en un estilo en línea', () => {
    const bad = files.filter((f) => f.endsWith('.tsx') && /overflow[XY]?\s*:\s*['"](auto|scroll)/.test(readFileSync(f, 'utf8')))
    expect(bad).toEqual([])
  })

  it('la matemática no se recorta: sus contenedores no ocultan lo que sobresale', () => {
    const math = /(katex|tex-|math-|\.code\b|statement|sheet-tex|nb-tex|cs-tex|fb-line|key-math|mf-)/
    const bad: string[] = []
    for (const f of files.filter((x) => x.endsWith('.css') && !x.includes('math-floor'))) {
      for (const r of rulesWith(readFileSync(f, 'utf8'), /overflow(-[xy])?\s*:\s*(hidden|clip)/)) if (math.test(r.selector)) bad.push(`${f}: ${r.selector}`)
    }
    expect(bad).toEqual([])
  })
})
