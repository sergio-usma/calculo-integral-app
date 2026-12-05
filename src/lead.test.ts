// El lado izquierdo («f(x)=», «y=», «F(x)=») se escribe por defecto, nunca es obligatorio; y ningún teclado deja huecos.
import { describe, expect, it } from 'vitest'
import { COLUMNS, FOLDED_FUNCTIONS, FOLDED_ROW, MAIN_KEYS, foldedKeys, graphKeys, mathKeys, sideKeys, smartKeys } from './components/Keypad'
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

describe('un solo teclado, sin huecos', () => {
  const rows = (keys: Key[]) => Array.from({ length: Math.ceil(keys.length / COLUMNS) }, (_, r) => keys.slice(r * COLUMNS, r * COLUMNS + COLUMNS).map((k) => k.tex))
  const all: [string, Key[]][] = [
    ['plano', graphKeys(['x', 'y'], ['f(x)='])],
    ['sólido', graphKeys(['x'], ['f(x)='])],
    ['sólido en y', graphKeys(['y'], ['g(y)='])],
    ['superficie', graphKeys(['x', 'y'], ['z='])],
    ['curva paramétrica', graphKeys(['t'], ['x(t)='])],
    ['superficie paramétrica', graphKeys(['u', 'v'], ['x(u,v)='])],
    ['número', mathKeys(null, false)],
    ['varios valores', mathKeys(null, true)],
    ['expresión en x', mathKeys('x', false)],
    ['integrando en θ', mathKeys('theta', false)],
    ["derivada f'(x)", mathKeys('x', false, "f'(x)=")],
    ['examen F(x)', mathKeys('x', false, 'F(x)=')],
  ]

  it.each(all)('%s: la misma calculadora de 6 × 6 (más ▽), sin teclas repetidas', (_, keys) => {
    expect(keys).toHaveLength(MAIN_KEYS)
    expect(MAIN_KEYS + 1).toBe(COLUMNS * COLUMNS)
    expect(new Set(keys.map((k) => k.name)).size).toBe(keys.length)
    const names = keys.map((k) => k.name)
    for (const n of ['Borrar', 'Mover el cursor a la izquierda', 'Mover el cursor a la derecha', 'abrir paréntesis', 'cerrar paréntesis', 'ln', 'logaritmo en base', 'pi', 'número e', 'valor absoluto', 'exponencial', 'fracción', 'igual'])
      expect(names, n).toContain(n)
    // Sin ÷ (la fracción divide) y un solo punto: multiplicar es «×», nunca «·».
    expect(keys.some((k) => k.tex === '\\div')).toBe(false)
    expect(keys.filter((k) => k.tex === '.' || k.tex === '\\cdot')).toHaveLength(1)
    // Lo fijo no se mueve: solo cambian los huecos (×10□ o «;», y las dos variables).
    const fixed = (ks: Key[]) => rows(ks).map((r, i) => (i === 3 ? [r[0], r[1], r[3], r[4], r[5]] : i === 4 ? [r[0], r[1], r[4], r[5]] : r))
    expect(fixed(keys)).toEqual(fixed(graphKeys(['x', 'y'], ['f(x)='])))
    // Las funciones plegadas llenan filas de seis.
    expect(foldedKeys(keys).length % FOLDED_ROW).toBe(0)
  })

  it('la distribución de la imagen: Graficar · Plano', () => {
    const keys = graphKeys(['x', 'y'], ['g(x)='])
    expect(rows(keys)).toEqual([
      ['7', '8', '9', '=', 'f(\\,)', '\\text{DEL}'],
      ['4', '5', '6', '\\ast', '\\frac{\\square}{\\square}', '|\\square|'],
      ['1', '2', '3', '-', '\\sqrt{\\square}', '\\sqrt[\\square]{\\square}'],
      ['0', '.', '\\times10^{\\square}', '+', '\\square^{2}', '\\square^{\\square}'],
      ['\\pi', 'e', 'x', 'y', '\\log_{\\square}', 'e^{\\square}'],
      ['(', ')', '\\leftarrow', '\\rightarrow', '\\ln'],
    ])
    // «=» lleva el tinte de las operaciones; «*» se ve como asterisco pero escribe «×».
    expect(keys.filter((k) => k.group === 'op').map((k) => k.name)).toEqual(['igual', 'por', 'menos', 'más'])
    expect(keys[9].insert).toBe('\\times')
    expect(foldedKeys(keys).map((k) => k.name)).toEqual(['sin', 'cos', 'tan', 'sec', 'csc', 'cot', 'arcsin', 'arccos', 'arctan', 'sinh', 'cosh', 'tanh'])
  })

  it('ln y log□ están en la calculadora: no se repiten plegadas', () => {
    expect(FOLDED_FUNCTIONS.map((k) => k.name)).not.toContain('ln')
    expect(FOLDED_FUNCTIONS.length).toBe(2 * FOLDED_ROW)
  })

  it('el teclado completo tiene la misma forma: solo arranca con las funciones abiertas', () => {
    expect(smartKeys({ vars: ['x', 'y'], leads: ['f(x)='], full: true })).toEqual(smartKeys({ vars: ['x', 'y'], leads: ['f(x)='] }))
  })

  it('los huecos se adaptan: «;» con varios valores, θ junto a π, relleno sin variables', () => {
    expect(mathKeys(null, true)[20].tex).toBe(';')
    expect(mathKeys('theta', false)[26].tex).toBe('\\theta')
    expect(mathKeys(null, false).slice(26, 28).map((k) => k.name)).toEqual(['inverso', 'infinito'])
  })

  it('una tercera variable (z) va a la derecha de la y y log□ baja a las funciones', () => {
    const keys = smartKeys({ vars: ['x', 'y', 'z'] })
    expect(keys.slice(26, 29).map((k) => k.tex)).toEqual(['x', 'y', 'z'])
    expect(keys.map((k) => k.name)).not.toContain('logaritmo en base')
    expect(foldedKeys(keys).map((k) => k.name)).toContain('logaritmo en base')
    expect(foldedKeys(keys).length % FOLDED_ROW).toBe(0)
  })

  it('las teclas de la operación van plegadas tras las funciones; «z» va con las variables y «=» no se repite', () => {
    const extras: Key[] = [
      { tex: '\\int', name: 'integral', insert: '\\int #0\\,dx' },
      { tex: '\\frac{d}{dx}', name: 'derivada', insert: '\\frac{d}{dx}\\left(#0\\right)' },
      { tex: '\\lim', name: 'límite', insert: '\\lim_{x\\to #?}' },
      { tex: '=', name: 'igual', insert: '=' },
      { tex: 'z', name: 'variable z', insert: 'z' },
    ]
    const keys = smartKeys({ vars: ['x', 'y'], extras })
    expect(keys).toHaveLength(MAIN_KEYS)
    expect(keys[28].tex).toBe('z')
    const folded = foldedKeys(keys, extras).map((k) => k.name)
    expect(folded.slice(0, 12)).toEqual(FOLDED_FUNCTIONS.map((k) => k.name))
    expect(folded).toEqual(expect.arrayContaining(['integral', 'derivada', 'límite', 'logaritmo en base']))
    expect(folded.filter((n) => n === 'igual' || n === 'variable z')).toHaveLength(0)
    expect(folded.length % FOLDED_ROW).toBe(0)
    expect(new Set(folded).size).toBe(folded.length)
  })

  it('teclado ancho: las funciones a la derecha y, en la casilla de ▽, un repuesto que no esté a la vista', () => {
    for (const keys of [mathKeys('x', false), mathKeys(null, false), smartKeys({ vars: ['x', 'y', 'z'] })]) {
      const { corner, functions } = sideKeys(keys)
      const shown = keys.slice(0, MAIN_KEYS).map((k) => k.name)
      expect(shown).not.toContain(corner.name)
      const names = functions.map((k) => k.name)
      expect(names.slice(0, 12)).toEqual(FOLDED_FUNCTIONS.map((k) => k.name))
      expect(names).not.toContain(corner.name)
      expect(names.length % COLUMNS).toBe(0)
      expect(new Set(names).size).toBe(names.length)
    }
    expect(sideKeys(smartKeys({ vars: ['x', 'y', 'z'] })).functions.map((k) => k.name)).toContain('logaritmo en base')
  })

  it('la tecla del nombre siempre dice «f()» y escribe el lado izquierdo del contexto', () => {
    const lead = graphKeys(['x', 'y'], ['g(x)=']).filter((k) => k.command === 'lead')
    expect(lead.map((k) => k.tex)).toEqual(['f(\\,)'])
    expect(lead.map((k) => k.insert)).toEqual(['g(x)='])
    expect(mathKeys('x', false, 'F(x)=')[4]).toMatchObject({ tex: 'f(\\,)', insert: 'F(x)=', command: 'lead' })
    expect(mathKeys(null, false)[4]).toMatchObject({ tex: 'f(\\,)', insert: 'f\\left(#?\\right)' })
  })

  it('logaritmo en base, como en la Casio', () => {
    expect(numberOf(latexToExpr('\\log_{2}\\left(8\\right)'))).toBeCloseTo(3)
    expect(numberOf(latexToExpr('\\log_{10}\\left(1000\\right)'))).toBeCloseTo(3)
    expect(numberOf(latexToExpr('\\ln\\left(e\\right)'))).toBeCloseTo(1)
    expect(numberOf(latexToExpr('\\log\\left(e\\right)'))).toBeCloseTo(1)
    expect(numberOf(latexToExpr('6\\div3\\times2'))).toBeCloseTo(4)
  })
})
