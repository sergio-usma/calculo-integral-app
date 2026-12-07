/* El sólido de revolución como contenido del escenario: sus superficies por frontera, las rebanadas, un elemento de
   integración que se puede mover y sacar, la región plana y el eje de giro. */
import { Group } from 'three'
import type { Vector2 } from 'three'
import type { BufferGeometry } from 'three'
import { bar, label, strokes, surface } from '../solid/scene'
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
  /** Rayos-x: sólido fantasma y, de frente, el área y los elementos juntos. */
  xray: boolean
  /** Sobre el elemento, los radios R (exterior) y r (interior) con su rótulo (la figura «Una arandela»). */
  radii?: boolean
  show: { region: boolean; solid: boolean; slices: boolean; element: boolean }
}

/** El rojo del área entre curvas en la gráfica plana (`Graficar.tsx`, `region.color`). */
const REGION_RED = '#f5b7b1'

export const INITIAL_VIEW: SolidView = { angle: 360, n: 8, pos: 0.5, gap: 0, pull: 0, colors: 'fondo', pure: false, xray: false, show: { region: true, solid: true, slices: false, element: false } }

const rect = (r: { x0: number; x1: number; y0: number; y1: number }): Point[] => [[r.x0, r.y0], [r.x1, r.y0], [r.x1, r.y1], [r.x0, r.y1]]

export function revolutionContent(region: Region, axisSpec: AxisSpec, rev: Revolution, view: SolidView, p: Palette, resolution: Vector2): Content {
  const group = new Group()
  const bounds = solidBounds(region, axisSpec)
  const { horizontal, c } = axisLine(axisSpec)
  const rad = (Math.max(0.01, view.angle) * Math.PI) / 180
  const radius = Math.max(bounds.max[2], 1e-6)
  const distance = (x: number, y: number, z: number) => Math.min(1, Math.hypot((horizontal ? y : x) - c, z) / radius)
  const translucent = view.show.slices || view.show.element
  const place = (mesh: Mesh, color: string, opacity: number, depth = false, layer?: 'behind' | 'front'): BufferGeometry | null => {
    if (!mesh.indices.length) return null
    const g = geometryOf(mesh, depth ? distance : undefined)
    group.add(surface(g, { color, opacity, depth, layer }))
    return g
  }

  if (view.show.solid || view.pure) {
    const opacity = view.xray && !view.pure ? 0.1 : translucent && !view.pure ? 0.3 : 1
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
      place(revolvePolygon(polygon, axisSpec, rad, 48), tint, view.xray ? 0.5 : 0.92)
    }
  }

  if (view.show.element) {
    const dt = (rev.to - rev.from) / 24
    const t0 = rev.from + (rev.to - rev.from - dt) * view.pos
    const mesh = revolvePolygon(rect(rev.strip(t0, t0 + dt)), axisSpec, rad, 72)
    const lift = view.pull * radius * 1.4
    for (let i = 2; i < mesh.positions.length; i += 3) mesh.positions[i] += lift
    place(mesh, p.element, view.xray ? 0.6 : 1)
  }

  if (view.radii && view.show.element) {
    // Los radios del elemento: desde el eje hasta cada borde de la franja, en el plano de la región.
    const dt = (rev.to - rev.from) / 24
    const t0 = rev.from + (rev.to - rev.from - dt) * view.pos
    const r = rev.strip(t0, t0 + dt)
    const mid = horizontal ? (r.x0 + r.x1) / 2 : (r.y0 + r.y1) / 2
    const [a, b] = horizontal ? [r.y0, r.y1] : [r.x0, r.x1]
    const [outer, inner] = Math.abs(a - c) >= Math.abs(b - c) ? [a, b] : [b, a]
    const at = (v: number, z = 0.02): [number, number, number] => (horizontal ? [mid, v, z] : [v, mid, z])
    const size = Math.max(bounds.max[0] - bounds.min[0], bounds.max[1] - bounds.min[1]) * 0.09
    group.add(bar(at(c), at(outer), p.radius, size * 0.06))
    if (Math.abs(inner - c) > 1e-6) group.add(bar(at(c, 0.04), at(inner, 0.04), p.curva, size * 0.06))
    const near = (v: number, dx: number): [number, number, number] => (horizontal ? [mid + dx, v, 0.05] : [v, mid + dx, 0.05])
    group.add(label('R', near(c + (outer - c) * 0.55, size * 0.7), p.radius, '#ffffff', size))
    if (Math.abs(inner - c) > 1e-6) group.add(label('r', near(c + (inner - c) * 0.5, -size * 0.7), p.curva, '#ffffff', size))
  }

  // El área siempre se dibuja, pero detrás de lo demás: los discos y arandelas se pintan encima y el 2D no los atraviesa.
  // En rayos-x, al revés: encima de todo, para leerla junto a los elementos.
  if ((view.show.region || view.xray) && !view.pure) {
    const flat = flatFace(outline(region))
    // La región plana, del mismo rojo que su área en «Región plana» (Plano): se reconoce en las dos vistas.
    place(flat, REGION_RED, view.xray ? 0.8 : 0.55, false, view.xray ? 'front' : 'behind')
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
