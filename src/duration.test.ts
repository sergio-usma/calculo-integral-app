import { describe, expect, it } from 'vitest'
import { FAMILY_MINUTES, formatMinutes, itemMinutes, lessonMinutes, moduleMinutes, totalMinutes } from './duration'
import { LESSONS } from './engine/algebra'

describe('duración estimada', () => {
  it('cada lección queda entre 10 y 20 minutos, en múltiplos de 5', () => {
    for (const l of LESSONS) {
      const m = lessonMinutes(l)
      expect(m).toBeGreaterThanOrEqual(10)
      expect(m).toBeLessThanOrEqual(20)
      expect(m % 5).toBe(0)
    }
  })

  it('un ejercicio resuelto cuenta un bloque', () => {
    expect(itemMinutes({ kind: 'family', id: 1 })).toBe(FAMILY_MINUTES)
  })

  it('los módulos suman el total', () => {
    expect(moduleMinutes('precalculo') + moduleMinutes('calculo-1') + moduleMinutes('calculo-2')).toBe(totalMinutes())
  })

  it('se escribe siempre como estimación', () => {
    expect(formatMinutes(15)).toBe('≈15 min')
    expect(formatMinutes(120)).toBe('≈2 h')
    expect(formatMinutes(205)).toBe('≈3 h 30 min')
  })
})
