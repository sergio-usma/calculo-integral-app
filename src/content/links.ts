/* Qué lecciones y ejercicios van con cada sección de la hoja de fórmulas. Un solo mapa para los dos sentidos. */
import { lessonHref, solvedHref } from '../courses'
import { LESSONS } from '../engine/algebra'

interface Link {
  to: string
  label: string
}

/** Lección de Pre-cálculo → sección de la hoja (cada lección dice la suya). */
export const LESSON_SECTION: Record<string, string> = Object.fromEntries(LESSONS.map((l) => [l.id, l.section]))

/** Ejercicios resueltos que usan cada sección. */
const EXERCISES: Record<string, [number, string][]> = {
  cat: [[201, 'Analiza una recta'], [202, 'Analiza una parábola'], [205, 'Función con raíz'], [206, 'Función racional']],
  conceptos: [[208, 'Producto cartesiano y función'], [207, 'Circunferencia']],
  geo: [[113, 'Optimización'], [115, 'Razones relacionadas']],
  lim: [[101, 'Límites'], [104, 'Continuidad']],
  der: [[108, 'Regla de la potencia'], [109, 'Producto y cociente'], [110, 'Regla de la cadena']],
  app1: [[107, 'Rectas'], [112, 'Extremos'], [113, 'Optimización']],
  int: [[1, 'Sustitución']],
  tec: [[4, 'Por partes'], [6, 'Fracciones parciales']],
  area: [[7, 'Áreas']],
  vol: [[10, 'Volúmenes']],
}

/** Enlaces de una sección: sus lecciones (con el nombre que se le pase) y sus ejercicios. */
export function sectionLinks(section: string, lessonTitle: (id: string) => string): Link[] {
  return [
    ...Object.entries(LESSON_SECTION).filter(([, s]) => s === section).map(([id]) => ({ to: lessonHref(id), label: `Lección: ${lessonTitle(id)}` })),
    ...(EXERCISES[section] ?? []).map(([family, label]) => ({ to: solvedHref(family), label: `Ejercicio: ${label}` })),
  ]
}
