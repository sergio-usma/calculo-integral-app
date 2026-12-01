/* Qué entra en el examen de Cálculo I. */
import { familyInfo } from './courses'
import type { Group } from './courses'
import type { Level } from './engine/types'

const TOPICS: Partial<Record<Group, { name: string; lesson: string }>> = {
  limites: { name: 'Límites y continuidad', lesson: 'factorizar' },
  derivada: { name: 'Derivada por definición y rectas', lesson: 'rectas' },
  reglas: { name: 'Reglas de derivación', lesson: 'potencias' },
  aplicaciones: { name: 'Aplicaciones de la derivada', lesson: 'despejar' },
}

/** Puntos por tema, de lo más flojo a lo más firme; `weakest` es el ejercicio por el que empezar. */
export function byTopic1(results: { family: number; ok: number; max: number }[]) {
  return Object.entries(TOPICS)
    .flatMap(([group, topic]) => {
      const mine = results.filter((r) => familyInfo(r.family).group === group)
      if (!mine.length) return []
      const weakest = [...mine].sort((a, b) => a.ok / a.max - b.ok / b.max)[0].family
      return [{ ...topic!, weakest, ok: mine.reduce((s, r) => s + r.ok, 0), max: mine.reduce((s, r) => s + r.max, 0) }]
    })
    .sort((a, b) => a.ok / a.max - b.ok / b.max)
}

/** Cada ejercicio sale de una de las familias de su casilla, con uno de los niveles. */
const PLAN: [number[], Level[]][] = [
  [[101, 102], ['G1', 'G2']],
  [[103], ['G1', 'G2', 'H1']],
  [[104], ['G1', 'G2', 'H1']],
  [[105, 106], ['G1', 'G2']],
  [[107], ['G1', 'G2']],
  [[108, 109], ['G1', 'G2', 'H1']],
  [[110], ['G1', 'G2', 'H1']],
  [[111, 114], ['G1', 'G2']],
  [[112], ['G1', 'G2']],
  [[113, 115], ['G1', 'G2']],
]

export const EXAM1_SIZE = PLAN.length

/** [familia, nivel, semilla] de cada ejercicio; la misma semilla da siempre el mismo examen. */
export function exam1Problems(seed: number): [number, Level, number][] {
  return PLAN.map(([families, levels], i) => {
    const s = seed + i * 13
    return [families[(seed + i) % families.length], levels[(seed + i * 3) % levels.length], s]
  })
}
