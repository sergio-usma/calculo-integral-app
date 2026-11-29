import katex from 'katex'
import { describe, expect, it } from 'vitest'
import { LEVELS, PARCIAL_FAMILIES_IDS, generate } from './engine'
import { pythonFor } from './engine/python'
import { buildQuiz } from './engine/quiz'
import { fn, simpson } from './engine/util'

const SEEDS = Array.from({ length: 60 }, (_, i) => i + 1)

describe('parcial final: el ejercicio original', () => {
  it('I: semicircunferencias de radios 4 y 2 → 224π/3', () => {
    const p = generate(12, 'T')
    expect(p.answer).toContain('\\frac{224\\pi}{3}')
    expect(Math.abs(p.area!.value - (224 * Math.PI) / 3)).toBeLessThan(1e-9)
  })
  it('II: x² y 4 − x² → A = 16√2/3, V = 64√2π/3', () => {
    const p = generate(13, 'T')
    expect(p.answer).toContain('\\frac{16\\sqrt{2}}{3}')
    expect(p.answer).toContain('\\frac{64\\pi\\sqrt{2}}{3}')
    expect(Math.abs(p.area!.areaValue! - (16 * Math.SQRT2) / 3)).toBeLessThan(1e-9)
    expect(Math.abs(p.area!.value - (64 * Math.SQRT2 * Math.PI) / 3)).toBeLessThan(1e-9)
  })
})

describe('parcial final: variantes', () => {
  for (const fam of PARCIAL_FAMILIES_IDS)
    for (const lv of LEVELS)
      it(`familia ${fam} ${lv}: valores numéricos, LaTeX, Python, Casio y quiz`, () => {
        for (const seed of SEEDS) {
          const p = generate(fam, lv, seed)
          const a = p.area!
          let v = 0
          let area = 0
          for (const q of a.regions) {
            const R = fn(q.top)
            const r = fn(q.bottom)
            const m = (q.a + q.b) / 2
            expect(R(m) - r(m), p.id).toBeGreaterThan(0)
            expect(r(m), p.id).toBeGreaterThanOrEqual(0)
            v += Math.PI * simpson((x) => R(x) ** 2 - r(x) ** 2, q.a, q.b, 400)
            if (a.areaValue !== undefined) area += simpson((x) => R(x) - r(x), q.a, q.b, 400)
          }
          expect(Math.abs(v - a.value), `${p.id} ${v} vs ${a.value}`).toBeLessThan(1e-5 * a.value)
          if (a.areaValue !== undefined) expect(Math.abs(area - a.areaValue), p.id).toBeLessThan(1e-6)
          for (const tex of [p.statement, p.answer, ...p.verification, ...p.steps.flatMap((s) => s.lines)]) {
            expect(tex, p.id).not.toMatch(/undefined|NaN|\+-|--|\+\+/)
            expect(() => katex.renderToString(tex, { throwOnError: true, strict: false }), `${p.id}: ${tex}`).not.toThrow()
          }
          expect(pythonFor(p).blocks.length).toBeGreaterThanOrEqual(4)
          for (const q of buildQuiz(p)) if (q.kind !== 'choice') expect(q.check(q.expected), `${p.id} ${q.id}: ${q.expected}`).toBe(true)
          expect(p.casio.length).toBeGreaterThan(2)
        }
      }, 60000)
})
