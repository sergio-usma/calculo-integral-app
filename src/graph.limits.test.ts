/// <reference types="node" />
// Los controles del área en el plano: imán a los cortes, tramos entre cortes, pasos de − / + y qué límite mueve un toque.
import { describe, expect, it } from 'vitest'
import { STOPS, nextStop, toN, toT } from './graph/count'
import { cutPairs, limitFor, limitText, riemannStrips, snapTo, stepped } from './graph/plane'

describe('suma de Riemann del área (rectángulos de punto medio)', () => {
  const sq = (x: number) => x * x
  const zero = () => 0
  it('con n = 1 es el rectángulo central', () => {
    const { strips, sum } = riemannStrips(sq, zero, 0, 2, 1)
    expect(strips).toEqual([{ x0: 0, x1: 2, y0: 0, y1: 1 }])
    expect(sum).toBe(2)
  })
  it('se acerca al área exacta al subir n, y entre dos curvas usa |f − g|', () => {
    const exact = 8 / 3
    const err = (n: number) => Math.abs(riemannStrips(sq, zero, 0, 2, n).sum - exact)
    expect(err(64)).toBeLessThan(err(8))
    expect(err(64)).toBeLessThan(1e-3)
    // Entre √x y x² en [0, 1] el área es 1/3, aunque se den al revés.
    expect(riemannStrips(sq, Math.sqrt, 0, 1, 200).sum).toBeCloseTo(1 / 3, 4)
  })
  it('salta los centros donde una curva no existe', () => {
    const { strips } = riemannStrips((x) => Math.sqrt(x), zero, -1, 1, 2)
    expect(strips).toHaveLength(1)
  })
})

describe('límites del área a mano', () => {
  it('el imán lleva al corte más cercano dentro de la tolerancia', () => {
    expect(snapTo(0.97, [0, 1], 0.05)).toBe(1)
    expect(snapTo(0.9, [0, 1], 0.05)).toBe(0.9)
    expect(snapTo(0.015, [0, 0.04], 0.05)).toBe(0)
  })

  it('los tramos son entre cortes consecutivos, en orden', () => {
    expect(cutPairs([2, 0, 1])).toEqual([[0, 1], [1, 2]])
    expect(cutPairs([1])).toEqual([])
  })

  it('− y + van al múltiplo vecino del paso', () => {
    expect(stepped(1, 0.5, 1)).toBe(1.5)
    expect(stepped(1, 0.5, -1)).toBe(0.5)
    expect(stepped(0.3, 0.5, 1)).toBe(0.5)
    expect(stepped(0.3, 0.5, -1)).toBe(0)
    expect(stepped(0.1 + 0.2, 0.1, 1)).toBe(0.4)
  })

  it('un toque mueve el límite que le corresponde', () => {
    expect(limitFor(3, null, null)).toBe('a')
    expect(limitFor(-1, 0, 2)).toBe('a')
    expect(limitFor(5, 0, 2)).toBe('b')
    expect(limitFor(0.4, 0, 2)).toBe('a')
    expect(limitFor(1.6, 0, 2)).toBe('b')
    expect(limitText(1 / 3)).toBe('0.333333')
  })
})

describe('deslizador de elementos de integración (escala logarítmica con topes)', () => {
  const max = 80
  it('va de 1 a max y cada tope cae en sí mismo', () => {
    expect(toN(0, max)).toBe(1)
    expect(toN(1000, max)).toBe(max)
    for (const s of STOPS) expect(toN(toT(s, max), max)).toBe(s)
  })
  it('lejos de un tope, ida y vuelta da la misma cantidad; 7 y 9 se alcanzan arrastrando', () => {
    const near = (n: number) => STOPS.some((s) => Math.abs(toT(n, max) - toT(s, max)) <= 15)
    for (let n = 1; n <= max; n++) if (!near(n)) expect(toN(toT(n, max), max)).toBe(n)
    expect(near(7) || near(9)).toBe(false)
  })
  it('crece siempre al mover el pulgar a la derecha', () => {
    let last = 1
    for (let t = 0; t <= 1000; t++) {
      const n = toN(t, max)
      expect(n).toBeGreaterThanOrEqual(last)
      last = n
    }
  })
  it('PageUp y PageDown saltan de tope en tope', () => {
    expect(nextStop(8, max, 1)).toBe(16)
    expect(nextStop(9, max, -1)).toBe(8)
    expect(nextStop(64, max, 1)).toBe(80)
    expect(nextStop(1, max, -1)).toBe(1)
  })
})

describe('auditoría móvil: reglas que no deben volver atrás', async () => {
  const { readFileSync } = await import('node:fs')
  const css = (f: string) => readFileSync(`src/styles/${f}`, 'utf8')

  it('las herramientas van en una sola barra de iconos bajo el dibujo, y nada flota sobre él salvo la esquina', () => {
    const f = css('features.css')
    expect(f).toContain('.ws-dock {')
    expect(f).not.toContain('.ws-rail')
    // Una sola barra: ni franja aparte para los elementos ni botones de cantidad sueltos.
    expect(f).not.toContain('.ws-strip')
    expect(f).not.toContain('.els-chip')
    expect(f).toMatch(/\.tool-pop \{[^}]*position: static/)
  })

  it('las funciones plegadas van de a parejas en las seis columnas de la calculadora (tres en angosto), sin huecos', () => {
    expect(css('keypad.css')).toContain('.keypad-functions { --kp-gap: 6px; --kp-cols: 6; display: flex; flex-wrap: wrap;')
    expect(css('keypad.css')).toContain('@container (max-width: 380px) { .keypad-functions { --kp-cols: 3; } }')
    expect(css('keypad.css')).not.toContain('--fn-cols')
  })

  it('la hoja del teclado llega al borde de lo visible y no deja franja blanca', () => {
    expect(css('keypad.css')).toContain('bottom: var(--vv-bottom, 0px)')
    expect(css('keypad.css')).toContain('.keypad-dock.is-sheet::after')
    expect(readFileSync('index.html', 'utf8')).toContain('viewport-fit=cover')
  })

  it('la pestaña de cada módulo no se monta sobre la tarjeta de arriba', () => {
    expect(css('home.css')).toMatch(/\.mod-grid \{[^}]*gap: calc\(var\(--mod-tab\) \+ 16px\)/)
  })
})
