/* El valor exacto de un sólido de revolución con SymPy (Python en el navegador): la misma integral que se muestra. */
import type { Revolution } from './revolution'
import { exactOf } from '../engine/util'

/** mathjs → texto que entiende sympify. */
const q = (s: string) => JSON.stringify(s.replace(/\^/g, '**').replace(/\s+/g, ''))
/** Un límite exacto (√2, π/2) si se reconoce; si no, el número tal cual. */
const limitOf = (v: number) => exactOf(v)?.plain ?? String(v)

export interface ExactInput {
  /** Variable de integración: la que aparece en las curvas. */
  variable: 'x' | 'y'
  /** Las curvas en mathjs, escritas en la variable de integración. */
  top: string
  bottom: string
  /** Cuánto valen en el centro del intervalo: deciden cuál es la de arriba o la más lejana del eje. */
  topAtMid: number
  bottomAtMid: number
  rev: Revolution
}

/** `null` si no se puede dar exacto (la región cruza el eje o hay un error). */
export function exactScript({ variable, top, bottom, topAtMid, bottomAtMid, rev }: ExactInput): string | null {
  if (rev.error || rev.notes.some((n) => /cruza/.test(n))) return null
  const c = rev.axis.c
  let integrand: string
  if (rev.method === 'capas') {
    // Capas: radio |t − c| (con el signo de su lado) y altura entre las dos curvas.
    const side = (rev.from + rev.to) / 2 >= c ? 1 : -1
    integrand = `2*pi*(${side})*(t-(${c}))*(${topAtMid >= bottomAtMid ? 'hi-lo' : 'lo-hi'})`
  } else {
    // Arandelas: la curva más lejana del eje da el radio exterior.
    const hiFar = Math.abs(topAtMid - c) >= Math.abs(bottomAtMid - c)
    const [outer, inner] = hiFar ? ['hi', 'lo'] : ['lo', 'hi']
    integrand = `pi*(((${outer})-(${c}))**2 - ((${inner})-(${c}))**2)`
  }
  return `from sympy import symbols, sympify, integrate, simplify, pi, latex, E, Abs, sqrt, N

t = symbols('t', real=True)
LOCALS = {"${variable}": t, "e": E, "pi": pi}
hi = sympify(${q(top)}, locals=LOCALS)
lo = sympify(${q(bottom || '0')}, locals=LOCALS)
a, b = sympify(${q(limitOf(rev.from))}, locals=LOCALS), sympify(${q(limitOf(rev.to))}, locals=LOCALS)

integrando = simplify(${integrand})
V = simplify(integrate(integrando, (t, a, b)))
A = simplify(integrate(${topAtMid >= bottomAtMid ? 'hi - lo' : 'lo - hi'}, (t, a, b)))
print("V =", latex(V))
print("A =", latex(A))
assert abs(float(N(V)) - (${rev.volume})) < 1e-6
print("✔ Coincide con el valor numérico")`
}

/** Lee la salida del guion: las líneas «V = …» y «A = …» en LaTeX. */
export function parseExact(out: string): { volume: string; area: string } | null {
  const volume = out.match(/^V = (.+)$/m)?.[1]
  const area = out.match(/^A = (.+)$/m)?.[1]
  return volume && area ? { volume, area } : null
}
