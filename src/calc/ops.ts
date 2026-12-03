/* Las operaciones de la Calculadora y cómo se lee lo escrito: a partir del LaTeX del campo (o de los datos de cada operación)
   se arma la petición para el motor (SymPy, `calc.py`). Sin dependencias de la interfaz: se prueba aparte. */
import type { Key } from '../components/Keypad'
import type { IconName } from '../components/Icon'
import { latexToExpr, stripLead } from '../engine/latex'

export type OpId = 'auto' | 'simplify' | 'solve' | 'derivative' | 'limit' | 'taylor' | 'integral' | 'double' | 'matrix' | 'gradient' | 'divergence' | 'curl'
export type MatrixAction = 'det' | 'inverse' | 'rref' | 'rank' | 'eigen' | 'system' | 'transpose'
export type Side = '' | '+' | '-'

/** Lo que recibe el motor. Las expresiones van en la sintaxis del evaluador de la app (la de `latexToExpr`). */
export interface CalcRequest {
  op: Exclude<OpId, 'auto'>
  expr?: string
  exprs?: string[]
  var?: string
  order?: number
  a?: string
  b?: string
  var2?: string
  a2?: string
  b2?: string
  point?: string
  side?: Side
  matrix?: string[][]
  action?: MatrixAction
}

/** Los datos de cada operación, tal como se escriben en sus casillas («pi/2», «oo» para infinito). */
export interface Params {
  var: string
  order: string
  a: string
  b: string
  var2: string
  a2: string
  b2: string
  point: string
  side: Side
  action: MatrixAction
}

export const DEFAULT_PARAMS: Params = { var: '', order: '', a: '', b: '', var2: '', a2: '', b2: '', point: '', side: '', action: 'det' }

export interface Op {
  id: OpId
  label: string
  icon: IconName
  /** Asignatura, para agrupar. */
  subject: Subject
  /** Qué escribir en el campo. */
  hint: string
  /** Ejemplos, en LaTeX, con sus datos. */
  examples: { latex: string; params?: Partial<Params> }[]
}

export type Subject = 'Automático' | 'Álgebra' | 'Cálculo diferencial' | 'Cálculo integral' | 'Álgebra lineal' | 'Cálculo vectorial'
export const SUBJECTS: Subject[] = ['Automático', 'Álgebra', 'Cálculo diferencial', 'Cálculo integral', 'Álgebra lineal', 'Cálculo vectorial']

export const OPS: Op[] = [
  {
    id: 'auto', label: 'Automático', icon: 'search', subject: 'Automático',
    hint: 'Escribe la operación completa: una integral, una derivada, un límite, una ecuación o una matriz. La calculadora reconoce qué es.',
    examples: [
      { latex: '\\int x\\,e^{x}\\,dx' }, { latex: '\\frac{d}{dx}\\left(\\sin\\left(x^{2}\\right)\\right)' }, { latex: '\\lim_{x\\to0}\\frac{\\sin x}{x}' },
      { latex: '\\int_{0}^{\\pi}\\sin x\\,dx' }, { latex: 'x^{2}-5x+6=0' }, { latex: '\\det\\begin{pmatrix}1&2&3\\\\0&1&4\\\\5&6&0\\end{pmatrix}' },
    ],
  },
  { id: 'simplify', label: 'Simplificar', icon: 'shape', subject: 'Álgebra', hint: 'Una expresión: se simplifica, se factoriza y, si es un número, se evalúa.', examples: [{ latex: '\\frac{x^{2}-1}{x-1}' }, { latex: '\\sqrt{8}+\\sqrt{18}' }, { latex: '\\left(x+2\\right)^{3}' }] },
  { id: 'solve', label: 'Ecuación', icon: 'check', subject: 'Álgebra', hint: 'Una ecuación, o varias separadas con «;» (un sistema).', examples: [{ latex: 'x^{2}-5x+6=0' }, { latex: '2x+y=5;x-y=1' }, { latex: 'e^{x}=3' }] },
  { id: 'derivative', label: 'Derivar', icon: 'graph', subject: 'Cálculo diferencial', hint: 'La función que se deriva. Con más de una letra es una derivada parcial.', examples: [{ latex: '\\sin\\left(x^{2}\\right)' }, { latex: '\\frac{x^{2}+1}{x-3}' }, { latex: 'x^{3}\\ln x', params: { order: '2' } }] },
  { id: 'limit', label: 'Límite', icon: 'fit', subject: 'Cálculo diferencial', hint: 'La función; el punto va en «tiende a» («oo» es infinito).', examples: [{ latex: '\\frac{\\sin x}{x}', params: { point: '0' } }, { latex: '\\frac{x^{2}-4}{x-2}', params: { point: '2' } }, { latex: '\\frac{3x^{2}+2x}{5x^{2}-1}', params: { point: 'oo' } }] },
  { id: 'taylor', label: 'Serie de Taylor', icon: 'steps', subject: 'Cálculo diferencial', hint: 'La función, el punto y hasta qué grado.', examples: [{ latex: 'e^{x}', params: { point: '0', order: '4' } }, { latex: '\\cos x', params: { point: '0', order: '6' } }, { latex: '\\ln x', params: { point: '1', order: '4' } }] },
  { id: 'integral', label: 'Integrar', icon: 'integral', subject: 'Cálculo integral', hint: 'El integrando. Con «desde» y «hasta» es una integral definida.', examples: [{ latex: 'x\\,e^{x}' }, { latex: '2x\\cos\\left(x^{2}\\right)' }, { latex: '\\sin x', params: { a: '0', b: 'pi' } }, { latex: 'e^{-x^{2}}', params: { a: '-oo', b: 'oo' } }] },
  { id: 'matrix', label: 'Matrices', icon: 'grid', subject: 'Álgebra lineal', hint: 'Una matriz (tecla de matriz). Para un sistema, la última columna es la de los términos independientes.', examples: [{ latex: '\\begin{pmatrix}1&2&3\\\\0&1&4\\\\5&6&0\\end{pmatrix}', params: { action: 'det' } }, { latex: '\\begin{pmatrix}2&1\\\\1&2\\end{pmatrix}', params: { action: 'eigen' } }, { latex: '\\begin{pmatrix}1&1&2\\\\1&-1&0\\end{pmatrix}', params: { action: 'system' } }] },
  { id: 'gradient', label: 'Gradiente', icon: 'pin', subject: 'Cálculo vectorial', hint: 'Una función de varias variables.', examples: [{ latex: 'x^{2}y+z' }, { latex: 'e^{x}\\sin y' }] },
  { id: 'divergence', label: 'Divergencia', icon: 'ring', subject: 'Cálculo vectorial', hint: 'Un campo vectorial: sus componentes separadas con comas.', examples: [{ latex: 'x^{2},yz,z' }, { latex: 'xy,yz,zx' }] },
  { id: 'curl', label: 'Rotacional', icon: 'again', subject: 'Cálculo vectorial', hint: 'Un campo vectorial (P, Q, R), separado con comas.', examples: [{ latex: 'y,-x,z' }, { latex: 'xz,yz,xy' }] },
  { id: 'double', label: 'Integral doble', icon: 'layers', subject: 'Cálculo vectorial', hint: 'El integrando; los límites de adentro pueden depender de la variable de afuera.', examples: [{ latex: 'xy', params: { var: 'y', a: '0', b: 'x', var2: 'x', a2: '0', b2: '1' } }, { latex: 'x^{2}+y^{2}', params: { var: 'y', a: '0', b: '1', var2: 'x', a2: '0', b2: '2' } }] },
]

export const opById = (id: OpId) => OPS.find((o) => o.id === id)!

export const MATRIX_ACTIONS: [MatrixAction, string][] = [
  ['det', 'Determinante'], ['inverse', 'Inversa'], ['rref', 'Gauss–Jordan'], ['rank', 'Rango'], ['eigen', 'Valores propios'], ['system', 'Sistema Ax = b'], ['transpose', 'Transpuesta'],
]

// ------------------------------------------------------------------ teclas propias de cada operación

const key = (tex: string, name: string, insert: string): Key => ({ tex, name, insert })
const INT = key('\\int', 'integral', '\\int #0\\,dx')
const DEF_INT = key('\\int_{a}^{b}', 'integral definida', '\\int_{#?}^{#?}#0\\,dx')
const DDX = key('\\frac{d}{dx}', 'derivada', '\\frac{d}{dx}\\left(#0\\right)')
const LIM = key('\\lim', 'límite', '\\lim_{x\\to#?}#0')
const MAT2 = key('[\\,]_{2\\times2}', 'matriz de 2 por 2', '\\begin{pmatrix}#?&#?\\\\#?&#?\\end{pmatrix}')
const MAT3 = key('[\\,]_{3\\times3}', 'matriz de 3 por 3', '\\begin{pmatrix}#?&#?&#?\\\\#?&#?&#?\\\\#?&#?&#?\\end{pmatrix}')
const DET = key('\\det', 'determinante', '\\det')
const INF = key('\\infty', 'infinito', '\\infty')
const EQUALS = key('=', 'igual', '=')
const COMMA = key(',', 'coma: separa componentes', ',')
const NABLA = key('\\nabla', 'nabla', '\\nabla ')
const Z = key('z', 'variable z', 'z')

/** Las teclas de la operación: las dos primeras van arriba, junto a DEL; las demás, en Funciones. */
export const OP_KEYS: Record<OpId, Key[]> = {
  auto: [INT, DDX, DEF_INT, LIM, EQUALS, INF, MAT2, MAT3, DET, NABLA, COMMA, Z],
  simplify: [EQUALS, INF],
  solve: [EQUALS, Z],
  derivative: [Z, INF],
  limit: [INF, EQUALS],
  taylor: [INF, EQUALS],
  integral: [INF, Z],
  double: [Z, INF],
  matrix: [MAT2, MAT3],
  gradient: [Z, COMMA],
  divergence: [COMMA, Z],
  curl: [COMMA, Z],
}

// ------------------------------------------------------------------ leer lo escrito

/** Un dato escrito a mano («pi/2», «∞», «-oo»), en la sintaxis del motor. */
export const cleanParam = (s: string) => s.trim().replace(/π/g, 'pi').replace(/−/g, '-').replace(/-?∞|-?\binf(inity)?\b/g, (m) => (m.startsWith('-') ? '-oo' : 'oo'))

/** Un dato escrito en LaTeX (un límite de integración, el punto de un límite). */
export function paramOf(latex: string): string {
  const t = latex.trim().replace(/\\left|\\right/g, '')
  if (/^-?\\infty$/.test(t)) return t.startsWith('-') ? '-oo' : 'oo'
  if (/^\+\\infty$/.test(t)) return 'oo'
  return latexToExpr(t)
}

/** Un grupo después de `_` o `^`: entre llaves (equilibradas) o un solo símbolo. Devuelve el contenido y dónde sigue. */
export function group(s: string, i: number): [string, number] {
  while (s[i] === ' ') i++
  if (s[i] === '{') {
    let depth = 0
    for (let k = i; k < s.length; k++) {
      if (s[k] === '{') depth++
      else if (s[k] === '}' && --depth === 0) return [s.slice(i + 1, k), k + 1]
    }
    return [s.slice(i + 1), s.length]
  }
  const cmd = /^\\[a-zA-Z]+/.exec(s.slice(i))
  if (cmd) return [cmd[0], i + cmd[0].length]
  return [s[i] ?? '', i + 1]
}

/** Lo que está entre llaves o paréntesis no cuenta: separa por un carácter solo en el nivel de arriba. */
export function splitTop(s: string, sep: string): string[] {
  const out: string[] = []
  let depth = 0
  let from = 0
  for (let k = 0; k < s.length; k++) {
    const c = s[k]
    if (c === '{' || c === '(' || c === '[') depth++
    else if (c === '}' || c === ')' || c === ']') depth--
    else if (depth === 0 && s.startsWith(sep, k)) {
      out.push(s.slice(from, k))
      from = k + sep.length
    }
  }
  out.push(s.slice(from))
  return out.map((p) => p.trim()).filter(Boolean)
}

/** Unos paréntesis que envuelven todo, fuera: «\left(x,y\right)» → «x,y». */
const unwrap = (s: string) => {
  const t = s.trim().replace(/^\\left\(/, '(').replace(/\\right\)$/, ')')
  return t.startsWith('(') && t.endsWith(')') && splitTop(t.slice(1, -1), ')').length <= 1 && balancedParens(t.slice(1, -1)) ? t.slice(1, -1) : t
}
const balancedParens = (s: string) => {
  let d = 0
  for (const c of s) {
    if (c === '(') d++
    if (c === ')' && --d < 0) return false
  }
  return d === 0
}

/** El diferencial final de una integral: «\,dx», «\mathrm{d}x», «\differentialD x». */
const DIFFERENTIAL = /(?:\\[,;: !]|\\quad|\s)*(?:\\mathrm\{d\}|\\differentialD|\\operatorname\{d\}|d)\s*(\\theta|[a-zA-Z])\s*$/

/** Una matriz escrita con MathLive (`pmatrix`, `bmatrix`…): filas con `\\` y celdas con `&`. */
export function matrixOf(latex: string): string[][] | null {
  const m = /\\begin\{([pbvBV]?matrix|array)\}(?:\{[^}]*\})?([\s\S]*?)\\end\{\1\}/.exec(latex)
  if (!m) return null
  return m[2]
    .split(/\\\\/)
    .map((row) => row.split('&').map((c) => latexToExpr(c.trim())))
    .filter((row) => row.some((c) => c && c !== '?'))
}

export interface Detected {
  op: Exclude<OpId, 'auto'>
  /** El LaTeX que queda (el integrando, la función…). */
  body: string
  params: Partial<Params>
  /** Lo escrito no se puede calcular tal cual (por ejemplo, una integral triple). */
  error?: string
}

/** Las integrales abiertas antes del cursor: cada ∫ (∬ cuenta dos) menos los diferenciales ya escritos. */
const openIntegrals = (before: string) =>
  (before.match(/\\iint(?![a-zA-Z])/g)?.length ?? 0) * 2 +
  (before.match(/\\int(?![a-zA-Z])/g)?.length ?? 0) -
  (before.match(/(?:\\mathrm\{d\}|\\differentialD|(?<![a-zA-Z\\])d)\s*(?:\\theta|[a-zA-Z])(?![a-zA-Z])/g)?.length ?? 0)

/** Una ∫ dentro de otra lleva el diferencial siguiente (dx, luego dy, luego dz), no otra vez dx. */
export function nestIntegral(before: string, insert: string): string {
  if (!/^\\int/.test(insert) || !/\\,dx$/.test(insert)) return insert
  const open = Math.max(0, openIntegrals(before))
  return open ? insert.replace(/dx$/, open === 1 ? 'dy' : 'dz') : insert
}

/** Reconoce la operación escrita completa en el campo («\int_0^1 x\,dx», «\lim_{x\to0}…», una matriz, una ecuación). */
export function detect(raw: string): Detected {
  const latex = stripLead(raw).trim()
  // Matrices
  if (/\\begin\{[pbvBV]?matrix\}/.test(latex)) {
    const action: MatrixAction = /^\\det/.test(latex) || /\\begin\{vmatrix\}/.test(latex) ? 'det' : /\^\{?-1\}?\s*$/.test(latex) ? 'inverse' : /\^\{?(T|\\top)\}?\s*$/.test(latex) ? 'transpose' : 'rref'
    return { op: 'matrix', body: latex, params: { action } }
  }
  // Cálculo vectorial
  const nabla = /^\\nabla\s*(\\cdot|\\times)?\s*/.exec(latex)
  if (nabla) return { op: nabla[1] === '\\cdot' ? 'divergence' : nabla[1] === '\\times' ? 'curl' : 'gradient', body: latex.slice(nabla[0].length), params: {} }
  // Integrales (una o dos)
  if (/^\\i{1,2}nt/.test(latex)) {
    let i = 0
    const limits: { a: string; b: string }[] = []
    while (/^\\i{1,2}nt/.test(latex.slice(i))) {
      const double = latex.startsWith('\\iint', i)
      i += double ? 5 : 4
      let a = ''
      let b = ''
      for (let k = 0; k < 2; k++) {
        while (latex[i] === ' ') i++
        if (latex[i] === '_') [a, i] = group(latex, i + 1)
        else if (latex[i] === '^') [b, i] = group(latex, i + 1)
      }
      while (latex.startsWith('\\limits', i)) i += 7
      limits.push({ a, b })
      if (double) limits.push({ a: '', b: '' })
    }
    let body = latex.slice(i)
    const vars: string[] = []
    for (let k = 0; k < limits.length; k++) {
      const d = DIFFERENTIAL.exec(body)
      if (!d) break
      vars.unshift(d[1] === '\\theta' ? 'theta' : d[1])
      body = body.slice(0, d.index)
    }
    // Sin diferencial escrito, se supone x (y la de afuera, y).
    while (vars.length < limits.length) vars.unshift(vars.length ? 'y' : 'x')
    // Los diferenciales van en el orden escrito: el primero (junto al integrando) es el de la integral de adentro, la última ∫.
    if (limits.length > 2) return { op: 'double', body, params: {}, error: 'La calculadora resuelve integrales simples y dobles; una triple aún no.' }
    if (limits.length >= 2) {
      const [o, n] = [limits[0], limits[limits.length - 1]]
      return { op: 'double', body, params: { var: vars[0], a: n.a && paramOf(n.a), b: n.b && paramOf(n.b), var2: vars[vars.length - 1], a2: o.a && paramOf(o.a), b2: o.b && paramOf(o.b) } }
    }
    const [{ a, b }] = limits
    return { op: 'integral', body, params: { var: vars[0], a: a && paramOf(a), b: b && paramOf(b) } }
  }
  // Derivadas: d/dx, d²/dx², ∂/∂x
  const der = /^\\frac\{(?:\\mathrm\{d\}|d|\\partial)(?:\^\{?(\d)\}?)?\}\{(?:\\mathrm\{d\}|d|\\partial)\s*(\\theta|[a-zA-Z])(?:\^\{?\d\}?)?\}/.exec(latex)
  if (der) return { op: 'derivative', body: latex.slice(der[0].length), params: { var: der[2] === '\\theta' ? 'theta' : der[2], order: der[1] ?? '1' } }
  // Límites
  if (latex.startsWith('\\lim')) {
    let i = 4
    while (latex.startsWith('\\limits', i)) i += 7
    let sub = ''
    if (latex[i] === '_') [sub, i] = group(latex, i + 1)
    const m = /^\s*(\\theta|[a-zA-Z])\s*(?:\\to|\\rightarrow|\\longrightarrow)\s*(.+)$/.exec(sub)
    const v = m?.[1] === '\\theta' ? 'theta' : m?.[1] ?? 'x'
    let point = (m?.[2] ?? '0').trim()
    let side: Side = ''
    const s = /\^\{?([+-])\}?$/.exec(point)
    if (s) {
      side = s[1] as Side
      point = point.slice(0, s.index)
    }
    return { op: 'limit', body: latex.slice(i), params: { var: v, point: paramOf(point), side } }
  }
  // Ecuaciones: un «=» (o varias, con «;»)
  if (splitTop(latex, '=').length > 1 || splitTop(latex, ';').length > 1) return { op: 'solve', body: latex, params: {} }
  return { op: 'simplify', body: latex, params: {} }
}

const num = (s: string) => {
  const n = Number(s)
  return Number.isFinite(n) && n > 0 ? Math.round(n) : undefined
}

/** La petición para el motor, o un mensaje que dice qué falta. */
export function buildRequest(id: OpId, raw: string, given: Params): CalcRequest | { error: string } {
  if (!stripLead(raw).trim()) return { error: 'Escribe algo en el campo.' }
  const found: Detected = id === 'auto' ? detect(raw) : { op: id, body: stripLead(raw).trim(), params: {} as Partial<Params> }
  if (found.error) return { error: found.error }
  // Lo escrito en las casillas manda sobre lo detectado; lo detectado, sobre lo vacío.
  const p: Params = { ...DEFAULT_PARAMS, ...found.params }
  if (id !== 'auto') for (const k of Object.keys(given) as (keyof Params)[]) if (given[k]) (p as unknown as Record<string, string>)[k] = given[k]
  const clean = (s: string) => (s ? cleanParam(s) : '')
  const expr = latexToExpr(found.body)
  const req: CalcRequest = { op: found.op }
  switch (found.op) {
    case 'matrix': {
      const m = matrixOf(raw)
      if (!m?.length) return { error: 'Escribe una matriz con la tecla de matriz del teclado.' }
      if (m.some((row) => row.some((c) => !c || c.includes('?')))) return { error: 'Falta llenar alguna casilla de la matriz.' }
      return { op: 'matrix', matrix: m, action: id === 'auto' ? (found.params.action ?? 'rref') : given.action }
    }
    case 'solve':
      return { op: 'solve', exprs: splitTop(found.body, ';').map(latexToExpr), var: clean(p.var) }
    case 'divergence':
    case 'curl':
      return { op: found.op, exprs: splitTop(unwrap(found.body), ',').map(latexToExpr), var: clean(p.var) }
    case 'derivative':
      return { op: 'derivative', expr, var: clean(p.var) || 'x', order: num(p.order) ?? 1 }
    case 'integral':
      return { op: 'integral', expr, var: clean(p.var) || 'x', a: clean(p.a), b: clean(p.b) }
    case 'double':
      if (!p.a || !p.b || !p.a2 || !p.b2) return { error: 'La integral doble necesita los cuatro límites.' }
      return { op: 'double', expr, var: clean(p.var) || 'y', a: clean(p.a), b: clean(p.b), var2: clean(p.var2) || 'x', a2: clean(p.a2), b2: clean(p.b2) }
    case 'limit':
      return { op: 'limit', expr, var: clean(p.var) || 'x', point: clean(p.point) || '0', side: p.side }
    case 'taylor':
      return { op: 'taylor', expr, var: clean(p.var) || 'x', point: clean(p.point) || '0', order: num(p.order) ?? 4 }
    case 'gradient':
      return { op: 'gradient', expr, var: clean(p.var) }
    default:
      return { ...req, expr }
  }
}

// ------------------------------------------------------------------ lo que devuelve el motor

export interface CalcStep {
  title: string
  why: string
  lines: string[]
  notes: string[]
}

export interface CalcResult {
  ok: boolean
  error?: string
  title: string
  input_tex: string
  result_tex: string
  decimal: string | null
  alt: string[]
  steps: CalcStep[]
  check: { ok: boolean; text: string; lines: string[] }
  plot: { curves: { expr: string; tex: string; label: string; dashed?: boolean }[]; region?: { top: string; bottom: string; a: number; b: number }; marks?: { x: number; y: number }[] } | null
  python: string
}
