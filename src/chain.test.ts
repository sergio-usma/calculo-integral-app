/// <reference types="node" />
import { describe, expect, it } from 'vitest'
import { isPartialResult, splitChain } from './print/chain'

const VERIFY_6 = '\\frac{d}{dx}\\left[\\frac{3}{2}\\ln|1-x|-\\frac{5}{2}\\ln|1+x|\\right]=\\frac{3}{2}\\cdot\\frac{-1}{1-x}-\\frac{5}{2}\\cdot\\frac{1}{1+x}=\\frac{-3(1+x)-5(1-x)}{2(1-x)(1+x)}=\\frac{2x-8}{2(1-x^{2})}=\\frac{x-4}{1-x^{2}}'

describe('cadenas de igualdades', () => {
  it('la verificación de fracciones parciales: un renglón por «=», el último es el resultado', () => {
    const c = splitChain(VERIFY_6)!
    expect(c.lhs).toBe('\\frac{d}{dx}\\left[\\frac{3}{2}\\ln|1-x|-\\frac{5}{2}\\ln|1+x|\\right]')
    expect(c.rows.map((r) => r.rel)).toEqual(['=', '=', '=', '='])
    expect(c.rows.at(-1)!.rhs).toBe('\\frac{x-4}{1-x^{2}}')
  })

  it('con implicaciones corta solo en ⇒', () => {
    const c = splitChain('x=1:\\ 1-4=A(2)+B(0)\\Rightarrow -3=2A\\Rightarrow A=-\\frac{3}{2}')!
    expect(c.lhs).toBe('x=1:\\ 1-4=A(2)+B(0)')
    expect(c.rows).toEqual([
      { rel: '\\Rightarrow', rhs: '-3=2A' },
      { rel: '\\Rightarrow', rhs: 'A=-\\frac{3}{2}' },
    ])
  })

  it('no corta dentro de llaves, \\left…\\right, entornos ni \\text', () => {
    expect(splitChain('f(x)=\\left[a=b\\right]')).toBeNull()
    expect(splitChain('\\begin{cases}x=1\\\\y=2\\end{cases}=0')).toBeNull()
    expect(splitChain('\\text{si } a=b \\text{ y } x=1')).not.toBeNull()
    expect(splitChain('\\frac{a=b}{c}=d')).toBeNull()
  })

  it('una sola relación o una lista con \\quad no son cadenas', () => {
    expect(splitChain('x-4=A(1+x)+B(1-x)')).toBeNull()
    expect(splitChain('\\int\\frac{dx}{1-x}=-\\ln|1-x|,\\qquad\\int\\frac{dx}{1+x}=\\ln|1+x|')).toBeNull()
    expect(splitChain('a=b=')).toBeNull()
  })
})

describe('resultado parcial de un paso', () => {
  it.each(['A=-\\frac{3}{2}', 'u=\\ln x', 'du=\\frac{1}{x}\\,dx', 'x_v=-\\frac{b}{2a}', 'A=-\\frac{3}{2},\\quad B=-\\frac{5}{2}', "k'=3", 'x_v=-\\frac{b}{2a}=3', 'y_v=f(3)=-4'])('sí: %s', (tex) => {
    expect(isPartialResult(tex)).toBe(true)
  })
  it.each(['x-4=A(1+x)+B(1-x)', '\\int\\ln x\\,dx', '1-x^2=(1-x)(1+x)', 'x=1:\\ 1-4=A(2)\\Rightarrow A=-2', 'x\\ln x-\\int 1\\,dx', 'x=\\frac{-b\\pm\\sqrt{\\Delta}}{2a}'])('no: %s', (tex) => {
    expect(isPartialResult(tex)).toBe(false)
  })
})

describe('normas de composición en el documento', async () => {
  const { readFileSync } = await import('node:fs')
  const { generate } = await import('./engine')
  const { problemDoc } = await import('./print/builders')
  const { DEFAULT_OPTIONS, validateDoc } = await import('./print/schema')
  const css = readFileSync('src/print/print.css', 'utf8')

  it('el enunciado va en un recuadro «Ejemplo n.m» con la teoría y «Enunciado» sin ella', () => {
    const p = generate(4, 'T')
    const ex = (o = DEFAULT_OPTIONS) => validateDoc(problemDoc(p, o, 'x')).doc.blocks.find((b) => b.t === 'example')
    expect(ex()).toMatchObject({ t: 'example', label: 'Ejemplo 2.4' })
    expect(ex({ ...DEFAULT_OPTIONS, theory: false })).toMatchObject({ t: 'example', label: 'Enunciado' })
  })

  it('las reglas de estilo existen', () => {
    for (const sel of ['.pd-example {', '.pd-example-label {', '.pd-chain {', '.pd-chain-final {', '.pd-chain-stacked {', '.pd-partial .pd-math']) expect(css).toContain(sel)
  })
})
