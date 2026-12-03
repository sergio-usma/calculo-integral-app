/* Cuánto toma cada cosa, para decirlo antes de empezar («≈15 min»). Es una estimación hecha con el
   tamaño del contenido, no una medición: siempre se muestra con «≈». */
import { lessonById } from './engine/algebra'
import type { Lesson } from './engine/precalc/types'
import type { ModuleId } from './courses'
import { PATH, unitsOf } from './path'
import type { PathItem, PathUnit } from './path'

/** Un ejercicio resuelto y su práctica caben en un bloque de estudio. */
export const FAMILY_MINUTES = 15
const MIN = 10
const MAX = 20

const round5 = (n: number) => Math.round(n / 5) * 5

/** Leer la idea, las reglas, el ejemplo y los errores, y practicar unos minutos. */
export function lessonMinutes(l: Pick<Lesson, 'rules' | 'example' | 'more' | 'mistakes'>): number {
  const more = (l.more ?? []).reduce((n, m) => n + m.steps.length, 0)
  const raw = 4 + l.rules.length + l.example.steps.length * 0.75 + more * 0.5 + l.mistakes.length + 4
  return Math.min(MAX, Math.max(MIN, round5(raw)))
}

export function itemMinutes(item: PathItem): number {
  if (item.kind === 'family') return FAMILY_MINUTES
  const l = lessonById(item.id)
  return l ? lessonMinutes(l) : FAMILY_MINUTES
}

export const unitMinutes = (unit: PathUnit) => unit.items.reduce((n, i) => n + itemMinutes(i), 0)
export const moduleMinutes = (module: ModuleId) => unitsOf(module).reduce((n, u) => n + unitMinutes(u), 0)
export const totalMinutes = () => PATH.reduce((n, u) => n + unitMinutes(u), 0)

/** «≈15 min», «≈2 h», «≈3 h 30 min»: horas redondeadas a la media hora cuando pasa de una. */
export function formatMinutes(min: number): string {
  if (min < 60) return `≈${min} min`
  const half = Math.round(min / 30) / 2
  const h = Math.floor(half)
  return half % 1 ? `≈${h} h 30 min` : `≈${h} h`
}
