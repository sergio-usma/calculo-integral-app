import katex from 'katex'
import { describe, expect, it } from 'vitest'
import { AREA, ATTEMPT, CENTROID, COMPARE_ROWS, COMPARE_STEPS, CONCLUSIONS, REGION_STEPS, SETUPS, STATEMENT, STEPS, VOLUME, isRight, judge, parabola, rectOutline, rectSides, regionOutline, regionSides, riemann, slices } from './engine/finalboss'
import type { Axis, Method } from './engine/finalboss'
import { simpson } from './engine/util'
import { latexToExpr } from './engine/latex'
import { caps, merge, meshVolume, outlineOf, revolve, sweep } from './solid/meshes'

const AXES: Axis[] = ['x', 'y']
const METHODS: Method[] = ['arandelas', 'capas']
const TURN = 2 * Math.PI

describe('Final Boss: números', () => {
  it('el área y el centroide salen de integrar la región', () => {
    const h = (x: number) => 4 - parabola(x)
    expect(simpson(h, 0, 2)).toBeCloseTo(AREA, 8)
    expect(simpson((x) => x * h(x), 0, 2) / AREA).toBeCloseTo(CENTROID.x, 8)
    expect(simpson((x) => (16 - parabola(x) ** 2) / 2, 0, 2) / AREA).toBeCloseTo(CENTROID.y, 8)
  })

  it.each(AXES.flatMap((a) => METHODS.map((m) => [a, m] as const)))('eje %s con %s da el volumen exacto', (axis, method) => {
    const s = SETUPS[axis][method]
    // La integral con raíz tiene pendiente infinita en y = 4: converge más despacio.
    expect(simpson(s.density, s.from, s.to, 20000)).toBeCloseTo(VOLUME[axis], 3)
    expect(Math.abs(riemann(s, 400) - VOLUME[axis])).toBeLessThan(0.01)
    expect(Math.abs(riemann(s, 80) - VOLUME[axis])).toBeLessThanOrEqual(Math.abs(riemann(s, 8) - VOLUME[axis]) + 1e-9)
  })

  it('Pappus: área por el recorrido del centroide', () => {
    expect(TURN * CENTROID.y * AREA).toBeCloseTo(VOLUME.x, 10)
    expect(TURN * CENTROID.x * AREA).toBeCloseTo(VOLUME.y, 10)
    expect(VOLUME.x / VOLUME.y).toBeCloseTo(28 / 15, 10)
  })
})

describe('Final Boss: geometría 3D', () => {
  it.each(AXES)('la malla del sólido sobre el eje %s encierra el volumen', (axis) => {
    const v = meshVolume(revolve(regionOutline(200), axis, TURN, 240))
    expect(Math.abs(v - VOLUME[axis]) / VOLUME[axis]).toBeLessThan(0.002)
  })

  it.each(AXES)('con las tapas, medio giro sobre el eje %s encierra la mitad', (axis) => {
    const v = meshVolume(revolve(regionOutline(200), axis, Math.PI, 240))
    expect(Math.abs(v - VOLUME[axis] / 2) / VOLUME[axis]).toBeLessThan(0.002)
  })

  it.each(AXES.flatMap((a) => METHODS.map((m) => [a, m] as const)))('las rebanadas 3D (eje %s, %s) suman el volumen', (axis, method) => {
    const total = slices(SETUPS[axis][method], 60).reduce((sum, r) => sum + meshVolume(revolve(rectOutline(r), axis, TURN, 240)), 0)
    expect(Math.abs(total - VOLUME[axis]) / VOLUME[axis]).toBeLessThan(0.005)
  })
})

describe('Final Boss: superficies por tramos (las que se dibujan con color)', () => {
  const closed = (sides: ReturnType<typeof regionSides>, axis: Axis, angle: number) =>
    merge([...sides.map((s) => sweep(s.path, axis, angle, 240)), caps(outlineOf(sides.map((s) => s.path)), axis, angle)])

  it.each(AXES)('la región por tramos, eje %s, encierra el volumen entero y la parte girada', (axis) => {
    for (const part of [1, 0.75]) {
      const v = meshVolume(closed(regionSides(200), axis, TURN * part))
      expect(Math.abs(v - VOLUME[axis] * part) / VOLUME[axis]).toBeLessThan(0.002)
    }
  })

  it.each(AXES.flatMap((a) => METHODS.map((m) => [a, m] as const)))('las rebanadas por tramos (eje %s, %s) suman el volumen', (axis, method) => {
    const s = SETUPS[axis][method]
    const total = slices(s, 60).reduce((sum, r) => sum + meshVolume(closed(rectSides(r, s.variable), axis, TURN)), 0)
    expect(Math.abs(total - VOLUME[axis]) / VOLUME[axis]).toBeLessThan(0.005)
  })
})

describe('Final Boss: intento', () => {
  const value = (latex: string) => {
    const expr = latexToExpr(latex)
    return Function('pi', 'return ' + expr)(Math.PI) as number
  }

  it('acepta la respuesta escrita en el campo, exacta o en decimal', () => {
    expect(isRight('x', value(String.raw`\frac{224\pi}{15}`))).toBe(true)
    expect(isRight('x', 46.91)).toBe(true)
    expect(isRight('y', value(String.raw`8\pi`))).toBe(true)
    expect(isRight('y', 25.13)).toBe(true)
  })

  it('dice qué pasó en los errores conocidos', () => {
    expect(judge('x', 32 * Math.PI)).toContain('hueco')
    expect(judge('y', 8)).toContain('multiplicar')
    expect(judge('y', 3)).toContain('No coincide')
  })
})

describe('Final Boss: textos', () => {
  const steps = [...REGION_STEPS, ...AXES.flatMap((a) => METHODS.flatMap((m) => STEPS[a][m])), ...COMPARE_STEPS]
  const tex = [...steps.flatMap((s) => [...s.lines, ...Object.entries(s.vars ?? {}).flatMap(([k, v]) => [k, v])]), ...COMPARE_ROWS.flatMap((r) => [r.x, r.y])]
  const prose = [STATEMENT, ...CONCLUSIONS, ...AXES.flatMap((a) => [...ATTEMPT[a].hints, ...ATTEMPT[a].slips.map(([, m]) => m)]), ...steps.flatMap((s) => [s.title, s.why, ...s.notes, s.tip ?? '', s.warn ?? '']), ...COMPARE_ROWS.map((r) => r.label)]
  const render = (t: string) => katex.renderToString(t, { throwOnError: true, displayMode: true, strict: (code: string) => (code === 'unicodeTextInMathMode' ? 'ignore' : 'error') })

  it('cada línea tiene su explicación', () => {
    for (const s of steps) {
      expect(s.notes.length, s.title).toBe(s.lines.length)
      for (const note of s.notes) expect(note.length, s.title).toBeGreaterThan(14)
    }
    // Sin saltos: cada recorrido principal es largo.
    for (const a of AXES) expect(STEPS[a].arandelas.flatMap((s) => s.lines).length).toBeGreaterThan(30)
  })

  it('las líneas no se repiten dentro de un paso', () => {
    for (const s of steps) expect(new Set(s.lines).size, s.title).toBe(s.lines.length)
  })

  it('todas las líneas son LaTeX válido', () => {
    for (const t of tex) expect(() => render(t), t).not.toThrow()
  })

  it('la matemática del texto va entre $ y es LaTeX válido', () => {
    for (const text of prose) {
      for (const [, m] of text.matchAll(/\$([^$]+)\$/g)) expect(() => render(m), m).not.toThrow()
      // «y» no se busca: fuera de las fórmulas es la conjunción.
      expect(text.replace(/\$[^$]+\$/g, ''), text).not.toMatch(/\d\^|[=√π]|\bx\b|\\/)
    }
  })

  it('los errores que reconoce el intento no coinciden con la respuesta', () => {
    for (const a of AXES) for (const [value] of ATTEMPT[a].slips) expect(Math.abs(value - VOLUME[a])).toBeGreaterThan(1)
  })
})
