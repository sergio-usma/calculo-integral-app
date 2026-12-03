/* Pre-cálculo: cada lección trae todas sus partes, el glosario está completo y el diagnóstico cubre todos los módulos. */
import katex from 'katex'
import { describe, expect, it } from 'vitest'
import { dueLessons } from './app-storage'
import { GLOSSARY, TERM_LESSON, searchGlossary } from './content/glossary'
import { LESSONS, UNITS, diagnostic, lessonsOf } from './engine/algebra'
import { rng } from './engine/util'

const compiles = (s: string) =>
  s.split('$').every((part, i) => {
    if (i % 2 === 0) return true
    try {
      katex.renderToString(part, { throwOnError: true, strict: 'ignore' })
      return true
    } catch {
      return false
    }
  })

describe('lecciones de Pre-cálculo', () => {
  it('todos los módulos tienen lecciones y los ids no se repiten', () => {
    for (const u of UNITS) expect(lessonsOf(u.id).length, u.id).toBeGreaterThan(0)
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length)
    expect(LESSONS.length).toBeGreaterThanOrEqual(70)
  })

  it('cada lección trae idea, reglas, ejemplo, errores, puente y resumen', () => {
    for (const l of LESSONS) {
      expect(l.idea.length, l.id).toBeGreaterThan(20)
      expect(l.bridge.length, l.id).toBeGreaterThan(20)
      expect(l.memory.length, l.id).toBeGreaterThan(5)
      expect(l.rules.length, l.id).toBeGreaterThan(0)
      expect(l.example.steps.length, l.id).toBeGreaterThan(1)
      expect(l.mistakes.length, l.id).toBeGreaterThan(0)
      expect(l.section, l.id).toBeTruthy()
    }
  })

  it('la práctica varía: al menos 3 enunciados distintos por lección', () => {
    for (const l of LESSONS) {
      const prompts = new Set(Array.from({ length: 30 }, (_, s) => l.gen(rng(s + 1)).prompt))
      expect(prompts.size, l.id).toBeGreaterThanOrEqual(3)
    }
  })
})

describe('glosario', () => {
  const ids = new Set(GLOSSARY.map((g) => g.id))

  it('no repite términos y todo su LaTeX compila', () => {
    expect(ids.size).toBe(GLOSSARY.length)
    for (const g of GLOSSARY) {
      expect(compiles(g.def), g.id).toBe(true)
      if (g.sym) expect(compiles(`$${g.sym}$`), g.id).toBe(true)
      if (g.ex) expect(compiles(`$${g.ex}$`), g.id).toBe(true)
    }
  })

  it('cada palabra que pide una lección existe, y cada término lleva a una lección real', () => {
    for (const l of LESSONS) for (const t of l.glossary ?? []) expect(ids.has(t), `${l.id}: ${t}`).toBe(true)
    for (const [t, id] of Object.entries(TERM_LESSON)) {
      expect(ids.has(t), t).toBe(true)
      expect(LESSONS.some((l) => l.id === id), `${t} → ${id}`).toBe(true)
    }
  })

  it('busca sin importar tildes ni mayúsculas', () => {
    expect(searchGlossary('PENDIENTE').length).toBeGreaterThan(0)
    expect(searchGlossary('funcion').length).toBeGreaterThan(0)
    expect(searchGlossary('zzzqqq')).toEqual([])
  })
})

describe('diagnóstico y repaso', () => {
  it('una pregunta por módulo, todas con respuesta correcta', () => {
    for (const seed of [1, 2, 3]) {
      const qs = diagnostic(seed)
      expect(new Set(qs.map((q) => q.lesson.unit))).toEqual(new Set(UNITS.map((u) => u.id)))
      for (const q of qs) expect(q.ex.check(q.ex.expected), q.lesson.id).toBe(true)
    }
  })

  it('solo las lecciones falladas y vencidas vuelven al repaso', () => {
    const now = 1_000_000
    const cards = { 'pc:fracciones': { box: 1, due: now - 1 }, 'pc:logs': { box: 2, due: now + 60_000 }, 'pc:trig': { box: 4, due: 0 }, 'otra-tarjeta': { box: 1, due: 0 } }
    expect(dueLessons(cards, now)).toEqual(['fracciones'])
  })
})
