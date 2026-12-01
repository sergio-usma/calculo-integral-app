import { describe, expect, it } from 'vitest'
import { addSeen, addWork, exerciseCode, parseLast, parseMastery, parseSeen, parseWork, raiseMastery, resumeHref } from './progress'

describe('código de ejercicio', () => {
  it('es corto y estable', () => {
    expect(exerciseCode(1, 'T')).toBe('E1')
    expect(exerciseCode(7, 'G1')).toBe('E7a-G1')
    expect(exerciseCode(10, 'T')).toBe('V-I')
    expect(exerciseCode(13, 'H2')).toBe('P-II-H2')
  })
})

describe('lo último estudiado', () => {
  const ok = { kind: 'problem', family: 1, level: 'T', seed: 1, line: 4, total: 13 }

  it('lee un registro válido', () => {
    expect(parseLast(JSON.stringify(ok))).toEqual(ok)
  })

  it('datos ausentes o dañados equivalen a primera visita', () => {
    for (const raw of [null, '', '{', 'null', '[]', '"x"', JSON.stringify({ kind: 'otro' })]) expect(parseLast(raw)).toBeNull()
    expect(parseLast(JSON.stringify({ ...ok, family: 99 }))).toBeNull()
    expect(parseLast(JSON.stringify({ ...ok, level: 'Z' }))).toBeNull()
    expect(parseLast(JSON.stringify({ ...ok, line: 'cuatro' }))).toBeNull()
    expect(parseLast(JSON.stringify({ kind: 'algebra', id: 'no-existe' }))).toBeNull()
  })

  it('lleva de vuelta al mismo punto', () => {
    expect(resumeHref({ kind: 'problem', family: 1, level: 'T', seed: 1, line: 4, total: 13 })).toBe('/calculo-2/resueltos/1?line=4')
    expect(resumeHref({ kind: 'problem', family: 2, level: 'G1', seed: 77, line: 3, total: 9 })).toBe('/calculo-2/practica/2/G1?seed=77&line=3')
    expect(resumeHref({ kind: 'quiz', family: 6, level: 'G1', seed: 5 })).toBe('/calculo-2/practica/6/G1?seed=5&modo=pasos')
    expect(resumeHref({ kind: 'algebra', id: 'signos' })).toBe('/fundamentos/leccion/signos')
  })
})

describe('variantes vistas', () => {
  it('se recuerdan por variante, sin repetir y con tope', () => {
    expect(addSeen(['1-G1-5'], '1-G1-5')).toEqual(['1-G1-5'])
    expect(addSeen(['1-G1-5'], '1-G1-9')).toEqual(['1-G1-5', '1-G1-9'])
    const many = Array.from({ length: 500 }, (_, i) => String(i))
    expect(addSeen(many, 'x')).toHaveLength(500)
    expect(addSeen(many, 'x').at(-1)).toBe('x')
  })

  it('ignora datos dañados', () => {
    expect(parseSeen('{')).toEqual([])
    expect(parseSeen(JSON.stringify(['1-T-1', 3]))).toEqual(['1-T-1'])
  })
})

describe('paso a paso a medias', () => {
  const w = { mode: 'steps' as const, q: 2, first: 1, hints: 1 }
  it('se recuerda por variante y con tope', () => {
    expect(addWork({}, '1-G1-5', w)).toEqual({ '1-G1-5': w })
    let all = {}
    for (let i = 0; i < 60; i++) all = addWork(all, String(i), w)
    expect(Object.keys(all)).toHaveLength(50)
    expect(Object.keys(all)).toContain('59')
  })
  it('conserva pistas y fallo de la pregunta', () => {
    const full = { ...w, shown: 2, failed: true }
    expect(parseWork(JSON.stringify({ a: full }))).toEqual({ a: full })
  })
  it('ignora datos dañados', () => {
    expect(parseWork('{')).toEqual({})
    expect(parseWork(JSON.stringify({ a: w, b: { mode: 'x' }, c: 3 }))).toEqual({ a: w })
  })
})

describe('dominio', () => {
  it('solo sube: visto, intentado, resuelto sin mirar', () => {
    let m = raiseMastery({}, 'E1', 'visto')
    m = raiseMastery(m, 'E1', 'solo')
    m = raiseMastery(m, 'E1', 'intentado')
    expect(m).toEqual({ E1: 'solo' })
  })

  it('ignora datos dañados', () => {
    expect(parseMastery('{')).toEqual({})
    expect(parseMastery(JSON.stringify({ E1: 'visto', E2: 'mucho' }))).toEqual({ E1: 'visto' })
  })
})
