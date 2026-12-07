/* Escena 3D de la región, su elemento de integración y el sólido. Dibuja solo cuando algo cambia,
   salvo mientras gira como en una vitrina. */
import {
  BackSide, BufferGeometry, CanvasTexture, Color, ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide, EdgesGeometry,
  Float32BufferAttribute, FrontSide, Group, HemisphereLight, Line, LineBasicMaterial, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PerspectiveCamera, PlaneGeometry, SRGBColorSpace, Scene, Shape, ShapeGeometry, Sprite, SpriteMaterial, Vector2, Vector3, WebGLRenderer,
} from 'three'
import type { Material, Object3D, Side as FaceSide } from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js'
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js'
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js'
import { SETUPS, rectOutline, rectSides, regionOutline, regionSides, slices } from '../engine/finalboss'
import type { Axis, Method, Side, Source } from '../engine/finalboss'
import { caps, merge, outlineOf, radiusOf, rotate, sweep } from './meshes'
import type { Point, Mesh as Geometry } from './meshes'

/** Cómo se colorea: por la frontera que genera cada superficie, por distancia al eje o de un solo color. */
export type ColorMode = 'partes' | 'fondo' | 'uno'

export interface SolidConfig {
  axis: Axis
  method: Method
  /** Ángulo girado, en grados. */
  angle: number
  /** Cantidad de rebanadas de la suma. */
  n: number
  /** Posición del elemento destacado, de 0 a 1 en la variable de integración. */
  pos: number
  colors: ColorMode
  /** Separación entre rebanadas, de 0 a 1. */
  gap: number
  /** Cuánto se saca el elemento fuera del sólido, de 0 a 1. */
  pull: number
  /** Solo el sólido, como una pieza en vitrina: sin ejes, región ni rótulos. */
  pure: boolean
  show: { region: boolean; solid: boolean; slices: boolean; element: boolean; labels: boolean }
}

export interface Palette {
  bg: string
  ink: string
  curva: string
  arriba: string
  lado: string
  cara: string
  uno: string
  element: string
  radius: string
  axis: string
}

/** Colores fijos para las imágenes que van al informe impreso: siempre sobre blanco. */
export const PAPER: Palette = { bg: '#ffffff', ink: '#22262e', curva: '#2f6bd8', arriba: '#d6453d', lado: '#1f9d8b', cara: '#f0b43c', uno: '#4f78d1', element: '#f08a00', radius: '#7a1f7a', axis: '#a8322e' }

export type ViewName = 'iso' | 'frente' | 'eje'

const RAD = Math.PI / 180
const FOV = 28
const DISTANCE = 25
/** Centro de cada sólido. La distancia de la cámara es la misma: los dos se ven a la misma escala. */
const CENTER: Record<Axis, [number, number, number]> = { x: [0.9, 0, 0], y: [0, 1.9, 0] }
const MAX_RADIUS: Record<Axis, number> = { x: 4, y: 2 }
/** De cerca del eje (oscuro) a lejos (claro). */
export const DEPTH = ['#3b1c6b', '#2f5fae', '#1f9d8b', '#8bc34a', '#ffd54a']

function viewDirection(axis: Axis, view: ViewName): Vector3 {
  if (view === 'frente') return new Vector3(0, 0, 1)
  // «Desde el eje»: mirando a lo largo de él, desde el lado abierto del hueco.
  if (view === 'eje') return axis === 'x' ? new Vector3(-1, 0.0001, 0.0001) : new Vector3(0.0001, -1, 0.02)
  return (axis === 'x' ? new Vector3(-0.85, 0.5, 1) : new Vector3(0.75, 0.75, 1)).normalize()
}

export function depthColor(t: number): Color {
  const x = Math.min(0.999, Math.max(0, t)) * (DEPTH.length - 1)
  const i = Math.floor(x)
  return new Color(DEPTH[i]).lerp(new Color(DEPTH[i + 1]), x - i)
}

function geometry(mesh: Geometry, axis: Axis): BufferGeometry {
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(mesh.positions, 3))
  g.setIndex(mesh.indices)
  g.computeVertexNormals()
  // Color de profundidad: cada vértice según su distancia al eje de giro.
  const colors: number[] = []
  for (let i = 0; i < mesh.positions.length; i += 3) {
    const x = mesh.positions[i]
    const y = mesh.positions[i + 1]
    const z = mesh.positions[i + 2]
    const c = depthColor((axis === 'x' ? Math.hypot(y, z) : Math.hypot(x, z)) / MAX_RADIUS[axis])
    colors.push(c.r, c.g, c.b)
  }
  g.setAttribute('color', new Float32BufferAttribute(colors, 3))
  return g
}

export interface Paint {
  color: string
  opacity: number
  depth: boolean
  side?: FaceSide
  /** `behind`: se pinta antes que lo demás translúcido (nada suyo tapa lo que va delante). `front`: encima de todo, sin ocultarse tras el sólido. */
  layer?: 'behind' | 'front'
}

const material = ({ color, opacity, depth, side = DoubleSide, layer }: Paint) =>
  new MeshStandardMaterial({ color: new Color(depth ? '#ffffff' : color), vertexColors: depth, roughness: 0.42, metalness: 0.08, side, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 && !layer, depthTest: layer !== 'front' })

/** Una superficie; si es translúcida se pinta primero por dentro y luego por fuera, para que no se mezclen mal. */
export function surface(g: BufferGeometry, paint: Paint): Object3D {
  if (paint.opacity >= 1 && !paint.layer) return new Mesh(g, material(paint))
  const group = new Group()
  const base = paint.layer === 'behind' ? -3 : paint.layer === 'front' ? 10 : 0
  for (const [side, order] of [[BackSide, 1], [FrontSide, 2]] as const) {
    const mesh = new Mesh(g, material({ ...paint, side }))
    mesh.renderOrder = base + order
    group.add(mesh)
  }
  return group
}

/** Líneas gruesas y nítidas (los navegadores no engrosan las líneas corrientes de WebGL). */
export function strokes(segments: number[], color: string, width: number, resolution: Vector2, opacity = 1): LineSegments2 {
  const g = new LineSegmentsGeometry()
  g.setPositions(segments)
  const m = new LineMaterial({ color: new Color(color).getHex(), linewidth: width, transparent: opacity < 1, opacity })
  m.resolution.copy(resolution)
  return new LineSegments2(g, m)
}

export const chain = (points: [number, number, number][]) => points.slice(1).flatMap((p, i) => [...points[i], ...p])

/** Circunferencia (o arco) que dibuja una esquina al girar. */
function ring(point: Point, axis: Axis, angle: number): number[] {
  if (radiusOf(point, axis) < 1e-6 || angle <= 0) return []
  const steps = Math.max(8, Math.ceil((128 * angle) / (2 * Math.PI)))
  return chain(Array.from({ length: steps + 1 }, (_, i) => rotate(point, axis, (angle * i) / steps)))
}

export function line(points: [number, number, number][], color: string): Line {
  const g = new BufferGeometry().setFromPoints(points.map((p) => new Vector3(...p)))
  return new Line(g, new LineBasicMaterial({ color: new Color(color) }))
}

export function bar(from: [number, number, number], to: [number, number, number], color: string, radius = 0.045): Mesh {
  const a = new Vector3(...from)
  const b = new Vector3(...to)
  const d = b.clone().sub(a)
  const m = new Mesh(new CylinderGeometry(radius, radius, d.length(), 12), new MeshBasicMaterial({ color: new Color(color) }))
  m.position.copy(a).addScaledVector(d, 0.5)
  m.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), d.normalize())
  return m
}

/** Rótulo que siempre mira a la cámara y queda dentro de la imagen exportada. */
export function label(text: string, at: [number, number, number], color: string, halo: string, size = 0.6): Sprite {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  const font = 'italic 700 96px "Times New Roman", serif'
  ctx.font = font
  canvas.width = Math.ceil(ctx.measureText(text).width) + 32
  canvas.height = 124
  ctx.font = font
  ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'
  ctx.lineWidth = 16
  ctx.strokeStyle = halo
  ctx.strokeText(text, 16, 64)
  ctx.fillStyle = color
  ctx.fillText(text, 16, 64)
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace // sin esto los colores salen lavados
  const sprite = new Sprite(new SpriteMaterial({ map, depthTest: false, transparent: true }))
  sprite.scale.set((size * canvas.width) / canvas.height, size, 1)
  sprite.position.set(...at)
  sprite.renderOrder = 10
  return sprite
}

/** Sombra suave bajo la pieza en vitrina. */
function shadow(axis: Axis): Mesh {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const ctx = canvas.getContext('2d')!
  const fade = ctx.createRadialGradient(128, 128, 10, 128, 128, 126)
  fade.addColorStop(0, 'rgba(0,0,0,0.34)')
  fade.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = fade
  ctx.fillRect(0, 0, 256, 256)
  const mesh = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: new CanvasTexture(canvas), transparent: true, depthWrite: false }))
  mesh.rotation.x = -Math.PI / 2
  const [w, d] = axis === 'x' ? [5, 11] : [7, 7]
  mesh.scale.set(w, d, 1)
  mesh.position.set(axis === 'x' ? 1 : 0, axis === 'x' ? -4.5 : -0.45, 0)
  return mesh
}

function axes(axis: Axis, p: Palette): Group {
  const g = new Group()
  const ends: [Axis | 'z', [number, number, number], [number, number, number]][] = [
    ['x', [-4.8, 0, 0], [5.2, 0, 0]],
    ['y', [0, -4.8, 0], [0, 5.4, 0]],
    ['z', [0, 0, -4.8], [0, 0, 5.2]],
  ]
  for (const [name, from, to] of ends) {
    // En el giro sobre Y no hay nada por debajo: el eje vertical se acorta.
    const start: [number, number, number] = axis === 'y' && name === 'y' ? [0, -1, 0] : from
    const turning = name === axis
    g.add(turning ? bar(start, to, p.axis, 0.05) : line([start, to], p.ink))
    const dir = new Vector3(...to).sub(new Vector3(...start)).normalize()
    const tip = new Mesh(new ConeGeometry(0.12, 0.38, 16), new MeshBasicMaterial({ color: new Color(turning ? p.axis : p.ink) }))
    tip.position.set(...to)
    tip.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), dir)
    g.add(tip)
    const at = new Vector3(...to).addScaledVector(dir, 0.45)
    g.add(label(name.toUpperCase(), [at.x, at.y, at.z], turning ? p.axis : p.ink, p.bg))
  }
  for (const [text, at] of [['2', [2, -0.35, 0]], ['4', [-0.35, 4, 0]]] as [string, [number, number, number]][]) {
    g.add(label(text, at, p.ink, p.bg, 0.45))
  }
  return g
}

/** Cara plana de un contorno en el plano z = 0. */
const face = (pts: Point[]) => new ShapeGeometry(new Shape(pts.map(([x, y]) => new Vector2(x, y))))

interface Look {
  opacity: number
  /** Aclara u oscurece, para distinguir rebanadas vecinas. */
  shade?: number
  tint?: string
}

const meshesOf = (sides: Side[], axis: Axis, angle: number, segments: number): [Source, Geometry][] => [
  ...sides.map((s): [Source, Geometry] => [s.source, sweep(s.path, axis, angle, segments)]),
  ['cara', caps(outlineOf(sides.map((s) => s.path)), axis, angle)],
]

/** Un contorno girado: una superficie por cada frontera, con su color, más las caras del corte. */
function turned(sides: Side[], c: SolidConfig, p: Palette, segments: number, look: Look): Group {
  const group = new Group()
  for (const [source, mesh] of meshesOf(sides, c.axis, c.angle * RAD, segments)) {
    if (!mesh.indices.length) continue
    const base = new Color(look.tint ?? (c.colors === 'uno' ? p.uno : p[source]))
    if (look.shade) base.offsetHSL(0, 0, look.shade)
    group.add(surface(geometry(mesh, c.axis), { color: `#${base.getHexString()}`, opacity: look.opacity, depth: c.colors === 'fondo' && !look.tint }))
  }
  return group
}

/** Aristas vivas de un contorno girado. */
function edgesOf(sides: Side[], c: SolidConfig): number[] {
  const mesh = merge(meshesOf(sides, c.axis, c.angle * RAD, 96).map(([, m]) => m))
  const solid = geometry(mesh, c.axis)
  const edges = new EdgesGeometry(solid, 25)
  const positions = Array.from(edges.getAttribute('position').array)
  edges.dispose()
  solid.dispose()
  return positions
}

function content(c: SolidConfig, p: Palette, resolution: Vector2): Group {
  const root = new Group()
  const s = SETUPS[c.axis][c.method]
  const angle = c.angle * RAD
  const outline = regionOutline()
  const flat = (pts: Point[], z = 0): [number, number, number][] => pts.map(([x, y]) => [x, y, z])
  const show = c.pure ? { region: false, solid: true, slices: false, element: false, labels: false } : c.show
  /** Un paso a lo largo del eje de giro. */
  const along = (d: number): [number, number, number] => (c.axis === 'x' ? [d, 0, 0] : [0, d, 0])

  if (c.pure) root.add(shadow(c.axis))
  else root.add(axes(c.axis, p))

  if (show.region) {
    root.add(new Mesh(face(outline), new MeshBasicMaterial({ color: new Color(p.element), side: DoubleSide, transparent: true, opacity: 0.22, depthWrite: false })))
    for (const side of regionSides()) root.add(strokes(chain(flat(side.path)), p[side.source], 3.5, resolution))
  }

  if (show.solid && angle > 0) {
    const faded = !c.pure && (show.slices || show.element)
    root.add(turned(regionSides(96), c, p, 180, { opacity: faded ? 0.2 : 1 }))
    const corners: Point[] = [[0, 4], [2, 4], [2, 0]]
    const edges = corners.flatMap((corner) => ring(corner, c.axis, angle))
    if (angle < 2 * Math.PI - 1e-6) {
      for (const theta of [0, angle]) edges.push(...chain([...outline, outline[0]].map((pt) => rotate(pt, c.axis, theta))))
    }
    if (edges.length) root.add(strokes(edges, p.ink, 1.6, resolution, faded ? 0.4 : 0.8))
  }

  if (show.slices && angle > 0) {
    const step = (4.2 * c.gap * (c.axis === 'y' ? 1.3 : 1)) / Math.max(1, c.n - 1)
    slices(s, c.n).forEach((r, i) => {
      const group = turned(rectSides(r, s.variable), c, p, 128, { opacity: show.element ? 0.3 : 1, shade: i % 2 ? 0.09 : -0.02 })
      group.position.set(...along((i - (c.n - 1) / 2) * step))
      if (c.n <= 40) {
        const corners = rectOutline(r).flatMap((corner) => ring(corner, c.axis, angle))
        if (corners.length) group.add(strokes(corners, p.ink, 1.1, resolution, 0.55))
      }
      root.add(group)
    })
  }

  if (show.element) {
    const w = (s.to - s.from) / Math.max(c.n, 8)
    const t0 = s.from + (s.to - s.from - w) * c.pos
    const r = s.rect(t0, t0 + w)
    const box = rectOutline(r)
    // El rectángulo que se gira, siempre visible en el plano.
    root.add(new Mesh(face(box), new MeshBasicMaterial({ color: new Color(p.element), side: DoubleSide })))
    root.add(strokes(chain(flat([...box, box[0]])), p.ink, 2, resolution))
    if (angle > 0) {
      const sides = rectSides(r, s.variable)
      const group = turned(sides, c, p, 160, { opacity: c.pull > 0 ? 1 : 0.9, tint: c.colors === 'uno' ? p.element : undefined })
      const edges = edgesOf(sides, c)
      if (edges.length) group.add(strokes(edges, p.ink, 1.8, resolution))
      // Sacado del sólido, viaja a lo largo del eje hasta quedar aparte.
      const reach = c.axis === 'x' ? -(r.x1 + 2.2) : 5.4 - r.y0
      group.position.set(...along(reach * c.pull))
      root.add(group)
    }
    if (show.labels) {
      const t = t0 + w / 2
      const size = s.size(t)
      const mid = { x: (r.x0 + r.x1) / 2, y: (r.y0 + r.y1) / 2 }
      const add = (text: string, from: [number, number, number], to: [number, number, number], side: [number, number]) => {
        if (new Vector3(...from).distanceTo(new Vector3(...to)) < 0.05) return
        root.add(bar(from, to, p.radius))
        root.add(label(text, [(from[0] + to[0]) / 2 + side[0], (from[1] + to[1]) / 2 + side[1], 0.15], p.radius, p.bg, 0.7))
      }
      if ('R' in size) {
        // Radios desde el eje de giro: separados para que uno no tape al otro.
        if (c.axis === 'x') {
          add('R', [t - 0.12, 0, 0.05], [t - 0.12, size.R, 0.05], [-0.4, 0.9])
          add('r', [t + 0.12, 0, 0.05], [t + 0.12, size.r, 0.05], [0.4, 0])
        } else {
          add('R', [0, t + 0.12, 0.05], [size.R, t + 0.12, 0.05], [0.4, 0.45])
          add('r', [0, t - 0.12, 0.05], [size.r, t - 0.12, 0.05], [-0.2, -0.45])
        }
      } else if (c.axis === 'x') {
        add('radio', [mid.x, 0, 0.05], [mid.x, size.radius, 0.05], [0.75, -0.15])
        add('h', [r.x0, size.radius, 0.1], [r.x1, size.radius, 0.1], [0, 0.5])
      } else {
        add('radio', [0, mid.y, 0.05], [size.radius, mid.y, 0.05], [0, -0.45])
        add('h', [size.radius, r.y0, 0.1], [size.radius, r.y1, 0.1], [0.42, 0])
      }
    }
  }
  return root
}

export function free(object: Object3D) {
  object.traverse((o) => {
    const m = o as Mesh
    // Los sprites comparten una geometría interna de three: solo se liberan su textura y su material.
    if (m.geometry && !(o instanceof Sprite)) m.geometry.dispose()
    const materials: Material[] = Array.isArray(m.material) ? m.material : m.material ? [m.material] : []
    for (const mat of materials) {
      ;(mat as SpriteMaterial).map?.dispose()
      mat.dispose()
    }
  })
}

export interface Stage3D {
  update: (config: SolidConfig, palette: Palette) => void
  setView: (axis: Axis, view: ViewName) => void
  resize: (width: number, height: number) => void
  zoom: (factor: number) => void
  /** Giro lento y continuo alrededor del sólido. */
  spin: (on: boolean) => void
  toPNG: () => string
  dispose: () => void
}

/** `null` si el navegador no puede dibujar en 3D. */
export function createStage(canvas: HTMLCanvasElement, interactive = true): Stage3D | null {
  let renderer: WebGLRenderer
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true })
  } catch {
    return null
  }
  const scene = new Scene()
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 200)
  // Cielo y suelo dan volumen; la luz principal, la de relleno y la de contorno marcan la curvatura.
  scene.add(new HemisphereLight(0xffffff, 0x8890a0, 1.7))
  const key = new DirectionalLight(0xffffff, 1.7)
  key.position.set(-4, 6, 7)
  const fill = new DirectionalLight(0xdfe8ff, 0.5)
  fill.position.set(7, -1, 3)
  const rim = new DirectionalLight(0xffffff, 0.8)
  rim.position.set(2, 4, -8)
  camera.add(key, fill, rim)
  scene.add(camera)
  const target = new Vector3()
  const resolution = new Vector2(1, 1)
  let aspect = 1
  let group: Group | null = null
  let axis: Axis | null = null
  let controls: OrbitControls | null = null
  let frame = 0
  let last = 0
  const render = () => renderer.render(scene, camera)
  if (interactive) {
    controls = new OrbitControls(camera, canvas)
    controls.minDistance = 8
    controls.maxDistance = 80
    controls.autoRotateSpeed = 1.4 // una vuelta en algo más de 40 segundos
    controls.addEventListener('change', render)
  }

  const turn = (now: number) => {
    controls!.update(Math.min(0.1, (now - last) / 1000))
    last = now
    frame = requestAnimationFrame(turn)
  }

  /** En una vista angosta la cámara se aleja para que quepa a lo ancho. */
  const distance = () => DISTANCE * Math.max(1, 1.05 / aspect)

  const setView = (next: Axis, view: ViewName) => {
    target.set(...CENTER[next])
    camera.position.copy(viewDirection(next, view).normalize().multiplyScalar(distance()).add(target))
    camera.up.set(0, 1, 0)
    camera.lookAt(target)
    if (controls) {
      controls.target.copy(target)
      controls.update()
    }
    render()
  }

  return {
    update(config, palette) {
      if (group) {
        scene.remove(group)
        free(group)
      }
      renderer.setClearColor(new Color(palette.bg))
      group = content(config, palette, resolution)
      scene.add(group)
      if (axis !== config.axis) {
        axis = config.axis
        setView(axis, 'iso')
      } else render()
    },
    setView,
    resize(width, height) {
      if (!width || !height) return
      const before = distance()
      aspect = width / height
      // Se dibuja con más puntos de los que se ven: bordes limpios también en pantallas corrientes.
      renderer.setPixelRatio(interactive ? Math.min(2.5, Math.max(1.5, window.devicePixelRatio || 1)) : 1)
      renderer.setSize(width, height, false)
      resolution.set(width, height)
      group?.traverse((o) => {
        const m = (o as Mesh).material
        if (m instanceof LineMaterial) m.resolution.copy(resolution)
      })
      camera.aspect = aspect
      camera.updateProjectionMatrix()
      camera.position.sub(target).multiplyScalar(distance() / before).add(target)
      render()
    },
    zoom(factor) {
      const offset = camera.position.clone().sub(target)
      offset.setLength(Math.min(80, Math.max(8, offset.length() * factor)))
      camera.position.copy(target).add(offset)
      controls?.update()
      render()
    },
    spin(on) {
      if (!controls) return
      cancelAnimationFrame(frame)
      controls.autoRotate = on
      if (!on) return
      last = performance.now()
      frame = requestAnimationFrame(turn)
    },
    toPNG() {
      render()
      return canvas.toDataURL('image/png')
    },
    dispose() {
      cancelAnimationFrame(frame)
      controls?.dispose()
      if (group) free(group)
      renderer.dispose()
      if (!interactive) renderer.forceContextLoss()
    },
  }
}

/** Imágenes fijas, sin mostrar nada en pantalla (para el informe). Un solo contexto 3D para todas. */
export function snapshots(configs: SolidConfig[], view: ViewName, width = 1400, height = 1050): string[] | null {
  const stage = createStage(document.createElement('canvas'), false)
  if (!stage) return null
  stage.resize(width, height)
  const images = configs.map((config) => {
    stage.update(config, PAPER)
    stage.setView(config.axis, view)
    return stage.toPNG()
  })
  stage.dispose()
  return images
}
