/* Lo que se escribe en el campo de fórmulas (LaTeX) convertido en funciones que se pueden evaluar y dibujar.
   Todo a prueba de fallos: lo que no se entiende devuelve un mensaje, y fuera del dominio una función da NaN. */
import { compile, parse } from 'mathjs/number'
import { latexToExpr } from '../engine/latex'

/** Funciones que se pueden usar. El resto se rechaza. */
const ALLOWED = new Set(['sin', 'cos', 'tan', 'sec', 'csc', 'cot', 'asin', 'acos', 'atan', 'sinh', 'cosh', 'tanh', 'sqrt', 'cbrt', 'exp', 'log', 'abs', 'floor', 'ceil', 'sign'])
const CONSTANTS = new Set(['pi', 'e'])

export type Scope = Record<string, number>

export interface Compiled {
  ok: true
  /** La expresión en mathjs. */
  expr: string
  /** Evalúa en un punto; NaN si no hay valor (fuera del dominio, división entre cero…). */
  at: (scope: Scope) => number
}

export interface Failed {
  ok: false
  error: string
}

export type Result = Compiled | Failed

/** Quita el «y =», «f(x) =», «z =» de la izquierda. */
const LEFT = /^\s*(?:[a-zA-Z]\s*\(\s*[a-zA-Z](?:\s*,\s*[a-zA-Z])*\s*\)|[a-zA-Z])\s*=/

/** El lado derecho: la fórmula sin su «y =». */
export const rhs = (latex: string) => latex.replace(LEFT, '').trim()

/** Cambia una variable por otra en una fórmula en LaTeX, sin tocar comandos como \\exp. */
export const swapVariable = (latex: string, from: string, to: string) => latex.replace(new RegExp(`(?<![A-Za-z\\\\])${from}(?![A-Za-z])`, 'g'), to)

/** Más allá de esto no es una fórmula de este curso. */
const MAX_LENGTH = 400

/** Convierte LaTeX en una función de las variables indicadas. `vars` son las letras que se admiten. */
export function compileLatex(latex: string, vars: readonly string[]): Result {
  const text = latex.trim()
  if (!text) return { ok: false, error: 'Escribe una fórmula.' }
  if (text.length > MAX_LENGTH) return { ok: false, error: 'La fórmula es demasiado larga.' }
  const body = text.replace(LEFT, '')
  if (!body.trim()) return { ok: false, error: 'Falta la fórmula después del signo igual.' }
  const expr = latexToExpr(body)
  if (expr.includes('?')) return { ok: false, error: 'La fórmula está incompleta: falta un número o un paréntesis.' }
  if (expr.includes('=')) return { ok: false, error: 'Solo puede haber un signo igual, al principio (por ejemplo y = x²).' }
  let tree
  try {
    tree = parse(expr)
  } catch {
    return { ok: false, error: 'No entiendo la fórmula. Revisa los paréntesis y los operadores.' }
  }
  const unknown = new Set<string>()
  const functions = new Set<string>()
  tree.traverse((node, _path, parent) => {
    const n = node as unknown as { type: string; name?: string; fn?: { name?: string } }
    if (n.type === 'FunctionNode') functions.add(n.fn?.name ?? '?')
    else if (n.type === 'SymbolNode') {
      const isCallee = (parent as unknown as { type?: string; fn?: unknown } | null)?.type === 'FunctionNode' && (parent as unknown as { fn: unknown }).fn === node
      if (!isCallee && !vars.includes(n.name!) && !CONSTANTS.has(n.name!)) unknown.add(n.name!)
    } else if (!['ConstantNode', 'OperatorNode', 'ParenthesisNode'].includes(n.type)) unknown.add(n.type)
  })
  const bad = [...functions].filter((f) => !ALLOWED.has(f))
  if (bad.length) return { ok: false, error: `No sé usar la función ${bad[0]}.` }
  if (unknown.size) {
    const names = [...unknown].join(', ')
    return { ok: false, error: `Aparece ${names}, que aquí no es una variable: usa ${vars.join(', ')}.` }
  }
  let code
  try {
    code = compile(expr)
  } catch {
    return { ok: false, error: 'No entiendo la fórmula.' }
  }
  return {
    ok: true,
    expr,
    at: (scope) => {
      try {
        const v = code.evaluate(scope)
        return typeof v === 'number' && Number.isFinite(v) ? v : NaN
      } catch {
        return NaN
      }
    },
  }
}

/** Función de una variable (por defecto x). */
export function fn1(latex: string, v = 'x'): { ok: true; f: (t: number) => number; expr: string } | Failed {
  const r = compileLatex(latex, [v])
  return r.ok ? { ok: true, f: (t) => r.at({ [v]: t }), expr: r.expr } : r
}

/** Función de dos variables (por defecto x e y, o u y v). */
export function fn2(latex: string, a = 'x', b = 'y'): { ok: true; f: (s: number, t: number) => number; expr: string } | Failed {
  const r = compileLatex(latex, [a, b])
  return r.ok ? { ok: true, f: (s, t) => r.at({ [a]: s, [b]: t }), expr: r.expr } : r
}

/** Un número escrito en un campo de formulario: admite π, fracciones y raíces (`pi/2`, `2*pi`, `sqrt(2)`). */
export function numberFrom(text: string): number | null {
  const t = text.trim().replace(/,/g, '.')
  if (!t) return null
  try {
    const v = compile(t).evaluate({ pi: Math.PI, e: Math.E })
    return typeof v === 'number' && Number.isFinite(v) ? v : null
  } catch {
    return null
  }
}
