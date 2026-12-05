/* Cálculo II guiado por datos: antiderivadas, Riemann, integral definida, Teorema Fundamental,
   potencias de seno y coseno, integrales impropias, longitud de arco y trabajo. */
import type { Draft } from '../integrals'
import type { Ask, Plot } from '../types'
import { add, exactOf, fmtRead, fr, mul, val, withApprox } from '../util'
import type { Frac } from '../util'
import { S, draft, fit, ftex } from './common'
import type { DiffFamily } from './common'
import { fn } from '../util'

// ------------------------------------------------------------------ polinomios con coeficientes racionales

export type P = [coef: Frac, power: number][]

const body = (n: number) => (n === 0 ? '' : n === 1 ? 'x' : `x^{${n}}`)
const magnitude = (c: Frac, b: string): string => {
  const a = { n: Math.abs(c.n), d: c.d }
  if (!b) return a.d === 1 ? `${a.n}` : `\\frac{${a.n}}{${a.d}}`
  if (a.d === 1) return a.n === 1 ? b : `${a.n}${b}`
  return `\\frac{${a.n}}{${a.d}}${b}`
}

/** El polinomio como LaTeX. */
export function texP(p: P): string {
  const terms = p.filter(([c]) => c.n !== 0)
  if (!terms.length) return '0'
  return terms.map(([c, n], i) => `${c.n < 0 ? '-' : i ? '+' : ''}${magnitude(c, body(n))}`).join('')
}

/** El polinomio como expresión que se puede evaluar (mathjs, en `x`). */
export const exprP = (p: P): string =>
  p
    .filter(([c]) => c.n !== 0)
    .map(([c, n]) => `(${c.n}/${c.d})*x^${n}`)
    .join('+') || '0'

export const primitive = (p: P): P => p.map(([c, n]) => [fr(c.n, c.d * (n + 1)), n + 1])
export const pw = (x: Frac, n: number): Frac => Array.from({ length: n }).reduce<Frac>((acc) => mul(acc, x), fr(1))
export const evalP = (p: P, x: Frac): Frac => p.reduce((s, [c, n]) => add(s, mul(c, pw(x, n))), fr(0))
export const integer = (n: number): Frac => fr(n)

/** Una cantidad exacta para escribir en una respuesta numérica. */
export const fexpr = (a: Frac) => (a.d === 1 ? `${a.n}` : `${a.n}/${a.d}`)
export const sgn = (n: number) => (n < 0 ? `-${-n}` : `+${n}`)
export const dec = (v: number, d = 3) => Number(v.toFixed(d)).toString()

// ------------------------------------------------------------------ preguntas y dibujos

export const num = (id: string, label: string, prompt: string, answer: string, hints: string[], explain: string, extra: Partial<Ask> = {}): Ask => ({
  id, label, prompt, type: 'num', answer, hints, explain, lesson: 'fracciones', ...extra,
})

export const expr = (id: string, label: string, prompt: string, answer: string, pts: number[], hints: string[], explain: string, extra: Partial<Ask> = {}): Ask => ({
  id, label, prompt, type: 'expr', answer, pts, hints, explain, lesson: 'potencias', ...extra,
})

export const curve = (e: string, tex: string, color: 'blue' | 'red' | 'green' = 'blue', dashed?: boolean) => ({ expr: e, label: `$${tex}$`, color, dashed })

export const plot = (curves: Plot['curves'], view: Plot['view'], note?: string): Plot => ({ curves, view, note })

// ================================================================== 301 · antiderivadas

const ANTI_REVIEW = {
  steps: [
    'Integré **cada término** por separado.',
    'Subí el exponente en uno y dividí entre el exponente nuevo.',
    'Una constante $k$ se volvió $kx$.',
    'Derivé mi respuesta y volvió el integrando.',
  ],
  risks: [
    '**Alto:** olvidar dividir entre el exponente nuevo.',
    '**Alto:** integrar $\\frac{1}{x}$ con la regla de la potencia: da $\\ln x$, no $x^{0}$.',
    '**Medio:** perder el signo de una antiderivada trigonométrica: $\\int\\sin x\\,dx=-\\cos x$.',
    '**Bajo:** olvidar la constante $C$ al escribir el resultado.',
  ],
}

export function antiDraft(q: {
  title?: string; review?: { steps: string[]; risks: string[] }; fTex: string; FTex: string; f: string; F: string; method: string; why: string; steps: ReturnType<typeof S>[]; hints: string[]
  pts: number[]; view: [number, number, number, number]; trig?: boolean; lesson?: string
}): Draft {
  return draft({
    review: q.review ?? ANTI_REVIEW,
    title: q.title ?? 'Antiderivadas',
    statement: `\\int\\left(${q.fTex}\\right)dx`,
    task: 'Halla la **antiderivada** de $f(x)$ (escribe $F(x)$ sin la constante) y comprueba derivando.',
    method: q.method,
    methodWhy: q.why,
    steps: q.steps,
    answer: `F(x)=${q.FTex}+C`,
    verification: [`\\frac{d}{dx}\\left(${q.FTex}\\right)=${q.fTex}`],
    hints: q.hints,
    diff: { kind: 'antiderivative', f: q.f, F: q.F },
    usesTrig: q.trig,
    asks: [
      expr('F', 'Antiderivada $F(x)$', 'Escribe la **antiderivada** $F(x)$, sin la constante.', q.F, q.pts, [
        'Integra término a término.',
        'Para $n\\neq -1$: $\\int x^{n}dx=\\frac{x^{n+1}}{n+1}$.',
        'Derívala: debe volver el integrando.',
      ], 'Derivar tu respuesta debe devolver $f(x)$; la constante $C$ no cambia nada.', { final: true, lesson: q.lesson ?? 'potencias' }),
    ],
    plot: plot([curve(q.f, 'f(x)'), curve(q.F, 'F(x)', 'red', true)], q.view, 'La roja es la antiderivada: su pendiente en cada punto es la altura de la azul.'),
  })
}

export const closeSteps = (f: string, F: string) =>
  S('Comprobar derivando', 'Derivar es el camino de vuelta: debe volver el integrando.', [
    [`F'(x)=${f}`, `Se deriva $F(x)=${F}$ y se obtiene $f(x)$ otra vez.`],
  ])

function antiPoly(f: P): Draft {
  const F = primitive(f)
  const nonzero = f.filter(([c]) => c.n !== 0)
  return antiDraft({
    fTex: texP(f), FTex: texP(F), f: exprP(f), F: exprP(F),
    method: 'Regla de la potencia', why: 'Cada término $ax^{n}$ sube su exponente en uno y se divide entre el exponente nuevo. Las sumas se integran término a término.',
    pts: [0.4, 1.3, 2.2], view: fit(fn(exprP(F)), -3, 3), hints: [
      'Separa la integral en una por término.',
      'En $ax^{n}$: sube el exponente a $n+1$ y divide entre $n+1$.',
      'Una constante $k$ se integra como $kx$.',
    ],
    steps: [
      S('Separar los términos', 'La integral de una suma es la suma de las integrales, y los números multiplicando salen de la integral.', [
        [`\\int\\left(${texP(f)}\\right)dx=${nonzero.map(([c, n], i) => `${c.n < 0 ? '-' : i ? '+' : ''}\\int ${magnitude(c, body(n))}\\,dx`).join('')}`, 'Cada término se integra por separado: es más fácil no perder signos.'],
      ]),
      S('Regla de la potencia', 'Para $n\\neq -1$: $\\int x^{n}dx=\\frac{x^{n+1}}{n+1}$. El exponente sube uno y se divide entre el nuevo.',
        nonzero.map(([c, n]) => {
          const r = primitive([[c, n]])
          return [`\\int ${texP([[c, n]])}\\,dx=${texP(r)}`, n === 0 ? 'La integral de una constante $k$ es $kx$.' : `El exponente sube de $${n}$ a $${n + 1}$ y el coeficiente se divide entre $${n + 1}$.`] as [string, string]
        }), { warn: 'Divide entre el exponente **nuevo**, no entre el que tenía.' }),
      S('Juntar y añadir la constante', 'Cada integral indefinida lleva una constante; se reúnen en una sola.', [
        [`F(x)=${texP(F)}+C`, 'La constante $C$ recuerda que hay infinitas antiderivadas: todas se diferencian en un número.'],
      ]),
      closeSteps(texP(f), texP(F)),
    ],
  })
}

/** a/x² + b√x + c, con x > 0. */
function antiRoot(a: number, b: number, c: number): Draft {
  const k = (2 * b) / 3
  const cTex = c === 0 ? '' : sgn(c)
  const fTex = `\\frac{${a}}{x^{2}}+${b}\\sqrt{x}${cTex}`
  const FTex = `-\\frac{${a}}{x}+${k}x^{\\frac{3}{2}}${c === 0 ? '' : `${sgn(c)}x`}`
  return antiDraft({
    fTex, FTex, f: `${a}/x^2+${b}*sqrt(x)+(${c})`, F: `-${a}/x+${k}*x^(3/2)+(${c})*x`,
    method: 'Regla de la potencia con exponentes fraccionarios y negativos',
    why: 'Las raíces y los cocientes son potencias: $\\frac{1}{x^{2}}=x^{-2}$ y $\\sqrt{x}=x^{\\frac{1}{2}}$. Después vale la misma regla.',
    pts: [0.7, 1.5, 2.4], view: fit(fn(`-${a}/x+${k}*x^(3/2)+(${c})*x`), 0.4, 4), hints: [
      'Escribe cada término como potencia de $x$.',
      'Con exponente $-2$ el nuevo exponente es $-1$.',
      'Dividir entre $\\frac{3}{2}$ es multiplicar por $\\frac{2}{3}$.',
    ],
    steps: [
      S('Escribir con exponentes', 'Una raíz o un cociente se vuelven potencias, y entonces se puede usar la regla.', [
        [`f(x)=${a}x^{-2}+${b}x^{\\frac{1}{2}}${cTex}`, 'El denominador $x^{2}$ pasa arriba con exponente negativo y la raíz es exponente $\\frac{1}{2}$.'],
      ]),
      S('Regla de la potencia', 'El exponente sube uno y se divide entre el nuevo, aunque sea negativo o fraccionario.', [
        [`\\int ${a}x^{-2}\\,dx=${a}\\cdot\\frac{x^{-1}}{-1}=-\\frac{${a}}{x}`, 'El exponente nuevo es $-1$; dividir entre $-1$ cambia el signo.'],
        [`\\int ${b}x^{\\frac{1}{2}}\\,dx=${b}\\cdot\\frac{x^{\\frac{3}{2}}}{\\frac{3}{2}}=${k}x^{\\frac{3}{2}}`, 'Dividir entre $\\frac{3}{2}$ equivale a multiplicar por $\\frac{2}{3}$.'],
        ...(c === 0 ? [] : [[`\\int ${c}\\,dx=${c}x`, 'La integral de una constante es la constante por $x$.'] as [string, string]]),
      ], { tip: 'Con exponente $-1$ aparece una división entre $-1$: cuida el signo.' }),
      S('Juntar y añadir la constante', 'Se suman las partes y se añade $C$.', [[`F(x)=${FTex}+C`, 'Es una antiderivada válida para $x>0$.']]),
      closeSteps(fTex, FTex),
    ],
  })
}

/** a·eˣ + b/x, con x > 0. */
function antiExpLog(a: number, b: number): Draft {
  const fTex = `${a}e^{x}+\\frac{${b}}{x}`
  const FTex = `${a}e^{x}+${b}\\ln x`
  return antiDraft({
    fTex, FTex, f: `${a}*exp(x)+${b}/x`, F: `${a}*exp(x)+${b}*log(x)`,
    method: 'Exponencial y logaritmo', why: 'La exponencial $e^{x}$ es su propia antiderivada y $\\frac{1}{x}$ es la derivada de $\\ln x$: es la excepción de la regla de la potencia.',
    pts: [0.7, 1.5, 2.4], view: fit(fn(`${a}*exp(x)+${b}*log(x)`), 0.3, 3), lesson: 'logs', hints: [
      '$\\int e^{x}dx=e^{x}$.',
      '$\\int\\frac{1}{x}dx=\\ln x$ (para $x>0$).',
      'El número multiplicando sale de la integral.',
    ],
    steps: [
      S('Separar los términos', 'Cada término tiene su propia antiderivada de tabla.', [
        [`\\int\\left(${fTex}\\right)dx=${a}\\int e^{x}dx+${b}\\int\\frac{1}{x}dx`, 'Los números salen de las integrales.'],
      ]),
      S('Antiderivadas de tabla', 'Se usan las dos reglas conocidas.', [
        [`\\int e^{x}\\,dx=e^{x}`, 'La exponencial natural no cambia al integrar ni al derivar.'],
        [`\\int\\frac{1}{x}\\,dx=\\ln x`, 'La regla de la potencia no sirve con $n=-1$: aquí aparece el logaritmo natural.'],
      ], { warn: 'No uses la regla de la potencia con $\\frac{1}{x}$: daría dividir entre cero.' }),
      S('Juntar y añadir la constante', 'Se reúnen las partes.', [[`F(x)=${FTex}+C`, 'Vale para $x>0$, donde el logaritmo existe.']]),
      closeSteps(fTex, FTex),
    ],
  })
}

/** a·sen x + b·cos x. */
function antiTrig(a: number, b: number): Draft {
  const fTex = `${a}\\sin x+${b}\\cos x`
  const FTex = `-${a}\\cos x+${b}\\sin x`
  return antiDraft({
    fTex, FTex, f: `${a}*sin(x)+${b}*cos(x)`, F: `-${a}*cos(x)+${b}*sin(x)`, trig: true,
    method: 'Seno y coseno', why: 'Cada una es la derivada de la otra salvo un signo: $\\int\\sin x\\,dx=-\\cos x$ y $\\int\\cos x\\,dx=\\sin x$.',
    pts: [0.4, 1.3, 2.2], view: [-7, 7, -8, 8], lesson: 'trig', hints: [
      'La derivada del coseno es **menos** seno: por eso la integral del seno lleva signo menos.',
      '$\\int\\cos x\\,dx=\\sin x$.',
      'Comprueba derivando: $-\\cos x$ deriva en $\\sin x$.',
    ],
    steps: [
      S('Antiderivadas de tabla', 'Cada término se integra con su regla.', [
        [`\\int ${a}\\sin x\\,dx=-${a}\\cos x`, 'La integral del seno es menos coseno.'],
        [`\\int ${b}\\cos x\\,dx=${b}\\sin x`, 'La integral del coseno es seno.'],
      ], { warn: 'El signo menos del seno es el error más frecuente.' }),
      S('Juntar y añadir la constante', 'Se reúnen las partes.', [[`F(x)=${FTex}+C`, 'Con seno y coseno la calculadora debe estar en radianes.']]),
      closeSteps(fTex, FTex),
    ],
  })
}

const nz = (g: { pick: <T>(l: T[]) => T }, list: number[]) => g.pick(list)

export const ANTIDERIVATIVES: DiffFamily = {
  T: () => antiPoly([[integer(3), 2], [integer(4), 1], [integer(-5), 0]]),
  G1: (g) => antiPoly([[integer(3 * nz(g, [-3, -2, 1, 2, 3])), 2], [integer(2 * nz(g, [-3, -1, 2, 4])), 1], [integer(nz(g, [-5, -3, 2, 4, 7])), 0]]),
  G2: (g) => antiPoly([[integer(nz(g, [1, 2, 3, 5])), 3], [integer(nz(g, [-4, -2, 3, 6])), 1], [integer(nz(g, [2, 5, 9])), 0]]),
  H1: (g) => antiRoot(g.int(1, 4), nz(g, [3, 6, 9]), nz(g, [-3, -2, 0, 1, 4])),
  H2: (g) => (g.int(0, 1) ? antiExpLog(g.int(2, 5), g.int(2, 6)) : antiTrig(g.int(2, 6), g.int(2, 5))),
}

// ================================================================== 302 · integral definida

const DEFINITE_REVIEW = {
  steps: [
    'Encontré una antiderivada **sin** la constante.',
    'Evalué en el límite superior y en el inferior.',
    'Resté **arriba menos abajo**: $F(b)-F(a)$.',
    'Usé paréntesis al evaluar números negativos.',
  ],
  risks: [
    '**Alto:** restar al revés: $F(a)-F(b)$ cambia el signo.',
    '**Alto:** olvidar que las partes bajo el eje restan: la integral es un área con signo.',
    '**Medio:** sumar la constante $C$: en la definida se cancela.',
    '**Bajo:** evaluar la antiderivada con el signo mal en límites negativos.',
  ],
}

function definiteDraft(q: {
  fTex: string; FTex: string; f: string; F: string; aTex: string; bTex: string; a: number; b: number; valueTex: string; value: number; valueExpr: string
  /** F en el límite superior, como expresión exacta. */
  FbExpr: string
  evalRows: [string, string][]; hints: string[]; trig?: boolean; tip?: string; lesson?: string
}): Draft {
  const view = fit(fn(q.f), Math.min(q.a, q.b) - 1, Math.max(q.a, q.b) + 1)
  return draft({
    review: DEFINITE_REVIEW,
    title: 'Integral definida',
    statement: `\\int_{${q.aTex}}^{${q.bTex}}\\left(${q.fTex}\\right)dx`,
    task: 'Calcula la **integral definida** con el Teorema Fundamental del Cálculo.',
    method: 'Teorema Fundamental del Cálculo',
    methodWhy: 'Si $F$ es una antiderivada de $f$, entonces $\\int_{a}^{b}f(x)\\,dx=F(b)-F(a)$: acumular entre $a$ y $b$ es restar los valores de $F$.',
    steps: [
      S('Hallar una antiderivada', 'Se integra sin la constante: en la resta se cancelaría.', [
        [`F(x)=${q.FTex}`, 'Basta cualquier antiderivada; la constante $C$ desaparece al restar.'],
      ]),
      S('Escribir la regla', 'El Teorema Fundamental convierte la integral en una resta.', [
        [`\\int_{${q.aTex}}^{${q.bTex}}f(x)\\,dx=\\Big[F(x)\\Big]_{${q.aTex}}^{${q.bTex}}=F\\left(${q.bTex}\\right)-F\\left(${q.aTex}\\right)`, 'Siempre el valor en el límite superior menos el del inferior.'],
      ], { warn: 'Arriba menos abajo: al revés cambia el signo del resultado.' }),
      S('Evaluar y restar', 'Se calcula $F$ en cada límite y se resta.', q.evalRows, q.tip ? { tip: q.tip } : {}),
    ],
    answer: q.valueTex,
    verification: [`\\frac{d}{dx}\\left(${q.FTex}\\right)=${q.fTex}`],
    hints: q.hints,
    diff: { kind: 'definite', f: q.f, F: q.F, a: q.a, b: q.b, value: q.value },
    usesTrig: q.trig,
    asks: [
      num('anti', 'Antiderivada en el límite superior', `Con $F(x)=${q.FTex}$, ¿cuánto vale $F\\left(${q.bTex}\\right)$?`, q.FbExpr, [
        `Reemplaza $x=${q.bTex}$ en $F(x)$.`, 'Usa paréntesis si hay números negativos.', 'Puedes dejarlo como fracción.',
      ], 'Es el primer valor que se resta.', { lesson: 'signos' }),
      num('value', 'Valor de la integral', `Calcula $\\int_{${q.aTex}}^{${q.bTex}}\\left(${q.fTex}\\right)dx$.`, q.valueExpr, [
        'Calcula $F(b)$ y $F(a)$ por separado.', 'Resta arriba menos abajo.', 'Si hay fracciones, llévalas a un denominador común.',
      ], 'Es $F(b)-F(a)$.', { final: true }),
    ],
    plot: plot([curve(q.f, 'f(x)')], view, 'La integral es el área con signo entre la curva y el eje $X$, de $a$ a $b$.'),
  })
}

function definitePoly(f: P, a: number, b: number, tip?: string): Draft {
  const F = primitive(f)
  const Fb = evalP(F, integer(b))
  const Fa = evalP(F, integer(a))
  const value = add(Fb, mul(Fa, fr(-1)))
  return definiteDraft({
    fTex: texP(f), FTex: texP(F), f: exprP(f), F: exprP(F), aTex: `${a}`, bTex: `${b}`, a, b, valueTex: ftex(value), value: val(value), valueExpr: fexpr(value), FbExpr: fexpr(Fb),
    hints: ['Integra cada término con la regla de la potencia.', 'Evalúa $F$ arriba y abajo.', 'Resta: arriba menos abajo.'],
    tip,
    evalRows: [
      [`F(${b})=${ftex(Fb)}`, `Se reemplaza $x=${b}$ en $F(x)$.`],
      [`F(${a})=${ftex(Fa)}`, `Se reemplaza $x=${a}$ en $F(x)$; cuida los signos al elevar un número negativo.`],
      [`\\int_{${a}}^{${b}}f(x)\\,dx=${ftex(Fb)}-${Fa.n < 0 ? `\\left(${ftex(Fa)}\\right)` : ftex(Fa)}=${ftex(value)}`, 'La resta de las dos alturas de $F$ es el resultado.'],
    ],
  })
}

/** ∫₀^{π/2} (a cos x + b sen x) dx = a + b */
function definiteTrig(a: number, b: number): Draft {
  return definiteDraft({
    fTex: `${a}\\cos x+${b}\\sin x`, FTex: `${a}\\sin x-${b}\\cos x`, f: `${a}*cos(x)+${b}*sin(x)`, F: `${a}*sin(x)-${b}*cos(x)`,
    aTex: '0', bTex: '\\frac{\\pi}{2}', a: 0, b: Math.PI / 2, valueTex: `${a + b}`, value: a + b, valueExpr: `${a + b}`, FbExpr: `${a}`, trig: true,
    hints: ['La antiderivada del coseno es seno y la del seno es menos coseno.', '$\\sin\\frac{\\pi}{2}=1$ y $\\cos\\frac{\\pi}{2}=0$.', '$\\sin 0=0$ y $\\cos 0=1$.'],
    tip: 'En los límites $0$ y $\\frac{\\pi}{2}$ el seno y el coseno valen $0$ o $1$.',
    evalRows: [
      [`F\\left(\\frac{\\pi}{2}\\right)=${a}\\cdot 1-${b}\\cdot 0=${a}`, 'En $\\frac{\\pi}{2}$: seno vale $1$ y coseno vale $0$.'],
      [`F(0)=${a}\\cdot 0-${b}\\cdot 1=-${b}`, 'En $0$: seno vale $0$ y coseno vale $1$.'],
      [`\\int_{0}^{\\frac{\\pi}{2}}f(x)\\,dx=${a}-\\left(-${b}\\right)=${a + b}`, 'Restar un número negativo es sumarlo.'],
    ],
  })
}

/** ∫₀¹ (a eˣ + b x) dx = a(e − 1) + b/2, con b par. */
function definiteExp(a: number, b: number): Draft {
  const half = b / 2
  return definiteDraft({
    fTex: `${a}e^{x}+${b}x`, FTex: `${a}e^{x}+${half}x^{2}`, f: `${a}*exp(x)+${b}*x`, F: `${a}*exp(x)+${half}*x^2`,
    aTex: '0', bTex: '1', a: 0, b: 1, valueTex: `${a}\\left(e-1\\right)+${half}`, value: a * (Math.E - 1) + half, valueExpr: `${a}*(exp(1)-1)+${half}`, FbExpr: `${a}*exp(1)+${half}`,
    hints: ['$\\int e^{x}dx=e^{x}$.', '$\\int x\\,dx=\\frac{x^{2}}{2}$.', '$e^{0}=1$.'],
    lesson: 'logs',
    evalRows: [
      [`F(1)=${a}e+${half}`, 'En $x=1$: $e^{1}=e$ y $1^{2}=1$.'],
      [`F(0)=${a}\\cdot 1+0=${a}`, 'En $x=0$: $e^{0}=1$ y $0^{2}=0$.'],
      [`\\int_{0}^{1}f(x)\\,dx=${a}e+${half}-${a}=${a}\\left(e-1\\right)+${half}`, 'Se agrupa lo que lleva $e$; queda un resultado exacto.'],
    ],
  })
}

export const DEFINITE: DiffFamily = {
  T: () => definitePoly([[integer(3), 2], [integer(1), 0]], 0, 2),
  G1: (g) => definitePoly([[integer(g.pick([3, 6, -3])), 2], [integer(g.pick([2, 4, -2])), 1], [integer(g.pick([1, 5, -1])), 0]], 0, g.int(1, 3)),
  G2: (g) => definitePoly([[integer(g.pick([1, 2, 3])), 3], [integer(g.pick([-2, 1, 4])), 1]], -g.int(1, 2), g.int(1, 3)),
  H1: (g) => {
    const m = g.pick([1, 2, 4])
    return definitePoly([[integer(1), 2], [integer(-m), 0]], g.pick([0, -1]), g.int(2, 3), 'Si la curva queda bajo el eje, esa parte **resta**: la integral es un área con signo.')
  },
  H2: (g) => (g.int(0, 1) ? definiteTrig(g.int(2, 6), g.int(1, 5)) : definiteExp(g.int(1, 4), g.pick([2, 4, 6]))),
}

// ================================================================== 303 · Teorema Fundamental (derivar una integral)

interface FtcSpec {
  /** h(t) escrita en x, g(x) y g'(x) como mathjs; h(g(x))·g'(x) ya simplificada. */
  c: number; hTex: string; h: string; gTex: string; g: string; dgTex: string; dg: string; hgTex: string; ansTex: string; ans: string
  lower?: boolean; x0: number; trig?: boolean; why?: string
}

function ftcDraft(q: FtcSpec): Draft {
  const body = /[+-]/.test(q.hTex) ? `\\left(${q.hTex}\\right)` : q.hTex
  const integral = q.lower ? `\\int_{${q.gTex}}^{${q.c}}${body}\\,dt` : `\\int_{${q.c}}^{${q.gTex}}${body}\\,dt`
  const value = fn(q.ans)(q.x0)
  // Exacto con su decimal en el mismo renglón (2e\approx 5.44); si no tiene forma exacta sencilla, con ≈.
  const valueExact = exactOf(value)
  const valueText = valueExact ? `=${withApprox(valueExact.tex, value)}` : `\\approx ${fmtRead(value)}`
  const chain = q.gTex !== 'x'
  return draft({
    title: 'Teorema Fundamental del Cálculo',
    statement: `F(x)=${integral}`,
    task: `Halla $F'(x)$ **sin calcular la integral** y evalúala en $x=${q.x0}$.`,
    method: 'Teorema Fundamental (segunda forma)',
    methodWhy: q.why ?? 'Derivar una integral con límite variable deshace la integral: queda el integrando evaluado en el límite, por la derivada del límite.',
    steps: [
      S('Reconocer la forma', 'El límite de arriba (o de abajo) es la variable: así que la integral es una función de $x$.', [
        [`F(x)=${integral}`, `El integrando depende de $t$; la variable $x$ solo aparece en un límite${q.lower ? ' (el inferior)' : ''}.`],
      ]),
      S('Aplicar el Teorema Fundamental', 'Derivar y integrar son procesos opuestos.', [
        [q.lower ? `\\frac{d}{dx}\\int_{g(x)}^{${q.c}}h(t)\\,dt=-h\\big(g(x)\\big)\\cdot g'(x)` : `\\frac{d}{dx}\\int_{${q.c}}^{g(x)}h(t)\\,dt=h\\big(g(x)\\big)\\cdot g'(x)`, q.lower ? 'Si la variable está abajo, se invierten los límites y aparece un signo menos.' : 'El integrando se evalúa en el límite variable y se multiplica por su derivada.'],
      ], { warn: 'No hace falta integrar: el resultado sale directamente del integrando.' }),
      ...(chain
        ? [S('Evaluar el integrando en el límite', 'Se reemplaza $t$ por el límite variable $g(x)$.', [
            [`h\\left(${q.gTex}\\right)=${q.hgTex}`, `Cada $t$ del integrando se cambia por $${q.gTex}$.`],
            [`g'(x)=${q.dgTex}`, 'Es la derivada del límite: es el factor de la regla de la cadena.'],
          ])]
        : []),
      S('Resultado', 'Se juntan las dos partes.', [
        [`F'(x)=${q.ansTex}`, 'Esa es la derivada pedida.'],
        [`F'(${q.x0})${valueText}`, `Se reemplaza $x=${q.x0}$ en $F'(x)$.`],
      ]),
    ],
    answer: `F'(x)=${q.ansTex}`,
    verification: [`F'(${q.x0})${valueText}`],
    hints: ['No integres: usa el Teorema Fundamental.', 'Reemplaza $t$ por el límite variable en el integrando.', 'Si el límite no es solo $x$, multiplica por su derivada.'],
    diff: { kind: 'ftc', h: q.h, g: q.g, dg: q.dg, c: q.c, x0: q.x0, value, lower: q.lower },
    usesTrig: q.trig,
    asks: [
      expr('d', "Derivada $F'(x)$", `Escribe $F'(x)$.`, q.ans, [0.4, 0.9, 1.6], [
        'Evalúa el integrando en el límite variable.', 'Multiplica por la derivada del límite.', q.lower ? 'Recuerda el signo menos.' : 'Si el límite es $x$, no hay factor extra.',
      ], 'El Teorema Fundamental da la derivada sin integrar.', { final: true }),
      num('v', "Valor de $F'(x_0)$", `¿Cuánto vale $F'(${q.x0})$?`, `${Number(value.toPrecision(10))}`, ['Reemplaza $x$ en tu derivada.', 'Usa paréntesis con números negativos.', 'Puedes dejarlo como expresión.'], 'Es la derivada evaluada en el punto.', { lesson: 'signos' }),
    ],
    plot: plot([curve(q.h, 'h(t)')], fit(fn(q.h), -2, 2), 'La integral acumula el área bajo la curva; su derivada es la altura de la curva en el límite.'),
  })
}

export const FTC: DiffFamily = {
  T: () => ftcDraft({ c: 1, hTex: 't^{2}+3', h: 'x^2+3', gTex: 'x', g: 'x', dgTex: '1', dg: '1', hgTex: 'x^{2}+3', ansTex: 'x^{2}+3', ans: 'x^2+3', x0: 2 }),
  G1: (g) => {
    const a = g.int(2, 5)
    const b = g.pick([-3, -1, 2, 4])
    return ftcDraft({ c: g.pick([0, 1, 2]), hTex: `${a}t^{2}${sgn(b)}`, h: `${a}*x^2+(${b})`, gTex: 'x', g: 'x', dgTex: '1', dg: '1', hgTex: `${a}x^{2}${sgn(b)}`, ansTex: `${a}x^{2}${sgn(b)}`, ans: `${a}*x^2+(${b})`, x0: g.pick([1, 2, 3]) })
  },
  G2: (g) => {
    const k = g.int(1, 5)
    return g.int(0, 1)
      ? ftcDraft({ c: 0, hTex: `t+${k}`, h: `x+${k}`, gTex: 'x^{2}', g: 'x^2', dgTex: '2x', dg: '2*x', hgTex: `x^{2}+${k}`, ansTex: `\\left(x^{2}+${k}\\right)\\cdot 2x`, ans: `(x^2+${k})*2*x`, x0: g.pick([1, 2]) })
      : ftcDraft({ c: g.int(1, 3), hTex: `t^{2}+${k}`, h: `x^2+${k}`, gTex: 'x', g: 'x', dgTex: '1', dg: '1', hgTex: `x^{2}+${k}`, ansTex: `-\\left(x^{2}+${k}\\right)`, ans: `-(x^2+${k})`, lower: true, x0: g.pick([1, 2]) })
  },
  H1: (g) =>
    g.int(0, 1)
      ? ftcDraft({ c: 0, hTex: 't^{3}', h: 'x^3', gTex: '2x+1', g: '2*x+1', dgTex: '2', dg: '2', hgTex: '\\left(2x+1\\right)^{3}', ansTex: '2\\left(2x+1\\right)^{3}', ans: '2*(2*x+1)^3', x0: g.pick([0, 1]) })
      : ftcDraft({ c: 1, hTex: 't^{2}+1', h: 'x^2+1', gTex: 'x^{3}', g: 'x^3', dgTex: '3x^{2}', dg: '3*x^2', hgTex: 'x^{6}+1', ansTex: '\\left(x^{6}+1\\right)\\cdot 3x^{2}', ans: '(x^6+1)*3*x^2', x0: g.pick([1, 2]) }),
  H2: (g) =>
    g.int(0, 1)
      ? ftcDraft({ c: 0, hTex: 'e^{t}', h: 'exp(x)', gTex: 'x^{2}', g: 'x^2', dgTex: '2x', dg: '2*x', hgTex: 'e^{x^{2}}', ansTex: '2x\\,e^{x^{2}}', ans: '2*x*exp(x^2)', x0: g.pick([0, 1]) })
      : ftcDraft({ c: 0, hTex: '\\sin t', h: 'sin(x)', gTex: '2x', g: '2*x', dgTex: '2', dg: '2', hgTex: '\\sin\\left(2x\\right)', ansTex: '2\\sin\\left(2x\\right)', ans: '2*sin(2*x)', x0: g.pick([0, 1]), trig: true }),
}
