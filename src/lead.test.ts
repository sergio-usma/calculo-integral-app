// El lado izquierdo («f(x)=», «y=», «F(x)=») se escribe por defecto, nunca es obligatorio; y ningún teclado deja huecos.
import { describe, expect, it } from 'vitest'
import { COLUMNS, cells, graphKeys, mathKeys, sideFunctions } from './components/Keypad'
import { DIFF_FAMILIES_IDS, FAMILIES, LEVELS, generate } from './engine'
import { answerExpr, latexToExpr, leadOf, stripLead } from './engine/latex'
import { buildQuiz } from './engine/quiz'
import { compileLatex } from './graph/expressions'
import { compileRow } from './graph/plane'

describe('lado izquierdo', () => {
  it('reconoce lo que escribe MathLive', () => {
    const cases: [string, string][] = [
      ['y=2x', '2x'],
      ['z=\\sin x\\cos y', '\\sin x\\cos y'],
      ['f(x)=x^{2}', 'x^{2}'],
      ['f\\left(x\\right)=x^{2}', 'x^{2}'],
      ['g\\left(y\\right)=y^2', 'y^2'],
      ["f'(x)=2x", '2x'],
      ['f^{\\prime}\\left(x\\right)=2x', '2x'],
      ['F(x)=\\frac{x^{3}}{3}', '\\frac{x^{3}}{3}'],
      ['x(u,v)=\\cos u', '\\cos u'],
      ['x\\left(u,v\\right)=\\cos u', '\\cos u'],
      ['\\frac{du}{dx}=2x', '2x'],
      ['u=x^{2}+1', 'x^{2}+1'],
      ['x^{2}+1', 'x^{2}+1'],
      ['2=x', '2=x'],
    ]
    for (const [latex, rest] of cases) expect(stripLead(latex), latex).toBe(rest)
    expect(leadOf('x^{2}')).toBeNull()
    expect(leadOf('F\\left(x\\right)=x')).toBe('F\\left(x\\right)=')
  })

  it('cada pregunta que pide una función tiene lado izquierdo y la respuesta se acepta con él o sin él', () => {
    let seen = 0
    for (const family of [...DIFF_FAMILIES_IDS, ...FAMILIES])
      for (const level of LEVELS) {
        let p
        try {
          p = generate(family, level, 1)
        } catch {
          continue
        }
        for (const q of buildQuiz(p)) {
          if (!q.lead) continue
          seen++
          expect(q.kind, `${p.id} ${q.id}`).toBe('expr')
          expect(stripLead(`${q.lead}x^{2}`), `${p.id} ${q.lead}`).toBe('x^{2}')
        }
      }
    expect(seen).toBeGreaterThan(20)
  })

  it('corrige igual con «F(x)=» delante', () => {
    const p = generate(107, 'T')
    const tan = buildQuiz(p).find((q) => q.id === 'tan')!
    expect(tan.lead).toBe('y=')
    expect(tan.check(answerExpr('y=4x-2'))).toBe(true)
    expect(tan.check(answerExpr('4x-2'))).toBe(true)
    expect(tan.check(answerExpr('y=4x+2'))).toBe(false)
    expect(latexToExpr(stripLead("f'(x)=3x^{2}"))).toBe('3*x^(2)')
  })

  it('en el plano, «g(y)=» es x en función de y', () => {
    expect(compileRow(1, 'g\\left(y\\right)=y^{2}', '#000').kind).toBe('inv')
    expect(compileRow(1, 'g(y)=y^{2}', '#000').kind).toBe('inv')
    expect(compileRow(1, 'f\\left(x\\right)=x^{2}', '#000').kind).toBe('fun')
    expect(compileRow(1, 'f\\left(x\\right)=x^{2}', '#000').result.ok).toBe(true)
    expect(compileLatex('x\\left(u,v\\right)=\\cos u\\sin v', ['u', 'v']).ok).toBe(true)
  })
})

describe('teclados sin huecos', () => {
  const graph: [string, string[], string[]][] = [
    ['plano', ['x', 'y'], ['f(x)=', 'f(y)=']],
    ['sólido', ['x'], ['f(x)=']],
    ['sólido en y', ['y'], ['g(y)=']],
    ['superficie', ['x', 'y'], ['z=']],
    ['curva paramétrica', ['t'], ['x(t)=']],
    ['superficie paramétrica', ['u', 'v'], ['x(u,v)=']],
  ]
  it.each(graph)('Graficar: %s', (_, vars, leads) => {
    const keys = graphKeys(vars, leads)
    expect(cells(keys) % COLUMNS).toBe(0)
    expect(new Set(keys.map((k) => k.name)).size).toBe(keys.length)
    expect(sideFunctions(cells(keys) / COLUMNS).length).toBe(2 * (cells(keys) / COLUMNS))
  })

  it('respuestas: número, varios valores, expresión y función', () => {
    for (const keys of [mathKeys(null, false), mathKeys(null, true), mathKeys('x', false), mathKeys('x', false, "f'(x)="), mathKeys('u', false, 'g(u)=')]) {
      expect(cells(keys) % COLUMNS).toBe(0)
      expect(new Set(keys.map((k) => k.name)).size).toBe(keys.length)
      expect(sideFunctions(cells(keys) / COLUMNS).length).toBe(2 * (cells(keys) / COLUMNS))
    }
  })
})
