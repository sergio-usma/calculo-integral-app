/* El modo «Plano»: filas escritas con el teclado → curvas, ventana automática y puntos que importan. Sin pantalla. */
import { compileLatex } from './expressions'
import type { Result } from './expressions'
import { intersections, roots } from './numeric'

export type RowKind = 'fun' | 'inv'
export type View = [number, number, number, number]

/** `x = …` o `g(y) = …` es x en función de y; todo lo demás (y = …, f(x) = …, o solo la fórmula) es y en función de x. */
export const kindOf = (latex: string): RowKind => (/^\s*(?:x|[a-zA-Z]\s*(?:\\left)?\(\s*y\s*(?:\\right)?\))\s*=/.test(latex) ? 'inv' : 'fun')

export interface Curve {
  id: number
  latex: string
  kind: RowKind
  color: string
  visible: boolean
  result: Result
}

export function compileRow(id: number, latex: string, color: string, visible = true): Curve {
  const kind = kindOf(latex)
  return { id, latex, kind, color, visible, result: compileLatex(latex, kind === 'inv' ? ['y'] : ['x']) }
}

/** Evaluador de una curva válida (de x si es `fun`, de y si es `inv`). */
export const evaluator = (c: Curve): ((t: number) => number) | null => {
  const r = c.result
  if (!r.ok) return null
  const v = c.kind === 'inv' ? 'y' : 'x'
  return (t) => r.at({ [v]: t })
}

const quantile = (sorted: number[], q: number) => sorted[Math.min(sorted.length - 1, Math.max(0, Math.round(q * (sorted.length - 1))))]

export const DEFAULT_VIEW: View = [-6, 6, -3.5, 3.5]
const ASPECT = 760 / 440

/** Lo más pequeño que se encuadra alrededor de los cortes, para que se vea por dónde llegan las curvas. */
const MIN_W = 8
const MIN_H = 5

/** Ajusta un ancho y un alto a la proporción del dibujo: la misma escala en los dos ejes mientras no aplaste la gráfica. */
function shape(cx: number, cy: number, w: number, h: number, aspect: number): View {
  if (h <= (w / aspect) * 2.5) {
    if (w / h < aspect) w = h * aspect
    else h = w / aspect
  }
  w = Math.min(w, 4000)
  h = Math.min(h, 4000)
  return [cx - w / 2, cx + w / 2, cy - h / 2, cy + h / 2]
}

/**
 * La ventana inicial: centrada en los cortes (con los ejes y entre curvas), con aire alrededor.
 * Sin cortes, muestra lo importante de las curvas sin que una asíntota la desmesure.
 * `aspect` es ancho / alto del dibujo, para que la misma escala se vea igual en cualquier pantalla.
 */
export function autoView(curves: Curve[], aspect = ASPECT): View {
  const shown = curves.filter((c) => c.visible && c.result.ok)
  if (!shown.length) return DEFAULT_VIEW
  const cuts = pointsOfInterest(shown, DEFAULT_VIEW)
  if (cuts.length) {
    const xs = cuts.map((p) => p.x)
    const ys = cuts.map((p) => p.y)
    const [bx0, bx1, by0, by1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
    // Un 35 % de aire por lado.
    const w = Math.max((bx1 - bx0) * 1.7, MIN_W)
    const h = Math.max((by1 - by0) * 1.7, MIN_H)
    return shape((bx0 + bx1) / 2, (by0 + by1) / 2, w, h, aspect)
  }
  let [x0, x1, y0, y1] = [-6, 6, Infinity, -Infinity]
  const xs: number[] = []
  const ys: number[] = []
  for (const c of shown) {
    const f = evaluator(c)!
    const values: number[] = []
    for (let i = 0; i <= 400; i++) {
      const v = f(-6 + (12 * i) / 400)
      if (Number.isFinite(v)) values.push(v)
    }
    values.sort((a, b) => a - b)
    if (values.length < 3) continue
    // Se ignora el 3 % más extremo: una asíntota no debe decidir la escala.
    const lo = quantile(values, 0.03)
    const hi = quantile(values, 0.97)
    if (c.kind === 'fun') ys.push(lo, hi)
    else xs.push(lo, hi)
  }
  if (xs.length) {
    x0 = Math.min(x0, ...xs, 0)
    x1 = Math.max(x1, ...xs, 0)
  }
  y0 = ys.length ? Math.min(...ys, 0) : -3.5
  y1 = ys.length ? Math.max(...ys, 0) : 3.5
  // Aire alrededor y un mínimo para que no quede aplastada.
  const padX = (x1 - x0) * 0.08
  const padY = Math.max((y1 - y0) * 0.12, 0.5)
  return shape((x0 + x1) / 2, (y0 + y1) / 2, x1 - x0 + 2 * padX, y1 - y0 + 2 * padY, aspect)
}

export interface Point {
  x: number
  y: number
  kind: 'cero' | 'eje y' | 'corte'
  /** Números de las curvas (1, 2…) que pasan por el punto. */
  of: number[]
  /** También está sobre un eje (un corte que cae en el origen o sobre un eje). */
  onAxis?: boolean
}

/** Cortes con el eje X, con el eje Y y entre curvas y = f(x), dentro de la ventana. */
export function pointsOfInterest(curves: Curve[], [x0, x1]: View, cap = 30): Point[] {
  const funs = curves.map((c, i) => ({ c, i, f: c.visible && c.kind === 'fun' ? evaluator(c) : null })).filter((q) => q.f)
  const out: Point[] = []
  const RANK = { cero: 0, 'eje y': 1, corte: 2 }
  const add = (p: Point) => {
    const same = out.find((q) => Math.hypot(q.x - p.x, q.y - p.y) < 1e-6 * Math.max(1, Math.abs(p.x)))
    if (!same) return void out.push(p)
    // Un mismo lugar es un solo punto: se queda con lo más especial y reúne las curvas.
    same.of = [...new Set([...same.of, ...p.of])].sort((a, b) => a - b)
    if (p.kind !== same.kind) same.onAxis = true
    if (RANK[p.kind] > RANK[same.kind]) same.kind = p.kind
  }
  for (const { i, f } of funs) {
    for (const x of roots(f!, x0, x1)) add({ x, y: 0, kind: 'cero', of: [i + 1] })
    if (x0 <= 0 && x1 >= 0) {
      const y = f!(0)
      if (Number.isFinite(y)) add({ x: 0, y, kind: 'eje y', of: [i + 1] })
    }
  }
  for (let a = 0; a < funs.length; a++)
    for (let b = a + 1; b < funs.length; b++)
      for (const x of intersections(funs[a].f!, funs[b].f!, x0, x1)) add({ x, y: funs[a].f!(x), kind: 'corte', of: [funs[a].i + 1, funs[b].i + 1] })
  return out.sort((p, q) => p.x - q.x || p.y - q.y).slice(0, cap)
}

/** Colores de las curvas: los dos primeros son los de la identidad (tinta azul y margen rojo). */
export const COLORS = ['#1f5fa8', '#c0392b', '#2e8b57', '#8e44ad', '#c77700', '#0f8b8d']

/** Texto de una fórmula tal como se muestra en la leyenda (con «y =» si no lo trae). */
export const shown = (latex: string, kind: RowKind) => (/=/.test(latex) ? latex : `${kind === 'inv' ? 'x' : 'y'}=${latex}`)

// ------------------------------------------------------------------ límites del área, a mano

/** El candidato (un corte, el eje) más cercano a x si está a menos de `tol`; si no, x tal cual. */
export function snapTo(x: number, candidates: number[], tol: number): number {
  let best = x
  let gap = tol
  for (const c of candidates) {
    const d = Math.abs(c - x)
    if (d <= gap) {
      gap = d
      best = c
    }
  }
  return best
}

/** Los tramos entre cortes consecutivos: cada uno es una región que se puede elegir. */
export const cutPairs = (cuts: number[]): [number, number][] => {
  const s = [...cuts].sort((p, q) => p - q)
  return s.slice(1).map((b, i) => [s[i], b])
}

/** Un paso de los botones − / +: el múltiplo siguiente del paso, sin restos de coma flotante. */
export function stepped(v: number, step: number, dir: 1 | -1): number {
  const n = Math.round(v / step)
  const on = Math.abs(n * step - v) < step * 1e-6
  const k = on ? n + dir : dir > 0 ? Math.ceil(v / step) : Math.floor(v / step)
  return Number((k * step).toPrecision(12))
}

/** Qué límite mueve un toque en x: a la izquierda de a, a; a la derecha de b, b; dentro, el más cercano. */
export function limitFor(x: number, a: number | null, b: number | null): 'a' | 'b' {
  if (a === null) return 'a'
  if (b === null) return 'b'
  if (x <= a) return 'a'
  if (x >= b) return 'b'
  return x - a <= b - x ? 'a' : 'b'
}

/** Un número corto para un límite escrito (hasta 6 decimales, sin ceros de sobra). */
export const limitText = (x: number) => String(Number(x.toFixed(6)))

/** Un rectángulo de la suma: de x0 a x1 en x, de y0 a y1 en y. */
export interface Strip {
  x0: number
  x1: number
  y0: number
  y1: number
}

/**
 * La suma de Riemann del área entre dos curvas con n rectángulos de punto medio: cada uno va de la curva de abajo a la de
 * arriba en el centro de su franja y aporta |f − g| · ancho. Si alguna curva no existe en un centro, ese rectángulo no cuenta.
 */
export function riemannStrips(top: (x: number) => number, bottom: (x: number) => number, a: number, b: number, n: number): { strips: Strip[]; sum: number } {
  const count = Math.max(1, Math.round(n))
  const w = (b - a) / count
  const strips: Strip[] = []
  let sum = 0
  for (let i = 0; i < count; i++) {
    const x0 = a + w * i
    const m = x0 + w / 2
    const hi = top(m)
    const lo = bottom(m)
    if (!Number.isFinite(hi) || !Number.isFinite(lo)) continue
    strips.push({ x0, x1: x0 + w, y0: lo, y1: hi })
    sum += Math.abs(hi - lo) * w
  }
  return { strips, sum }
}
