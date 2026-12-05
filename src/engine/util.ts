import { compile } from 'mathjs/number'

export interface Frac {
  n: number
  d: number
}

const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b))

export const fr = (n: number, d = 1): Frac => {
  if (d < 0) {
    n = -n
    d = -d
  }
  const g = gcd(n, d) || 1
  return { n: n / g, d: d / g }
}
export const mul = (a: Frac, b: Frac) => fr(a.n * b.n, a.d * b.d)
export const add = (a: Frac, b: Frac) => fr(a.n * b.d + b.n * a.d, a.d * b.d)
export const neg = (a: Frac) => fr(-a.n, a.d)
export const div = (a: Frac, b: Frac) => fr(a.n * b.d, a.d * b.n)
export const val = (a: Frac) => a.n / a.d

/** Fracción como LaTeX con signo. */
export const fl = (a: Frac): string =>
  a.d === 1 ? `${a.n}` : a.n < 0 ? `-\\frac{${-a.n}}{${a.d}}` : `\\frac{${a.n}}{${a.d}}`

/** Término "coef · cuerpo" con signo; `first` evita el "+" inicial. */
export const term = (c: Frac, body: string, first = false): string => {
  if (c.n === 0) return ''
  const negative = c.n < 0
  const a = { n: Math.abs(c.n), d: c.d }
  let mag: string
  if (a.d === 1) mag = a.n === 1 ? body : `${a.n}${body}`
  else mag = `\\frac{${a.n}}{${a.d}}${body}`
  if (first) return negative ? `-${mag}` : mag
  return `${negative ? ' - ' : ' + '}${mag}`
}

/** "+ 3" / "- 3" para escribir constantes tras una expresión. */
export const sg = (n: number): string => (n < 0 ? `-${-n}` : `+${n}`)
export const sgs = (n: number): string => (n < 0 ? `- ${-n}` : `+ ${n}`)

/** Generador pseudoaleatorio con semilla (mulberry32). */
export function rng(seed: number) {
  let t = seed >>> 0
  const next = () => {
    t += 0x6d2b79f5
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
  return {
    next,
    int: (a: number, b: number) => a + Math.floor(next() * (b - a + 1)),
    pick: <T>(arr: T[]): T => arr[Math.floor(next() * arr.length)],
  }
}
export type Rng = ReturnType<typeof rng>

/** Evaluador numérico de expresiones mathjs en x. */
export function fn(expr: string): (x: number) => number {
  const c = compile(expr)
  return (x: number) => {
    const v = c.evaluate({ x })
    return typeof v === 'number' ? v : Number(v)
  }
}

/** Simpson compuesto (independiente de la antiderivada, para verificación y gráficas). */
export function simpson(f: (x: number) => number, a: number, b: number, n = 2000): number {
  if (n % 2) n++
  const h = (b - a) / n
  let s = f(a) + f(b)
  for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2)
  return (s * h) / 3
}

/** mathjs → texto como se teclea en la Casio. */
export function toCasio(expr: string): string {
  return expr
    .replace(/\s+/g, '')
    .replace(/asin\(/g, 'sin⁻¹(')
    .replace(/acos\(/g, 'cos⁻¹(')
    .replace(/atan\(/g, 'tan⁻¹(')
    .replace(/sqrt\(/g, '√(')
    .replace(/exp\(/g, 'e^(')
    .replace(/log\(/g, 'ln(')
    .replace(/abs\(/g, 'Abs(')
    .replace(/\bpi\b/g, 'π')
    .replace(/\bx\b/g, 'X')
    .replace(/\*/g, '×')
}

export const round = (v: number, d = 6) => Number(v.toFixed(d))
export const fmtNum = (v: number, d = 5) => String(Number(v.toPrecision(d + 3)).toFixed(d)).replace(/\.?0+$/, '')
/** Decimales de todo número que se lee en la app (pedido del usuario, 2026-12-05). Los cálculos, las teclas de la Casio,
 *  el código Python y la corrección de respuestas conservan su precisión. */
export const READ_DECIMALS = 2
/** Redondeo «mitad hacia arriba» (lejos del cero) a `d` decimales, sin el error binario de `toFixed` (1.005 → 1.01). */
export const roundHalfUp = (v: number, d = READ_DECIMALS) => {
  // 1.005 × 100 = 100.49999999999999 en binario: con 15 cifras significativas vuelve a ser 100.5.
  const shifted = Number((Math.abs(v) * 10 ** d).toPrecision(15))
  return (Math.sign(v) * Math.round(shifted)) / 10 ** d
}
/** Un número para leer: un entero va tal cual; si no, SIEMPRE con 2 decimales («0.10», «2.50»), mitad hacia arriba
 *  (pedido del usuario, 2026-12-05). Sin «-0.00». */
export const fmtRead = (v: number) => {
  if (!Number.isFinite(v)) return String(v)
  if (Math.abs(v - Math.round(v)) < 1e-9) return String(Math.round(v) || 0)
  const r = roundHalfUp(v)
  const t = Math.abs(r).toFixed(READ_DECIMALS)
  return r < 0 && t !== (0).toFixed(READ_DECIMALS) ? `-${t}` : t
}

// ------------------------------------------------------------------ forma exacta de un número

let TOL = 1e-9
const near = (a: number, b: number) => Math.abs(a - b) <= TOL * Math.max(1, Math.abs(a), Math.abs(b))
const isInt = (v: number) => near(v, Math.round(v))
/** Los n libres de cuadrados de 2 a 200: los radicandos que se prueban. */
const SQUAREFREE = Array.from({ length: 199 }, (_, i) => i + 2).filter((n) => {
  for (let k = 2; k * k <= n; k++) if (n % (k * k) === 0) return false
  return true
})
const MAX_DEN = 24

/** Una forma exacta: LaTeX y texto que entiende mathjs. */
export interface Exact {
  tex: string
  plain: string
}

/** p/q con q ≤ 24, o null. */
function ratOf(v: number): Frac | null {
  for (let q = 1; q <= MAX_DEN; q++) {
    const p = v * q
    if (isInt(p) && Math.abs(p) < 1e7) return fr(Math.round(p), q)
  }
  return null
}

/** k·cuerpo/q en LaTeX y en texto, con signo; `body` vacío es un número racional. */
function scaled(c: Frac, tex: string, plain: string): Exact {
  const neg = c.n < 0
  const n = Math.abs(c.n)
  const sign = neg ? '-' : ''
  if (!tex) return { tex: fl(c), plain: c.d === 1 ? `${c.n}` : `${sign}${n}/${c.d}` }
  const numTex = n === 1 ? tex : `${n}${tex}`
  const numPlain = n === 1 ? plain : `${n}*${plain}`
  if (c.d === 1) return { tex: `${sign}${numTex}`, plain: `${sign}${numPlain}` }
  return { tex: `${sign}\\frac{${numTex}}{${c.d}}`, plain: `${sign}${numPlain}/${c.d}` }
}

/**
 * La forma exacta de un número calculado, si es de las que se ven en Cálculo: entero, p/q, kπ/q, k√n/q, (a ± b√n)/c,
 * k√n·π/q, e^k o ln k. `null` si no se reconoce (entonces se pide a SymPy o se lee con ≈).
 */
export function exactOf(v: number, tol = 1e-9): Exact | null {
  // `tol` (relativa): 1e-9 para un número calculado; más holgada (5e-7) para uno ya redondeado a 6 decimales.
  TOL = tol
  try {
    return findExact(v)
  } finally {
    TOL = 1e-9
  }
}

function findExact(v: number): Exact | null {
  if (!Number.isFinite(v)) return null
  if (isInt(v)) {
    const n = Math.round(v) || 0
    return { tex: `${n}`, plain: `${n}` }
  }
  const r = ratOf(v)
  if (r) return scaled(r, '', '')
  const pi = ratOf(v / Math.PI)
  if (pi) return scaled(pi, '\\pi', 'pi')
  for (const n of SQUAREFREE) {
    const c = ratOf(v / Math.sqrt(n))
    if (c) return scaled(c, `\\sqrt{${n}}`, `sqrt(${n})`)
  }
  for (const n of SQUAREFREE.slice(0, 40)) {
    const c = ratOf(v / (Math.sqrt(n) * Math.PI))
    if (c) return scaled(c, `\\sqrt{${n}}\\,\\pi`, `sqrt(${n})*pi`)
  }
  // (a + b√n)/c: raíces de una cuadrática con coeficientes pequeños.
  for (let c = 1; c <= MAX_DEN; c++) {
    const t = v * c
    for (const n of SQUAREFREE.slice(0, 60)) {
      const s = Math.sqrt(n)
      for (let b = 1; b <= 24; b++) {
        for (const sb of [b, -b]) {
          const a = t - sb * s
          if (!isInt(a) || Math.round(a) === 0) continue
          const A = Math.round(a)
          const g = gcd(gcd(Math.abs(A), b), c)
          const [A2, B2, C2] = [A / g, b / g, c / g]
          const root = `${B2 === 1 ? '' : B2}\\sqrt{${n}}`
          const rootPlain = `${B2 === 1 ? '' : `${B2}*`}sqrt(${n})`
          const op = sb > 0 ? '+' : '-'
          const top = `${A2}${op}${root}`
          const topPlain = `${A2}${op}${rootPlain}`
          return C2 === 1 ? { tex: top, plain: topPlain } : { tex: `\\frac{${top}}{${C2}}`, plain: `(${topPlain})/${C2}` }
        }
      }
    }
  }
  if (v > 0) {
    // e^k y e^{k/2} (k pequeño).
    const k = Math.log(v) * 2
    if (isInt(k) && Math.abs(k) <= 12 && Math.round(k) !== 0) {
      const e = fr(Math.round(k), 2)
      if (e.d === 1) return e.n === 1 ? { tex: 'e', plain: 'e' } : { tex: `e^{${e.n}}`, plain: `e^(${e.n})` }
      return { tex: `e^{${fl(e)}}`, plain: `e^(${e.n}/${e.d})` }
    }
  }
  for (let k = 2; k <= 20; k++) {
    const c = ratOf(v / Math.log(k))
    if (c && Math.abs(c.n) <= 12 && c.d <= 6) return scaled(c, `\\ln ${k}`, `log(${k})`)
  }
  return null
}

/** El LaTeX exacto de un número, o null. */
export const exactTex = (v: number) => exactOf(v)?.tex ?? null

/** Una coordenada para leer: exacta si se reconoce; si no, «≈ 0.74». */
export const coordTex = (v: number) => exactTex(v) ?? `\\approx ${fmtRead(v)}`

/** Un resultado exacto con su decimal en el mismo renglón: «\frac{4}{3}\approx 1.33». Un entero no lleva decimal. */
export const withApprox = (tex: string, v: number) => (!Number.isFinite(v) || isInt(v) || /^-?\d+(\.\d+)?$/.test(tex.trim()) ? tex : `${tex}\\approx ${fmtRead(v)}`)

/** La forma exacta como texto simple (para rótulos de un dibujo, que no son LaTeX): «√3», «π/4», «3√3/2», «4/3». */
export const exactText = (v: number): string | null => {
  const e = exactOf(v)
  if (!e) return null
  return e.plain
    .replace(/sqrt\((\d+)\)/g, '√$1')
    .replace(/\bpi\b/g, 'π')
    .replace(/log\((\d+)\)/g, 'ln $1')
    .replace(/e\^\((-?\d+(?:\/\d+)?)\)/g, 'e^$1')
    .replace(/\*/g, '')
}

/** Un número para un rótulo simple: exacto si se reconoce; si no, «≈ 0.74». */
export const readText = (v: number) => exactText(v) ?? `≈ ${fmtRead(v)}`

/** Un número dentro de una fórmula (f(√2), x = π/4): exacto si se reconoce; si no, con 2 decimales. */
export const exactOr = (v: number) => exactTex(v) ?? fmtRead(v)

/** «lhs = exacto ≈ decimal» (el resultado de un paso), o «lhs ≈ decimal» si no tiene forma exacta. */
export const eqTex = (lhs: string, v: number) => {
  const e = exactTex(v)
  return e ? `${lhs}=${withApprox(e, v)}` : `${lhs}\\approx ${fmtRead(v)}`
}

/** Un número calculado para leer en LaTeX: exacto y su decimal («\sqrt{2}\approx 1.41»), o «≈ 0.74» si no tiene forma exacta. */
export const readTex = (v: number) => {
  const e = exactTex(v)
  return e ? withApprox(e, v) : `\\approx ${fmtRead(v)}`
}
