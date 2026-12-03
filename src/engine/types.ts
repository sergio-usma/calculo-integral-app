import { FAMILY_LIST, familyInfo } from '../courses'

export type Level = 'T' | 'G1' | 'G2' | 'H1' | 'H2'

export const LEVEL_LABEL: Record<Level, string> = {
  T: 'Base',
  G1: 'Parecido A',
  G2: 'Parecido B',
  H1: 'Reto A',
  H2: 'Reto B',
}

/** Nombre del nivel; las familias del parcial final (≥ 12) usan dificultad en vez de parecido/reto. */
export const levelLabel = (family: number, level: Level): string =>
  familyInfo(family).parcial ? { T: 'Parcial', G1: 'Básico', G2: 'Intermedio', H1: 'Avanzado', H2: 'Experto' }[level] : LEVEL_LABEL[level]

export interface Step {
  title: string
  /** Explicación en lenguaje simple (admite markdown y $LaTeX$). */
  why: string
  /** Líneas de LaTeX; cada una es una "línea de código" del depurador. */
  lines: string[]
  /** Explicación de cada línea (mismo orden y longitud que `lines`; markdown con $LaTeX$). */
  notes?: string[]
  /** Variables que quedan definidas al terminar este paso. */
  vars?: Record<string, string>
  tip?: string
  warn?: string
}

export interface CasioKeys {
  title: string
  /** Secuencia de teclas, por ejemplo ["SHIFT","∫","X²","=",...]. */
  keys: string[]
  expect?: string
  note?: string
  /** Paso de la solución donde conviene comprobarlo (lo reparte `placeCasio`). */
  step?: number
}

export interface Curve {
  label: string
  tex: string
  expr: string
  color: string
}

export interface Region {
  a: number
  b: number
  top: string
  bottom: string
  color: string
}

export interface AreaInfo {
  curves: Curve[]
  regions: Region[]
  points: { x: number; y: number; label: string }[]
  view: [number, number, number, number]
  value: number
  /** Área de la región, cuando el ejercicio pide área además del volumen. */
  areaValue?: number
  vline?: number
  /** Columnas de la tabla de valores usada para trazar la gráfica (label en LaTeX). */
  table?: { x: number; label: string }[]
  /** Nota que se muestra bajo la gráfica (p. ej. "ejemplo con r = 3"). */
  note?: string
}

/** Metadatos simbólicos para generar el código Python (SymPy). Las cadenas se leen con sympify. */
export type PyMeta =
  | { kind: 'subst'; u: string; g: string }
  | { kind: 'parts'; us: string[] }
  | { kind: 'trig'; x: string; integrand: string; back: string }
  | { kind: 'pf'; roots: number[]; coefs: number[]; q: number; dens?: string[] }
  | { kind: 'area'; regions: [string, string][]; domain?: [string, string] }
  /** Sólido de revolución sobre el eje X: radio exterior, radio interior ('0' = disco), límites y símbolos extra. */
  | { kind: 'volume'; outer: string; inner: string; a: string; b: string; syms?: string[] }
  /** Parcial final: tramos [R, r, a, b] que se suman; `area` pide además el área ∫(R − r). */
  | { kind: 'parcial'; pieces: [string, string, string, string][]; area?: boolean }

/** El dato matemático de un ejercicio de Cálculo I. De aquí salen la Casio, el Python, la gráfica
    y las comprobaciones independientes de las pruebas. Las expresiones son mathjs en `x`. */
export type DiffMeta =
  /** Pre-cálculo: datos comprobables de una función (cortes, vértice, asíntotas, puntos). */
  | { kind: 'function'; f: string; zeros: number[]; y0: number | null; vertex?: [number, number]; vertical?: number; horizontal?: number; points?: [number, number][] }
  /** Pre-cálculo: circunferencia de centro (h, k) y radio r. */
  | { kind: 'circle'; h: number; k: number; r: number }
  /** Pre-cálculo: producto cartesiano. */
  | { kind: 'sets'; A: number[]; B: number[]; count: number }
  /** Límite cuando x tiende a `at` (o a infinito). `value` es el resultado. */
  | { kind: 'limit'; f: string; at: number | 'inf'; value: number; lhopital?: boolean }
  /** Hallar k para que la función a trozos sea continua en `at`. `left` usa k. */
  | { kind: 'continuity'; left: string; right: string; at: number; k: number }
  /** Derivada de f; `x0` es el punto donde además se evalúa. */
  | { kind: 'deriv'; f: string; df: string; x0: number; byDefinition?: boolean }
  /** Rectas en x0: tangente, normal y (si hay `through`) paralela por ese punto. */
  | { kind: 'tangent'; f: string; df: string; x0: number; through?: [number, number] }
  /** Máximo y mínimo locales de una cúbica y su punto de inflexión. */
  | { kind: 'extrema'; f: string; df: string; max: number; min: number; inflection: number }
  /** Optimización: el mejor valor de `f` en [a, b]. */
  | { kind: 'optim'; f: string; a: number; b: number; goal: 'max' | 'min'; at: number }
  /** Curva F(x, y) = 0 y la pendiente en (x0, y0). `F` usa x e y. */
  | { kind: 'implicit'; F: string; x0: number; y0: number; slope: number }
  /** Razones relacionadas: cantidad en función del tiempo `x`; se pide su rapidez en t0. */
  | { kind: 'rates'; f: string; t0: number; rate: number }
  /** Antiderivada: F' = f (las expresiones son mathjs en `x`). */
  | { kind: 'antiderivative'; f: string; F: string }
  /** Integral definida de `a` a `b` (también el trabajo de una fuerza variable): `value` es el resultado. */
  | { kind: 'definite'; f: string; F: string; a: number; b: number; value: number }
  /** Suma de Riemann de f en [a, b] con `n` rectángulos; `exact` es el valor de la integral. */
  | { kind: 'riemann'; f: string; a: number; b: number; n: number; rule: 'right' | 'left' | 'mid'; sum: number; exact: number }
  /** Teorema Fundamental: d/dx de la integral de h desde `c` hasta g(x) es h(g(x))·g'(x). */
  | { kind: 'ftc'; h: string; g: string; dg: string; c: number; x0: number; value: number; lower?: boolean }
  /** Integral impropia de f desde `a` hasta infinito; `value` es null si diverge. */
  | { kind: 'improper'; f: string; F: string; a: number; value: number | null }
  /** Longitud de arco de y = f(x) entre a y b. */
  | { kind: 'arc'; f: string; df: string; a: number; b: number; value: number }

/** Una pregunta guiada de un ejercicio de Cálculo I. */
export interface Ask {
  id: string
  label: string
  /** Markdown con $LaTeX$. */
  prompt: string
  type: 'expr' | 'num' | 'nums' | 'choice'
  /** Expresión o número esperado (texto mathjs). En 'nums', separados por punto y coma. */
  answer: string
  choices?: string[]
  correct?: number
  hints: string[]
  explain: string
  /** Es parte del resultado (lo que se pide al intentar). */
  final?: boolean
  /** Puntos donde comparar expresiones. */
  pts?: number[]
  /** Lección de Pre-cálculo que más ayuda. */
  lesson?: string
}

export interface Plot {
  curves: { expr: string; label: string; color: 'blue' | 'red' | 'green'; dashed?: boolean }[]
  points?: { x: number; y: number; label: string }[]
  view: [number, number, number, number]
  note?: string
  /** Activa el control de la secante que se vuelve tangente en x0. */
  secant?: { f: string; x0: number; slope: number }
}

export interface Problem {
  id: string
  family: number
  level: Level
  kind: 'integral' | 'area' | 'volume' | 'diff'
  title: string
  statement: string
  /** Instrucción del ejercicio (markdown con $LaTeX$); si falta, se usa la genérica del tipo. */
  task?: string
  method: string
  methodWhy: string
  steps: Step[]
  answer: string
  verification: string[]
  hints: string[]
  casio: CasioKeys[]
  /** Integrando y antiderivada como expresiones mathjs (x variable). */
  fExpr?: string
  FExpr?: string
  /** Puntos de prueba donde la antiderivada es válida. */
  testPts?: number[]
  /** Ventana por defecto de la integral definida a visualizar. */
  bounds?: [number, number]
  area?: AreaInfo
  usesTrig?: boolean
  py?: PyMeta
  /** Solo en los ejercicios de Cálculo I. */
  diff?: DiffMeta
  asks?: Ask[]
  plot?: Plot
  /** Lista de verificación y errores frecuentes del método. */
  review?: { steps: string[]; risks: string[] }
}

/** De qué trata cada ejercicio, sin decir el método (eso se decide al resolverlo). */
export const familyKind = (family: number): string => familyInfo(family).topic

export const FAMILY_TITLE: Record<number, string> = Object.fromEntries(FAMILY_LIST.map((f) => [f.id, f.title]))
