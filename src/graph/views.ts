/* Las vistas de «Graficar»: cuatro isométricas, frente, planta y lateral. Todo puro, sin pantalla.
   Los números están en el sistema del dibujo: x a la derecha, y arriba y z hacia quien mira. */
import type { Bounds, Vec } from './meshes'

export type ViewId = 'iso-ne' | 'iso-no' | 'iso-se' | 'iso-so' | 'frente' | 'planta' | 'lateral'

export interface ViewInfo {
  id: ViewId
  name: string
  /** Para el nombre del archivo. */
  slug: string
}

export const VIEWS: readonly ViewInfo[] = [
  { id: 'iso-ne', name: 'Isométrica noreste', slug: 'iso-noreste' },
  { id: 'iso-no', name: 'Isométrica noroeste', slug: 'iso-noroeste' },
  { id: 'iso-se', name: 'Isométrica sureste', slug: 'iso-sureste' },
  { id: 'iso-so', name: 'Isométrica suroeste', slug: 'iso-suroeste' },
  { id: 'frente', name: 'De frente', slug: 'frente' },
  { id: 'planta', name: 'Desde arriba', slug: 'planta' },
  { id: 'lateral', name: 'Lateral', slug: 'lateral' },
]

export const ISO_VIEWS: ViewId[] = ['iso-ne', 'iso-no', 'iso-se', 'iso-so']

/** La isométrica clásica mira con la misma inclinación hacia los tres ejes: arctan(1/√2) ≈ 35,26° sobre el suelo. */
const ELEVATION = Math.atan(1 / Math.SQRT2)

/** De dónde mira la cámara, relativo al centro (sin normalizar). El norte es el fondo del dibujo (−z); arriba siempre es +y.
    La planta se inclina una pizca para que «arriba» de la imagen siga siendo el norte. */
export function viewDirection(view: ViewId): Vec {
  const flat = Math.cos(ELEVATION) / Math.SQRT2
  const high = Math.sin(ELEVATION)
  switch (view) {
    case 'iso-ne':
      return [flat, high, -flat]
    case 'iso-no':
      return [-flat, high, -flat]
    case 'iso-se':
      return [flat, high, flat]
    case 'iso-so':
      return [-flat, high, flat]
    case 'frente':
      return [0, 0, 1]
    case 'lateral':
      return [1, 0, 0]
    case 'planta':
      return [0, 1, 0.0001]
  }
}

export const nameOf = (view: ViewId) => VIEWS.find((v) => v.id === view)!.name

/** Cámara que deja todo el contenido a la vista: hacia dónde mira y a qué distancia. */
export function frame(bounds: Bounds, fovDeg: number, aspect: number, margin = 1.06): { target: Vec; radius: number; distance: number } {
  const target = bounds.min.map((m, k) => (m + bounds.max[k]) / 2) as Vec
  const radius = Math.max(1e-3, Math.hypot(bounds.max[0] - bounds.min[0], bounds.max[1] - bounds.min[1], bounds.max[2] - bounds.min[2]) / 2)
  const half = (fovDeg * Math.PI) / 360
  // En una vista angosta el campo útil es el horizontal.
  const fit = aspect >= 1 ? Math.sin(half) : Math.sin(Math.atan(Math.tan(half) * aspect))
  return { target, radius, distance: (radius / fit) * margin }
}

/** A qué distancia poner la cámara, mirando en la dirección `dir` hacia el centro de la caja, para que sus ocho esquinas
    quepan justas: cada vista se encuadra con lo que de verdad se ve, no con una esfera que lo envuelve. */
export function fitDistance(bounds: Bounds, dir: Vec, fovDeg: number, aspect: number, margin = 1.1): number {
  const len = Math.hypot(...dir) || 1
  const d = dir.map((c) => c / len) as Vec
  // Base de la cámara: «arriba» es +y (la planta se inclina una pizca, así que nunca es paralelo).
  const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  const norm = (a: Vec): Vec => {
    const n = Math.hypot(...a) || 1
    return [a[0] / n, a[1] / n, a[2] / n]
  }
  const right = norm(cross([0, 1, 0], d))
  const up = norm(cross(d, right))
  const center = bounds.min.map((m, k) => (m + bounds.max[k]) / 2) as Vec
  const tanV = Math.tan((fovDeg * Math.PI) / 360)
  const tanH = tanV * aspect
  let need = 0
  for (const x of [bounds.min[0], bounds.max[0]])
    for (const y of [bounds.min[1], bounds.max[1]])
      for (const z of [bounds.min[2], bounds.max[2]]) {
        const p: Vec = [x - center[0], y - center[1], z - center[2]]
        const depth = p[0] * d[0] + p[1] * d[1] + p[2] * d[2]
        const sideways = Math.abs(p[0] * right[0] + p[1] * right[1] + p[2] * right[2])
        const upward = Math.abs(p[0] * up[0] + p[1] * up[1] + p[2] * up[2])
        need = Math.max(need, depth + sideways / tanH, depth + upward / tanV)
      }
  return Math.max(need * margin, 1e-3)
}

/** Los ejes llegan al origen aunque el contenido quede a un lado: así se ve dónde está el cero. */
export function withOrigin(bounds: Bounds): Bounds {
  return { min: bounds.min.map((m) => Math.min(m, 0)) as Vec, max: bounds.max.map((m) => Math.max(m, 0)) as Vec }
}

/** Un paso «redondo» (1, 2, 5, 10…) para marcar un eje de longitud `range`. */
export function niceStep(range: number, target = 6): number {
  const raw = Math.max(range, 1e-9) / target
  const p = 10 ** Math.floor(Math.log10(raw))
  const m = raw / p
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p
}

/** Las marcas de un eje entre `lo` y `hi`, sin el cero. */
export function ticks(lo: number, hi: number, target = 6): number[] {
  if (!(hi - lo > 1e-9)) return []
  const step = niceStep(hi - lo, target)
  const out: number[] = []
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) if (Math.abs(v) > step / 2) out.push(Number(v.toFixed(10)))
  return out
}

/** Distribución de la hoja con todas las vistas: columnas, tamaño de cada casilla y de la hoja entera. */
export function sheetLayout(count: number, columns: number, cell: { width: number; height: number }, gap: number, header: number) {
  const rows = Math.ceil(count / columns)
  const width = columns * cell.width + (columns + 1) * gap
  const height = header + rows * (cell.height + gap) + gap
  const cells = Array.from({ length: count }, (_, i) => ({ x: gap + (i % columns) * (cell.width + gap), y: header + gap + Math.floor(i / columns) * (cell.height + gap) }))
  return { width, height, cells }
}

/** Nombre del archivo al descargar una imagen. */
export const fileName = (base: string, view: ViewId | 'hoja') => `${base}-${view === 'hoja' ? 'hoja-de-vistas' : VIEWS.find((v) => v.id === view)!.slug}.png`
