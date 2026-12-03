/* Pre-cálculo: todas las lecciones, en el orden en que se estudian, y el diagnóstico.
   Se llama "algebra" por historia: muchas partes de la app importan las lecciones desde aquí. */
import { ALGEBRA_LESSONS } from './precalc/base-algebra'
import { FOUNDATION_LESSONS } from './precalc/base-funciones'
import { LEGACY } from './precalc/legacy'
import { withExtras } from './precalc/extras'
import { ALGEBRA_MORE } from './precalc/m-algebra'
import { FUNCTION_LESSONS } from './precalc/m-funciones'
import { NEW_LESSONS } from './precalc/m-nuevas'
import { NUMBER_LESSONS } from './precalc/m-numeros'
import { TRIG_LESSONS } from './precalc/m-trig'
import { UNITS } from './precalc/types'
import type { AlgEx, Lesson, UnitId } from './precalc/types'
import { rng } from './util'

export type { AlgEx, Lesson, UnitId, Visual } from './precalc/types'
export { UNITS } from './precalc/types'

/** Orden de las lecciones dentro de cada módulo. Los ids no cambian nunca: hay progreso guardado con ellos. */
const ORDER: Record<UnitId, string[]> = {
  lenguaje: ['expresiones', 'jerarquia', 'distributiva', 'signos', 'traducir'],
  conjuntos: ['conjuntos', 'numeros-reales', 'valor-absoluto', 'intervalos', 'desigualdades'],
  operaciones: ['fracciones', 'fraccion-producto', 'porcentajes', 'potencias-basicas'],
  numeros: ['valor-posicional', 'primos', 'mcd-mcm', 'notacion-cientifica'],
  atajos: ['multiplicar-rapido', 'cuadrados-rapidos', 'divisibilidad', 'estimacion', 'comprobar'],
  ecuaciones: ['semejantes', 'despejar', 'ecuaciones-fracciones', 'literales', 'sistemas', 'ecuacion-cuadratica', 'desigualdades-abs'],
  factorizacion: ['productos-notables', 'factor-comun', 'factorizar', 'trinomio-general', 'cubos'],
  fracalg: ['simplificar-racionales', 'sumar-racionales', 'fracciones-complejas'],
  radicales: ['potencias', 'exponentes-fraccionarios', 'simplificar-raices', 'racionalizar'],
  plano: ['plano', 'distancia-punto-medio', 'pendiente', 'rectas', 'paralelas', 'cortes'],
  funciones: ['que-es-funcion', 'funciones', 'composicion', 'inversa', 'a-trozos'],
  graficas: ['cuadratica', 'otras', 'transformaciones', 'par-impar', 'crecimiento-extremos', 'leer-grafica'],
  polinomios: ['division-sintetica', 'ceros', 'comportamiento-extremos', 'asintotas'],
  explog: ['exponencial', 'logs', 'propiedades-log', 'cambio-base', 'ecuaciones-exp', 'aplicaciones-exp'],
  trigonometria: ['angulos-radianes', 'triangulo', 'trig', 'graficas-trig', 'trig-inversas', 'ley-senos-cosenos'],
  identidades: ['pitagoricas', 'suma-angulos', 'angulo-doble', 'producto-suma', 'ecuaciones-trig'],
  puente: ['limite-intuitivo', 'continuidad', 'pendiente-curva', 'area-curva', 'errores-fatales'],
}

const legacy: Lesson[] = [...ALGEBRA_LESSONS, ...FOUNDATION_LESSONS].map((l) => {
  const extra = LEGACY[l.id]
  if (!extra) throw new Error(`Falta completar la lección ${l.id}`)
  return { ...l, ...extra }
})
const BY_ID = new Map([...legacy, ...NUMBER_LESSONS, ...ALGEBRA_MORE, ...FUNCTION_LESSONS, ...TRIG_LESSONS, ...NEW_LESSONS].map((l) => [l.id, withExtras(l)]))

export const LESSONS: Lesson[] = UNITS.flatMap((u) =>
  ORDER[u.id].map((id) => {
    const l = BY_ID.get(id)
    if (!l) throw new Error(`Lección desconocida: ${id}`)
    if (l.unit !== u.id) throw new Error(`La lección ${id} está en ${l.unit}, no en ${u.id}`)
    return l
  }),
)

export const lessonsOf = (unit: UnitId) => LESSONS.filter((l) => l.unit === unit)
export const lessonById = (id: string) => LESSONS.find((l) => l.id === id)
export const unitTitle = (unit: UnitId) => UNITS.find((u) => u.id === unit)!.title

/** Las lecciones que el diagnóstico pregunta: una por módulo, la más representativa. */
export const DIAGNOSTIC_IDS: string[] = [
  'jerarquia', 'intervalos', 'fracciones', 'mcd-mcm', 'multiplicar-rapido', 'despejar', 'factorizar', 'simplificar-racionales',
  'potencias', 'rectas', 'funciones', 'transformaciones', 'asintotas', 'propiedades-log', 'trig', 'pitagoricas', 'limite-intuitivo',
]

export function diagnostic(seed: number): { lesson: Lesson; ex: AlgEx }[] {
  const r = rng(seed)
  return DIAGNOSTIC_IDS.map((id) => {
    const lesson = lessonById(id)!
    return { lesson, ex: lesson.gen(r) }
  })
}
