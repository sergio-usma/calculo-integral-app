// Cálculo I: cada resultado se comprueba con un camino numérico independiente del generador.
import katex from 'katex'
import { describe, expect, it } from 'vitest'
import { DIFF_FAMILIES_IDS, LEVELS, generate } from './engine'
import { finalQuestions } from './engine/practice'
import { pythonFor } from './engine/python'
import { byTopic1, exam1Problems } from './exam1'
import { LESSON_SECTION, sectionLinks } from './content/links'
import { CHEATSHEET } from './content/cheatsheet'
import { LESSONS } from './engine/algebra'
import { parseExam1 } from './exam1-store'
import { buildQuiz, numberOf } from './engine/quiz'
import type { Problem } from './engine/types'
import { fn, simpson } from './engine/util'
import { riemannPoints } from './engine/diff/integration2'

const SEEDS = Array.from({ length: 30 }, (_, i) => i + 1)

const slope = (f: (x: number) => number, x: number, h = 1e-5) => (f(x + h) - f(x - h)) / (2 * h)
const close = (a: number, b: number, tol: number, what: string) => expect(Math.abs(a - b), `${what}: ${a} ≠ ${b}`).toBeLessThan(tol * Math.max(1, Math.abs(b)))

function checkMath(p: Problem) {
  const d = p.diff!
  const id = `${p.id} ${p.statement}`
  const asked = (ask: string) => numberOf(buildQuiz(p).find((q) => q.id === ask)!.expected)!
  switch (d.kind) {
    case 'function': {
      const f = fn(d.f)
      for (const z of d.zeros) close(f(z), 0, 1e-6, `${id} corte ${z}`)
      if (d.y0 !== null) close(f(0), d.y0, 1e-9, `${id} f(0)`)
      else expect(Number.isFinite(f(0)), id).toBe(false)
      if (d.vertex) {
        close(f(d.vertex[0]), d.vertex[1], 1e-9, `${id} vértice`)
        close(slope(f, d.vertex[0]), 0, 1e-4, `${id} pendiente en el vértice`)
      }
      if (d.vertical !== undefined) expect(Math.abs(f(d.vertical + 1e-7)), id).toBeGreaterThan(1e4)
      if (d.horizontal !== undefined) close(f(1e7), d.horizontal, 1e-4, `${id} asíntota`)
      for (const [x, y] of d.points ?? []) close(f(x), y, 1e-6, `${id} punto ${x}`)
      const ids = new Set(buildQuiz(p).map((q) => q.id))
      if (ids.has('vx')) expect([asked('vx'), asked('vy')], id).toEqual(d.vertex)
      if (ids.has('zeros')) expect(buildQuiz(p).find((q) => q.id === 'zeros')!.check(d.zeros.join(';')), id).toBe(true)
      if (ids.has('f')) expect(buildQuiz(p).find((q) => q.id === 'f')!.check(d.f), id).toBe(true)
      if (ids.has('xv')) close(asked('xv'), d.vertex![0], 1e-4, id)
      if (ids.has('cero')) close(asked('cero'), d.zeros[0], 1e-4, id)
      break
    }
    case 'circle': {
      for (const t of [0, 1, 2.5, 4]) close((d.r * Math.cos(t)) ** 2 + (d.r * Math.sin(t)) ** 2, d.r ** 2, 1e-9, id)
      expect([asked('h'), asked('k'), asked('r')], id).toEqual([d.h, d.k, d.r])
      const top = fn(p.plot!.curves[0].expr)
      close(top(d.h), d.k + d.r, 1e-6, `${id} cima`)
      break
    }
    case 'sets': {
      expect(new Set(d.A.flatMap((a) => d.B.map((b) => `${a},${b}`))).size, id).toBe(d.count)
      expect(d.A.some((a) => d.B.includes(a)), `${id}: A y B no comparten`).toBe(false)
      expect(asked('n'), id).toBe(d.count)
      break
    }
    case 'limit': {
      const f = fn(d.f)
      if (d.at === 'inf') close(f(d.lhopital ? 60 : 1e5), d.value, 1e-3, id)
      else {
        close(f(d.at + 1e-5), d.value, 1e-3, `${id} (derecha)`)
        const left = f(d.at - 1e-5)
        if (Number.isFinite(left)) close(left, d.value, 1e-3, `${id} (izquierda)`)
      }
      break
    }
    case 'continuity': {
      const left = fn(d.left.replace(/\bk\b/g, `(${d.k})`))
      close(left(d.at - 1e-6), fn(d.right)(d.at + 1e-6), 1e-3, id)
      break
    }
    case 'deriv': {
      const f = fn(d.f)
      const df = fn(d.df)
      for (const t of [d.x0, d.x0 + 0.23, d.x0 + 0.71]) close(df(t), slope(f, t), 1e-3, `${id} en ${t}`)
      break
    }
    case 'tangent': {
      const f = fn(d.f)
      const m = slope(f, d.x0)
      const [mq, tan, nor, par] = buildQuiz(p)
      expect(mq.check(`${Math.round(m)}`), `${id} pendiente`).toBe(true)
      const t = fn(tan.expected)
      const n = fn(nor.expected)
      close(t(d.x0), f(d.x0), 1e-6, `${id} tangente pasa por P`)
      close(n(d.x0), f(d.x0), 1e-6, `${id} normal pasa por P`)
      close(slope(t, 0), m, 1e-3, `${id} pendiente tangente`)
      close(slope(t, 0) * slope(n, 0), -1, 1e-3, `${id} perpendiculares`)
      if (d.through) {
        const q = fn(par.expected)
        close(q(d.through[0]), d.through[1], 1e-6, `${id} paralela pasa por Q`)
        close(slope(q, 0), m, 1e-3, `${id} paralela`)
      }
      break
    }
    case 'extrema': {
      const f = fn(d.f)
      close(slope(f, d.max), 0, 1e-3, `${id} f'(máx)`)
      close(slope(f, d.min), 0, 1e-3, `${id} f'(mín)`)
      expect(f(d.max), id).toBeGreaterThan(Math.max(f(d.max - 0.2), f(d.max + 0.2)))
      expect(f(d.min), id).toBeLessThan(Math.min(f(d.min - 0.2), f(d.min + 0.2)))
      close(d.inflection, (d.max + d.min) / 2, 1e-9, `${id} inflexión`)
      break
    }
    case 'optim': {
      const f = fn(d.f)
      const best = f(d.at)
      for (let i = 0; i <= 400; i++) expect(f(d.a + ((d.b - d.a) * i) / 400), id).toBeLessThanOrEqual(best + 1e-6 * Math.abs(best))
      const asked = buildQuiz(p).find((q) => q.id === 'best')!
      expect(asked.check(`${best}`), `${id} valor máximo`).toBe(true)
      break
    }
    case 'implicit': {
      const F = (x: number, y: number) => fnXY(d.F, x, y)
      close(F(d.x0, d.y0), 0, 1e-9, `${id} punto`)
      const h = 1e-5
      const m = -(F(d.x0 + h, d.y0) - F(d.x0 - h, d.y0)) / (F(d.x0, d.y0 + h) - F(d.x0, d.y0 - h))
      close(d.slope, m, 1e-4, `${id} pendiente`)
      break
    }
    case 'antiderivative': {
      const f = fn(d.f)
      const F = fn(d.F)
      for (const t of [0.4, 1.3, 2.2]) close(slope(F, t), f(t), 1e-4, `${id} F' en ${t}`)
      expect(buildQuiz(p).find((q) => q.id === 'F')!.check(d.F), id).toBe(true)
      break
    }
    case 'definite': {
      const f = fn(d.f)
      const F = fn(d.F)
      close(F(d.b) - F(d.a), d.value, 1e-9, `${id} F(b)-F(a)`)
      close(simpson(f, d.a, d.b), d.value, 1e-6, `${id} Simpson`)
      const mid = (d.a + d.b) / 2
      close(slope(F, mid), f(mid), 1e-4, `${id} F'`)
      const last = buildQuiz(p).filter((q) => q.final).at(-1)!
      expect(last.check(last.expected), id).toBe(true)
      expect(near(numberOf(last.expected)!, d.value), `${id} respuesta pedida`).toBe(true)
      break
    }
    case 'riemann': {
      const f = fn(d.f)
      const dx = (d.b - d.a) / d.n
      close(riemannPoints(d.a, d.b, d.n, d.rule).reduce((s, x) => s + f(x), 0) * dx, d.sum, 1e-9, `${id} suma`)
      close(simpson(f, d.a, d.b), d.exact, 1e-6, `${id} integral`)
      expect(near(asked('S'), d.sum), `${id} S`).toBe(true)
      expect(near(asked('I'), d.exact), `${id} I`).toBe(true)
      expect(near(asked('dx'), dx), `${id} dx`).toBe(true)
      break
    }
    case 'ftc': {
      const h = fn(d.h)
      const g = fn(d.g)
      const integral = (x: number) => (d.lower ? -1 : 1) * simpson(h, d.c, g(x))
      close(slope(integral, d.x0, 1e-4), d.value, 1e-4, `${id} F'(x0)`)
      for (const t of [0.4, 0.9, 1.6]) close(slope(integral, t, 1e-4), buildQuizValue(p, 'd', t), 1e-3, `${id} F'(${t})`)
      break
    }
    case 'improper': {
      const f = fn(d.f)
      const F = fn(d.F)
      for (const t of [d.a + 0.4, d.a + 1.3, d.a + 2.2]) close(slope(F, t), f(t), 1e-4, `${id} F'`)
      const grows = F(1e9) - F(d.a)
      if (d.value !== null) close(F(1e6) - F(d.a), d.value, 1e-4, `${id} límite`)
      else expect(grows, `${id} diverge`).toBeGreaterThan(15)
      const conv = buildQuiz(p).find((q) => q.id === 'conv')!
      expect(conv.check('', conv.correct), id).toBe(true)
      expect(conv.choices![conv.correct!], id).toBe(d.value === null ? 'Diverge' : 'Converge')
      break
    }
    case 'arc': {
      const f = fn(d.f)
      const df = fn(d.df)
      for (const t of [d.a + 0.37, d.a + 0.81]) close(slope(f, t), df(t), 1e-4, `${id} f'`)
      close(simpson((x) => Math.sqrt(1 + df(x) ** 2), d.a, d.b), d.value, 1e-6, `${id} longitud`)
      break
    }
    case 'rates':
      close(d.rate, slope(fn(d.f), d.t0, d.t0 * 1e-5), 1e-3, `${id} rapidez`)
      expect(buildQuiz(p).find((q) => q.id === 'rate')!.check(`${d.rate}`), id).toBe(true)
      break
  }
}

const near = (a: number, b: number) => Math.abs(a - b) < 1e-3 * Math.max(1, Math.abs(b))

/** Lo que responde la pregunta de expresión `id` en el punto `x`. */
function buildQuizValue(p: Problem, id: string, x: number) {
  return fn(buildQuiz(p).find((q) => q.id === id)!.expected)(x)
}

function fnXY(expr: string, x: number, y: number) {
  return fn(expr.replace(/\by\b/g, `(${y})`))(x)
}

describe('Cálculo I', () => {
  for (const family of DIFF_FAMILIES_IDS)
    it(`familia ${family}: matemática, preguntas, LaTeX y Python`, () => {
      for (const level of LEVELS)
        for (const seed of SEEDS) {
          const p = generate(family, level, seed)
          const where = `${p.id} ${p.statement}`
          expect(JSON.stringify(p), where).not.toMatch(/NaN|undefined|Infinity|\+-|--[0-9x]/)
          checkMath(p)
          expect(finalQuestions(p).length, where).toBeGreaterThan(0)
          for (const q of buildQuiz(p)) {
            if (q.kind === 'choice') {
              expect(q.check('', q.correct), where).toBe(true)
              expect(q.check('', (q.correct! + 1) % q.choices!.length), where).toBe(false)
              continue
            }
            expect(q.check(q.expected), `${where} ${q.id}: ${q.expected}`).toBe(true)
            expect(q.check('98765.4321'), `${where} ${q.id} acepta basura`).toBe(false)
            if (q.kind !== 'expr') for (const part of q.expected.split(';')) expect(numberOf(part), `${where} ${q.id}`).not.toBeNull()
          }
          if (seed <= 3) {
            const tex = [p.statement, p.answer, ...p.verification, ...p.steps.flatMap((s) => s.lines)]
            for (const t of tex) expect(() => katex.renderToString(t, { throwOnError: true, strict: 'ignore' }), `${where}: ${t}`).not.toThrow()
            const script = pythonFor(p)
            expect(script.full, where).toMatch(/assert /)
            expect(script.starts.length).toBe(script.blocks.length)
            expect(p.casio.length, where).toBeGreaterThanOrEqual(2)
          }
        }
    }, 120_000)

  it('la respuesta admite escribir «y =» delante', () => {
    const p = generate(107, 'T')
    const tan = buildQuiz(p)[1]
    expect(tan.check('y=4*x-2')).toBe(true)
    expect(tan.check('4*x-2')).toBe(true)
    expect(tan.check('y=4*x+2')).toBe(false)
  })

  it('los ejemplos base de derivada y recta dan lo conocido', () => {
    expect(generate(105, 'T').answer).toBe("f'(x)=-2x,\\quad f'(1)=-2")
    expect(generate(101, 'T').answer).toBe('4')
    expect(generate(112, 'T').asks![0].answer).toBe('-1; 3')
  })
})

describe('examen de Cálculo I', () => {
  it('siempre arma diez ejercicios con preguntas', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const items = exam1Problems(seed)
      expect(items.length).toBe(10)
      for (const [family, level, s] of items) expect(finalQuestions(generate(family, level, s)).length).toBeGreaterThan(0)
    }
  })

  it('un examen guardado dañado o viejo no se retoma', () => {
    const good = { seed: 3, deadline: 1000, cur: 0, submitted: false, answers: { '0:lim': '4' } }
    expect(parseExam1(JSON.stringify(good), 2000)).toEqual(good)
    for (const bad of ['', '{', JSON.stringify({ ...good, cur: 99 }), JSON.stringify({ ...good, answers: { a: 1 } })]) expect(parseExam1(bad, 2000), bad).toBeNull()
    expect(parseExam1(JSON.stringify(good), 1000 + 2 * 86_400_000)).toBeNull()
  })
})

describe('qué repasar y enlaces', () => {
  it('el examen ordena los temas de lo más flojo a lo más firme', () => {
    const topics = byTopic1([{ family: 101, ok: 1, max: 1 }, { family: 108, ok: 0, max: 2 }, { family: 109, ok: 1, max: 2 }])
    expect(topics.map((t) => [t.name, t.ok, t.max, t.weakest])).toEqual([['Reglas de derivación', 1, 4, 108], ['Límites y continuidad', 1, 1, 101]])
  })

  it('cada lección lleva a una sección que existe y vuelve a ella', () => {
    const sections = new Set(CHEATSHEET.map((s) => s.id))
    for (const l of LESSONS) {
      expect(sections.has(LESSON_SECTION[l.id]), l.id).toBe(true)
      expect(sectionLinks(LESSON_SECTION[l.id], (id) => id).map((x) => x.to), l.id).toContain(`/fundamentos/leccion/${l.id}`)
    }
  })

  it('derivada por definición y rectas traen su lista de verificación', () => {
    for (const family of [105, 106, 107]) {
      const { review } = generate(family, 'G1', 3)
      expect(review!.steps.length, `${family}`).toBeGreaterThanOrEqual(4)
      expect(review!.risks.length, `${family}`).toBeGreaterThanOrEqual(3)
      for (const t of [...review!.steps, ...review!.risks]) for (const m of t.matchAll(/\$([^$]+)\$/g)) expect(() => katex.renderToString(m[1], { throwOnError: true, strict: 'ignore' }), t).not.toThrow()
    }
  })
})
