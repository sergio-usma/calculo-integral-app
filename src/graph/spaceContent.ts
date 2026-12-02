/* Contenido del escenario para superficies z = f(x, y), superficies paramétricas y curvas en el espacio. */
import { Group } from 'three'
import type { Vector2 } from 'three'
import { strokes, surface } from '../solid/scene'
import type { Palette } from '../solid/scene'
import { contourSegments } from './contours'
import { geometryOf } from './content'
import { gridLines, toScene } from './meshes'
import type { Bounds, SurfaceMesh, Vec } from './meshes'
import { SPACE_AXES } from './stage'
import type { Content } from './stage'

export interface SurfaceLook {
  colors: 'altura' | 'uno'
  wire: boolean
  /** Plano de corte z = valor, con su curva de nivel resaltada (solo para z = f(x, y)). */
  cut: number | null
}

/** La caja de lo que tiene valor (los vértices sin valor no cuentan). */
export function validBounds(mesh: SurfaceMesh): Bounds | null {
  const min: Vec = [Infinity, Infinity, Infinity]
  const max: Vec = [-Infinity, -Infinity, -Infinity]
  mesh.ok.forEach((good, k) => {
    if (!good) return
    for (let c = 0; c < 3; c++) {
      min[c] = Math.min(min[c], mesh.positions[k * 3 + c])
      max[c] = Math.max(max[c], mesh.positions[k * 3 + c])
    }
  })
  return Number.isFinite(min[0]) ? { min, max } : null
}

const union = (a: Bounds, b: Bounds): Bounds => ({ min: a.min.map((v, k) => Math.min(v, b.min[k])) as Vec, max: a.max.map((v, k) => Math.max(v, b.max[k])) as Vec })

export interface Domain {
  x: [number, number]
  y: [number, number]
}

export function surfaceContent(mesh: SurfaceMesh, look: SurfaceLook, p: Palette, resolution: Vector2, f?: (x: number, y: number) => number, domain?: Domain): Content | null {
  let bounds = validBounds(mesh)
  if (!bounds) return null
  const group = new Group()
  const lo = bounds.min[1]
  const hi = bounds.max[1]
  const byHeight = look.colors === 'altura' ? (_x: number, y: number) => (hi > lo ? (y - lo) / (hi - lo) : 0.5) : undefined
  group.add(surface(geometryOf(mesh, byHeight), { color: p.uno, opacity: look.cut === null ? 1 : 0.88, depth: !!byHeight }))
  if (look.wire) {
    const every = Math.max(1, Math.round(Math.max(mesh.size[0], mesh.size[1]) / 18))
    group.add(strokes(gridLines(mesh, every), p.ink, 1, resolution, 0.22))
  }
  if (look.cut !== null && f && domain) {
    const z = look.cut
    const corner = (x: number, y: number) => toScene(x, y, z)
    const quad = [corner(domain.x[0], domain.y[0]), corner(domain.x[1], domain.y[0]), corner(domain.x[1], domain.y[1]), corner(domain.x[0], domain.y[1])]
    group.add(surface(geometryOf({ positions: quad.flat(), indices: [0, 1, 2, 0, 2, 3] }), { color: p.element, opacity: 0.32, depth: false }))
    const line = contourSegments(f, domain.x, domain.y, z, 140).flatMap(([x0, y0, x1, y1]) => [...corner(x0, y0), ...corner(x1, y1)])
    if (line.length) group.add(strokes(line, p.axis, 3.5, resolution))
    bounds = union(bounds, { min: [domain.x[0], z, -domain.y[1]], max: [domain.x[1], z, -domain.y[0]] })
  }
  return { group, bounds, axes: SPACE_AXES }
}

/** Una o varias curvas en el espacio (cada tramo es una lista de puntos del dibujo). */
export function curveContent(runs: Vec[][], p: Palette, resolution: Vector2): Content | null {
  if (!runs.length) return null
  const group = new Group()
  const min: Vec = [Infinity, Infinity, Infinity]
  const max: Vec = [-Infinity, -Infinity, -Infinity]
  const segments: number[] = []
  for (const run of runs)
    run.forEach((pt, i) => {
      for (let c = 0; c < 3; c++) {
        min[c] = Math.min(min[c], pt[c])
        max[c] = Math.max(max[c], pt[c])
      }
      if (i) segments.push(...run[i - 1], ...pt)
    })
  group.add(strokes(segments, p.curva, 4, resolution))
  return { group, bounds: { min, max }, axes: SPACE_AXES }
}
