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
  family >= 12 ? { T: 'Parcial', G1: 'Básico', G2: 'Intermedio', H1: 'Avanzado', H2: 'Experto' }[level] : LEVEL_LABEL[level]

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

export interface Problem {
  id: string
  family: number
  level: Level
  kind: 'integral' | 'area' | 'volume'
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
}

/** De qué trata cada ejercicio, sin decir el método (eso se decide al resolverlo). */
export const familyKind = (family: number): string =>
  family >= 13 ? 'Parcial: área y volumen' : family === 12 ? 'Parcial: volumen' : family >= 10 ? 'Volumen' : family >= 7 ? 'Área entre curvas' : 'Integral'

export const FAMILY_TITLE: Record<number, string> = {
  1: 'Sustitución con potencia',
  2: 'Sustitución con raíz',
  3: 'Sustitución con exponencial',
  4: 'Integración por partes',
  5: 'Sustitución trigonométrica',
  6: 'Fracciones parciales',
  7: 'Área entre rectas y parábolas',
  8: 'Área entre curvas (polinomios y exponenciales)',
  9: 'Área entre curvas trigonométricas',
  10: 'Volumen por discos (sólido de revolución)',
  11: 'Volumen por arandelas (sólido con hueco)',
  12: 'Región entre semicircunferencias (volumen por tramos)',
  13: 'Área entre parábolas y volumen de revolución',
}
