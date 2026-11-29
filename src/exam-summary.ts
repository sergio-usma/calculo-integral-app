/* De la corrección del examen a qué repasar: puntos por tema, de lo más flojo a lo más firme. */

export interface Topic {
  name: string
  families: number[]
  /** Lección de álgebra que más sirve para ese tema. */
  lesson: string
}

export const TOPICS: Topic[] = [
  { name: 'Integrales por sustitución', families: [1, 2, 3], lesson: 'potencias' },
  { name: 'Integración por partes', families: [4], lesson: 'logs' },
  { name: 'Sustitución trigonométrica', families: [5], lesson: 'trig' },
  { name: 'Fracciones parciales', families: [6], lesson: 'factorizar' },
  { name: 'Áreas entre curvas', families: [7, 8, 9], lesson: 'factorizar' },
  { name: 'Volúmenes de revolución', families: [10, 11], lesson: 'fracciones' },
]

export interface TopicScore extends Topic {
  total: number
  max: number
  /** El ejercicio de ese tema con peor resultado: por ahí conviene empezar. */
  weakest: number
}

export function byTopic(results: { family: number; total: number; max: number }[]): TopicScore[] {
  return TOPICS.flatMap((t) => {
    const mine = results.filter((r) => t.families.includes(r.family))
    if (!mine.length) return []
    const weakest = [...mine].sort((a, b) => a.total / a.max - b.total / b.max)[0].family
    return [{ ...t, weakest, total: mine.reduce((s, r) => s + r.total, 0), max: mine.reduce((s, r) => s + r.max, 0) }]
  }).sort((a, b) => a.total / a.max - b.total / b.max)
}
