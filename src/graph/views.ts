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
