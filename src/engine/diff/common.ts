/* Piezas comunes de los generadores de Cálculo I. */
import type { Draft } from '../integrals'
import type { Ask, DiffMeta, Plot, Step } from '../types'
import type { Level } from '../types'
import { fl, fr } from '../util'
import type { Frac, Rng } from '../util'

export type DiffGen = (r: Rng) => Draft
export type DiffFamily = Record<Level, DiffGen>

export const r = String.raw

/** Un paso: cada fila es [línea de LaTeX, su explicación]. */
export const S = (title: string, why: string, rows: [string, string][], extra: Partial<Pick<Step, 'tip' | 'warn' | 'vars'>> = {}): Step => ({
  title,
  why,
  lines: rows.map(([line]) => line),
  notes: rows.map(([, note]) => note),
  ...extra,
})

interface Parts {
  title: string
  statement: string
  /** Qué se pide (markdown con $LaTeX$). */
  task: string
  method: string
  methodWhy: string
  steps: Step[]
  answer: string
  verification: string[]
  hints: string[]
  diff: DiffMeta
  asks: Ask[]
  plot?: Plot
  usesTrig?: boolean
  review?: { steps: string[]; risks: string[] }
}

export const draft = (p: Parts): Draft => p

// ------------------------------------------------------------------ polinomios

/** Un término `c·x^n` (n puede ser 0). */
export type Term = [coef: number, power: number]

const body = (n: number, tex: boolean) => (n === 0 ? '' : n === 1 ? 'x' : tex ? `x^{${n}}` : `x^${n}`)

function join(terms: Term[], tex: boolean): string {
  const out = terms
    .filter(([c]) => c !== 0)
    .map(([c, n], i) => {
      const sign = c < 0 ? '-' : i ? '+' : ''
      const a = Math.abs(c)
      const b = body(n, tex)
      const mag = !b ? `${a}` : a === 1 ? b : tex ? `${a}${b}` : `${a}*${b}`
      return sign + mag
    })
    .join('')
  return out || '0'
}

/** Polinomio como LaTeX. */
export const tx = (...terms: Term[]) => join(terms, true)
/** Polinomio como expresión que se puede evaluar. */
export const ex = (...terms: Term[]) => join(terms, false)

export const dTerms = (terms: Term[]): Term[] => terms.filter(([c, n]) => n > 0 && c !== 0).map(([c, n]) => [c * n, n - 1])
export const evalTerms = (terms: Term[], x: number) => terms.reduce((s, [c, n]) => s + c * x ** n, 0)

/** "x-3", "x+3" o "x". */
export const minus = (a: number, v = 'x') => (a === 0 ? v : a > 0 ? `${v}-${a}` : `${v}+${-a}`)
/** Un número entre paréntesis si es negativo. */
export const par = (n: number) => (n < 0 ? `\\left(${n}\\right)` : `${n}`)

export const frac = (n: number, d = 1): Frac => fr(n, d)
export const ftex = (a: Frac) => fl(a)
export const fexpr = (a: Frac) => (a.d === 1 ? `${a.n}` : `${a.n}/${a.d}`)

/** La recta de pendiente `m` que pasa por (x0, y0), como y = mx + b. */
export function line(m: Frac, x0: number, y0: number) {
  const b = fr(y0 * m.d - m.n * x0, m.d)
  const mx = m.n === 0 ? '' : m.d === 1 && Math.abs(m.n) === 1 ? (m.n < 0 ? '-x' : 'x') : `${ftex(m)}x`
  const tail = b.n === 0 ? '' : `${b.n > 0 && mx ? '+' : ''}${ftex(b)}`
  return { m, b, tex: mx || tail ? `${mx}${tail}` : '0', expr: `(${fexpr(m)})*x+(${fexpr(b)})` }
}

/** Ventana con la misma escala en los dos ejes (la gráfica mide 760 por 440). */
export function square(cx: number, cy: number, halfWidth: number): [number, number, number, number] {
  const h = (halfWidth * 440) / 760
  return [cx - halfWidth, cx + halfWidth, cy - h, cy + h]
}

/** Ventana que abarca los valores de una función en un intervalo. */
export function fit(f: (x: number) => number, a: number, b: number): [number, number, number, number] {
  const ys = Array.from({ length: 81 }, (_, i) => f(a + ((b - a) * i) / 80)).filter(Number.isFinite).sort((x, y) => x - y)
  // Cerca de una asíntota los valores se disparan: se dejan fuera los extremos si distorsionan la escala.
  const core = ys.slice(Math.floor(ys.length * 0.06), Math.ceil(ys.length * 0.94))
  const wild = ys[ys.length - 1] - ys[0] > 6 * (core[core.length - 1] - core[0])
  const seen = wild ? core : ys
  const lo = Math.min(0, ...seen)
  const hi = Math.max(0, ...seen)
  const pad = Math.max(1, (hi - lo) * 0.1)
  return [a, b, lo - pad, hi + pad]
}

/** Un entero de la lista distinto de los prohibidos. */
export function other(r_: Rng, lo: number, hi: number, not: number[]): number {
  const list: number[] = []
  for (let i = lo; i <= hi; i++) if (!not.includes(i)) list.push(i)
  return r_.pick(list)
}
