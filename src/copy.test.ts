import { describe, expect, it } from 'vitest'
import { ALL_FAMILIES, LEVELS, generate } from './engine'
import { levelLabel } from './engine/types'

/** Imperativos de usted que no deben volver: la app trata de tú. */
const USTED = /(?<![\p{L}])(Halle|Encuentre|Calcule|Determine|determine|Construya|Dibuje|dibuje|Resuelva|resuelva|Plantee|Justifique|especifique|sombree|haga|Debe obtener|usted)(?![\p{L}])/u

describe('textos de los ejercicios', () => {
  it('los enunciados y explicaciones tratan de tú', () => {
    const bad: string[] = []
    for (const family of ALL_FAMILIES)
      for (const level of LEVELS) {
        const p = generate(family, level, 3)
        const texts = [p.task, p.methodWhy, ...p.hints, ...p.steps.flatMap((s) => [s.title, s.why, s.tip, s.warn, ...(s.notes ?? [])])]
        for (const t of texts) {
          const found = t?.match(USTED)
          if (found) bad.push(`${family}-${level}: …${t!.slice(Math.max(0, found.index! - 30), found.index! + 40)}…`)
        }
      }
    expect([...new Set(bad)]).toEqual([])
  })
  it('los niveles usan los mismos nombres en todas partes', () => {
    expect(LEVELS.map((l) => levelLabel(1, l))).toEqual(['Base', 'Parecido A', 'Parecido B', 'Reto A', 'Reto B'])
    expect(LEVELS.map((l) => levelLabel(12, l))).toEqual(['Parcial', 'Básico', 'Intermedio', 'Avanzado', 'Experto'])
  })
})
