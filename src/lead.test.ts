// El lado izquierdo («f(x)=», «y=», «F(x)=») se escribe por defecto, nunca es obligatorio; y ningún teclado deja huecos.
import { describe, expect, it } from 'vitest'
import { COLUMNS, GRAPH_FUNCTIONS, GRAPH_MAIN, graphKeys, mathKeys, sideFunctions } from './components/Keypad'
import type { Key } from './components/Keypad'
import { DIFF_FAMILIES_IDS, FAMILIES, LEVELS, generate } from './engine'
import { answerExpr, latexToExpr, leadOf, stripLead } from './engine/latex'
import { buildQuiz, numberOf } from './engine/quiz'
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
  const answers: [string, Key[]][] = [
    ['número', mathKeys(null, false)],
    ['varios valores', mathKeys(null, true)],
    ['expresión en x', mathKeys('x', false)],
    ['integrando en θ', mathKeys('theta', false)],
    ["derivada f'(x)", mathKeys('x', false, "f'(x)=")],
    ['integrando g(u)', mathKeys('u', false, 'g(u)=')],
  ]
  const block = (keys: Key[]) => keys.slice(0, 24).map((k, i) => (i === 20 ? '★' : k.name))

  it.each(graph)('Graficar: %s, con su propia distribución de calculadora', (_, vars, leads) => {
    const keys = graphKeys(vars, leads)
    // 5 filas de calculadora y, junto a Funciones (2 celdas), 4 teclas más: la última fila también va llena.
    expect(keys.length - GRAPH_MAIN).toBe(4)
    expect(new Set(keys.map((k) => k.name)).size).toBe(keys.length)
    const names = keys.map((k) => k.name)
    for (const n of ['Borrar', 'Mover el cursor a la izquierda', 'Mover el cursor a la derecha', 'abrir paréntesis', 'cerrar paréntesis', 'ln', 'logaritmo en base', 'pi', 'número e', 'valor absoluto', 'exponencial', 'fracción'])
      expect(names, n).toContain(n)
    // Sin ÷ (la fracción divide) y un solo punto.
    expect(keys.some((k) => k.tex === '\\div')).toBe(false)
    expect(keys.filter((k) => k.tex === '.' || k.tex === '\\cdot')).toHaveLength(1)
    // ln y log□ están en la calculadora: no se repiten en Funciones, que llena 4 columnas de 2.
    expect(GRAPH_FUNCTIONS.map((k) => k.name)).not.toContain('ln')
    expect(GRAPH_FUNCTIONS.length).toBe(8)
  })

  it('Graficar · plano: las teclas donde se pidieron', () => {
    const rows = (keys: Key[]) => Array.from({ length: Math.ceil(keys.length / COLUMNS) }, (_, r) => keys.slice(r * 6, r * 6 + 6).map((k) => k.tex))
    const keys = graphKeys(['x', 'y'], ['g(x)=', 'g(y)='])
    expect(rows(keys.slice(0, GRAPH_MAIN))).toEqual([
      ['7', '8', '9', '\\text{DEL}', 'g(x)', 'g(y)'],
      ['4', '5', '6', '\\times', '\\ln', '\\log_{\\square}'],
      ['1', '2', '3', '-', '\\frac{\\square}{\\square}', '\\square^{\\square}'],
      ['0', '.', '\\times10^{\\square}', '+', '\\square^{2}', '\\sqrt{\\square}'],
      ['\\pi', 'e', 'x', 'y', '|\\square|', 'e^{\\square}'],
    ])
    expect(keys.slice(GRAPH_MAIN).map((k) => k.tex)).toEqual(['(', ')', '\\leftarrow', '\\rightarrow'])
  })

  it.each(answers)('respuesta · %s: rejilla llena, agrupada y con |□| y eˣ a la vista', (_, keys) => {
    expect(keys.length % COLUMNS).toBe(0)
    expect(new Set(keys.map((k) => k.name)).size).toBe(keys.length)
    expect(sideFunctions(keys.length / COLUMNS).length).toBe(2 * (keys.length / COLUMNS))
    // El mismo bloque de calculadora en todos (solo cambia ★, junto al 0 y el punto).
    expect(block(keys)).toEqual(block(mathKeys(null, false)))
    const names = keys.map((k) => k.name)
    expect(names).toContain('valor absoluto')
    expect(names).toContain('exponencial')
    // Un solo punto: multiplicar es «×», nunca «·».
    expect(keys.filter((k) => k.tex === '.' || k.tex === '\\cdot')).toHaveLength(1)
  })

  it('la tecla del nombre muestra «g(x)» y escribe «g(x)=»', () => {
    const lead = graphKeys(['x', 'y'], ['g(x)=', 'g(y)=']).filter((k) => k.command === 'lead')
    expect(lead.map((k) => k.tex)).toEqual(['g(x)', 'g(y)'])
    expect(lead.map((k) => k.insert)).toEqual(['g(x)=', 'g(y)='])
  })

  it('logaritmo en base, como en la Casio', () => {
    expect(numberOf(latexToExpr('\\log_{2}\\left(8\\right)'))).toBeCloseTo(3)
    expect(numberOf(latexToExpr('\\log_{10}\\left(1000\\right)'))).toBeCloseTo(3)
    expect(numberOf(latexToExpr('\\ln\\left(e\\right)'))).toBeCloseTo(1)
    expect(numberOf(latexToExpr('\\log\\left(e\\right)'))).toBeCloseTo(1)
    expect(numberOf(latexToExpr('6\\div3\\times2'))).toBeCloseTo(4)
  })
})
