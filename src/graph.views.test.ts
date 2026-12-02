// Las vistas de «Graficar»: direcciones, encuadre, marcas y hoja, todo lo que no necesita WebGL.
import { describe, expect, it } from 'vitest'
import { ISO_VIEWS, VIEWS, fileName, fitDistance, frame, niceStep, sheetLayout, ticks, viewDirection, withOrigin } from './graph/views'

const unit = (v: number[]) => Math.hypot(...v)

describe('vistas', () => {
  it('hay siete y al menos cuatro son isométricas', () => {
    expect(VIEWS).toHaveLength(7)
    expect(ISO_VIEWS).toHaveLength(4)
    expect(new Set(VIEWS.map((v) => v.slug)).size).toBe(7)
  })

  it('las isométricas miran con la misma inclinación hacia los tres ejes', () => {
    for (const id of ISO_VIEWS) {
      const d = viewDirection(id)
      expect(unit(d)).toBeCloseTo(1, 9)
      expect(Math.abs(d[0])).toBeCloseTo(Math.abs(d[1]), 9)
      expect(Math.abs(d[2])).toBeCloseTo(Math.abs(d[1]), 9)
      expect(d[1]).toBeGreaterThan(0)
    }
    // Las cuatro esquinas son distintas.
    const corners = new Set(ISO_VIEWS.map((id) => viewDirection(id).map((c) => Math.sign(c)).join()))
    expect(corners.size).toBe(4)
  })

  it('frente, lateral y planta miran a lo largo de un eje', () => {
    expect(viewDirection('frente')).toEqual([0, 0, 1])
    expect(viewDirection('lateral')).toEqual([1, 0, 0])
    const top = viewDirection('planta')
    expect(top[1]).toBeGreaterThan(0.99)
    expect(Math.abs(top[2])).toBeGreaterThan(0) // para que «arriba» de la imagen sea el norte
  })
})

describe('encuadre y marcas', () => {
  it('la cámara se aleja lo justo para que todo quepa, también en una vista angosta', () => {
    const bounds = { min: [-2, 0, -2] as [number, number, number], max: [2, 4, 2] as [number, number, number] }
    const wide = frame(bounds, 30, 1.5)
    const narrow = frame(bounds, 30, 0.5)
    expect(wide.target).toEqual([0, 2, 0])
    expect(narrow.distance).toBeGreaterThan(wide.distance)
    expect(wide.distance).toBeGreaterThan(wide.radius)
    // Una caja diminuta no rompe el encuadre.
    expect(frame({ min: [1, 1, 1], max: [1, 1, 1] }, 30, 1).distance).toBeGreaterThan(0)
  })

  it('cada vista se encuadra con las esquinas de la caja', () => {
    const cube = { min: [-1, -1, -1] as [number, number, number], max: [1, 1, 1] as [number, number, number] }
    // De frente, con 30° de campo: la cara cercana está a 1 y su borde a 1/tan(15°).
    expect(fitDistance(cube, [0, 0, 1], 30, 1, 1)).toBeCloseTo(1 + 1 / Math.tan(Math.PI / 12), 6)
    expect(fitDistance(cube, [0, 0, 1], 30, 0.5, 1)).toBeGreaterThan(fitDistance(cube, [0, 0, 1], 30, 1, 1))
    // Un disco plano visto de canto cabe más cerca que visto de frente.
    const disc = { min: [0, -4, -4] as [number, number, number], max: [2, 4, 4] as [number, number, number] }
    expect(fitDistance(disc, [1, 0, 0], 30, 1.33, 1)).toBeLessThan(fitDistance(disc, [0, 0, 1], 30, 1.33, 1) * 1.01)
    for (const id of ISO_VIEWS.concat(['frente', 'planta', 'lateral'])) expect(fitDistance(disc, viewDirection(id), 30, 1.33)).toBeGreaterThan(4)
  })

  it('los ejes llegan al origen', () => {
    const box = withOrigin({ min: [3, 2, 1], max: [5, 6, 4] })
    expect(box.min).toEqual([0, 0, 0])
    expect(box.max).toEqual([5, 6, 4])
  })

  it('pasos redondos y marcas sin el cero', () => {
    expect(niceStep(10)).toBe(2)
    expect(niceStep(100)).toBe(20)
    expect(niceStep(0.5)).toBeCloseTo(0.1)
    expect(ticks(-4, 4)).toEqual([-4, -3, -2, -1, 1, 2, 3, 4])
    expect(ticks(-20, 20)).toEqual([-20, -15, -10, -5, 5, 10, 15, 20])
    expect(ticks(0, 6)).toEqual([1, 2, 3, 4, 5, 6])
    expect(ticks(0, 0).length).toBe(0)
  })
})

describe('hoja de vistas', () => {
  it('siete vistas y los datos caben en dos filas de cuatro', () => {
    const l = sheetLayout(8, 4, { width: 600, height: 400 }, 20, 120)
    expect(l.cells).toHaveLength(8)
    expect(l.width).toBe(4 * 600 + 5 * 20)
    expect(l.height).toBe(120 + 2 * (400 + 20) + 20)
    expect(l.cells[0]).toEqual({ x: 20, y: 140 })
    expect(l.cells[4].y).toBe(l.cells[0].y + 420)
    const xs = new Set(l.cells.map((c) => c.x))
    expect(xs.size).toBe(4)
  })

  it('los archivos tienen nombre propio', () => {
    expect(fileName('solido', 'iso-ne')).toBe('solido-iso-noreste.png')
    expect(fileName('solido', 'hoja')).toBe('solido-hoja-de-vistas.png')
  })
})
