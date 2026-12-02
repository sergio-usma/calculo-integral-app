// Recordar, compartir, GeoGebra y valor exacto de «Graficar».
import { describe, expect, it } from 'vitest'
import { exactScript, parseExact } from './graph/exact'
import { fn1 } from './graph/expressions'
import { ggb, parametricCommands, planeCommands, solidCommands, surfaceCommands } from './graph/geogebra'
import { decodeShare, encodeShare, isMode, parseStore } from './graph/persist'
import { revolve } from './graph/revolution'

describe('guardar y compartir', () => {
  it('un enlace lleva lo escrito, también con acentos y barras', () => {
    const values = { top: '\\sqrt{x}', bottom: 'x^{2}', from: '0', to: '1', n: 8, wire: true, note: 'área é ñ / + =' }
    const text = encodeShare(values)
    expect(text).toMatch(/^[A-Za-z0-9_-]+$/)
    expect(decodeShare(text)).toEqual(values)
  })

  it('un enlace dañado o enorme se ignora', () => {
    expect(decodeShare(null)).toBeNull()
    expect(decodeShare('!!!no es base64')).toBeNull()
    expect(decodeShare(btoa('[1,2,3]'))).toBeNull()
    expect(decodeShare('a'.repeat(7000))).toBeNull()
  })

  it('de lo guardado solo se admiten textos, números y sí/no', () => {
    const store = parseStore(JSON.stringify({ solido: { top: 'x', n: 3, bad: { a: 1 }, list: [1] }, raro: 5 }))
    expect(store).toEqual({ solido: { top: 'x', n: 3 } })
    expect(parseStore('{{')).toEqual({})
    expect(parseStore(null)).toEqual({})
  })

  it('reconoce los modos', () => {
    expect(isMode('solido')).toBe(true)
    expect(isMode('otro')).toBe(false)
    expect(isMode(null)).toBe(false)
  })
})

describe('GeoGebra', () => {
  it('traduce a su sintaxis', () => {
    expect(ggb('log(x) + sign(x)')).toBe('ln(x)+sgn(x)')
    expect(surfaceCommands('sin(x)*cos(y)')).toEqual(['f(x, y) = sin(x)*cos(y)'])
    expect(planeCommands([{ inverse: false, expr: 'x^2' }, { inverse: true, expr: 'y^2' }])).toEqual(['f1(x) = x^2', 'c2: x = y^2'])
  })

  it('las paramétricas', () => {
    expect(parametricCommands('curva', 'cos(t)', 'sin(t)', 't/4', ['0', '4*pi'])).toEqual(['c = Curve(cos(t), sin(t), t/4, t, 0, 4*pi)'])
    expect(parametricCommands('superficie', 'u', 'v', '', ['0', '1', '0', '2'])).toEqual(['s = Surface(u, v, 0, u, 0, 1, v, 0, 2)'])
  })

  it('el sólido de revolución sobre cada tipo de eje', () => {
    const base = { variable: 'x' as const, top: 'sqrt(x)', bottom: 'x^2', from: '0', to: '1' }
    const x = solidCommands({ ...base, axis: { horizontal: true, c: 0 } })
    expect(x[2]).toBe('outer = Surface(u, (sqrt(u))*cos(v), -(sqrt(u))*sin(v), u, 0, 1, v, 0, 2pi)')
    expect(x).toHaveLength(4)
    const y = solidCommands({ ...base, axis: { horizontal: false, c: 0 } })
    expect(y[2]).toBe('outer = Surface((u)*cos(v), sqrt(u), -(u)*sin(v), u, 0, 1, v, 0, 2pi)')
    const k = solidCommands({ ...base, axis: { horizontal: true, c: 3 } })
    expect(k[3]).toContain('3+((u^2)-3)*cos(v)')
    // Con la región descrita con x = g(y) las curvas van en la variable y.
    const inv = solidCommands({ variable: 'y', top: 'sqrt(y)', bottom: 'y', from: '0', to: '1', axis: { horizontal: false, c: 0 } })
    expect(inv[2]).toContain('Surface((sqrt(u))*cos(v), u, -(sqrt(u))*sin(v)')
  })
})

describe('valor exacto con SymPy', () => {
  const rev = (top: string, bottom: string, from: number, to: number, axis: Parameters<typeof revolve>[1]) => {
    const a = fn1(top)
    const b = fn1(bottom)
    if (!a.ok || !b.ok) throw new Error('fórmula')
    return { rev: revolve({ variable: 'x', from, to, hi: a.f, lo: b.f }, axis), top: a.expr, bottom: b.expr, topAtMid: a.f((from + to) / 2), bottomAtMid: b.f((from + to) / 2) }
  }

  it('arandelas, discos y capas', () => {
    const washers = exactScript({ variable: 'x', ...rev('4', '4-x^{2}', 0, 2, { kind: 'x' }) })!
    expect(washers).toContain('pi*(((hi)-(0))**2 - ((lo)-(0))**2)')
    expect(washers).toContain('assert abs(float(N(V))')
    const shells = exactScript({ variable: 'x', ...rev('4', '4-x^{2}', 0, 2, { kind: 'y' }) })!
    expect(shells).toContain('2*pi*(1)*(t-(0))*(hi-lo)')
    // Eje que deja la región del otro lado: el signo del radio cambia.
    const left = exactScript({ variable: 'x', ...rev('x', 'x^{2}', 0, 1, { kind: 'v', k: 2 }) })!
    expect(left).toContain('2*pi*(-1)*(t-(2))*')
  })

  it('con la curva de abajo más lejana del eje, la exterior es la otra', () => {
    const script = exactScript({ variable: 'x', ...rev('x^{2}', 'x', 0, 1, { kind: 'x' }) })!
    expect(script).toContain('((lo)-(0))**2 - ((hi)-(0))**2')
  })

  it('no ofrece exacto si la región cruza el eje o hay error', () => {
    expect(exactScript({ variable: 'x', ...rev('x+1', 'x-1', 0, 2, { kind: 'x' }) })).toBeNull()
    expect(exactScript({ variable: 'x', ...rev('x', '0-x', -1, 1, { kind: 'y' }) })).toBeNull()
  })

  it('el guion escribe sus curvas para sympify (potencias con **)', () => {
    const script = exactScript({ variable: 'x', ...rev('\\sqrt{x}', 'x^{2}', 0, 1, { kind: 'x' }) })!
    expect(script).toContain('sympify("sqrt(x)"')
    expect(script).toContain('sympify("x**(2)"')
    expect(script).not.toContain('^')
  })

  it('lee la respuesta', () => {
    expect(parseExact('V = \\frac{3 \\pi}{10}\nA = \\frac{1}{3}\n✔ Coincide')).toEqual({ volume: '\\frac{3 \\pi}{10}', area: '\\frac{1}{3}' })
    expect(parseExact('Error')).toBeNull()
  })
})
