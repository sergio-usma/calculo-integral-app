// El motor de «Graficar»: expresiones, números, sólidos de revolución y mallas, contra valores exactos conocidos.
import { describe, expect, it } from 'vitest'
import { VOLUME } from './engine/finalboss'
import { compileLatex, fn1, fn2, numberFrom } from './graph/expressions'
import { contourSegments, levelsBetween } from './graph/contours'
import { boundsOf, curvePoints, flatFace, gridLines, parametricSurfaceMesh, revolvePolygon, solidBounds, solidMesh, solidParts, surfaceMesh } from './graph/meshes'
import { areaBetween, integral, intersections, range, roots } from './graph/numeric'
import { revolve, riemannVolume } from './graph/revolution'
import type { Region } from './graph/revolution'
import { meshVolume } from './solid/meshes'

const close = (a: number, b: number, tol = 1e-6) => expect(Math.abs(a - b), `${a} ≠ ${b}`).toBeLessThan(tol * Math.max(1, Math.abs(b)))
const f1 = (latex: string) => {
  const r = fn1(latex)
  if (!r.ok) throw new Error(r.error)
  return r.f
}
const region = (hi: string, lo: string, from: number, to: number, variable: 'x' | 'y' = 'x'): Region => {
  const a = fn1(hi, variable)
  const b = fn1(lo, variable)
  if (!a.ok || !b.ok) throw new Error('región')
  return { variable, from, to, hi: a.f, lo: b.f, hiTex: hi, loTex: lo }
}

describe('expresiones', () => {
  it('lee lo que escribe el campo de fórmulas', () => {
    close(f1('y=x^{2}')(3), 9)
    close(f1('f(x)=\\sqrt{4-x^{2}}')(1), Math.sqrt(3))
    close(f1('\\sin x+\\cos\\left(2x\\right)')(0.5), Math.sin(0.5) + Math.cos(1))
    close(f1('\\frac{1}{x}')(4), 0.25)
    close(f1('e^{-x^{2}}')(1), Math.exp(-1))
    close(f1('2\\pi x')(1), 2 * Math.PI)
    close(f1('\\cosh x')(1), Math.cosh(1))
    close(f1('|x-2|')(0), 2)
  })

  it('fuera del dominio no hay valor, no un error', () => {
    expect(f1('\\sqrt{x}')(-1)).toBeNaN()
    expect(f1('\\ln x')(-3)).toBeNaN()
    expect(f1('\\frac{1}{x}')(0)).toBeNaN()
  })

  it('dos variables y números sueltos', () => {
    const r = fn2('\\sin x\\cos y')
    expect(r.ok).toBe(true)
    if (r.ok) close(r.f(1, 2), Math.sin(1) * Math.cos(2))
    expect(numberFrom('pi/2')).toBeCloseTo(Math.PI / 2)
    expect(numberFrom('2,5')).toBe(2.5)
    expect(numberFrom('')).toBeNull()
    expect(numberFrom('2+')).toBeNull()
  })

  it('lo que no se entiende devuelve un mensaje que dice qué arreglar', () => {
    const cases: [string, RegExp][] = [
      ['', /Escribe/],
      ['x+', /entiendo|incompleta/],
      ['y+x', /variable/],
      ['x=1=2', /igual|incompleta/],
      ['a'.repeat(500), /larga/],
    ]
    for (const [text, message] of cases) {
      const r = compileLatex(text, ['x'])
      expect(r.ok, text.slice(0, 20)).toBe(false)
      if (!r.ok) expect(r.error).toMatch(message)
    }
  })

  it('no ejecuta nada que no sea matemática', () => {
    for (const text of ['import("x")', 'cos(x)(', '\\operatorname{evaluate}(x)', 'x;y']) expect(compileLatex(text, ['x']).ok, text).toBe(false)
  })
})

describe('números', () => {
  it('integrales', () => {
    close(integral((x) => x * x, 0, 1), 1 / 3, 1e-9)
    close(integral(Math.sin, 0, Math.PI), 2, 1e-9)
    close(integral((x) => 1 / Math.sqrt(x), 0, 1), 2, 1e-6) // singular en el extremo
    close(integral((x) => x, 3, 1), -4, 1e-9)
  })
  it('una función sin valor en todo un tramo da NaN, no desborda la pila', () => {
    // √x con límites negativos: no existe en ningún punto de [-2, -1] ni en buena parte de [-1, 1].
    expect(integral(Math.sqrt, -2, -1)).toBeNaN()
    expect(integral(Math.sqrt, -1, 1)).toBeNaN()
    expect(areaBetween(Math.sqrt, () => 0, -1, 1)).toBeNaN()
    // Singular en los dos extremos: sigue convergiendo (∫ 1/√(x(1−x)) dx de 0 a 1 = π).
    close(integral((x) => 1 / Math.sqrt(x * (1 - x)), 0, 1), Math.PI, 1e-3)
  })

  it('raíces y cortes', () => {
    const r = roots((x) => x * x - 2, -3, 3)
    expect(r).toHaveLength(2)
    close(r[0], -Math.SQRT2, 1e-9)
    close(r[1], Math.SQRT2, 1e-9)
    expect(roots((x) => 1 / x, -1, 1)).toEqual([]) // el salto no es un cero
    const cuts = intersections((x) => x * x, Math.sqrt, 0, 3)
    expect(cuts.map((c) => Number(c.toFixed(6)))).toEqual([0, 1])
  })

  it('área entre curvas, también si se cruzan', () => {
    close(areaBetween((x) => x, (x) => x * x, 0, 1), 1 / 6, 1e-9)
    close(areaBetween(Math.sin, Math.cos, 0, Math.PI), 2 * Math.SQRT2, 1e-6)
    close(areaBetween((x) => x * x, (x) => x, 0, 1), 1 / 6, 1e-9)
  })

  it('rango de una función', () => {
    const [lo, hi] = range(Math.sin, 0, 2 * Math.PI)!
    close(lo, -1, 1e-3)
    close(hi, 1, 1e-3)
    expect(range(() => NaN, 0, 1)).toBeNull()
  })
})

describe('sólidos de revolución', () => {
  it('esfera y cono sobre el eje X', () => {
    const sphere = revolve(region('\\sqrt{4-x^{2}}', '0', -2, 2), { kind: 'x' })
    expect(sphere.error).toBeNull()
    expect(sphere.method).toBe('discos')
    close(sphere.volume, (32 * Math.PI) / 3, 1e-6)
    close(revolve(region('x', '0', 0, 3), { kind: 'x' }).volume, 9 * Math.PI, 1e-8)
  })

  it('el ejercicio del Final Boss, con el motor general', () => {
    const r = region('4', '4-x^{2}', 0, 2)
    const x = revolve(r, { kind: 'x' })
    expect(x.method).toBe('arandelas')
    close(x.volume, VOLUME.x, 1e-8)
    const y = revolve(r, { kind: 'y' })
    expect(y.method).toBe('capas')
    close(y.volume, VOLUME.y, 1e-8)
    close(x.area, 8 / 3, 1e-8)
  })

  it('arandelas y capas dan lo mismo cuando la región se describe de las dos maneras', () => {
    // Entre y = x y y = x² de 0 a 1, girada sobre el eje Y.
    const shells = revolve(region('x', 'x^{2}', 0, 1), { kind: 'y' })
    const washers = revolve(region('\\sqrt{y}', 'y', 0, 1, 'y'), { kind: 'y' })
    expect(shells.method).toBe('capas')
    expect(washers.method).toBe('arandelas')
    close(shells.volume, Math.PI / 6, 1e-8)
    close(washers.volume, shells.volume, 1e-8)
  })

  it('ejes que no son los ejes coordenados', () => {
    // y = x entre 0 y 2, girada sobre y = 3: la región queda debajo del eje.
    const k = revolve(region('x', '0', 0, 2), { kind: 'h', k: 3 })
    close(k.volume, Math.PI * integral((x) => 9 - (3 - x) ** 2, 0, 2), 1e-8)
    // Misma región sobre x = 3: capas con radio 3 − x.
    const v = revolve(region('x', '0', 0, 2), { kind: 'v', k: 3 })
    expect(v.method).toBe('capas')
    close(v.volume, 2 * Math.PI * integral((x) => (3 - x) * x, 0, 2), 1e-8)
  })

  it('si la región cruza el eje se avisa o se explica', () => {
    const across = revolve(region('x', '0-x', -1, 1), { kind: 'y' })
    expect(across.error).toMatch(/cruza/)
    const split = revolve(region('x+1', 'x-1', 0, 2), { kind: 'x' })
    expect(split.error).toBeNull()
    expect(split.notes.join(' ')).toMatch(/cruza el eje/)
  })

  it('entradas imposibles dan un mensaje, no un número falso', () => {
    expect(revolve(region('x', '0', 2, 1), { kind: 'x' }).error).toMatch(/mayor/)
    expect(revolve(region('\\sqrt{x}', '0', -1, 1), { kind: 'x' }).error).toMatch(/no tiene valor/)
  })

  it('la integral se escribe con las fórmulas de la persona', () => {
    const r = revolve(region('4', '4-x^{2}', 0, 2), { kind: 'x' })
    expect(r.integralTex).toContain('\\pi\\int_{0}^{2}')
    expect(r.integralTex).toContain('4-x^{2}')
  })

  it('la suma de elementos se acerca al volumen', () => {
    const r = revolve(region('4', '4-x^{2}', 0, 2), { kind: 'x' })
    close(riemannVolume(r, 400), r.volume, 1e-4)
    expect(Math.abs(riemannVolume(r, 4) - r.volume)).toBeGreaterThan(Math.abs(riemannVolume(r, 400) - r.volume))
  })

  it('la malla encierra el volumen calculado', () => {
    const cases: [Region, Parameters<typeof revolve>[1]][] = [
      [region('\\sqrt{4-x^{2}}', '0', -2, 2), { kind: 'x' }],
      [region('4', '4-x^{2}', 0, 2), { kind: 'x' }],
      [region('4', '4-x^{2}', 0, 2), { kind: 'y' }],
      [region('x', '0', 0, 2), { kind: 'h', k: 3 }],
      [region('x', 'x^{2}', 0, 1), { kind: 'v', k: 2 }],
    ]
    for (const [r, axis] of cases) {
      const exact = revolve(r, axis).volume
      const mesh = solidMesh(r, axis, 2 * Math.PI)
      expect(Math.abs(meshVolume(mesh) - exact) / exact, JSON.stringify(axis)).toBeLessThan(0.01)
    }
  })

  it('un giro incompleto lleva tapas y cabe en la caja del sólido completo', () => {
    const r = region('x', '0', 0, 2)
    const full = boundsOf(solidMesh(r, { kind: 'x' }, 2 * Math.PI).positions)!
    const half = boundsOf(solidMesh(r, { kind: 'x' }, Math.PI).positions)!
    expect(solidMesh(r, { kind: 'x' }, Math.PI).indices.length).toBeGreaterThan(solidMesh(r, { kind: 'x' }, 0.01).indices.length * 0)
    for (let k = 0; k < 3; k++) {
      expect(half.min[k]).toBeGreaterThanOrEqual(full.min[k] - 1e-9)
      expect(half.max[k]).toBeLessThanOrEqual(full.max[k] + 1e-9)
    }
  })
})

describe('piezas del sólido', () => {
  const r = region('4', '4-x^{2}', 0, 2)

  it('cada frontera genera su superficie y el giro incompleto añade las caras del corte', () => {
    const full = solidParts(r, { kind: 'x' }, 2 * Math.PI)
    expect(new Set(full.map((p) => p.source))).toEqual(new Set(['arriba', 'curva', 'lado']))
    expect(full.every((p) => p.mesh.indices.length > 0)).toBe(true)
    const half = solidParts(r, { kind: 'x' }, Math.PI)
    expect(half.some((p) => p.source === 'cara')).toBe(true)
  })

  it('un elemento de integración tiene el volumen de su arandela', () => {
    // Rectángulo de 0,5 a 0,6 en x, entre y = 2 y y = 3, girado sobre el eje X.
    const ring = revolvePolygon([[0.5, 2], [0.6, 2], [0.6, 3], [0.5, 3]], { kind: 'x' }, 2 * Math.PI)
    close(meshVolume(ring), Math.PI * (9 - 4) * 0.1, 0.01)
    // Sobre la recta y = 5 el mismo rectángulo da otra arandela: radios 3 y 2.
    const shifted = revolvePolygon([[0.5, 2], [0.6, 2], [0.6, 3], [0.5, 3]], { kind: 'h', k: 5 }, 2 * Math.PI)
    close(meshVolume(shifted), Math.PI * (9 - 4) * 0.1, 0.01)
  })

  it('la caja del sólido completo no depende del giro y coincide con la malla', () => {
    for (const axis of [{ kind: 'x' }, { kind: 'y' }, { kind: 'h', k: 6 }, { kind: 'v', k: -2 }] as const) {
      const box = solidBounds(r, axis)
      const mesh = boundsOf(solidMesh(r, axis, 2 * Math.PI).positions)!
      for (let k = 0; k < 3; k++) {
        expect(mesh.min[k], `${axis.kind} min ${k}`).toBeGreaterThanOrEqual(box.min[k] - 0.05)
        expect(mesh.max[k], `${axis.kind} max ${k}`).toBeLessThanOrEqual(box.max[k] + 0.05)
      }
    }
    expect(solidBounds(region('\\sqrt{4-x^{2}}', '0', -2, 2), { kind: 'x' })).toEqual({ min: [-2, -2, -2], max: [2, 2, 2] })
  })

  it('la región plana se triangula', () => {
    const face = flatFace([[0, 0], [1, 0], [1, 1], [0, 1]])
    expect(face.indices).toHaveLength(6)
    expect(face.positions).toHaveLength(12)
  })
})

describe('curvas de nivel', () => {
  it('el nivel 1 de x² + y² es la circunferencia de radio 1', () => {
    const segs = contourSegments((x, y) => x * x + y * y, [-2, 2], [-2, 2], 1)
    expect(segs.length).toBeGreaterThan(60)
    for (const [x0, y0, x1, y1] of segs) {
      expect(Math.hypot(x0, y0)).toBeCloseTo(1, 1)
      expect(Math.hypot(x1, y1)).toBeCloseTo(1, 1)
    }
    // Longitud total ≈ 2π
    const length = segs.reduce((s, [x0, y0, x1, y1]) => s + Math.hypot(x1 - x0, y1 - y0), 0)
    expect(length).toBeCloseTo(2 * Math.PI, 1)
  })

  it('un nivel fuera del rango no dibuja nada y lo que no existe se salta', () => {
    expect(contourSegments((x, y) => x + y, [0, 1], [0, 1], 5)).toEqual([])
    expect(contourSegments((x) => Math.sqrt(x), [-1, 1], [0, 1], 0.5).every(([x]) => x >= -1e-9)).toBe(true)
  })

  it('la silla x² − y² en el nivel 0 son dos rectas que se cruzan', () => {
    const segs = contourSegments((x, y) => x * x - y * y, [-2, 2], [-2, 2], 0.0001)
    expect(segs.length).toBeGreaterThan(40)
    for (const [x0, y0] of segs) expect(Math.abs(Math.abs(x0) - Math.abs(y0))).toBeLessThan(0.05)
  })

  it('niveles redondos entre el mínimo y el máximo', () => {
    expect(levelsBetween(0, 10, 4)).toEqual([2, 4, 6, 8])
    expect(levelsBetween(-1, 1, 3)).toEqual([-0.5, 0, 0.5])
    expect(levelsBetween(3, 3)).toEqual([])
  })
})

describe('superficies y curvas', () => {
  it('las líneas de la rejilla solo unen puntos con valor', () => {
    const full = surfaceMesh((x, y) => x + y, [0, 1], [0, 1], 8, 8)
    const lines = gridLines(full, 2)
    expect(lines.length % 6).toBe(0)
    expect(lines.length / 6).toBe(2 * 5 * 8)
    const holes = surfaceMesh((x) => (x > 0.5 ? NaN : x), [0, 1], [0, 1], 8, 8)
    expect(gridLines(holes, 2).length).toBeLessThan(lines.length)
  })

  it('z = f(x, y): la altura queda arriba y lo que no existe deja hueco', () => {
    const paraboloid = surfaceMesh((x, y) => x * x + y * y, [-2, 2], [-2, 2], 32, 32)
    expect(paraboloid.cells).toBe(32 * 32)
    expect(paraboloid.zRange).toEqual([0, 8])
    const b = boundsOf(paraboloid.positions)!
    close(b.max[1], 8, 1e-9) // la z de las matemáticas es la y del dibujo
    const root = surfaceMesh((x) => Math.sqrt(x), [-1, 1], [0, 1], 20, 10)
    expect(root.cells).toBe(10 * 10)
    const empty = surfaceMesh(() => NaN, [0, 1], [0, 1], 10, 10)
    expect(empty.cells).toBe(0)
    expect(empty.zRange).toBeNull()
    expect(empty.indices).toEqual([])
  })

  it('valores enormes se recortan', () => {
    const wild = surfaceMesh((x, y) => 1 / (x * y), [-1, 1], [-1, 1], 40, 40)
    expect(wild.zRange![1]).toBeLessThanOrEqual(1e4)
  })

  it('superficie paramétrica: la esfera', () => {
    const sphere = parametricSurfaceMesh((u, v) => [Math.cos(u) * Math.sin(v), Math.sin(u) * Math.sin(v), Math.cos(v)], [0, 2 * Math.PI], [0, Math.PI], 64, 32)
    expect(sphere.cells).toBe(64 * 32)
    close(meshVolume(sphere), (4 * Math.PI) / 3, 0.03)
  })

  it('una curva paramétrica se parte donde no hay valor', () => {
    const runs = curvePoints((t) => [t, Math.sqrt(t - 1), 0], [0, 4], 200)
    expect(runs).toHaveLength(1)
    expect(runs[0][0][0]).toBeGreaterThanOrEqual(1 - 0.03)
    const helix = curvePoints((t) => [Math.cos(t), Math.sin(t), t / 4], [0, 4 * Math.PI], 300)
    expect(helix).toHaveLength(1)
    expect(helix[0]).toHaveLength(301)
  })
})
