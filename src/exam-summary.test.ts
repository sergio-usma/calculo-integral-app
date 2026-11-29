import { describe, expect, it } from 'vitest'
import { byTopic, TOPICS } from './exam-summary'
import { LESSONS } from './engine/algebra'

describe('qué repasar tras el examen', () => {
  const results = [
    { family: 1, total: 4, max: 4 },
    { family: 2, total: 1, max: 4 },
    { family: 4, total: 0, max: 4 },
    { family: 10, total: 5, max: 5 },
  ]
  it('agrupa por tema y pone primero lo más flojo', () => {
    const topics = byTopic(results)
    expect(topics.map((t) => t.name)).toEqual(['Integración por partes', 'Integrales por sustitución', 'Volúmenes de revolución'])
    expect(topics[1]).toMatchObject({ total: 5, max: 8, weakest: 2 })
  })
  it('cada tema del examen tiene una lección que existe', () => {
    for (const t of TOPICS) expect(LESSONS.map((l) => l.id)).toContain(t.lesson)
    expect(TOPICS.flatMap((t) => t.families)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])
  })
})
