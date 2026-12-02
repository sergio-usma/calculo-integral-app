/* Lo que se escribe en el campo de fórmulas (LaTeX) convertido a la expresión que se corrige. */

type Token = string // un comando ("\frac") o un solo carácter

const tokenize = (latex: string): Token[] =>
  latex
    .replace(/\{,\}/g, '.')
    .replace(/\\(left|right|mleft|mright|bigl|bigr|Bigl|Bigr)(?![a-zA-Z])/g, '')
    .replace(/\\(dfrac|tfrac|cfrac)(?![a-zA-Z])/g, '\\frac')
    .replace(/\\(operatorname|mathrm|mathit|text)\{([a-zA-Z]+)\}/g, '\\$2 ')
    .replace(/\\(lvert|rvert|vert|mid)(?![a-zA-Z])/g, '|')
    .replace(/\\[,!: ]|\\;|\\quad|\\qquad|~/g, ' ')
    .match(/\\[a-zA-Z]+|\\.|\S/g) ?? []

const FUNCTIONS: Record<string, string> = {
  '\\sin': 'sin', '\\sen': 'sin', '\\cos': 'cos', '\\tan': 'tan', '\\sec': 'sec', '\\csc': 'csc', '\\cot': 'cot',
  '\\arcsin': 'asin', '\\arccos': 'acos', '\\arctan': 'atan', '\\arcsen': 'asin',
  '\\sinh': 'sinh', '\\cosh': 'cosh', '\\tanh': 'tanh',
  '\\asin': 'asin', '\\acos': 'acos', '\\atan': 'atan', '\\ln': 'log', '\\log': 'log', '\\exp': 'exp', '\\abs': 'abs',
}
const INVERSE: Record<string, string> = { sin: 'asin', cos: 'acos', tan: 'atan' }
const CONSTANTS: Record<string, string> = { '\\pi': 'pi', '\\theta': 'theta', '\\exponentialE': 'e', 'θ': 'theta', 'π': 'pi' }
const OPERATORS: Record<string, string> = { '+': '+', '-': '-', '−': '-', '*': '*', '/': '/', '=': '=', ';': ';', '\\cdot': '*', '\\times': '*', '\\div': '/' }
/** Un lado izquierdo al principio, tal como lo escribe MathLive: «y=», «F(x)=», «f'(x)=», «x(u,v)=», «\frac{du}{dx}=». */
const LEAD = /^\s*(?:\\frac\{(?:\\mathrm\{d\}|d)\s*[a-zA-Z]\}\{(?:\\mathrm\{d\}|d)\s*[a-zA-Z]\}|(?:\\mathrm\{[a-zA-Z]\}|[a-zA-Z])\s*(?:'{1,2}|\^\{?\\prime\}?|\^\{\\prime\\prime\})?\s*(?:(?:\\left)?\(\s*[a-zA-Z](?:\s*,\s*[a-zA-Z])*\s*(?:\\right)?\))?)\s*=/

/** El lado izquierdo con su «=» («F(x)=»), o null si la fórmula empieza sin él. */
export const leadOf = (latex: string): string | null => latex.match(LEAD)?.[0].trim() ?? null

/** La fórmula sin su lado izquierdo: se acepta con «f(x)=» o sin él. */
export const stripLead = (latex: string) => latex.replace(LEAD, '').trim()

/** Lo escrito en un campo, listo para corregir: sin el lado izquierdo y en la sintaxis del evaluador. */
export const answerExpr = (latex: string) => latexToExpr(stripLead(latex))

/** Algo falta o no se entiende: el evaluador lo rechaza. */
const MISSING = '?'

interface Atom {
  s: string
  operand: boolean
}

const isDigit = (t?: string) => !!t && /^[0-9.,]$/.test(t)
const isLetter = (t?: string) => !!t && /^[a-zA-Z]$/.test(t)

/** Más allá de esto no es una respuesta de este curso. */
const MAX_LENGTH = 2000

export function latexToExpr(latex: string): string {
  if (latex.length > MAX_LENGTH) return MISSING
  try {
    return convert(latex)
  } catch {
    return MISSING
  }
}

function convert(latex: string): string {
  const tokens = tokenize(latex)
  let i = 0

  const join = (atoms: Atom[]) => atoms.map((a, k) => (k && a.operand && atoms[k - 1].operand ? '*' : '') + a.s).join('')

  /** Lee hasta el cierre indicado (que se consume) o hasta el final. */
  const sequence = (close?: string): { s: string; closed: boolean } => {
    const atoms: Atom[] = []
    while (i < tokens.length) {
      if (tokens[i] === close) {
        i++
        return { s: join(atoms), closed: true }
      }
      atoms.push(atom())
    }
    return { s: join(atoms), closed: false }
  }

  /** Argumento de \frac, \sqrt o ^: un grupo entre llaves o un solo símbolo. */
  const argument = (): string => {
    const t = tokens[i]
    if (t === undefined) return MISSING
    if (t === '{') {
      i++
      return sequence('}').s || MISSING
    }
    if (t === '-') {
      i++
      return '-' + argument()
    }
    if (isDigit(t) || isLetter(t)) {
      i++
      return t
    }
    return base().s
  }

  const powers = (s: string): string => {
    while (tokens[i] === '^' || tokens[i] === '_') {
      const op = tokens[i++]
      const a = argument()
      s += op === '^' ? `^(${a})` : MISSING
    }
    return s
  }

  const func = (name: string): Atom => {
    // Logaritmo en base, como en la Casio: \log_{b}(x) → log(x)/log(b). Sin base, \log sigue siendo el natural.
    let logBase = ''
    if (name === 'log' && tokens[i] === '_') {
      i++
      logBase = argument()
    }
    let power = ''
    if (tokens[i] === '^') {
      i++
      power = argument()
    }
    let arg = ''
    if (tokens[i] === '(' || tokens[i] === '[' || tokens[i] === '{' || tokens[i] === '|') {
      const a = base()
      arg = a.s.replace(/^\((.*)\)$/, (all, inner: string) => (balanced(inner) ? inner : all))
    } else if (tokens[i] === '\\frac' || tokens[i] === '\\sqrt') {
      arg = powers(base().s)
    } else {
      // Sin paréntesis, la función toma el producto que le sigue: \sin 2x.
      const atoms: Atom[] = []
      while (isDigit(tokens[i]) || isLetter(tokens[i]) || CONSTANTS[tokens[i]]) atoms.push(atom())
      arg = join(atoms)
    }
    const inverse = power === '-1' && INVERSE[name]
    // Con base, por cambio de base (sin coma: en las respuestas la coma es decimal).
    const call = logBase ? `(log(${arg || MISSING})/log(${logBase}))` : `${inverse || name}(${arg || MISSING})`
    return { s: power && !inverse ? `(${call})^(${power})` : call, operand: true }
  }

  /** Un elemento sin sus potencias. */
  const base = (): Atom => {
    const t = tokens[i++]
    if (isDigit(t)) {
      let n = t
      while (isDigit(tokens[i])) n += tokens[i++]
      return { s: n.replace(/,/g, '.'), operand: true }
    }
    if (isLetter(t)) return { s: t, operand: true }
    if (CONSTANTS[t]) return { s: CONSTANTS[t], operand: true }
    if (OPERATORS[t]) return { s: OPERATORS[t], operand: false }
    if (FUNCTIONS[t]) return func(FUNCTIONS[t])
    if (t === '{') return { s: `(${sequence('}').s || MISSING})`, operand: true }
    if (t === '(' || t === '[') {
      const inner = sequence(t === '(' ? ')' : ']')
      return { s: `(${inner.s}${inner.closed ? ')' : ''}`, operand: true }
    }
    if (t === '|') return { s: `abs(${sequence('|').s || MISSING})`, operand: true }
    if (t === '\\frac') {
      const num = argument()
      const den = argument()
      return { s: `((${num})/(${den}))`, operand: true }
    }
    if (t === '\\sqrt') {
      if (tokens[i] === '[') {
        i++
        const n = sequence(']').s
        return { s: `(${argument()})^(1/(${n || MISSING}))`, operand: true }
      }
      return { s: `sqrt(${argument()})`, operand: true }
    }
    if (t === ')' || t === ']') return { s: ')', operand: false }
    return { s: MISSING, operand: true }
  }

  const atom = (): Atom => {
    const a = base()
    return a.operand ? { s: powers(a.s), operand: true } : a
  }

  return sequence().s
}

const balanced = (s: string) => {
  let open = 0
  for (const c of s) {
    if (c === '(') open++
    if (c === ')' && --open < 0) return false
  }
  return open === 0
}
