/* Valores exactos en Graficar · Plano: los puntos de corte y el área, para leerlos como en un parcial (√2, π/4, 4/3…).
   Primero se reconoce el número en JS (`exactOf`, instantáneo); lo que no se reconoce se pide a SymPy en el hilo de
   Python, en segundo plano. Solo si SymPy tampoco da una forma cerrada se lee con ≈ (pedido del usuario, 2026-12-05). */
import { useEffect, useState } from 'react'
import { runPython } from '../calc/run'
import { exactOf } from '../engine/util'
import type { Exact } from '../engine/util'

/** mathjs → texto que entiende sympify. */
const py = (s: string) => JSON.stringify(s.replace(/\^/g, '**').replace(/\s+/g, ''))

/** Un corte para pedir exacto: f − g = 0 cerca de x (g = '0' para un cero de f). `at`: x ya exacto (el eje Y, x = 0); solo falta y. */
export interface CutAsk {
  f: string
  g: string
  x: number
  y: number
  at?: string
}

/** Lo que se sabe de un punto: exacto, o `null` (se lee con ≈). */
export interface ExactPoint {
  x: Exact | null
  y: Exact | null
}

const HEAD = `from sympy import *
x = symbols('x', real=True)
LOC = {"x": x, "e": E, "pi": pi, "ln": log, "abs": Abs}
def S_(s):
    return sympify(s, locals=LOC)
SOLS = {}
def tidy_ok(q):
    """Una forma exacta que se puede leer: no un decimal ni una fracción gigante (lo que da nsimplify sin forma cerrada)."""
    if q.is_Float or len(sstr(q)) > 48:
        return False
    return all(abs(r.q) <= 1000 and abs(r.p) <= 10**6 for r in q.atoms(Rational))
def show(tag, v):
    print(tag, latex(v, ln_notation=True, inv_trig_style='full'), '|', sstr(v))
`

/** El guion que busca, para cada corte, la solución exacta que coincide con la numérica. */
export function cutsScript(asks: CutAsk[]): string {
  const body = asks
    .map(
      (a, i) => `
try:
    f, g = S_(${py(a.f)}), S_(${py(a.g)})
    h = f - g
    x0 = ${a.x}
    found = ${a.at ? `S_(${py(a.at)})` : 'None'}
    if found is None:
        key = sstr(h)
        if key not in SOLS:
            try:
                SOLS[key] = solve(h, x)
            except Exception:
                SOLS[key] = []
        for s in SOLS[key]:
            try:
                if s.is_real is not False and abs(complex(N(s, 30)) - x0) < 1e-6:
                    found = s
                    break
            except Exception:
                pass
    if found is None:
        r = nsolve(h, x, x0, prec=40)
        q = nsimplify(r, [pi, E], tolerance=1e-25)
        if tidy_ok(q) and abs(N(h.subs(x, q), 30)) < 1e-20:
            found = q
    if found is not None and tidy_ok(simplify(found)):
        found = simplify(found)
        show("X${i}", found)
        ys = [simplify(f.subs(x, found))${a.at ? '' : ', simplify(g.subs(x, found))'}]
        show("Y${i}", min(ys, key=lambda e: len(sstr(e))))
except Exception:
    pass`,
    )
    .join('\n')
  return HEAD + body
}

/** El guion del área exacta entre f y g de a a b, partiendo en los cortes (exactos) que caen dentro. */
export function areaScript(top: string, bottom: string, a: string, b: string, cuts: string[], value: number): string {
  return `${HEAD}
f, g = S_(${py(top)}), S_(${py(bottom || '0')})
h = f - g
a, b = S_(${py(a)}), S_(${py(b)})
cuts = [S_(c) for c in ${JSON.stringify(cuts.map((c) => c.replace(/\^/g, '**')))}]
pts = sorted(set([a, b] + [c for c in cuts if N(a) < N(c) < N(b)]), key=lambda t: float(N(t)))
total = 0
for p, q in zip(pts, pts[1:]):
    m = (p + q) / 2
    total += (1 if N(h.subs(x, m)) >= 0 else -1) * integrate(h, (x, p, q))
A = simplify(total)
assert not A.has(Integral) and abs(float(N(A)) - (${value})) < 1e-6
show("A", A)`
}

/** Lee «TAG latex | sstr» de la salida. */
function readTag(out: string, tag: string): Exact | null {
  const line = out.split('\n').find((l) => l.startsWith(`${tag} `))
  if (!line) return null
  const [tex, plain] = line.slice(tag.length + 1).split(' | ')
  return tex && plain ? { tex: tex.trim(), plain: plain.trim().replace(/\*\*/g, '^') } : null
}

const cache = new Map<string, ExactPoint | 'none'>()
const keyOf = (a: CutAsk) => `${a.f}|${a.g}|${a.x.toPrecision(10)}`

/** Lo que reconoce JS solo, sin Python. */
const quick = (p: { x: number; y: number }): ExactPoint => ({ x: exactOf(p.x), y: exactOf(p.y) })

/**
 * Las formas exactas de los cortes: al instante las que reconoce JS; las demás llegan de SymPy (o quedan `null`).
 * `asks[i]` es `null` si el punto no tiene una ecuación que resolver.
 */
export function useExactPoints(points: { x: number; y: number }[], asks: (CutAsk | null)[]): ExactPoint[] {
  const [, bump] = useState(0)
  const out = points.map((p, i) => {
    const q = quick(p)
    if (q.x && q.y) return q
    const a = asks[i]
    const hit = a ? cache.get(keyOf(a)) : undefined
    return hit && hit !== 'none' ? { x: q.x ?? hit.x, y: q.y ?? hit.y } : q
  })
  const pending = asks.filter((a, i): a is CutAsk => !!a && !(out[i].x && out[i].y) && !cache.has(keyOf(a)))
  const sig = pending.map(keyOf).join('§')
  useEffect(() => {
    if (!pending.length || typeof Worker === 'undefined') return
    let live = true
    // Se espera a que se deje de escribir o de arrastrar la vista.
    const timer = window.setTimeout(async () => {
      const list = pending.slice(0, 12)
      try {
        const { out: text } = await runPython(cutsScript(list), () => {})
        list.forEach((a, i) => {
          const x = readTag(text, `X${i}`)
          cache.set(keyOf(a), x ? { x, y: readTag(text, `Y${i}`) } : 'none')
        })
      } catch {
        list.forEach((a) => cache.set(keyOf(a), 'none'))
      }
      if (live) bump((v) => v + 1)
    }, 700)
    return () => {
      live = false
      window.clearTimeout(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig])
  return out
}

const areaCache = new Map<string, string | 'none'>()

/**
 * El área exacta en LaTeX: al instante si JS reconoce el número; si no, de SymPy (cuando los límites y los cortes de
 * adentro son exactos). `null` mientras no se sabe o si no hay forma cerrada.
 */
export function useExactArea(job: { top: string; bottom: string; a: string; b: string; cuts: string[]; value: number } | null): string | null {
  const [, bump] = useState(0)
  const quickTex = job ? exactOf(job.value)?.tex ?? null : null
  const key = job ? `${job.top}|${job.bottom}|${job.a}|${job.b}|${job.cuts.join(',')}` : ''
  const hit = key ? areaCache.get(key) : undefined
  const need = !!job && !quickTex && hit === undefined
  useEffect(() => {
    if (!need || !job || typeof Worker === 'undefined') return
    let live = true
    const timer = window.setTimeout(async () => {
      try {
        const { out } = await runPython(areaScript(job.top, job.bottom, job.a, job.b, job.cuts, job.value), () => {})
        areaCache.set(key, readTag(out, 'A')?.tex ?? 'none')
      } catch {
        areaCache.set(key, 'none')
      }
      if (live) bump((v) => v + 1)
    }, 900)
    return () => {
      live = false
      window.clearTimeout(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, need])
  return quickTex ?? (hit && hit !== 'none' ? hit : null)
}
