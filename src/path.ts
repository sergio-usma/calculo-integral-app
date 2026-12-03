/* La ruta de aprendizaje: todo el temario, de cero a integrales, en el orden en que se estudia.
   Es solo un orden sobre lo que ya existe (lecciones y familias de ejercicios); no guarda nada propio:
   el avance sale del dominio por ejercicio y de los aciertos en las lecciones. */
import { LESSONS, UNITS, lessonsOf } from './engine/algebra'
import { familiesIn, familyInfo, lessonHref, solvedHref } from './courses'
import type { ModuleId } from './courses'
import type { AlgScore } from './app-storage'
import type { Mastery, MasteryMap } from './progress'
import { exerciseCode } from './progress'
import { LEVELS } from './engine'

export type PathItem = { kind: 'lesson'; id: string } | { kind: 'family'; id: number }

export interface PathUnit {
  id: string
  module: ModuleId
  title: string
  /** Para qué sirve esta unidad (markdown con $LaTeX$). */
  why: string
  items: PathItem[]
}

const families = (ids: readonly number[]): PathItem[] => ids.map((id) => ({ kind: 'family', id }))

/** Los ejercicios resueltos de Pre-cálculo (201 a 208), en el módulo donde se usan. */
const PRECALC_FAMILIES: Partial<Record<(typeof UNITS)[number]['id'], number[]>> = {
  plano: [201],
  funciones: [207, 208],
  graficas: [202, 203, 204, 205],
  polinomios: [206],
}

/** El temario completo, en orden. Los ids de lecciones y ejercicios no cambian: hay progreso guardado. */
export const PATH: PathUnit[] = [
  ...UNITS.map((u): PathUnit => ({
    id: u.id,
    module: 'precalculo',
    title: u.title,
    why: u.why,
    items: [...lessonsOf(u.id).map((l): PathItem => ({ kind: 'lesson', id: l.id })), ...families(PRECALC_FAMILIES[u.id] ?? [])],
  })),
  { id: 'limites', module: 'calculo-1', title: 'Límites y continuidad', why: 'A qué valor se acerca una función, aunque en el punto no exista.', items: families(familiesIn('limites')) },
  { id: 'derivada', module: 'calculo-1', title: 'La derivada', why: 'La pendiente como límite, $\\lim_{h\\to 0}\\frac{f(x+h)-f(x)}{h}$, y las rectas que salen de ella.', items: families(familiesIn('derivada')) },
  { id: 'reglas', module: 'calculo-1', title: 'Reglas de derivación', why: 'Derivar sin repetir el límite cada vez.', items: families(familiesIn('reglas')) },
  { id: 'aplicaciones', module: 'calculo-1', title: 'Aplicaciones de la derivada', why: 'Para qué sirve: máximos, mínimos, curvas sin despejar y cantidades que cambian juntas.', items: families(familiesIn('aplicaciones')) },
  { id: 'integral', module: 'calculo-2', title: 'La integral', why: 'Integrar es deshacer la derivada y, a la vez, acumular: antiderivadas, sumas de Riemann y el Teorema Fundamental que los une.', items: families([301, 304, 302, 303]) },
  { id: 'tecnicas', module: 'calculo-2', title: 'Técnicas de integración', why: 'Sustitución, partes, potencias trigonométricas, sustitución trigonométrica y fracciones parciales: cuál usar y por qué.', items: families([...familiesIn('integrales'), 305]) },
  { id: 'impropias', module: 'calculo-2', title: 'Integrales impropias', why: 'Qué pasa cuando el intervalo no se acaba: algunas áreas infinitas valen un número finito.', items: families([306]) },
  { id: 'areas', module: 'calculo-2', title: 'Áreas entre curvas', why: 'La integral como área: quién está arriba, dónde se cruzan y qué se resta.', items: families(familiesIn('areas')) },
  { id: 'volumenes', module: 'calculo-2', title: 'Volúmenes de revolución', why: 'Girar una región plana: discos cuando es sólido y arandelas cuando tiene hueco.', items: families(familiesIn('volumen')) },
  { id: 'aplicaciones-integral', module: 'calculo-2', title: 'Más aplicaciones', why: 'La integral mide también la longitud de una curva y el trabajo de una fuerza que cambia.', items: families([307, 308]) },
  { id: 'parcial', module: 'calculo-2', title: 'Ejercicios tipo parcial', why: 'Todo junto: una región, varios tramos, área y volumen.', items: families(familiesIn('parcial')) },
]

export const MODULE_NAME: Record<ModuleId, string> = { precalculo: 'Pre-cálculo', 'calculo-1': 'Cálculo I', 'calculo-2': 'Cálculo II' }

export const unitsOf = (module: ModuleId) => PATH.filter((u) => u.module === module)
export const unitOf = (item: PathItem) => PATH.find((u) => u.items.some((i) => sameItem(i, item)))

export const sameItem = (a: PathItem, b: PathItem) => a.kind === b.kind && a.id === b.id

export function itemTitle(item: PathItem): string {
  return item.kind === 'lesson' ? LESSONS.find((l) => l.id === item.id)!.title : familyInfo(item.id).title
}

export function itemHref(item: PathItem): string {
  return item.kind === 'lesson' ? lessonHref(item.id) : solvedHref(item.id)
}

/** Una lección cuenta como aprendida con 70 % de aciertos o más. */
export const LESSON_PASS = 0.7

/** Qué tanto se ha hecho de un ítem: nada, o el mejor estado alcanzado. */
export function itemState(item: PathItem, mastery: MasteryMap, alg: Record<string, AlgScore>): Mastery | null {
  if (item.kind === 'lesson') {
    const s = alg[item.id]
    return !s ? null : s.ok / s.total >= LESSON_PASS ? 'solo' : 'intentado'
  }
  const order: Mastery[] = ['visto', 'intentado', 'solo']
  let best = -1
  for (const level of LEVELS) best = Math.max(best, order.indexOf(mastery[exerciseCode(item.id, level)]))
  return best < 0 ? null : order[best]
}

/** Hecho: se intentó de verdad (no basta con haber mirado la solución). */
export const isDone = (state: Mastery | null) => state === 'intentado' || state === 'solo'

export function unitProgress(unit: PathUnit, mastery: MasteryMap, alg: Record<string, AlgScore>) {
  const done = unit.items.filter((i) => isDone(itemState(i, mastery, alg))).length
  const started = unit.items.some((i) => itemState(i, mastery, alg) !== null)
  return { done, total: unit.items.length, started, complete: done === unit.items.length }
}

/** El avance de un módulo entero: unidades terminadas e ítems hechos. */
export function moduleProgress(module: ModuleId, mastery: MasteryMap, alg: Record<string, AlgScore>) {
  const units = unitsOf(module).map((u) => unitProgress(u, mastery, alg))
  const done = units.reduce((n, u) => n + u.done, 0)
  const total = units.reduce((n, u) => n + u.total, 0)
  return {
    done,
    total,
    units: units.length,
    unitsDone: units.filter((u) => u.complete).length,
    started: units.some((u) => u.started),
    complete: done === total,
  }
}

/** Lo siguiente dentro de un módulo. */
export function nextInModule(module: ModuleId, mastery: MasteryMap, alg: Record<string, AlgScore>): { unit: PathUnit; item: PathItem; index: number } | null {
  for (const unit of unitsOf(module)) {
    const index = unit.items.findIndex((i) => !isDone(itemState(i, mastery, alg)))
    if (index >= 0) return { unit, item: unit.items[index], index }
  }
  return null
}

/** Lo siguiente por hacer: el primer ítem, en orden, que todavía no se ha intentado. */
export function nextItem(mastery: MasteryMap, alg: Record<string, AlgScore>): { unit: PathUnit; item: PathItem; index: number } | null {
  for (const unit of PATH) {
    const index = unit.items.findIndex((i) => !isDone(itemState(i, mastery, alg)))
    if (index >= 0) return { unit, item: unit.items[index], index }
  }
  return null
}

/** El ítem que sigue a otro dentro de la ruta, aunque cambie de unidad. */
export function followingItem(item: PathItem): PathItem | null {
  const flat = PATH.flatMap((u) => u.items)
  const at = flat.findIndex((i) => sameItem(i, item))
  return at >= 0 ? (flat[at + 1] ?? null) : null
}

export function precedingItem(item: PathItem): PathItem | null {
  const flat = PATH.flatMap((u) => u.items)
  const at = flat.findIndex((i) => sameItem(i, item))
  return at > 0 ? flat[at - 1] : null
}
