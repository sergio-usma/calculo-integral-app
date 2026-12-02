// El modo Plano: filas, ventana automática y puntos de interés.
import { describe, expect, it } from 'vitest'
import { COLORS, autoView, compileRow, evaluator, kindOf, pointsOfInterest, shown } from './graph/plane'

const rows = (...latex: string[]) => latex.map((l, i) => compileRow(i + 1, l, COLORS[i]))

describe('filas', () => {
  it('distingue y = f(x) de x = g(y)', () => {
    expect(kindOf('y=x^{2}')).toBe('fun')
    expect(kindOf('x^{2}')).toBe('fun')
    expect(kindOf('f(x)=\\sin x')).toBe('fun')
    expect(kindOf('x=y^{2}')).toBe('inv')
    expect(kindOf(' x = 3 ')).toBe('inv')
    const c = compileRow(1, 'x=y^{2}', COLORS[0])
    expect(c.result.ok).toBe(true)
    expect(evaluator(c)!(3)).toBe(9)
  })

  it('un error no rompe las demás filas', () => {
    const [bad, good] = rows('y=', 'y=x')
    expect(bad.result.ok).toBe(false)
    expect(evaluator(bad)).toBeNull()
    expect(evaluator(good)!(2)).toBe(2)
  })

  it('la leyenda completa el «y =»', () => {
    expect(shown('x^{2}', 'fun')).toBe('y=x^{2}')
    expect(shown('y=x', 'fun')).toBe('y=x')
    expect(shown('3', 'inv')).toBe('x=3')
  })
})

describe('ventana automática', () => {
  it('sin curvas, una ventana de siempre', () => {
    expect(autoView([])).toEqual([-6, 6, -3.5, 3.5])
  })

  it('muestra el origen; con poca altura usa la misma escala y con mucha cambia la vertical', () => {
    const [x0, x1, y0, y1] = autoView(rows('\\sin x'))
    expect(x0).toBeLessThan(0)
    expect(x1).toBeGreaterThan(0)
    expect((x1 - x0) / (y1 - y0)).toBeCloseTo(760 / 440, 6)
    // Una parábola con un solo corte (su vértice en el origen) queda centrada en él, con aire alrededor.
    const [a0, a1, b0, b1] = autoView(rows('x^{2}'))
    expect((a0 + a1) / 2).toBeCloseTo(0, 6)
    expect((b0 + b1) / 2).toBeCloseTo(0, 6)
    expect(a1 - a0).toBeGreaterThanOrEqual(8)
    expect(a1 - a0).toBeLessThan(20) // la horizontal no se desmesura
  })

  it('encuadra los cortes y los deja al centro', () => {
    const curves = rows('2x+5', 'x^{2}')
    const cuts = pointsOfInterest(curves, [-6, 6, 0, 0])
    expect(cuts.length).toBe(5)
    for (const aspect of [760 / 440, 1.25, 0.8]) {
      const [x0, x1, y0, y1] = autoView(curves, aspect)
      for (const p of cuts) {
        expect(p.x).toBeGreaterThan(x0)
        expect(p.x).toBeLessThan(x1)
        expect(p.y).toBeGreaterThan(y0)
        expect(p.y).toBeLessThan(y1)
      }
      const xs = cuts.map((p) => p.x)
      const ys = cuts.map((p) => p.y)
      expect((x0 + x1) / 2).toBeCloseTo((Math.min(...xs) + Math.max(...xs)) / 2, 6)
      expect((y0 + y1) / 2).toBeCloseTo((Math.min(...ys) + Math.max(...ys)) / 2, 6)
    }
  })

  it('una asíntota no desmesura la escala', () => {
    const [, , y0, y1] = autoView(rows('\\frac{1}{x}'))
    expect(y1 - y0).toBeLessThan(400)
  })

  it('ignora las filas ocultas o con error', () => {
    const [a, b] = rows('x^{2}', '1000x')
    b.visible = false
    expect(autoView([a, b])).toEqual(autoView([a]))
    expect(autoView([compileRow(1, 'x+', COLORS[0])])).toEqual([-6, 6, -3.5, 3.5])
  })

  it('x = g(y) ensancha la ventana en x', () => {
    const [x0, x1] = autoView(rows('x=y^{2}'))
    expect(x1 - x0).toBeGreaterThan(12)
  })
})

describe('puntos de interés', () => {
  it('cortes con los ejes y entre curvas', () => {
    const pts = pointsOfInterest(rows('x^{2}-2', 'x'), [-6, 6, -4, 4])
    const zeros = pts.filter((p) => p.kind === 'cero')
    // El origen es a la vez corte con X y con Y de la función 2: queda como un solo punto.
    expect(zeros.map((p) => Number(p.x.toFixed(4)))).toEqual([-1.4142, 1.4142])
    const yAxis = pts.filter((p) => p.kind === 'eje y').map((p) => [p.x, p.y, p.of[0]])
    expect(yAxis).toContainEqual([0, -2, 1])
    expect(yAxis).toContainEqual([0, 0, 2])
    const cuts = pts.filter((p) => p.kind === 'corte')
    expect(cuts.map((p) => Number(p.x.toFixed(4)))).toEqual([-1, 2])
    expect(cuts[0].of).toEqual([1, 2])
    expect(cuts.map((p) => Number(p.y.toFixed(4)))).toEqual([-1, 2])
  })

  it('un mismo lugar es un solo punto, con todas las curvas que pasan', () => {
    const pts = pointsOfInterest(rows('x^{2}', '\\sqrt{x}'), [-6, 6, -4, 4])
    expect(pts.map((p) => [Number(p.x.toFixed(4)), Number(p.y.toFixed(4)), p.kind, p.of])).toEqual([
      [0, 0, 'corte', [1, 2]],
      [1, 1, 'corte', [1, 2]],
    ])
    expect(pts[0].onAxis).toBe(true)
    expect(pts[1].onAxis).toBeUndefined()
  })

  it('solo dentro de la ventana y con un tope', () => {
    expect(pointsOfInterest(rows('x-10'), [-6, 6, -4, 4]).filter((p) => p.kind === 'cero')).toEqual([])
    const many = pointsOfInterest(rows('\\sin\\left(20x\\right)'), [-6, 6, -4, 4], 12)
    expect(many).toHaveLength(12)
  })

  it('las curvas x = g(y) no cuentan para los cortes', () => {
    expect(pointsOfInterest(rows('x=y^{2}', 'x'), [-6, 6, -4, 4]).filter((p) => p.kind === 'corte')).toEqual([])
  })
})
