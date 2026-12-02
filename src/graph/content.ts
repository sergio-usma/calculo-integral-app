/* Constructores de contenido para el escenario: reciben mallas y paleta y devuelven un grupo listo para dibujar. */
import { BufferGeometry, EdgesGeometry, Float32BufferAttribute, Group, Vector2 } from 'three'
import { depthColor, strokes, surface } from '../solid/scene'
import type { Palette } from '../solid/scene'
import { boundsOf } from './meshes'
import type { Mesh } from './meshes'
import { PLANE_AXES } from './stage'
import type { Content } from './stage'

/** Malla → geometría de three. Con `tOf` (de 0 a 1 en cada punto) cada vértice se pinta de oscuro a claro. */
export function geometryOf(mesh: Mesh, tOf?: (x: number, y: number, z: number) => number): BufferGeometry {
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(mesh.positions, 3))
  g.setIndex(mesh.indices)
  g.computeVertexNormals()
  if (tOf) {
    const colors: number[] = []
    for (let i = 0; i < mesh.positions.length; i += 3) {
      const c = depthColor(tOf(mesh.positions[i], mesh.positions[i + 1], mesh.positions[i + 2]))
      colors.push(c.r, c.g, c.b)
    }
    g.setAttribute('color', new Float32BufferAttribute(colors, 3))
  }
  return g
}

export interface MeshLook {
  color: string
  opacity?: number
  /** Pinta según la altura (de oscuro a claro) en vez de un solo color. */
  byHeight?: boolean
  /** Aristas vivas (donde la superficie se dobla). */
  edges?: boolean
}

/** Una o varias mallas como contenido. */
export function meshContent(meshes: { mesh: Mesh; look: MeshLook }[], p: Palette, axes = PLANE_AXES, resolution?: Vector2): Content {
  const group = new Group()
  const all: number[] = []
  for (const { mesh } of meshes) for (const v of mesh.positions) all.push(v)
  const bounds = boundsOf(all)
  for (const { mesh, look } of meshes) {
    if (!mesh.indices.length) continue
    const lo = bounds?.min[1] ?? 0
    const hi = bounds?.max[1] ?? 1
    const byHeight = look.byHeight && bounds ? (_x: number, y: number) => (hi > lo ? (y - lo) / (hi - lo) : 0.5) : undefined
    const g = geometryOf(mesh, byHeight)
    group.add(surface(g, { color: look.color, opacity: look.opacity ?? 1, depth: !!byHeight }))
    if (look.edges && resolution) {
      const edges = new EdgesGeometry(g, 25)
      group.add(strokes(Array.from(edges.getAttribute('position').array), p.ink, 1.2, resolution, 0.55))
      edges.dispose()
    }
  }
  return { group, bounds, axes }
}
