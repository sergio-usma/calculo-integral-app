/* Sólidos de revolución de una región cualquiera: qué método corresponde, el integrando, el volumen y el elemento.
   La región se describe con una variable de integración t y, para cada t, un tramo [lo(t), hi(t)] de la otra coordenada
   (franjas verticales si t es x, horizontales si t es y). El eje puede ser cualquier recta horizontal o vertical. */
import { integral, roots } from './numeric'
import type { F1 } from './numeric'
import { exactTex, fmtRead } from '../engine/util'

export type Variable = 'x' | 'y'
export type AxisSpec = { kind: 'x' } | { kind: 'y' } | { kind: 'h'; k: number } | { kind: 'v'; k: number }
export type MethodName = 'discos' | 'arandelas' | 'capas'

export interface Region {
  variable: Variable
  from: number
  to: number
  hi: F1
  lo: F1
  /** La fórmula de cada curva en LaTeX, para escribir la integral. */
  hiTex?: string
  loTex?: string
}

export interface Rect {
  x0: number
  x1: number
  y0: number
  y1: number
}

export interface Revolution {
  method: MethodName
  variable: Variable
  from: number
  to: number
  /** Volumen del sólido. */
  volume: number
  /** Área de la región plana. */
  area: number
  /** Volumen por unidad de grosor en t (el integrando completo, con π). */
  density: (t: number) => number
  /** Medidas del elemento en t, para rotularlo. */
  size: (t: number) => { R: number; r: number } | { radius: number; h: number }
  /** El rectángulo de la región entre t0 y t1 (la franja). */
  strip: (t0: number, t1: number) => Rect
  /** La integral planteada, en LaTeX, lista para mostrar. */
  integralTex: string
  /** Cosas que la persona debe saber (la región cruza el eje, las curvas se cruzan…). */
  notes: string[]
  /** `null` si todo está bien; si no, por qué no se puede calcular. */
  error: string | null
  /** Eje de giro en coordenadas del plano: recta horizontal (y = c) o vertical (x = c). */
  axis: { horizontal: boolean; c: number }
}

export const axisLine = (a: AxisSpec): { horizontal: boolean; c: number } =>
  a.kind === 'x' ? { horizontal: true, c: 0 } : a.kind === 'y' ? { horizontal: false, c: 0 } : { horizontal: a.kind === 'h', c: a.k }

/** Para leer: 2 decimales (`fmtRead`). */
/** Un límite o un eje en la integral que se lee: exacto (√2, \frac{\pi}{2}) si se reconoce; si no, con 2 decimales. */
const num = (v: number) => exactTex(v) ?? fmtRead(v)
const shifted = (tex: string, c: number) => (c === 0 ? tex : c > 0 ? `\\left(${tex}\\right)-${num(c)}` : `\\left(${tex}\\right)+${num(-c)}`)
const SAMPLES = 400

const failed = (axis: { horizontal: boolean; c: number }, region: Region, error: string): Revolution => ({
  method: 'arandelas', variable: region.variable, from: region.from, to: region.to, volume: NaN, area: NaN, density: () => NaN, size: () => ({ R: NaN, r: NaN }),
  strip: () => ({ x0: 0, x1: 0, y0: 0, y1: 0 }), integralTex: '', notes: [], error, axis,
})

export function revolve(region: Region, axisSpec: AxisSpec): Revolution {
  const axis = axisLine(axisSpec)
  const { variable, from, to } = region
  if (!(to > from)) return failed(axis, region, 'El límite de arriba debe ser mayor que el de abajo.')
  const top = (t: number) => Math.max(region.hi(t), region.lo(t))
  const bottom = (t: number) => Math.min(region.hi(t), region.lo(t))
  // La región debe tener valores en todo el intervalo.
  for (let i = 0; i <= SAMPLES; i++) {
    const t = from + ((to - from) * i) / SAMPLES
    if (!Number.isFinite(region.hi(t)) || !Number.isFinite(region.lo(t))) return failed(axis, region, `Alguna de las curvas no tiene valor en ${variable} = ${fmtRead(t)}: acorta el intervalo.`)
  }
  const notes: string[] = []
  const swaps = roots((t) => region.hi(t) - region.lo(t), from, to).filter((t) => t > from + 1e-9 && t < to - 1e-9)
  if (swaps.length) notes.push('Las curvas se cruzan dentro del intervalo: se toma en cada punto la de arriba menos la de abajo.')

  // Franjas perpendiculares al eje: arandelas. Paralelas al eje: capas.
  const parallelToAxis = (variable === 'x') === !axis.horizontal
  const washers = !parallelToAxis
  const c = axis.c
  let density: F1
  let size: Revolution['size']
  let method: MethodName
  let integralTex = ''
  const mid = (from + to) / 2
  if (washers) {
    const outer = (t: number) => Math.max(Math.abs(top(t) - c), Math.abs(bottom(t) - c))
    const crosses = (t: number) => (top(t) - c) * (bottom(t) - c) < 0
    const inner = (t: number) => (crosses(t) ? 0 : Math.min(Math.abs(top(t) - c), Math.abs(bottom(t) - c)))
    density = (t) => Math.PI * (outer(t) ** 2 - inner(t) ** 2)
    size = (t) => ({ R: outer(t), r: inner(t) })
    const hollow = Array.from({ length: SAMPLES + 1 }, (_, i) => inner(from + ((to - from) * i) / SAMPLES)).some((r) => r > 1e-9)
    method = hollow ? 'arandelas' : 'discos'
    if (Array.from({ length: SAMPLES + 1 }, (_, i) => crosses(from + ((to - from) * i) / SAMPLES)).some(Boolean)) notes.push('La región cruza el eje de giro: el sólido se forma con el lado más lejano de cada franja.')
    if (region.hiTex && region.loTex) {
      const hiFar = Math.abs(region.hi(mid) - c) >= Math.abs(region.lo(mid) - c)
      const R = shifted(hiFar ? region.hiTex : region.loTex, c)
      const r = shifted(hiFar ? region.loTex : region.hiTex, c)
      integralTex = hollow
        ? `V=\\pi\\int_{${num(from)}}^{${num(to)}}\\left[\\left(${R}\\right)^{2}-\\left(${r}\\right)^{2}\\right]d${variable}`
        : `V=\\pi\\int_{${num(from)}}^{${num(to)}}\\left(${R}\\right)^{2}d${variable}`
    }
  } else {
    if (from < c - 1e-9 && to > c + 1e-9) return failed(axis, region, 'La región cruza el eje de giro: divídela en dos partes o cambia el eje.')
    const radius = (t: number) => Math.abs(t - c)
    density = (t) => 2 * Math.PI * radius(t) * (top(t) - bottom(t))
    size = (t) => ({ radius: radius(t), h: top(t) - bottom(t) })
    method = 'capas'
    if (region.hiTex && region.loTex) {
      const r = c === 0 ? variable : to <= c ? `${num(c)}-${variable}` : `${variable}-${num(c)}`
      const rr = c === 0 && to <= 0 ? `-${variable}` : r
      const hiFar = region.hi(mid) >= region.lo(mid)
      integralTex = `V=2\\pi\\int_{${num(from)}}^{${num(to)}}\\left(${rr}\\right)\\left[\\left(${hiFar ? region.hiTex : region.loTex}\\right)-\\left(${hiFar ? region.loTex : region.hiTex}\\right)\\right]d${variable}`
    }
  }
  const volume = integral(density, from, to)
  const area = integral((t) => top(t) - bottom(t), from, to)
  const strip = (t0: number, t1: number): Rect => {
    const m = (t0 + t1) / 2
    return variable === 'x' ? { x0: t0, x1: t1, y0: bottom(m), y1: top(m) } : { x0: bottom(m), x1: top(m), y0: t0, y1: t1 }
  }
  if (!Number.isFinite(volume)) return failed(axis, region, 'No se pudo calcular el volumen con estas funciones.')
  return { method, variable, from, to, volume, area, density, size, strip, integralTex, notes, error: null, axis }
}

/** Suma de Riemann del volumen con `n` elementos (punto medio), como en el laboratorio del Final Boss. */
export function riemannVolume(r: Revolution, n: number): number {
  const w = (r.to - r.from) / n
  let sum = 0
  for (let i = 0; i < n; i++) sum += r.density(r.from + w * (i + 0.5)) * w
  return sum
}
