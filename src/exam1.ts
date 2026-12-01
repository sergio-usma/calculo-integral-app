/* Qué entra en el examen de Cálculo I. */
import type { Level } from './engine/types'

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
