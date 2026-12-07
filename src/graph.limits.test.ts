/// <reference types="node" />
// Los controles del área en el plano: imán a los cortes, tramos entre cortes, pasos de − / + y qué límite mueve un toque.
import { describe, expect, it } from 'vitest'
import { STOPS, nextStop, toN, toT } from './graph/count'
import { areaBetween, intersections, roots } from './graph/numeric'
import { autoRegion, cutPairs, limitFor, limitText, riemannStrips, snapTo, stepped } from './graph/plane'

describe('cortes de curvas iguales y elección automática del área', () => {
  const sq = (x: number) => x * x
  it('una función idénticamente 0 (f − f) no tiene cortes que mostrar', () => {
    expect(roots(() => 0, -5, 5)).toEqual([])
    expect(intersections(sq, sq, -6.65, 6.65)).toEqual([])
  })
  it('una racha de ceros cuenta como una sola raíz', () => {
    const r = roots((x) => (x < 0 ? 0 : x), -0.01, 5)
    expect(r.length).toBeLessThanOrEqual(1)
  })
  it('los tramos no repiten cortes', () => {
    expect(cutPairs([1, 1, 1 + 1e-12, 3])).toEqual([[1, 3]])
  })
  it('Σ con x² y 5x+√2: arriba la recta, de un corte al otro', () => {
    const h = (x: number) => 5 * x + Math.SQRT2
    const pick = autoRegion([{ n: 1, f: sq }, { n: 2, f: h }], -20, 20)!
    expect(pick.top).toBe(2)
    expect(pick.bottom).toBe(1)
    expect(pick.range![0]).toBeCloseTo((5 - Math.sqrt(25 + 4 * Math.SQRT2)) / 2, 6)
    expect(pick.range![1]).toBeCloseTo((5 + Math.sqrt(25 + 4 * Math.SQRT2)) / 2, 6)
  })
  it('Σ: x² − 2 y √(x + 2) van de corte a corte, (−1 − √5)/2 a 2 (el borde x = −2 no es corte)', () => {
    const pick = autoRegion([{ n: 1, f: (x) => x * x - 2 }, { n: 2, f: (x) => Math.sqrt(x + 2) }], -10, 10)!
    expect(pick.top).toBe(2)
    expect(pick.bottom).toBe(1)
    expect(pick.range![0]).toBeCloseTo((-1 - Math.sqrt(5)) / 2, 6)
    expect(pick.range![1]).toBeCloseTo(2, 6)
  })
  it('Σ: el tramo más cercano al origen; sin cortes, las dos primeras sin tramo; con una sola, nada', () => {
    const pick = autoRegion([{ n: 1, f: Math.sin }, { n: 2, f: () => 0 }], -10, 10)!
    expect(Math.abs(pick.range![0] + pick.range![1])).toBeLessThan(Math.PI + 1e-6)
    expect(autoRegion([{ n: 1, f: sq }, { n: 3, f: (x) => sq(x) + 5 }], -10, 10)).toEqual({ top: 1, bottom: 3, range: null })
    expect(autoRegion([{ n: 1, f: sq }], -10, 10)).toBeNull()
  })
})

describe('regla de la suma de Riemann', () => {
  const line = (x: number) => 5 * x + Math.SQRT2
  const zero = () => 0
  const exact = 160 + 8 * Math.SQRT2
  it('punto medio: exacto en una recta con cualquier n', () => {
    for (const n of [1, 2, 7, 80]) expect(riemannStrips(line, zero, 0, 8, n).sum).toBeCloseTo(exact, 9)
  })
  it('extremos: no exactos en una recta, y el error baja con n', () => {
    const err = (n: number, r: 'left' | 'right') => Math.abs(riemannStrips(line, zero, 0, 8, n, r).sum - exact)
    expect(err(1, 'left')).toBeCloseTo(160, 9)
    expect(err(1, 'right')).toBeCloseTo(160, 9)
    expect(err(16, 'left')).toBeLessThan(err(4, 'left'))
    expect(riemannStrips(line, zero, 0, 8, 4, 'left').sum).toBeLessThan(exact)
    expect(riemannStrips(line, zero, 0, 8, 4, 'right').sum).toBeGreaterThan(exact)
  })
  it('la altura se mide en el extremo elegido', () => {
    const { strips } = riemannStrips((x) => x, zero, 0, 2, 2, 'right')
    expect(strips.map((s) => s.y1)).toEqual([1, 2])
    expect(riemannStrips((x) => x, zero, 0, 2, 2, 'left').strips.map((s) => s.y1)).toEqual([0, 1])
  })
})

describe('arriba y abajo: el área es la misma y siempre positiva', () => {
  const zero = () => 0
  it('intercambiar la curva de arriba y la de abajo no cambia la suma', () => {
    const f = (x: number) => x * x
    const h = (x: number) => 5 * x + Math.SQRT2
    for (const r of ['left', 'mid', 'right'] as const) expect(riemannStrips(f, h, 0, 5, 16, r).sum).toBeCloseTo(riemannStrips(h, f, 0, 5, 16, r).sum, 12)
  })
  it('curvas que se cruzan (sen y cos en [0, π]): la suma tiende al área entre ellas, 2√2', () => {
    expect(areaBetween(Math.sin, Math.cos, 0, Math.PI)).toBeCloseTo(2 * Math.SQRT2, 8)
    expect(riemannStrips(Math.sin, Math.cos, 0, Math.PI, 400).sum).toBeCloseTo(2 * Math.SQRT2, 3)
    expect(riemannStrips(Math.cos, Math.sin, 0, Math.PI, 400).sum).toBeCloseTo(2 * Math.SQRT2, 3)
  })
  it('una curva bajo el eje da área positiva', () => {
    const neg = (x: number) => -x * x
    expect(areaBetween(neg, zero, 0, 1)).toBeCloseTo(1 / 3, 9)
    expect(riemannStrips(neg, zero, 0, 1, 200).sum).toBeCloseTo(1 / 3, 4)
  })
})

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
    // Sobre el dibujo solo la esquina y la columna lateral; el cajón del riel (Sólido) cuelga del dock, nunca flota.
    expect(f).toContain('.ws-slot')
    // La marca de cada barra de deslizador con valor de fábrica es un botón que restablece, no un adorno.
    expect(f).toContain('.ws-slider-mark.is-action')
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

describe('borde del dominio', () => {
  it('√x y x² se cortan en 0 aunque la muestra no caiga justo en 0', () => {
    const r = roots((x) => Math.sqrt(x) - x * x, -0.3337, 1.3291)
    expect(r.length).toBe(2)
    expect(r[0]).toBeCloseTo(0, 6)
    expect(r[1]).toBeCloseTo(1, 6)
  })
  it('ln x no cuenta su borde (allí se va a −∞)', () => {
    expect(roots((x) => Math.log(x), -1.0013, 3).map((x) => +x.toFixed(6))).toEqual([1])
  })
})

describe('sólido 3D: rayos-x y área', async () => {
  const { INITIAL_VIEW } = await import('./graph/revolutionContent')
  const { readFileSync } = await import('node:fs')
  it('rayos-x arranca apagado y el área no se oculta con los elementos', () => {
    expect(INITIAL_VIEW.xray).toBe(false)
    const src = readFileSync('src/graph/revolutionContent.ts', 'utf8')
    expect(src).not.toContain('!view.show.slices) {')
    expect(src).toContain("'behind'")
  })
})

describe('sólido 3D: figuras didácticas', async () => {
  const { readFileSync } = await import('node:fs')
  it('las tres figuras están en el panel de imágenes y entran en la hoja', () => {
    const page = readFileSync('src/pages/GraficarSolid.tsx', 'utf8')
    for (const id of ["id: 'rayosx'", "id: 'elemento'", "id: 'suma'", "id: 'cortado'"]) expect(page).toContain(id)
    expect(page).toContain('figures={figures}')
    // Rayos-x abre la hoja y la isométrica suroeste ya no se genera; las figuras van antes que las vistas fijas.
    expect(page.indexOf("id: 'rayosx'")).toBeLessThan(page.indexOf("id: 'elemento'"))
    expect(page).toContain("skip={['iso-so']}")
    const panel = readFileSync('src/components/ViewsPanel.tsx', 'utf8')
    expect(panel).toContain('renderShots')
    expect(panel).toContain('figures.map((f) => f.name)')
    expect(panel.indexOf('...figures.map((f) => f.camera)')).toBeLessThan(panel.indexOf('...views.map((v) => v.id)'))
  })
})

describe('mesa de Graficar a alto de pantalla: la página no se desplaza sola', async () => {
  const { readFileSync } = await import('node:fs')
  it('Plano y Sólido quitan el relleno de abajo de la página y el panel no abre barra en X', () => {
    const f = readFileSync('src/styles/features.css', 'utf8')
    expect(f).toContain('main:has(:is(.ws-keyed, .ws-fill)) { padding-bottom: 12px; }')
    expect(f).not.toMatch(/\.ws-fill \.ws-panel \{[^}]*scrollbar-gutter: stable/)
    expect(f).toMatch(/\.ws-fill \.ws-panel \{[^}]*scrollbar-width: none/)
    // La nota ⓘ se ancla al bloque y no al icono: así nunca se sale del panel.
    expect(f).toMatch(/\.ws-info-pop \{[^}]*left: 0; right: 0/)
  })
})
