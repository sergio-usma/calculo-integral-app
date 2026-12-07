/* Escenario 3D general de «Graficar»: pone cualquier contenido a la vista, lo mira desde siete vistas fijas
   y lo exporta como imagen. Dibuja solo cuando algo cambia, salvo mientras gira como en una vitrina. */
import { Color, DirectionalLight, Group, HemisphereLight, PerspectiveCamera, Scene, Vector2, Vector3, WebGLRenderer } from 'three'
import type { Mesh } from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js'
import { PAPER, free, label, line } from '../solid/scene'
import type { Palette } from '../solid/scene'
import { boundsOf } from './meshes'
import type { Bounds, Vec } from './meshes'
import { fileName, fitDistance, frame, nameOf, sheetLayout, ticks, viewDirection, withOrigin } from './views'
import type { ViewId } from './views'

const FOV = 30

/** Qué rotula cada eje del dibujo y si su sentido está invertido (en las superficies, el fondo del dibujo es la y de las matemáticas, al revés). */
export interface AxisNames {
  names: [string, string, string]
  flip: [boolean, boolean, boolean]
}

/** Para los sólidos de revolución: el plano x–y del cuaderno, con y hacia arriba. */
export const PLANE_AXES: AxisNames = { names: ['x', 'y', 'z'], flip: [false, false, false] }
/** Para z = f(x, y) y las paramétricas: la z de las matemáticas sube. */
export const SPACE_AXES: AxisNames = { names: ['x', 'z', 'y'], flip: [false, false, true] }

export interface Content {
  group: Group
  /** Caja que contiene lo dibujado; con ella la cámara encuadra. */
  bounds: Bounds | null
  axes: AxisNames
  /** Sin ejes ni suelo: la pieza sola, en vitrina. */
  bare?: boolean
}

/** Los tres ejes con sus marcas y rótulos, y un suelo cuadriculado discreto debajo. */
export function axesGroup(bounds: Bounds, p: Palette, { names, flip }: AxisNames, floor = true): Group {
  const g = new Group()
  const box = withOrigin(bounds)
  // Todo se mide contra el lado mayor del contenido: así los rótulos son pequeños y proporcionados.
  const span = Math.max(...box.max.map((m, k) => m - box.min[k]), 1e-6)
  const pad = span * 0.05
  const lo = box.min.map((m) => m - pad) as Vec
  const hi = box.max.map((m) => m + pad) as Vec
  const color = (k: number) => (k === 1 ? p.axis : p.ink)
  // Dónde se escribe el número de cada eje, para que no choque con el sólido: el eje x, debajo; los otros, a un lado.
  const OFFSET: [number, number][] = [[1, -1], [0, 1], [0, 1]]
  for (let k = 0; k < 3; k++) {
    const from: Vec = [0, 0, 0]
    const to: Vec = [0, 0, 0]
    from[k] = lo[k]
    to[k] = hi[k]
    g.add(line([from, to], color(k)))
    const end: Vec = [0, 0, 0]
    end[k] = hi[k] + span * 0.05
    g.add(label(names[k], end, color(k), p.bg, span * 0.11))
    // Marcas con el valor que ve quien lee (si el eje está invertido, el signo cambia).
    const [side, sign] = OFFSET[k]
    for (const t of ticks(lo[k], hi[k], 4).slice(0, 8)) {
      const at: Vec = [0, 0, 0]
      at[k] = t
      at[side] = sign * span * 0.045
      const tick = label(String(Number((flip[k] ? -t : t).toFixed(6))), at, p.ink, p.bg, span * 0.06)
      // Los números quedan detrás del sólido (no encima), como en un dibujo en papel.
      tick.material.depthTest = true
      g.add(tick)
    }
  }
  if (floor) {
    const y = lo[1]
    const segments: Vec[][] = []
    for (const x of [0, ...ticks(lo[0], hi[0])]) segments.push([[x, y, lo[2]], [x, y, hi[2]]])
    for (const z of [0, ...ticks(lo[2], hi[2])]) segments.push([[lo[0], y, z], [hi[0], y, z]])
    const grid = new Group()
    for (const s of segments) grid.add(line(s, p.ink))
    grid.traverse((o) => {
      const m = (o as Mesh).material as { opacity?: number; transparent?: boolean } | undefined
      if (m) {
        m.transparent = true
        m.opacity = 0.18
      }
    })
    g.add(grid)
  }
  return g
}

export interface GraphStage {
  /** Cambia los colores de fondo (modo nocturno). */
  setPalette: (palette: Palette) => void
  setContent: (content: Content | null, refit?: boolean) => void
  setView: (view: ViewId) => void
  /** La cámara como está ahora, para volver a ella. */
  pose: () => { position: Vector3; target: Vector3 }
  restore: (pose: { position: Vector3; target: Vector3 }) => void
  resize: (width: number, height: number) => void
  zoom: (factor: number) => void
  spin: (on: boolean) => void
  toPNG: () => string
  /** Cuántos píxeles tiene el lienzo (para las líneas gruesas). */
  resolution: Vector2
  dispose: () => void
}

/** `null` si el navegador no puede dibujar en 3D. */
/** `tight`: encuadre ajustado, lo más cerca que deja los ejes y sus letras completos dentro del dibujo (los sólidos de revolución). */
export function createGraphStage(canvas: HTMLCanvasElement, palette: Palette, interactive = true, tight = false): GraphStage | null {
  let renderer: WebGLRenderer
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true })
  } catch {
    return null
  }
  const scene = new Scene()
  const camera = new PerspectiveCamera(FOV, 1, 0.01, 5000)
  scene.add(new HemisphereLight(0xffffff, 0x8890a0, 1.7))
  const key = new DirectionalLight(0xffffff, 1.7)
  key.position.set(-4, 6, 7)
  const fill = new DirectionalLight(0xdfe8ff, 0.5)
  fill.position.set(7, -1, 3)
  const rim = new DirectionalLight(0xffffff, 0.8)
  rim.position.set(2, 4, -8)
  camera.add(key, fill, rim)
  scene.add(camera)
  renderer.setClearColor(new Color(palette.bg))

  const target = new Vector3()
  const resolution = new Vector2(1, 1)
  const direction = new Vector3(...viewDirection('iso-se')).normalize()
  let distance = 10
  let radius = 5
  let aspect = 1
  let group: Group | null = null
  let box: Bounds | null = null
  let controls: OrbitControls | null = null
  let spinning = 0
  // La persona movió la cámara (giró, acercó, desplazó): un cambio de contenido o de tamaño ya no la devuelve al encuadre inicial.
  let touched = false
  let last = 0
  const render = () => renderer.render(scene, camera)
  if (interactive) {
    controls = new OrbitControls(camera, canvas)
    controls.autoRotateSpeed = 1.4
    controls.addEventListener('change', render)
    controls.addEventListener('start', () => (touched = true))
  }

  const refit = () => {
    if (!box) return
    const f = frame(withOrigin(box), FOV, aspect)
    target.set(...f.target)
    radius = f.radius
    // Cada vista se encuadra con las esquinas de la caja, no con la esfera que la envuelve.
    distance = fitDistance(withOrigin(box), [direction.x, direction.y, direction.z], FOV, aspect, 1.12)
    if (tight) {
      // Los ejes con sitio para sus letras; se parte de un encuadre cerrado y se aleja la cámara, de a poco, hasta que
      // las ocho esquinas (proyectadas con la cámara real) caben dentro del dibujo. Así sirve en cualquier proporción.
      const base = withOrigin(box)
      const pad = base.max.map((m, k) => (m - base.min[k]) * 0.06)
      const wide: Bounds = { min: base.min.map((m, k) => m - pad[k]) as Vec, max: base.max.map((m, k) => m + pad[k]) as Vec }
      let d = fitDistance(wide, [direction.x, direction.y, direction.z], FOV, aspect, 0.9)
      const corner = new Vector3()
      // Lo que de verdad se dibuja: los extremos de los tres ejes (con sitio para su letra) y las cuatro esquinas del piso.
      const spots: Vec[] = []
      for (let k = 0; k < 3; k++)
        for (const end of [wide.min[k], wide.max[k]]) {
          const p: Vec = [0, 0, 0]
          p[k] = end
          spots.push(p)
        }
      for (const x of [base.min[0], base.max[0]])
        for (const z of [base.min[2], base.max[2]]) spots.push([x, base.min[1], z])
      camera.aspect = aspect
      camera.far = d * 40 + radius * 40
      camera.near = Math.max(0.01, radius / 200)
      camera.updateProjectionMatrix()
      for (let i = 0; i < 60; i++) {
        camera.position.copy(direction).multiplyScalar(d).add(target)
        camera.lookAt(target)
        camera.updateMatrixWorld(true)
        let out = false
        for (const [x, y, z] of spots) {
          corner.set(x, y, z).project(camera)
          if (Math.abs(corner.x) > 0.96 || Math.abs(corner.y) > 0.96) out = true
        }
        if (!out) break
        d *= 1.03
      }
      distance = d
    }
    camera.near = Math.max(0.01, radius / 200)
    camera.far = distance + radius * 20
    camera.updateProjectionMatrix()
    if (controls) {
      controls.minDistance = radius * 0.3
      controls.maxDistance = radius * 20
    }
  }
  const look = () => {
    camera.up.set(0, 1, 0)
    camera.position.copy(direction).multiplyScalar(distance).add(target)
    camera.lookAt(target)
    if (controls) {
      controls.target.copy(target)
      controls.update()
    }
    render()
  }
  const lines = (obj: Group) =>
    obj.traverse((o) => {
      const m = (o as Mesh).material
      if (m instanceof LineMaterial) m.resolution.copy(resolution)
    })

  return {
    resolution,
    setPalette(next) {
      palette = next
      renderer.setClearColor(new Color(next.bg))
      render()
    },
    setContent(content, fit = true) {
      if (group) {
        scene.remove(group)
        free(group)
        group = null
      }
      box = content?.bounds ?? null
      if (content) {
        group = new Group()
        group.add(content.group)
        if (box && !content.bare) group.add(axesGroup(box, palette, content.axes, interactive))
        scene.add(group)
        lines(group)
      }
      if (fit) {
        refit()
        touched = false
        look()
      } else render()
    },
    setView(view) {
      direction.set(...viewDirection(view)).normalize()
      refit()
      touched = false
      look()
    },
    pose: () => ({ position: camera.position.clone(), target: (controls?.target ?? target).clone() }),
    restore(pose) {
      const offset = pose.position.clone().sub(pose.target)
      if (offset.length() > 0) {
        direction.copy(offset).normalize()
        distance = offset.length()
        target.copy(pose.target)
      }
      touched = true
      look()
    },
    resize(width, height) {
      if (!width || !height) return
      aspect = width / height
      renderer.setPixelRatio(interactive ? Math.min(2.5, Math.max(1.5, window.devicePixelRatio || 1)) : 1)
      renderer.setSize(width, height, false)
      resolution.set(width, height)
      camera.aspect = aspect
      if (touched) camera.updateProjectionMatrix()
      else refit()
      if (group) lines(group)
      if (touched) render()
      else look()
    },
    zoom(factor) {
      // Se acerca desde donde está la cámara ahora (con lo que se giró o desplazó), no desde el encuadre inicial.
      if (controls) {
        const from = camera.position.clone().sub(controls.target)
        if (from.length() > 0) {
          direction.copy(from).normalize()
          distance = from.length()
          target.copy(controls.target)
        }
      }
      distance = Math.min(radius * 20, Math.max(radius * 0.3, distance * factor))
      touched = true
      look()
    },
    spin(on) {
      if (!controls) return
      cancelAnimationFrame(spinning)
      controls.autoRotate = on
      if (!on) return
      last = performance.now()
      const tick = (now: number) => {
        controls!.update(Math.min(0.1, (now - last) / 1000))
        last = now
        spinning = requestAnimationFrame(tick)
      }
      spinning = requestAnimationFrame(tick)
    },
    toPNG() {
      render()
      return canvas.toDataURL('image/png')
    },
    dispose() {
      cancelAnimationFrame(spinning)
      controls?.dispose()
      if (group) free(group)
      renderer.dispose()
      if (!interactive) renderer.forceContextLoss()
    },
  }
}

/** Imágenes fijas desde varias vistas, sin mostrar nada en pantalla y siempre sobre papel blanco. Un solo contexto 3D para todas.
    `build` recibe la paleta del papel y devuelve el contenido. */
export function renderViews(build: (p: Palette) => Content | null, views: ViewId[], width = 1000, height = 750): string[] | null {
  const stage = createGraphStage(document.createElement('canvas'), PAPER, false)
  if (!stage) return null
  stage.resize(width, height)
  stage.setContent(build(PAPER))
  const images = views.map((view) => {
    stage.setView(view)
    return stage.toPNG()
  })
  stage.dispose()
  return images
}

/** Lo mismo, con un contenido distinto para cada imagen (las figuras didácticas). */
export function renderShots(shots: { build: (p: Palette) => Content | null; view: ViewId }[], width = 1000, height = 750): string[] | null {
  const stage = createGraphStage(document.createElement('canvas'), PAPER, false)
  if (!stage) return null
  stage.resize(width, height)
  const images = shots.map(({ build, view }) => {
    stage.setContent(build(PAPER))
    stage.setView(view)
    return stage.toPNG()
  })
  stage.dispose()
  return images
}

export const boundsOfMesh = boundsOf

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('imagen'))
    img.src = src
  })

/** Una sola imagen con todas las vistas en cuadrícula, el título y las líneas de datos (ecuaciones, volumen…). */
export async function contactSheet(images: string[], views: ViewId[], title: string, facts: string[], labels?: string[]): Promise<string> {
  const cell = { width: 640, height: 480 }
  const gap = 20
  const header = 130
  // Una casilla más, para los datos, si cabe en la última fila.
  const count = images.length + 1
  const layout = sheetLayout(count, 4, cell, gap, header)
  const canvas = document.createElement('canvas')
  canvas.width = layout.width
  canvas.height = layout.height
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = '#22262e'
  ctx.textBaseline = 'top'
  ctx.font = '700 44px "Atkinson Hyperlegible", "Segoe UI", sans-serif'
  ctx.fillText(title, gap, 26, canvas.width - 2 * gap)
  ctx.font = '400 26px "Atkinson Hyperlegible", "Segoe UI", sans-serif'
  ctx.fillStyle = '#5a6070'
  ctx.fillText('Hecho con «Cálculo desde cero»', gap, 88)
  const loaded = await Promise.all(images.map(loadImage))
  loaded.forEach((img, i) => {
    const { x, y } = layout.cells[i]
    ctx.drawImage(img, x, y, cell.width, cell.height)
    ctx.strokeStyle = '#c9cdd6'
    ctx.lineWidth = 2
    ctx.strokeRect(x, y, cell.width, cell.height)
    ctx.fillStyle = '#22262e'
    ctx.font = '700 24px "Atkinson Hyperlegible", "Segoe UI", sans-serif'
    ctx.fillText(labels?.[i] ?? nameOf(views[i]), x + 14, y + 12, cell.width - 28)
  })
  // La casilla de datos.
  const { x, y } = layout.cells[images.length]
  ctx.strokeStyle = '#c9cdd6'
  ctx.strokeRect(x, y, cell.width, cell.height)
  ctx.fillStyle = '#22262e'
  ctx.font = '700 26px "Atkinson Hyperlegible", "Segoe UI", sans-serif'
  ctx.fillText('Datos', x + 18, y + 16)
  ctx.font = '400 24px "Atkinson Hyperlegible", "Segoe UI", sans-serif'
  facts.slice(0, 11).forEach((text, i) => ctx.fillText(text, x + 18, y + 64 + i * 36, cell.width - 36))
  return canvas.toDataURL('image/png')
}

/** Descarga una imagen (data URL) con el nombre dado. */
export function download(href: string, name: string) {
  const a = document.createElement('a')
  a.href = href
  a.download = name
  a.click()
}

export { fileName }
