// El modo Plano: filas, ventana automática y puntos de interés.
import { describe, expect, it } from 'vitest'
import { COLORS, autoView, compileRow, elementsView, riemannStrips, distinctColors, evaluator, freeColor, kindOf, plotInk, pointsOfInterest, shown } from './graph/plane'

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

describe('colores de las funciones', () => {
  it('los diez colores son distintos', () => {
    expect(new Set(COLORS.map((c) => c.toLowerCase())).size).toBe(COLORS.length)
    expect(COLORS.length).toBeGreaterThanOrEqual(10)
  })
  it('una función nueva toma el primer color libre, aunque se hayan borrado filas', () => {
    expect(freeColor([COLORS[0], COLORS[1]])).toBe(COLORS[2])
    expect(freeColor([COLORS[1], COLORS[2]])).toBe(COLORS[0])
    expect(freeColor([...COLORS, COLORS[0]])).toBe(COLORS[1])
  })
  it('lo guardado con colores repetidos se corrige al cargar', () => {
    const fixed = distinctColors([COLORS[0], COLORS[1], COLORS[0], COLORS[1], COLORS[2]].map((color, id) => ({ id, color })))
    expect(new Set(fixed.map((e) => e.color)).size).toBe(5)
    expect(fixed[0].color).toBe(COLORS[0])
    expect(fixed[1].color).toBe(COLORS[1])
  })
  it('en Graficar cada color se pinta con su ficha de tema', () => {
    expect(plotInk(COLORS[0])).toBe('var(--plot-1)')
    expect(plotInk('#123456')).toBe('#123456')
  })

  it('con los elementos de integración a la vista, encuadra los rectángulos y los límites a y b', () => {
    const { strips } = riemannStrips((x) => x * x, () => 0, 1, 3, 8)
    const [x0, x1, y0, y1] = elementsView(strips, 1, 3, 760 / 440)
    // a y b dentro, con aire para las asas.
    expect(x0).toBeLessThan(1 - 0.3)
    expect(x1).toBeGreaterThan(3 + 0.3)
    // Todos los rectángulos (y el eje X) a la vista.
    expect(y0).toBeLessThan(0)
    expect(y1).toBeGreaterThan(Math.max(...strips.map((s) => s.y1)))
    // Centrada en los elementos, no en los cortes (x = 0).
    expect((x0 + x1) / 2).toBeCloseTo(2)
  })
})

describe('lectura de los elementos de integración', () => {
  it('2 decimales; una diferencia que no es cero pero redondea a 0 se lee «< 0.01»', async () => {
    const { readGap } = await import('./components/Workspace')
    const { fmtRead } = await import('./engine/util')
    expect(fmtRead(0.33331928)).toBe('0.33')
    expect(fmtRead(0.25)).toBe('0.25')
    expect(fmtRead(-0.001)).toBe('0.00')
    expect(fmtRead(0.1)).toBe('0.10')
    // Ruido de la coma flotante (punto medio exacto en una recta): 0, no «< 0.01».
    expect(readGap(3e-14, 171.31)).toBe('0')
    expect(readGap(0, 1)).toBe('0')
    // Tantos decimales como quepan en el ancho del valor exacto («171.31»: 6 caracteres).
    expect(readGap(0.0833, 171.31)).toBe('0.08')
    expect(readGap(0.00042, 171.31)).toBe('0.0004')
    expect(readGap(0.00001406, 171.31)).toBe('< 0.01')
    expect(readGap(0.0003, 0.33)).toBe('< 0.01')
    expect(readGap(0.004, 0.33)).toBe('< 0.01')
    expect(readGap(0.0003, 1234.56)).toBe('0.0003')
    // Plano: 4 decimales fijos (pedido del usuario 2026-12-05).
    expect(readGap(3e-14, 0.3333, 4)).toBe('0')
    expect(readGap(0.00001, 0.33, 4)).toBe('< 0.0001')
    expect(readGap(0.0104, 0.33, 4)).toBe('0.0104')
    const { fixedRead } = await import('./components/Workspace')
    expect(fixedRead(1 / 3, 4)).toBe('0.3333')
    expect(fixedRead(-0.00001, 4)).toBe('0.0000')
  })
})
