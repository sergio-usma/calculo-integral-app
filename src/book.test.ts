import { describe, expect, it } from 'vitest'
import { CHAPTERS, SOURCES, bookPlace, lessonFor } from './content/book'
import { FAMILY_LIST } from './courses'
import { generate } from './engine'
import { guideDoc, problemDoc } from './print/builders'
import { DEFAULT_OPTIONS, mathIn, texOk } from './print/schema'
import type { Block } from './print/schema'

const words = (s: string) => s.replace(/\$[^$]*\$/g, 'f').split(/\s+/).filter(Boolean).length

describe('el libro: una lección por tema', () => {
  it('cada familia de ejercicios tiene su lección y su lugar en un capítulo de su módulo', () => {
    for (const f of FAMILY_LIST) {
      expect(lessonFor(f.id), `${f.code}`).toBeDefined()
      expect(CHAPTERS[f.module].some((c) => c.families.includes(f.id)), `${f.code} en ${f.module}`).toBe(true)
    }
    const listed = Object.values(CHAPTERS).flatMap((cs) => cs.flatMap((c) => c.families))
    expect(new Set(listed).size).toBe(listed.length)
    expect(bookPlace(4)).toEqual({ book: 'Cálculo II', chapter: 2, chapterTitle: 'Técnicas de integración', lesson: '2.4' })
  })

  it.each(FAMILY_LIST.map((f) => [f.code, f.id] as const))('%s: breve, con fórmulas que compilan y fuentes que existen', (code, id) => {
    const l = lessonFor(id)!
    expect(l.goals.length, code).toBeGreaterThanOrEqual(2)
    expect(l.goals.length, code).toBeLessThanOrEqual(3)
    expect(words(l.idea.join(' ')), `${code}: idea`).toBeLessThanOrEqual(70)
    expect(l.route.length, code).toBeGreaterThanOrEqual(3)
    expect(l.route.length, code).toBeLessThanOrEqual(5)
    expect(l.boxes.length, code).toBeGreaterThanOrEqual(2)
    expect(l.boxes.length, code).toBeLessThanOrEqual(6)
    for (const b of l.boxes) expect(words(b.md), `${code}: ${b.md}`).toBeLessThanOrEqual(40)
    for (const k of l.keys) expect(texOk(k.tex), `${code}: ${k.tex}`).toBe(true)
    const md = [...l.goals, ...l.idea, ...l.route, ...l.keys.map((k) => k.say), ...l.boxes.map((b) => b.md)]
    for (const tex of md.flatMap(mathIn)) expect(texOk(tex), `${code}: ${tex}`).toBe(true)
    expect(l.sources.length, code).toBeGreaterThan(0)
    for (const s of l.sources) expect(SOURCES[s], `${code}: ${s}`).toBeDefined()
  })
})

const openers = (blocks: Block[]) => blocks.filter((b) => b.t === 'opener')

describe('la teoría del tema en el PDF', () => {
  it('va antes del enunciado y se quita con la casilla', () => {
    const p = generate(4, 'T')
    const on = problemDoc(p, DEFAULT_OPTIONS, 'x')
    expect(DEFAULT_OPTIONS.theory).toBe(true)
    expect(on.blocks[0].t).toBe('opener')
    const enunciado = on.blocks.findIndex((b) => b.t === 'section')
    expect(enunciado).toBeGreaterThan(0)
    expect(openers(problemDoc(p, { ...DEFAULT_OPTIONS, theory: false }, 'x').blocks)).toHaveLength(0)
  })

  it('en una guía, una lección por tema distinto, antes de su primer ejercicio', () => {
    const problems = [generate(1, 'G1', 2), generate(1, 'G2', 3), generate(107, 'H2', 5)]
    const doc = guideDoc(problems, DEFAULT_OPTIONS, 'Taller', [])
    expect(openers(doc.blocks)).toHaveLength(2)
    expect(doc.blocks.map((b) => b.t).slice(1, 3)).toEqual(['opener', 'prose'])
  })

  it('cada documento lleva el color de su módulo', () => {
    expect(problemDoc(generate(201, 'T'), DEFAULT_OPTIONS, 'x').module).toBe('precalculo')
    expect(problemDoc(generate(105, 'T'), DEFAULT_OPTIONS, 'x').module).toBe('calculo-1')
    expect(problemDoc(generate(4, 'T'), DEFAULT_OPTIONS, 'x').module).toBe('calculo-2')
  })
})
