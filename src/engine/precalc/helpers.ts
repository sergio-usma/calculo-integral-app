/* Ayudas para escribir ejercicios de Pre-cálculo: comprobar números, expresiones y opciones. */
import { numberOf, sameExpr } from '../quiz'
import type { Rng } from '../util'
import type { AlgEx } from './types'

export const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a))
export const lcm = (a: number, b: number) => Math.abs(a * b) / gcd(a, b)

/** Fracción reducida, en LaTeX: 3/6 → \frac{1}{2}; 4/2 → 2. */
export function fracTex(n: number, d: number): string {
  if (d < 0) [n, d] = [-n, -d]
  const g = gcd(n, d) || 1
  const [a, b] = [n / g, d / g]
  if (b === 1) return `${a}`
  return a < 0 ? `-\\frac{${-a}}{${b}}` : `\\frac{${a}}{${b}}`
}
/** La misma fracción para escribirla en la respuesta esperada: "1/2". */
export const fracText = (n: number, d: number) => {
  if (d < 0) [n, d] = [-n, -d]
  const g = gcd(n, d) || 1
  return d / g === 1 ? `${n / g}` : `${n / g}/${d / g}`
}

/** "+3", "-3" o "" para escribir coeficientes seguidos. */
export const sg = (n: number) => (n === 0 ? '' : n > 0 ? `+${n}` : `${n}`)
/** x+3, x-3 o x. */
export const xp = (a: number, v = 'x') => (a === 0 ? v : a > 0 ? `${v}+${a}` : `${v}-${-a}`)
/** Coeficiente delante de una letra: 1 → "", -1 → "-". */
export const co = (a: number) => (a === 1 ? '' : a === -1 ? '-' : `${a}`)
/** Término con signo para ir después de otro: (3, 'x') → "+3x", (-1, 'x^{2}') → "-x^{2}", (0, …) → "". */
export const st = (c: number, v: string) => (c === 0 ? '' : `${c > 0 ? '+' : '-'}${Math.abs(c) === 1 ? '' : Math.abs(c)}${v}`)
/** Múltiplo racional de π en LaTeX: (1, 2) → \frac{\pi}{2}, (2, 1) → 2\pi, (5, 6) → \frac{5\pi}{6}. */
export function piTex(n: number, d: number): string {
  const g = gcd(n, d) || 1
  const [a, b] = [n / g, d / g]
  const top = `${a < 0 ? '-' : ''}${Math.abs(a) === 1 ? '' : Math.abs(a)}\\pi`
  return b === 1 ? top : a < 0 ? `-\\frac{${top.slice(1)}}{${b}}` : `\\frac{${top}}{${b}}`
}

const isNum = (expected: number, tol: number) => (a: string) => {
  const v = numberOf(a)
  return v !== null && Math.abs(v - expected) < tol
}

/** Respuesta numérica; acepta fracciones y decimales. */
export function num(prompt: string, value: number, hint: string, explain: string, expected = `${+value.toFixed(6)}`, tol = 1e-6): AlgEx {
  return { prompt, expected, hint, explain, kind: 'num', check: isNum(value, tol) }
}

/** Respuesta con x: se acepta cualquier forma equivalente. */
export function expr(prompt: string, expected: string, hint: string, explain: string): AlgEx {
  return { prompt, expected, hint, explain, kind: 'expr', check: (a) => sameExpr(a, expected, 'x') }
}

/** Opción múltiple: la correcta va primero aquí y se baraja con el generador (siempre igual para la misma semilla). */
export function choice(r: Rng, prompt: string, correct: string, wrong: string[], hint: string, explain: string): AlgEx {
  const all = [correct, ...wrong.filter((w, i) => w !== correct && wrong.indexOf(w) === i)]
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(r.next() * (i + 1))
    ;[all[i], all[j]] = [all[j], all[i]]
  }
  return { prompt, expected: correct, hint, explain, kind: 'choice', choices: all, check: (a) => a === correct }
}

/** Elige uno de varios modos de ejercicio. */
export const modes = (r: Rng, list: ((r: Rng) => AlgEx)[]) => list[r.int(0, list.length - 1)](r)
