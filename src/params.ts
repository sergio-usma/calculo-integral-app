/* Lo que llega en la dirección (a mano, de un enlace viejo o cortado) antes de usarlo. */
import { ALL_FAMILIES, LEVELS } from './engine'
import type { Level } from './engine/types'

const MAX_SEED = 1_000_000_000

export function parseFamily(raw: string | undefined): number | null {
  const n = Number(raw)
  return ALL_FAMILIES.includes(n) ? n : null
}

export const parseLevel = (raw: string | undefined): Level | null => (LEVELS.includes(raw as Level) ? (raw as Level) : null)

export function parseSeed(raw: string | null): number {
  const n = Number(raw)
  return Number.isInteger(n) && n > 0 && n <= MAX_SEED ? n : 1
}

export function parseLine(raw: string | null): number {
  const n = Number(raw)
  return Number.isInteger(n) && n > 0 ? n : 0
}
