import { parse } from 'mathjs'
import { describe, expect, it } from 'vitest'
import { ALL_FAMILIES, LEVELS, generate } from './engine'
import { latexToExpr } from './engine/latex'
import { buildQuiz, derivativeIs, normalizeInput, numberOf, sameExpr } from './engine/quiz'

const same = (latex: string, expected: string, v = 'x') => expect(sameExpr(latexToExpr(latex), expected, v, [0.3, 0.7, 1.1]), `${latex} → ${latexToExpr(latex)}`).toBe(true)
const value = (latex: string) => numberOf(latexToExpr(latex))

describe('de LaTeX a expresión', () => {
  it('fracciones, potencias, raíces y paréntesis', () => {
    same('\\frac{\\left(x^2+1\\right)^7}{14}-\\frac{\\left(x^{2}+1\\right)^{6}}{12}', '(x^2+1)^7/14-(x^2+1)^6/12')
    same('\\frac12x^2', 'x^2/2')
    same('x\\sqrt{4-x^2}', 'x*sqrt(4-x^2)')
    same('\\sqrt[3]{x}', 'x^(1/3)')
    same('2x\\left(x+1\\right)', '2*x*(x+1)')
    same('x^{12}', 'x^12')
  })

  it('funciones escritas como en el cuaderno', () => {
    same('\\sin x', 'sin(x)')
    same('\\sin 2x', 'sin(2*x)')
    same('\\sin^2x', 'sin(x)^2')
    same('\\sin\\left(x\\right)^2', 'sin(x)^2')
    same('\\cos x^2', 'cos(x^2)')
    same('x\\cos x+\\sin x', 'x*cos(x)+sin(x)')
    same('\\arcsin\\left(\\frac{x}{2}\\right)', 'asin(x/2)')
    same('\\sin^{-1}\\frac{x}{2}', 'asin(x/2)')
    same('\\operatorname{sen}x', 'sin(x)')
    same('\\ln\\left|1-x\\right|', 'log(abs(1-x))')
    same('e^{2x}', 'exp(2*x)')
    same('\\exponentialE^{x}', 'exp(x)')
    same('\\cos^{2}\\theta', 'cos(theta)^2', 'theta')
  })

  it('números, π, coma decimal y varios valores', () => {
    expect(value('\\frac{224\\pi}{3}')).toBeCloseTo((224 * Math.PI) / 3)
    expect(value('-\\frac32')).toBeCloseTo(-1.5)
    expect(value('2{,}5')).toBeCloseTo(2.5)
    expect(value('2\\cdot\\sqrt{2}')).toBeCloseTo(2 * Math.SQRT2)
    expect(latexToExpr('0;\\frac{\\pi}{2}').split(';').map(numberOf)).toEqual([0, Math.PI / 2])
  })

  it('+C se acepta', () => {
    expect(derivativeIs(latexToExpr('\\frac{x^2}{2}+C'), (x) => x, [0.4, 0.9])).toBe(true)
  })

  it('lo incompleto no se puede evaluar', () => {
    for (const t of ['\\frac{}{2}', '\\frac{x}{\\placeholder{}}', 'x^{}', '\\sin', '\\sqrt{}']) expect(() => parse(normalizeInput(latexToExpr(t))), t).toThrow()
    expect(latexToExpr('')).toBe('')
  })

  it('un paréntesis sin cerrar se conserva para avisar', () => {
    expect(latexToExpr('(x+1')).toBe('(x+1')
  })

  it('toda respuesta esperada, escrita en LaTeX, sigue siendo correcta', () => {
    for (const family of ALL_FAMILIES)
      for (const level of LEVELS)
        for (const q of buildQuiz(generate(family, level, 3))) {
          if (q.kind === 'choice' || !q.expected) continue
          const tex = q.expected.split(';').map((e) => parse(normalizeInput(e)).toTex()).join(';')
          const back = latexToExpr(tex)
          expect(q.check(back), `${family}-${level} ${q.id}: ${q.expected} | ${tex} | ${back}`).toBe(true)
        }
  })
})
