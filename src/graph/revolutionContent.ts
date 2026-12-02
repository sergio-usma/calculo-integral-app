/* El sólido de revolución como contenido del escenario: sus superficies por frontera, las rebanadas, un elemento de
   integración que se puede mover y sacar, la región plana y el eje de giro. */
import { Group } from 'three'
import type { Vector2 } from 'three'
import type { BufferGeometry } from 'three'
import { strokes, surface } from '../solid/scene'
import type { Palette } from '../solid/scene'
import { geometryOf } from './content'
import { boundsOf, flatFace, outline, revolvePolygon, solidBounds, solidParts } from './meshes'
import type { Mesh, Point } from './meshes'
import { axisLine } from './revolution'
import type { AxisSpec, Region, Revolution } from './revolution'
import { PLANE_AXES } from './stage'
import type { Content } from './stage'

export type Colors = 'partes' | 'fondo' | 'uno'

export interface SolidView {
  /** Ángulo girado, en grados. */
  angle: number
  /** Cantidad de rebanadas. */
  n: number
  /** Posición del elemento, de 0 a 1. */
  pos: number
  /** Separación entre rebanadas, de 0 a 1. */
  gap: number
  /** Cuánto se saca el elemento, de 0 a 1. */
  pull: number
  colors: Colors
  /** Solo el sólido, como una pieza en vitrina. */
  pure: boolean
  show: { region: boolean; solid: boolean; slices: boolean; element: boolean }
}

export const INITIAL_VIEW: SolidView = { angle: 360, n: 8, pos: 0.5, gap: 0, pull: 0, colors: 'partes', pure: false, show: { region: true, solid: true, slices: false, element: false } }

const rect = (r: { x0: number; x1: number; y0: number; y1: number }): Point[] => [[r.x0, r.y0], [r.x1, r.y0], [r.x1, r.y1], [r.x0, r.y1]]

export function revolutionContent(region: Region, axisSpec: AxisSpec, rev: Revolution, view: SolidView, p: Palette, resolution: Vector2): Content {
  const group = new Group()
  const bounds = solidBounds(region, axisSpec)
  const { horizontal, c } = axisLine(axisSpec)
  const rad = (Math.max(0.01, view.angle) * Math.PI) / 180
  const radius = Math.max(bounds.max[2], 1e-6)
  const distance = (x: number, y: number, z: number) => Math.min(1, Math.hypot((horizontal ? y : x) - c, z) / radius)
  const translucent = view.show.slices || view.show.element
  const place = (mesh: Mesh, color: string, opacity: number, depth = false): BufferGeometry | null => {
    if (!mesh.indices.length) return null
    const g = geometryOf(mesh, depth ? distance : undefined)
    group.add(surface(g, { color, opacity, depth }))
    return g
  }

  if (view.show.solid || view.pure) {
    const opacity = translucent && !view.pure ? 0.3 : 1
    for (const { source, mesh } of solidParts(region, axisSpec, rad)) {
      if (view.colors === 'uno') place(mesh, p.uno, opacity)
      else if (view.colors === 'fondo') place(mesh, '#ffffff', opacity, true)
      else place(mesh, p[source], opacity)
    }
  }

  if (view.show.slices) {
    const w = (rev.to - rev.from) / view.n
    for (let i = 0; i < view.n; i++) {
      const t0 = rev.from + w * i
      const polygon = rect(rev.strip(t0, t0 + w * (1 - 0.85 * view.gap)))
      const tint = i % 2 ? p.element : p.uno
      place(revolvePolygon(polygon, axisSpec, rad, 48), tint, 0.92)
    }
  }

  if (view.show.element) {
    const dt = (rev.to - rev.from) / 24
    const t0 = rev.from + (rev.to - rev.from - dt) * view.pos
    const mesh = revolvePolygon(rect(rev.strip(t0, t0 + dt)), axisSpec, rad, 72)
    const lift = view.pull * radius * 1.4
    for (let i = 2; i < mesh.positions.length; i += 3) mesh.positions[i] += lift
    place(mesh, p.element, 1)
  }

  if (view.show.region && !view.pure) {
    const flat = flatFace(outline(region))
    place(flat, p.element, 0.55)
    const edge = outline(region)
    const lines = edge.flatMap((pt, i) => {
      const q = edge[(i + 1) % edge.length]
      return [pt[0], pt[1], 0, q[0], q[1], 0]
    })
    group.add(strokes(lines, p.ink, 2, resolution, 0.8))
  }

  if (!view.pure) {
    // El eje de giro, en rojo, un poco más largo que el sólido.
    const pad = Math.max(bounds.max[0] - bounds.min[0], bounds.max[1] - bounds.min[1]) * 0.08
    const line = horizontal ? [bounds.min[0] - pad, c, 0, bounds.max[0] + pad, c, 0] : [c, bounds.min[1] - pad, 0, c, bounds.max[1] + pad, 0]
    group.add(strokes(line, p.axis, 3, resolution))
  }
  const box = boundsOf([...bounds.min, ...bounds.max])
  return { group, bounds: box, axes: PLANE_AXES, bare: view.pure }
}
