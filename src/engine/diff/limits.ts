/* Límites, continuidad y regla de L'Hôpital. */
import type { Draft } from '../integrals'
import type { Ask } from '../types'
import { S, draft, ex, fexpr, fit, frac, ftex, minus, other, par, tx } from './common'
import type { DiffFamily } from './common'
import { fn } from '../util'

const WHAT_HAPPENS = (at: string): Ask => ({
  id: 'forma',
  label: 'Sustitución directa',
  prompt: `Reemplaza ${at} directamente en la expresión. ¿Qué obtienes?`,
  type: 'choice',
  answer: '1',
  choices: ['Un número: ese es el límite', 'La forma $\\frac{0}{0}$: hay que simplificar antes', 'Un número dividido entre $0$: no se puede hacer nada'],
  correct: 1,
  hints: ['Calcula primero solo el numerador.', 'Ahora calcula solo el denominador.', 'Mira qué pasa cuando los dos dan $0$.'],
  explain: '$\\frac{0}{0}$ no es una respuesta: indica que hay un factor común escondido.',
  lesson: 'factorizar',
})

const valueAsk = (answer: string, at: string, lesson = 'fracciones'): Ask => ({
  id: 'lim',
  label: 'Valor del límite',
  prompt: `Ya sin el problema, escribe el **valor del límite** ${at}.`,
  type: 'num',
  answer,
  hints: ['Sustituye en la expresión simplificada.', 'Usa paréntesis con los números negativos.', 'Puedes escribirlo como fracción.'],
  explain: 'El límite es el valor al que se acerca la función, aunque en ese punto no esté definida.',
  final: true,
  lesson,
})

// ------------------------------------------------------------------ factorizar

interface Quot {
  num: string
  numExpr: string
  den: string
  denExpr: string
  a: number
  /** Numerador y denominador factorizados, y el factor que queda tras cancelar. */
  numFactor: string
  denFactor: string
  simple: string
  simpleExpr: string
  valueTex: string
  value: number
  valueExpr: string
  how: string
}

function factored(q: Quot): Draft {
  const at = q.a
  const lim = `\\lim_{x\\to ${at}}`
  const frame = `\\frac{${q.num}}{${q.den}}`
  const kept = q.denFactor === minus(at) ? q.simple : q.simple
  return draft({
    title: 'Límite con factorización',
    statement: `${lim}${frame}`,
    task: 'Calcula el límite.',
    method: 'Factorizar y cancelar',
    methodWhy: `Al sustituir $x=${at}$ el numerador y el denominador valen $0$. Eso significa que los dos comparten el factor $\\left(${minus(at)}\\right)$: ${q.how}`,
    steps: [
      S('Probar sustituyendo', 'Siempre se intenta primero lo más simple: reemplazar el valor.', [
        [`${lim}${frame}\\;\\to\\;\\frac{0}{0}`, `Al poner $x=${at}$ arriba y abajo sale $0$. No es la respuesta: es la señal de que hay que simplificar.`],
      ], { warn: '$\\frac{0}{0}$ no es $0$ ni $1$: es una forma indeterminada.' }),
      S('Factorizar', q.how, [
        [`${q.num}=${q.numFactor}`, 'Se escribe el numerador como producto: aparece el factor que se anula.'],
        [q.den === minus(at) ? `${q.den}=${q.den}` : `${q.den}=${q.denFactor}`, q.den === minus(at) ? 'El denominador ya es el factor que se anula; se deja como está.' : 'El denominador también tiene ese mismo factor.'],
      ]),
      S('Cancelar', `Como $x$ se acerca a $${at}$ pero no es igual, $${minus(at)}\\neq 0$ y se puede cancelar.`, [
        [`${lim}\\frac{${q.numFactor}}{${q.denFactor}}`, 'Se reemplaza la fracción por su forma factorizada.'],
        [`${lim}${kept}`, `Se cancela $\\left(${minus(at)}\\right)$ arriba y abajo. La expresión nueva ya no da $\\frac{0}{0}$.`],
      ]),
      S('Sustituir', 'Ahora sí se puede reemplazar el valor.', [
        [`=${q.valueTex}`, `Se pone $x=${at}$ en la expresión simplificada.`],
      ]),
    ],
    answer: q.valueTex,
    verification: [`f\\left(${(at + 0.001).toFixed(3)}\\right)\\approx ${(fn(`(${q.numExpr})/(${q.denExpr})`)(at + 0.001)).toFixed(3)}`],
    hints: [`Sustituye $x=${at}$: ¿qué forma sale?`, `Factoriza para que aparezca $\\left(${minus(at)}\\right)$.`, 'Cancela el factor común y vuelve a sustituir.'],
    diff: { kind: 'limit', f: `(${q.numExpr})/(${q.denExpr})`, at, value: q.value },
    asks: [
      WHAT_HAPPENS(`$x=${at}$`),
      {
        id: 'simple', label: 'Expresión simplificada', prompt: `Factoriza, cancela y escribe la **expresión que queda** (válida para $x\\neq ${at}$).`, type: 'expr', answer: q.simpleExpr,
        hints: ['Busca dos números o una identidad que te den el factor.', `Uno de los factores es $\\left(${minus(at)}\\right)$.`, 'Tacha ese factor arriba y abajo.'],
        explain: 'Las dos expresiones valen lo mismo en todos los puntos menos en el que se anula el denominador.',
        pts: [at + 0.37, at + 1.21, at + 2.3], lesson: 'factorizar',
      },
      valueAsk(q.valueExpr, `$${lim}${frame}$`),
    ],
    plot: { curves: [{ expr: `(${q.numExpr})/(${q.denExpr})`, label: `$y=${frame}$`, color: 'blue' }], points: [{ x: at, y: q.value, label: 'hueco' }], view: fit(fn(q.simpleExpr), at - 4, at + 4), note: `La gráfica tiene un hueco en $x=${at}$: ahí la función no existe, pero el límite sí.` },
  })
}

/** (x−a)(x+b) / (x−a) */
function linearCancel(a: number, b: number): Draft {
  const c = b - a
  const d = -a * b
  const num = tx([1, 2], [c, 1], [d, 0])
  const factor = b === 0 ? `x\\left(${minus(a)}\\right)` : `\\left(${minus(a)}\\right)\\left(${minus(-b)}\\right)`
  return factored({
    num, numExpr: ex([1, 2], [c, 1], [d, 0]), den: minus(a), denExpr: minus(a), a,
    numFactor: factor, denFactor: minus(a), simple: b === 0 ? 'x' : `\\left(${minus(-b)}\\right)`, simpleExpr: ex([1, 1], [b, 0]),
    valueTex: `${a + b}`, value: a + b, valueExpr: `${a + b}`,
    how: d === 0 ? 'basta sacar factor común.' : c === 0 ? 'es una diferencia de cuadrados.' : `se buscan dos números que multiplicados den $${d}$ y sumados den $${c}$.`,
  })
}

/** (x−a)(x−b) / ((x−a)(x+c)) */
function quadraticCancel(a: number, b: number, c: number): Draft {
  const n: [number, number][] = [[1, 2], [-(a + b), 1], [a * b, 0]]
  const d: [number, number][] = [[1, 2], [c - a, 1], [-a * c, 0]]
  const value = frac(a - b, a + c)
  return factored({
    num: tx(...n), numExpr: ex(...n), den: tx(...d), denExpr: ex(...d), a,
    numFactor: `\\left(${minus(a)}\\right)\\left(${minus(b)}\\right)`, denFactor: `\\left(${minus(a)}\\right)\\left(${minus(-c)}\\right)`,
    simple: `\\frac{${minus(b)}}{${minus(-c)}}`, simpleExpr: `(${minus(b)})/(${minus(-c)})`,
    valueTex: ftex(value), value: value.n / value.d, valueExpr: fexpr(value),
    how: 'se factorizan los dos polinomios.',
  })
}

/** (x³ − a³) / (x − a) */
function cubesCancel(a: number): Draft {
  const n: [number, number][] = [[1, 3], [-(a ** 3), 0]]
  return factored({
    num: tx(...n), numExpr: ex(...n), den: minus(a), denExpr: minus(a), a,
    numFactor: `\\left(${minus(a)}\\right)\\left(${tx([1, 2], [a, 1], [a * a, 0])}\\right)`, denFactor: minus(a),
    simple: `\\left(${tx([1, 2], [a, 1], [a * a, 0])}\\right)`, simpleExpr: ex([1, 2], [a, 1], [a * a, 0]),
    valueTex: `${3 * a * a}`, value: 3 * a * a, valueExpr: `${3 * a * a}`,
    how: 'es una diferencia de cubos: $x^{3}-a^{3}=\\left(x-a\\right)\\left(x^{2}+ax+a^{2}\\right)$.',
  })
}

export const LIMIT_FACTOR: DiffFamily = {
  T: () => linearCancel(2, 2),
  G1: (g) => { const a = g.int(2, 6); return linearCancel(a, other(g, -6, 6, [-a, 0])) },
  G2: (g) => { const a = -g.int(1, 5); return linearCancel(a, other(g, -6, 6, [-a, 0])) },
  H1: (g) => { const a = g.int(1, 4); const b = other(g, -5, 5, [a, 0]); return quadraticCancel(a, b, other(g, -5, 6, [-a, 0, -b])) },
  H2: (g) => cubesCancel(g.pick([2, 3, 4, -2, -3])),
}

// ------------------------------------------------------------------ racionalizar

/** (√(x+n²) − n) / x */
function rootAtZero(n: number): Draft {
  const root = `\\sqrt{x+${n * n}}`
  const frame = `\\frac{${root}-${n}}{x}`
  const value = frac(1, 2 * n)
  return rationalized({
    at: 0, frame, f: `(sqrt(x+${n * n})-${n})/x`, root, n,
    conj: `\\frac{${root}+${n}}{${root}+${n}}`,
    expanded: `\\frac{\\left(x+${n * n}\\right)-${n * n}}{x\\left(${root}+${n}\\right)}`,
    reduced: `\\frac{x}{x\\left(${root}+${n}\\right)}`,
    simple: `\\frac{1}{${root}+${n}}`, simpleExpr: `1/(sqrt(x+${n * n})+${n})`,
    valueTex: ftex(value), value: value.n / value.d, valueExpr: fexpr(value),
    view: [-Math.min(n * n, 8), 8, -0.2, 1],
  })
}

/** (√x − n) / (x − n²) */
function rootAtSquare(n: number): Draft {
  const a = n * n
  const frame = `\\frac{\\sqrt{x}-${n}}{x-${a}}`
  const value = frac(1, 2 * n)
  return rationalized({
    at: a, frame, f: `(sqrt(x)-${n})/(x-${a})`, root: '\\sqrt{x}', n,
    conj: `\\frac{\\sqrt{x}+${n}}{\\sqrt{x}+${n}}`,
    expanded: `\\frac{x-${a}}{\\left(x-${a}\\right)\\left(\\sqrt{x}+${n}\\right)}`,
    reduced: `\\frac{x-${a}}{\\left(x-${a}\\right)\\left(\\sqrt{x}+${n}\\right)}`,
    simple: `\\frac{1}{\\sqrt{x}+${n}}`, simpleExpr: `1/(sqrt(x)+${n})`,
    valueTex: ftex(value), value: value.n / value.d, valueExpr: fexpr(value),
    view: [0, a + 8, -0.2, 1],
  })
}

/** (x − a) / (√(x+b) − n) con a + b = n² */
function rootBelow(a: number, n: number): Draft {
  const b = n * n - a
  const inner = ex([1, 1], [b, 0])
  const root = `\\sqrt{${tx([1, 1], [b, 0])}}`
  const frame = `\\frac{${minus(a)}}{${root}-${n}}`
  return rationalized({
    at: a, frame, f: `(${minus(a)})/(sqrt(${inner})-${n})`, root, n,
    conj: `\\frac{${root}+${n}}{${root}+${n}}`,
    expanded: `\\frac{\\left(${minus(a)}\\right)\\left(${root}+${n}\\right)}{\\left(${tx([1, 1], [b, 0])}\\right)-${n * n}}`,
    reduced: `\\frac{\\left(${minus(a)}\\right)\\left(${root}+${n}\\right)}{${minus(a)}}`,
    simple: `\\left(${root}+${n}\\right)`, simpleExpr: `sqrt(${inner})+${n}`,
    valueTex: `${2 * n}`, value: 2 * n, valueExpr: `${2 * n}`,
    view: [Math.max(-b, a - 6), a + 8, 0, 3 * n + 2],
  })
}

function rationalized(q: {
  at: number; frame: string; f: string; root: string; n: number; conj: string; expanded: string; reduced: string
  simple: string; simpleExpr: string; valueTex: string; value: number; valueExpr: string; view: [number, number, number, number]
}): Draft {
  const lim = `\\lim_{x\\to ${q.at}}`
  return draft({
    title: 'Límite con raíz (racionalizar)',
    statement: `${lim}${q.frame}`,
    task: 'Calcula el límite.',
    method: 'Multiplicar por el conjugado',
    methodWhy: 'Sale $\\frac{0}{0}$ y hay una raíz restando. Multiplicar por el **conjugado** (la misma expresión con el signo del medio cambiado) usa $\\left(a-b\\right)\\left(a+b\\right)=a^{2}-b^{2}$ y hace desaparecer la raíz.',
    steps: [
      S('Probar sustituyendo', 'Primero lo más simple: reemplazar.', [
        [`${lim}${q.frame}\\;\\to\\;\\frac{0}{0}`, `Con $x=${q.at}$ el numerador y el denominador valen $0$: hay que transformar la expresión.`],
      ]),
      S('Multiplicar por el conjugado', 'Multiplicar arriba y abajo por lo mismo es multiplicar por $1$: no cambia el valor.', [
        [`${lim}${q.frame}\\cdot ${q.conj}`, 'Se elige la expresión de la raíz con el signo del medio cambiado.'],
        [`${lim}${q.expanded}`, 'Se aplica $\\left(a-b\\right)\\left(a+b\\right)=a^{2}-b^{2}$: el cuadrado quita la raíz.'],
      ], { warn: 'Solo se desarrolla el producto que tiene el conjugado. El otro se deja factorizado para poder cancelar.' }),
      S('Simplificar y cancelar', 'Ya aparece el factor que causaba el $0$.', [
        [`${lim}${q.reduced}`, 'Se restan los números: queda el factor que hacía cero.'],
        [`${lim}${q.simple}`, 'Se cancela el factor común arriba y abajo.'],
      ]),
      S('Sustituir', 'La expresión ya no da $\\frac{0}{0}$.', [
        [`=${q.valueTex}`, `Se pone $x=${q.at}$ en la expresión simplificada.`],
      ]),
    ],
    answer: q.valueTex,
    verification: [`f\\left(${(q.at + 0.001).toFixed(3)}\\right)\\approx ${fn(q.f)(q.at + 0.001).toFixed(4)}`],
    hints: ['Sale $\\frac{0}{0}$ y hay una raíz: piensa en el conjugado.', `El conjugado de $a-b$ es $a+b$.`, 'Desarrolla solo la parte con el conjugado y cancela.'],
    diff: { kind: 'limit', f: q.f, at: q.at, value: q.value },
    asks: [
      WHAT_HAPPENS(`$x=${q.at}$`),
      {
        id: 'simple', label: 'Expresión simplificada', prompt: 'Multiplica por el conjugado, cancela y escribe la **expresión que queda**.', type: 'expr', answer: q.simpleExpr,
        hints: ['Multiplica arriba y abajo por el conjugado.', 'La raíz desaparece del lado donde la multiplicaste.', 'Cancela el factor que se repite.'],
        explain: 'Es igual a la original en todos los puntos menos en el problemático.',
        pts: [q.at + 0.37, q.at + 1.21, q.at + 2.3], lesson: 'potencias',
      },
      valueAsk(q.valueExpr, `$${lim}${q.frame}$`),
    ],
    plot: { curves: [{ expr: q.f, label: '$y=f(x)$', color: 'blue' }], points: [{ x: q.at, y: q.value, label: 'hueco' }], view: q.view[3] === 1 ? q.view : q.view, note: `En $x=${q.at}$ hay un hueco; la curva se acerca a $${q.valueTex}$.` },
  })
}

export const LIMIT_ROOT: DiffFamily = {
  T: () => rootAtZero(3),
  G1: (g) => rootAtZero(g.int(2, 7)),
  G2: (g) => rootAtSquare(g.int(2, 6)),
  H1: (g) => rootBelow(g.int(2, 7), g.int(3, 5)),
  H2: (g) => rootBelow(-g.int(1, 5), g.int(2, 6)),
}

// ------------------------------------------------------------------ al infinito

interface Inf {
  statement: string
  f: string
  top: number
  bottom: number
  num: [number, number][]
  den: [number, number][]
}

/** Cociente de polinomios cuando x → ∞: se divide entre la mayor potencia de abajo. */
function rationalAtInfinity(num: [number, number][], den: [number, number][]): Draft {
  const q: Inf = { statement: `\\lim_{x\\to\\infty}\\frac{${tx(...num)}}{${tx(...den)}}`, f: `(${ex(...num)})/(${ex(...den)})`, top: num[0][1], bottom: den[0][1], num, den }
  const m = q.bottom
  const piece = ([c, n]: [number, number]) => (n === m ? `${c}` : `\\frac{${c}}{${m - n === 1 ? 'x' : `x^{${m - n}}`}}`)
  const row = (ts: [number, number][]) => ts.filter(([c]) => c).map((t, i) => (t[0] > 0 && i ? '+' : '') + piece(t)).join('')
  const value = q.top === q.bottom ? frac(num[0][0], den[0][0]) : frac(0)
  return draft({
    title: 'Límite al infinito',
    statement: q.statement,
    task: 'Calcula el límite.',
    method: 'Dividir entre la mayor potencia del denominador',
    methodWhy: `Arriba y abajo crecen sin parar. Al dividir todo entre $x^{${m}}$, cada fracción con $x$ en el denominador se vuelve $0$ y queda solo lo que manda.`,
    steps: [
      S('Mirar los grados', 'El grado es la mayor potencia de cada polinomio.', [
        [`\\text{grado arriba}=${q.top},\\quad\\text{grado abajo}=${q.bottom}`, 'Comparar los grados ya anticipa la respuesta: sirve para comprobar al final.'],
      ]),
      S('Dividir cada término', `Se divide el numerador y el denominador entre $x^{${m}}$.`, [
        [`\\lim_{x\\to\\infty}\\frac{${row(num)}}{${row(den)}}`, 'Cada término se simplifica restando exponentes.'],
      ]),
      S('Usar que $\\frac{1}{x}$ tiende a $0$','$\\frac{c}{x^{n}}\\to 0$ cuando $x$ crece: un número fijo repartido entre algo enorme.', [
        [q.top === q.bottom ? `=\\frac{${num[0][0]}}{${den[0][0]}}` : `=\\frac{0}{${den[0][0]}}`, 'Se borran las fracciones que tienden a cero.'],
        [`=${ftex(value)}`, 'Se simplifica el resultado.'],
      ], { tip: q.top === q.bottom ? 'Grados iguales: el límite es el cociente de los coeficientes principales.' : 'Si el grado de abajo es mayor, el límite es $0$.' }),
    ],
    answer: ftex(value),
    verification: [`f(1000)\\approx ${fn(q.f)(1000).toFixed(4)}`],
    hints: ['Mira cuál es la mayor potencia de $x$ abajo.', `Divide cada término entre $x^{${m}}$.`, '$\\frac{1}{x}$ tiende a $0$ cuando $x$ crece.'],
    diff: { kind: 'limit', f: q.f, at: 'inf', value: value.n / value.d },
    asks: [
      {
        id: 'grado', label: 'Comparar grados', prompt: '¿Cómo son los grados del numerador y del denominador?', type: 'choice', answer: '0',
        choices: ['El de arriba es igual al de abajo', 'El de abajo es mayor', 'El de arriba es mayor'], correct: q.top === q.bottom ? 0 : 1,
        hints: ['El grado es el exponente más grande.', 'Mira arriba.', 'Ahora mira abajo y compara.'],
        explain: 'Los grados deciden quién crece más rápido.', lesson: 'potencias',
      },
      valueAsk(fexpr(value), `$${q.statement}$`, 'potencias'),
    ],
    plot: { curves: [{ expr: q.f, label: '$y=f(x)$', color: 'blue' }, { expr: fexpr(value), label: `$y=${ftex(value)}$`, color: 'red', dashed: true }], view: [0, 30, -2, Math.max(3, value.n / value.d + 2)], note: 'La línea punteada es la asíntota horizontal: la curva se le pega a medida que $x$ crece.' },
  })
}

/** √(x² + bx) − x */
function rootAtInfinity(b: number): Draft {
  const inside = tx([1, 2], [b, 1])
  const statement = `\\lim_{x\\to\\infty}\\left(\\sqrt{${inside}}-x\\right)`
  const value = frac(b, 2)
  const conj = `\\sqrt{${inside}}+x`
  return draft({
    title: 'Límite al infinito con raíz',
    statement,
    task: 'Calcula el límite.',
    method: 'Conjugado y dividir entre $x$',
    methodWhy: 'Es la forma $\\infty-\\infty$: dos cantidades enormes restándose. El conjugado la convierte en un cociente que sí se puede comparar.',
    steps: [
      S('Multiplicar por el conjugado', 'Se multiplica y divide por la misma expresión.', [
        [`\\lim_{x\\to\\infty}\\left(\\sqrt{${inside}}-x\\right)\\cdot\\frac{${conj}}{${conj}}`, 'El conjugado cambia la resta por una suma.'],
        [`\\lim_{x\\to\\infty}\\frac{\\left(${inside}\\right)-x^{2}}{${conj}}`, 'Arriba se aplica $\\left(a-b\\right)\\left(a+b\\right)=a^{2}-b^{2}$.'],
        [`\\lim_{x\\to\\infty}\\frac{${tx([b, 1])}}{${conj}}`, 'Los términos $x^{2}$ se cancelan.'],
      ]),
      S('Dividir entre $x$', 'Dentro de la raíz, dividir entre $x$ equivale a dividir entre $x^{2}$.', [
        [`\\lim_{x\\to\\infty}\\frac{${b}}{\\sqrt{1+\\frac{${b}}{x}}+1}`, 'Como $x$ es positivo, $x=\\sqrt{x^{2}}$ y puede entrar en la raíz.'],
      ]),
      S('Evaluar', 'Las fracciones con $x$ abajo tienden a $0$.', [
        [`=\\frac{${b}}{\\sqrt{1}+1}`, `$\\frac{${b}}{x}$ desaparece cuando $x$ crece.`],
        [`=${ftex(value)}`, 'Se simplifica la fracción.'],
      ]),
    ],
    answer: ftex(value),
    verification: [`\\sqrt{1000^{2}+${par(b)}\\cdot 1000}-1000\\approx ${(Math.sqrt(1e6 + b * 1000) - 1000).toFixed(3)}`],
    hints: ['$\\infty-\\infty$ no es $0$.', 'Multiplica por el conjugado.', 'Después divide todo entre $x$.'],
    diff: { kind: 'limit', f: `sqrt(${ex([1, 2], [b, 1])})-x`, at: 'inf', value: value.n / value.d },
    asks: [valueAsk(fexpr(value), `$${statement}$`, 'potencias')],
    plot: { curves: [{ expr: `sqrt(${ex([1, 2], [b, 1])})-x`, label: '$y=f(x)$', color: 'blue' }, { expr: fexpr(value), label: `$y=${ftex(value)}$`, color: 'red', dashed: true }], view: [0, 40, -1, value.n / value.d + 2] },
  })
}

export const LIMIT_INFINITY: DiffFamily = {
  T: () => rationalAtInfinity([[3, 2], [2, 1]], [[5, 2], [-1, 0]]),
  G1: (g) => rationalAtInfinity([[g.int(2, 7), 2], [g.int(1, 6), 0]], [[g.int(2, 7), 2], [g.int(1, 6), 1]]),
  G2: (g) => rationalAtInfinity([[g.int(2, 9), 1], [g.int(1, 6), 0]], [[g.int(1, 4), 2], [g.int(1, 6), 0]]),
  H1: (g) => rationalAtInfinity([[g.int(2, 6), 3], [-g.int(1, 5), 1]], [[g.int(2, 6), 3], [g.int(1, 5), 2], [g.int(1, 5), 0]]),
  H2: (g) => rootAtInfinity(g.int(2, 9)),
}

// ------------------------------------------------------------------ continuidad

interface Piece {
  /** Rama que lleva k y rama completa, como mathjs y como LaTeX. */
  withK: string
  withKTex: string
  full: string
  fullTex: string
  at: number
  k: number
  side: number
  rows: [string, string][]
  /** Condiciones de cada rama, en LaTeX. */
  condK: string
  condFull: string
  graphK: string
}

function continuity(q: Piece): Draft {
  const cases = `f(x)=\\begin{cases}${q.withKTex} & ${q.condK}\\\\ ${q.fullTex} & ${q.condFull}\\end{cases}`
  return draft({
    title: 'Continuidad de una función a trozos',
    statement: cases,
    task: 'Halla el valor de $k$ para que $f$ sea **continua** en todos los reales.',
    method: 'Igualar el límite con el valor de la función',
    methodWhy: `Cada trozo ya es continuo por su cuenta. Solo puede romperse en $x=${q.at}$, donde cambia la fórmula: ahí los dos pedazos deben encontrarse.`,
    steps: [
      S('La condición', 'Continua en un punto: el límite existe y coincide con el valor de la función.', [
        [`\\lim_{x\\to ${q.at}}f(x)=f(${q.at})`, 'Esta es la definición de continuidad en un punto.'],
      ]),
      S('El lado sin $k$', 'Se calcula primero el trozo que no tiene incógnitas.', [
        [`${q.rows[0][0]}`, q.rows[0][1]],
      ]),
      S('Igualar y despejar', 'Los dos trozos deben llegar a la misma altura.', q.rows.slice(1)),
    ],
    answer: `k=${q.k}`,
    verification: [`k=${q.k}:\\quad\\text{los dos trozos llegan a }${q.side}`],
    hints: [`Mira qué pasa en $x=${q.at}$.`, 'Calcula el valor del trozo que no tiene $k$.', 'Iguala el otro trozo a ese valor y despeja $k$.'],
    diff: { kind: 'continuity', left: q.withK, right: q.full, at: q.at, k: q.k },
    asks: [
      {
        id: 'lado', label: 'Valor del trozo conocido', prompt: `¿A qué valor se acerca el trozo **sin** $k$ cuando $x\\to ${q.at}$?`, type: 'num', answer: `${q.side}`,
        hints: ['Es el trozo que no tiene la letra $k$.', `Sustituye $x=${q.at}$ (si sale $\\frac{0}{0}$, factoriza antes).`, 'Ese es el valor al que debe llegar el otro trozo.'],
        explain: 'Es la altura a la que se tienen que encontrar los dos trozos.', lesson: 'signos',
      },
      {
        id: 'k', label: 'Valor de $k$', prompt: 'Escribe el valor de $k$ que hace continua la función.', type: 'num', answer: `${q.k}`,
        hints: ['Escribe la igualdad entre los dos trozos en el punto.', 'Es una ecuación de primer grado en $k$.', 'Despeja $k$.'],
        explain: 'Con ese $k$ la gráfica se dibuja sin levantar el lápiz.', final: true, lesson: 'despejar',
      },
    ],
    plot: { curves: [{ expr: q.graphK, label: 'trozo con $k$', color: 'red' }, { expr: q.full, label: 'trozo sin $k$', color: 'blue' }], points: [{ x: q.at, y: q.side, label: 'unión' }], view: [q.at - 5, q.at + 5, q.side - 8, q.side + 8], note: `Cada curva vale solo en su lado de $x=${q.at}$: con el $k$ correcto se cruzan justo ahí.` },
  })
}

/** x + k a un lado; x² + d al otro. */
function shiftK(a: number, c: number, d: number): Draft {
  const side = c * c + d
  const k = side - a * c
  const left = tx([a, 1])
  return continuity({
    withK: `${ex([a, 1])}+k`, withKTex: `${left}+k`, full: ex([1, 2], [d, 0]), fullTex: tx([1, 2], [d, 0]), at: c, k, side,
    condK: `x<${c}`, condFull: `x\\geq ${c}`, graphK: `${ex([a, 1])}+(${k})`,
    rows: [
      [`\\lim_{x\\to ${c}^{+}}\\left(${tx([1, 2], [d, 0])}\\right)=${side}`, `Se sustituye $x=${c}$ en el trozo de la derecha; coincide con $f(${c})$.`],
      [`${par(a)}\\cdot ${par(c)}+k=${side}`, 'El trozo de la izquierda debe llegar al mismo valor.'],
      [`k=${side}-${par(a * c)}=${k}`, 'Se despeja $k$ pasando el número al otro lado.'],
    ],
  })
}

/** k·x + b a un lado; x² + d al otro. */
function slopeK(c: number, k: number, b: number): Draft {
  const side = k * c + b
  const d = side - c * c
  return continuity({
    withK: `k*x+(${b})`, withKTex: `kx${b < 0 ? b : `+${b}`}`, full: ex([1, 2], [d, 0]), fullTex: tx([1, 2], [d, 0]), at: c, k, side,
    condK: `x<${c}`, condFull: `x\\geq ${c}`, graphK: `${k}*x+(${b})`,
    rows: [
      [`\\lim_{x\\to ${c}^{+}}\\left(${tx([1, 2], [d, 0])}\\right)=${side}`, `Se sustituye $x=${c}$ en el trozo que no tiene $k$.`],
      [`k\\cdot ${par(c)}+${par(b)}=${side}`, 'El trozo con $k$ debe llegar al mismo valor.'],
      [`k=\\frac{${side}-${par(b)}}{${c}}=${k}`, 'Primero se pasa el número que suma y luego el que multiplica.'],
    ],
  })
}

/** Hueco: (x² − c²)/(x − c) y f(c) = k. */
function holeK(c: number): Draft {
  const n = tx([1, 2], [-c * c, 0])
  const full = `(${ex([1, 2], [-c * c, 0])})/(${minus(c)})`
  return continuity({
    withK: 'k', withKTex: 'k', full, fullTex: `\\frac{${n}}{${minus(c)}}`, at: c, k: 2 * c, side: 2 * c,
    condK: `x=${c}`, condFull: `x\\neq ${c}`, graphK: `${2 * c}`,
    rows: [
      [`\\lim_{x\\to ${c}}\\frac{\\left(${minus(c)}\\right)\\left(${minus(-c)}\\right)}{${minus(c)}}=${2 * c}`, 'Sale $\\frac{0}{0}$: se factoriza, se cancela y se sustituye.'],
      [`f(${c})=k`, `En el punto exacto la función vale $k$, por definición del segundo trozo.`],
      [`k=${2 * c}`, 'Para tapar el hueco, ese valor debe ser igual al límite.'],
    ],
  })
}

export const CONTINUITY: DiffFamily = {
  T: () => shiftK(1, 2, 0),
  G1: (g) => shiftK(g.int(2, 4), g.int(1, 4), g.int(-4, 4)),
  G2: (g) => shiftK(-g.int(1, 4), g.pick([-3, -2, -1, 2, 3]), g.int(-3, 5)),
  H1: (g) => slopeK(g.pick([1, 2, 3, -1, -2]), g.pick([-4, -3, -2, 2, 3, 4]), g.int(-5, 5)),
  H2: (g) => holeK(g.pick([2, 3, 4, 5, -3, -4])),
}

// ------------------------------------------------------------------ L'Hôpital

interface Hopital {
  at: number | 'inf'
  num: string
  den: string
  f: string
  /** Cada ronda: numerador y denominador derivados. */
  rounds: { num: string; den: string; why: string }[]
  valueTex: string
  value: number
  valueExpr: string
  trig?: boolean
}

function hopital(q: Hopital): Draft {
  const to = q.at === 'inf' ? '\\infty' : `${q.at}`
  const lim = `\\lim_{x\\to ${to}}`
  const form = q.at === 'inf' ? '\\frac{\\infty}{\\infty}' : '\\frac{0}{0}'
  const statement = `${lim}\\frac{${q.num}}{${q.den}}`
  return draft({
    title: 'Regla de L’Hôpital',
    statement,
    task: 'Calcula el límite.',
    method: 'L’Hôpital: derivar numerador y denominador',
    methodWhy: `Sale la forma $${form}$ y no se puede factorizar. La regla de L’Hôpital dice que, en ese caso, el límite del cociente es igual al límite del cociente de **las derivadas**.`,
    steps: [
      S('Comprobar la forma', 'La regla solo vale para $\\frac{0}{0}$ o $\\frac{\\infty}{\\infty}$.', [
        [`${statement}\\;\\to\\;${form}`, 'Se comprueba antes de derivar: si no sale una de estas formas, la regla no se usa.'],
      ], { warn: 'Se derivan numerador y denominador **por separado**: no es la regla del cociente.' }),
      ...q.rounds.map((step, i) =>
        S(q.rounds.length > 1 ? `Derivar arriba y abajo (vez ${i + 1})` : 'Derivar arriba y abajo', step.why, [
          [`${lim}\\frac{${step.num}}{${step.den}}`, i + 1 < q.rounds.length ? 'Todavía sale una forma indeterminada: se aplica la regla otra vez.' : 'Esta expresión ya se puede evaluar.'],
        ]),
      ),
      S('Evaluar', 'Se sustituye en la expresión derivada.', [
        [`=${q.valueTex}`, q.at === 'inf' ? 'El denominador crece mucho más que el numerador.' : `Se reemplaza $x=${to}$.`],
      ]),
    ],
    answer: q.valueTex,
    verification: [q.at === 'inf' ? `f(50)\\approx ${fn(q.f)(50).toFixed(5)}` : `f(0.001)\\approx ${fn(q.f)(q.at + 0.001).toFixed(4)}`],
    hints: ['Sustituye: ¿qué forma sale?', 'Deriva el numerador y el denominador por separado.', 'Si vuelve a salir una forma indeterminada, repite.'],
    diff: { kind: 'limit', f: q.f, at: q.at, value: q.value, lhopital: true },
    usesTrig: q.trig,
    asks: [
      {
        id: 'forma', label: 'La forma', prompt: '¿Qué forma sale al sustituir?', type: 'choice', answer: '0',
        choices: ['$\\frac{0}{0}$', '$\\frac{\\infty}{\\infty}$', 'Un número: no hace falta nada más'], correct: q.at === 'inf' ? 1 : 0,
        hints: ['Evalúa el numerador.', 'Evalúa el denominador.', 'Compara los dos.'], explain: 'Con esa forma se puede usar L’Hôpital.', lesson: 'fracciones',
      },
      valueAsk(q.valueExpr, `$${statement}$`, q.trig ? 'trig' : 'logs'),
    ],
    plot: { curves: [{ expr: q.f, label: '$y=f(x)$', color: 'blue' }], view: q.at === 'inf' ? [0.1, 15, -0.5, 1.5] : [-3, 3, Math.min(-1, q.value - 3), Math.max(2, q.value + 2)] },
  })
}

export const LHOPITAL: DiffFamily = {
  T: () => sineOverX(3, 1),
  G1: (g) => sineOverX(g.int(2, 7), g.int(2, 5)),
  G2: (g) => expOverX(g.int(2, 7), g.int(2, 5)),
  H1: (g) => cosOverSquare(g.int(2, 6)),
  H2: (g) => powerOverExp(g.pick([1, 2])),
}

function sineOverX(a: number, b: number): Draft {
  const value = frac(a, b)
  return hopital({
    at: 0, num: `\\sin\\left(${a}x\\right)`, den: tx([b, 1]), f: `sin(${a}*x)/(${b}*x)`, trig: true,
    rounds: [{ num: `${a}\\cos\\left(${a}x\\right)`, den: `${b}`, why: 'La derivada de $\\sin\\left(ax\\right)$ es $a\\cos\\left(ax\\right)$, por la regla de la cadena.' }],
    valueTex: ftex(value), value: a / b, valueExpr: fexpr(value),
  })
}

function expOverX(a: number, b: number): Draft {
  const value = frac(a, b)
  return hopital({
    at: 0, num: `e^{${a}x}-1`, den: tx([b, 1]), f: `(exp(${a}*x)-1)/(${b}*x)`,
    rounds: [{ num: `${a}e^{${a}x}`, den: `${b}`, why: 'La derivada de $e^{ax}$ es $a\\,e^{ax}$; la de una constante es $0$.' }],
    valueTex: ftex(value), value: a / b, valueExpr: fexpr(value),
  })
}

function cosOverSquare(a: number): Draft {
  const value = frac(a * a, 2)
  return hopital({
    at: 0, num: `1-\\cos\\left(${a}x\\right)`, den: 'x^{2}', f: `(1-cos(${a}*x))/x^2`, trig: true,
    rounds: [
      { num: `${a}\\sin\\left(${a}x\\right)`, den: '2x', why: 'La derivada de $-\\cos\\left(ax\\right)$ es $a\\sin\\left(ax\\right)$.' },
      { num: `${a * a}\\cos\\left(${a}x\\right)`, den: '2', why: 'Se deriva otra vez cada parte.' },
    ],
    valueTex: ftex(value), value: (a * a) / 2, valueExpr: fexpr(value),
  })
}

function powerOverExp(n: number): Draft {
  const rounds = n === 1
    ? [{ num: '1', den: 'e^{x}', why: 'La derivada de $x$ es $1$ y la de $e^{x}$ es ella misma.' }]
    : [
        { num: '2x', den: 'e^{x}', why: 'Primera derivada de cada parte.' },
        { num: '2', den: 'e^{x}', why: 'Se deriva otra vez: arriba queda un número.' },
      ]
  return hopital({ at: 'inf', num: n === 1 ? 'x' : 'x^{2}', den: 'e^{x}', f: n === 1 ? 'x/exp(x)' : 'x^2/exp(x)', rounds, valueTex: '0', value: 0, valueExpr: '0' })
}
