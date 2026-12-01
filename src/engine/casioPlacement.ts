/* En qué paso de la solución conviene sacar la calculadora. Las teclas las decide cada generador
   (casio.ts, diff/casio.ts); aquí solo se reparten a lo largo de los pasos. */
import type { CasioKeys } from './types'

/** Comprobaciones que ayudan a encontrar algo antes del resultado: cortes, tablas, puntos críticos. */
const EXPLORING = /^(Encontrar|Hallar|Explorar|Ver |Acercarse|Evaluar \$F)/

/** Reparte las comprobaciones: preparar al inicio, explorar al principio y verificar al final. */
export function placeCasio(items: CasioKeys[], stepCount: number): CasioKeys[] {
  const last = Math.max(0, stepCount - 1)
  return items.map((c, i) => {
    if (c.step !== undefined) return { ...c, step: Math.min(c.step, last) }
    if (i === 0) return { ...c, step: 0 }
    return { ...c, step: EXPLORING.test(c.title) ? Math.min(1, last) : last }
  })
}

/** Las notas de cada paso, para pintarlas junto a su explicación. */
export function casioByStep(items: CasioKeys[]): Record<number, CasioKeys[]> {
  const out: Record<number, CasioKeys[]> = {}
  for (const c of items) (out[c.step ?? 0] ??= []).push(c)
  return out
}
