/* Final Boss: la región limitada por y = 4, y = 4 − x² y x = 2, girada sobre el eje X y sobre el eje Y.
   Todo lo que la sección muestra (gráficas, 3D, procedimiento e informe) sale de este archivo. */

export type Axis = 'x' | 'y'
export type Method = 'arandelas' | 'capas'
/** Qué muestra el laboratorio 3D mientras se lee una línea. */
export type Stage = 'region' | 'elemento' | 'rebanada' | 'suma' | 'solido'

export const A = 0
export const B = 2
export const TOP = 4
export const parabola = (x: number) => 4 - x * x
/** La misma parábola despejada: x en función de y (rama x ≥ 0). */
export const inverse = (y: number) => Math.sqrt(Math.max(0, 4 - y))

export const AREA = 8 / 3
export const CENTROID = { x: 3 / 2, y: 14 / 5 }
export const VOLUME: Record<Axis, number> = { x: (224 * Math.PI) / 15, y: 8 * Math.PI }
export const VOLUME_TEX: Record<Axis, string> = { x: '\\dfrac{224\\pi}{15}', y: '8\\pi' }
/** Cilindro que envuelve cada sólido: radio y largo. */
export const CYLINDER: Record<Axis, { radius: number; length: number }> = { x: { radius: 4, length: 2 }, y: { radius: 2, length: 4 } }

export interface Rect {
  x0: number
  x1: number
  y0: number
  y1: number
}

export interface Setup {
  axis: Axis
  method: Method
  /** Variable de integración: dx o dy. */
  variable: 'x' | 'y'
  from: number
  to: number
  /** Rectángulo de la región entre t0 y t1 de la variable de integración (altura tomada en el punto medio). */
  rect: (t0: number, t1: number) => Rect
  /** Volumen por unidad de grosor en t: el integrando completo, con π. */
  density: (t: number) => number
  /** Medidas del elemento en t, para rotularlo. */
  size: (t: number) => { R: number; r: number } | { radius: number; h: number }
}

/** Rectángulo vertical de ancho dx: va de la parábola a la recta y = 4. */
const vertical = (t0: number, t1: number): Rect => ({ x0: t0, x1: t1, y0: parabola((t0 + t1) / 2), y1: TOP })
/** Rectángulo horizontal de alto dy: va de la parábola a la recta x = 2. */
const horizontal = (t0: number, t1: number): Rect => ({ x0: inverse((t0 + t1) / 2), x1: B, y0: t0, y1: t1 })

export const SETUPS: Record<Axis, Record<Method, Setup>> = {
  x: {
    arandelas: {
      axis: 'x', method: 'arandelas', variable: 'x', from: A, to: B, rect: vertical,
      density: (x) => Math.PI * (TOP ** 2 - parabola(x) ** 2),
      size: (x) => ({ R: TOP, r: parabola(x) }),
    },
    capas: {
      axis: 'x', method: 'capas', variable: 'y', from: 0, to: TOP, rect: horizontal,
      density: (y) => 2 * Math.PI * y * (B - inverse(y)),
      size: (y) => ({ radius: y, h: B - inverse(y) }),
    },
  },
  y: {
    arandelas: {
      axis: 'y', method: 'arandelas', variable: 'y', from: 0, to: TOP, rect: horizontal,
      density: (y) => Math.PI * (B ** 2 - inverse(y) ** 2),
      size: (y) => ({ R: B, r: inverse(y) }),
    },
    capas: {
      axis: 'y', method: 'capas', variable: 'x', from: A, to: B, rect: vertical,
      density: (x) => 2 * Math.PI * x * (TOP - parabola(x)),
      size: (x) => ({ radius: x, h: TOP - parabola(x) }),
    },
  },
}

/** Las n rebanadas de la suma de Riemann por puntos medios. */
export function slices(s: Setup, n: number): Rect[] {
  const w = (s.to - s.from) / n
  return Array.from({ length: n }, (_, i) => s.rect(s.from + i * w, s.from + (i + 1) * w))
}

export function riemann(s: Setup, n: number): number {
  const w = (s.to - s.from) / n
  let sum = 0
  for (let i = 0; i < n; i++) sum += s.density(s.from + (i + 0.5) * w) * w
  return sum
}

/** De qué frontera sale cada superficie: así se colorea igual en el plano y en el 3D. */
export type Source = 'curva' | 'arriba' | 'lado' | 'cara'

export interface Side {
  source: Source
  path: [number, number][]
}

/** Los tres tramos de la región, en orden. */
export function regionSides(samples = 64): Side[] {
  return [
    { source: 'curva', path: regionOutline(samples).slice(0, -1) },
    { source: 'lado', path: [[B, 0], [B, TOP]] },
    { source: 'arriba', path: [[B, TOP], [A, TOP]] },
  ]
}

/** Los cuatro lados de una rebanada: dos heredan su frontera y dos son caras nuevas del corte. */
export function rectSides(r: Rect, variable: 'x' | 'y'): Side[] {
  const [bottom, right, top, left]: Source[] = variable === 'x' ? ['curva', 'cara', 'arriba', 'cara'] : ['cara', 'lado', 'cara', 'curva']
  return [
    { source: bottom, path: [[r.x0, r.y0], [r.x1, r.y0]] },
    { source: right, path: [[r.x1, r.y0], [r.x1, r.y1]] },
    { source: top, path: [[r.x1, r.y1], [r.x0, r.y1]] },
    { source: left, path: [[r.x0, r.y1], [r.x0, r.y0]] },
  ]
}

/** Qué superficie genera cada frontera al girar sobre cada eje (para la leyenda). */
export const SURFACES: Record<Axis, [Source, string][]> = {
  x: [['curva', 'Cavidad: la parábola'], ['arriba', 'Pared de afuera: la recta de arriba'], ['lado', 'Tapa plana: la recta vertical'], ['cara', 'Caras del corte']],
  y: [['curva', 'Cavidad: la parábola'], ['lado', 'Pared de afuera: la recta vertical'], ['arriba', 'Tapa plana: la recta de arriba'], ['cara', 'Caras del corte']],
}

/** Contorno de la región en el plano, listo para girarlo. */
export function regionOutline(samples = 64): [number, number][] {
  const curve: [number, number][] = Array.from({ length: samples + 1 }, (_, i) => {
    const x = A + ((B - A) * i) / samples
    return [x, parabola(x)]
  })
  return [...curve, [B, TOP]]
}

export const rectOutline = (r: Rect): [number, number][] => [
  [r.x0, r.y0],
  [r.x1, r.y0],
  [r.x1, r.y1],
  [r.x0, r.y1],
]

export const METHOD_NAME: Record<Method, [one: string, many: string]> = {
  arandelas: ['arandela', 'arandelas'],
  capas: ['capa cilíndrica', 'capas cilíndricas'],
}

export const isRight = (axis: Axis, value: number) => Math.abs(value - VOLUME[axis]) < 0.02

/** Qué decir de una respuesta del intento que no es correcta. */
export function judge(axis: Axis, value: number): string {
  const slip = ATTEMPT[axis].slips.find(([v]) => Math.abs(value - v) < 0.02)
  if (slip) return slip[1]
  if (Math.abs(value - VOLUME[axis] / Math.PI) < 0.02) return 'El número va bien, pero falta multiplicar por $\\pi$.'
  return 'No coincide. Revisa los radios, los límites y los signos al desarrollar.'
}

export * from './finalboss-steps'
import { ATTEMPT } from './finalboss-steps'
