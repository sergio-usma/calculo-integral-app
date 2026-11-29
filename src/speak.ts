/* Una fórmula dicha en palabras, para nombres que lee el lector de pantalla. */

const RULES: [RegExp, string][] = [
  [/\\(left|right|,|;|!|quad|qquad)/g, ' '],
  [/\\(dfrac|tfrac)/g, '\\frac'],
  [/\\sqrt\s*\{((?:[^{}]|\{[^{}]*\})*)\}/g, ' raíz de $1 '],
  [/\\frac\s*\{((?:[^{}]|\{[^{}]*\})*)\}\s*\{((?:[^{}]|\{[^{}]*\})*)\}/g, ' $1 sobre $2 '],
  [/\bsqrt\b/g, ' raíz de '],
  [/\\int(_\{?[^\s{}^]*\}?)?(\^\{?[^\s{}]*\}?)?/g, ' integral de '],
  [/\\pi|\bpi\b/g, ' pi '],
  [/\\theta|\btheta\b/g, ' theta '],
  [/\\(sin|cos|tan|sec|csc|cot)\b|\b(sin|cos|tan|sec|csc|cot)\b/g, ' $1$2 '],
  [/\bsin\b/g, 'seno'],
  [/\bcos\b/g, 'coseno'],
  [/\btan\b/g, 'tangente'],
  [/\\ln\b|\blog\b/g, ' logaritmo natural '],
  [/\bexp\b/g, ' exponencial de '],
  [/\\cdot|\\times|\*/g, ' por '],
  [/\^\s*\{?2\}?(?![0-9])/g, ' al cuadrado '],
  [/\^\s*\{?3\}?(?![0-9])/g, ' al cubo '],
  [/\^/g, ' elevado a '],
  [/\//g, ' entre '],
  [/=/g, ' igual a '],
  [/\+/g, ' más '],
  [/[-−]/g, ' menos '],
  [/\\[a-zA-Z]+/g, ' '],
  [/[{}\\$]/g, ' '],
]

export const speak = (math: string) =>
  RULES.reduce((s, [from, to]) => s.replace(from, to), math)
    .replace(/\s+/g, ' ')
    .trim()

/** Texto con partes $…$: las fórmulas se dicen y las marcas de formato se quitan. */
export const speakText = (text: string) =>
  text
    .split('$')
    .map((part, i) => (i % 2 ? speak(part) : part.replace(/\*\*|__/g, '')))
    .join('')
    .replace(/\s+/g, ' ')
    .trim()
