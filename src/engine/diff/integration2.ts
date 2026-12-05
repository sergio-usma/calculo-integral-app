/* Cálculo II guiado por datos (segunda parte): Riemann, potencias de seno y coseno, impropias, arco y trabajo. */
import type { Draft } from '../integrals'
import type { Ask } from '../types'
import { add, fmtRead, fr, mul, val } from '../util'
import type { Frac } from '../util'
import { fn } from '../util'
import { S, draft, fit, ftex } from './common'
import type { DiffFamily } from './common'
import { antiDraft, curve, evalP, expr, exprP, fexpr, integer, num, plot, primitive, texP } from './integration'
import type { P } from './integration'

// ================================================================== 304 · sumas de Riemann

type Rule = 'right' | 'left' | 'mid'

const RULE_NAME: Record<Rule, string> = { right: 'por la derecha', left: 'por la izquierda', mid: 'con el punto medio' }
const RULE_WHY: Record<Rule, string> = {
  right: 'Se mide la altura en el extremo **derecho** de cada tramo.',
  left: 'Se mide la altura en el extremo **izquierdo** de cada tramo.',
  mid: 'Se mide la altura en el punto **medio** de cada tramo.',
}
const RULE_TEX: Record<Rule, string> = {
  right: 'x_{i}=a+i\\,\\Delta x',
  left: 'x_{i}=a+(i-1)\\,\\Delta x',
  mid: 'x_{i}=a+\\left(i-\\frac{1}{2}\\right)\\Delta x',
}

/** Los puntos donde se mide la altura. */
export function riemannPoints(a: number, b: number, n: number, rule: Rule): number[] {
  const dx = (b - a) / n
  return Array.from({ length: n }, (_, i) => a + dx * (rule === 'right' ? i + 1 : rule === 'left' ? i : i + 0.5))
}

function riemann(q: { f: P; a: number; b: number; n: number; rule: Rule }): Draft {
  const { f, a, b, n, rule } = q
  const dx = fr(b - a, n)
  const xs: Frac[] = Array.from({ length: n }, (_, i) => add(integer(a), mul(dx, rule === 'right' ? fr(i + 1) : rule === 'left' ? fr(i) : fr(2 * i + 1, 2))))
  const hs = xs.map((x) => evalP(f, x))
  const total = hs.reduce((s, h) => add(s, h), fr(0))
  const sum = mul(dx, total)
  const F = primitive(f)
  const exact = add(evalP(F, integer(b)), mul(evalP(F, integer(a)), fr(-1)))
  const gap = add(sum, mul(exact, fr(-1)))
  const fTex = texP(f)
  const list = (v: Frac[]) => v.map(ftex).join(',\\ ')
  return draft({
    title: 'Sumas de Riemann',
    statement: `f(x)=${fTex},\\quad [${a},${b}],\\quad n=${n}`,
    task: `Aproxima el área bajo $f$ entre $x=${a}$ y $x=${b}$ con una **suma de Riemann ${RULE_NAME[rule]}** de $n=${n}$ rectángulos y compárala con la integral.`,
    method: `Suma de Riemann ${RULE_NAME[rule]}`,
    methodWhy: 'El área bajo una curva se aproxima con rectángulos de igual ancho: su suma mejora al usar más rectángulos y, en el límite, es la integral definida.',
    review: {
      steps: ['Calculé $\\Delta x$ dividiendo la longitud del intervalo entre $n$.', 'Medí **todas** las alturas en el mismo tipo de punto.', 'Multipliqué la suma de alturas por $\\Delta x$ una sola vez.'],
      risks: ['**Alto:** mezclar extremos izquierdos y derechos.', '**Alto:** olvidar multiplicar por $\\Delta x$.', '**Medio:** usar $n+1$ puntos en lugar de $n$.'],
    },
    steps: [
      S('Ancho de cada rectángulo', 'Se reparte el intervalo en $n$ partes iguales.', [
        [`\\Delta x=\\frac{b-a}{n}=\\frac{${b}-${a}}{${n}}=${ftex(dx)}`, `Los $${n}$ rectángulos miden lo mismo de ancho: $${ftex(dx)}$.`],
      ]),
      S('Dónde se mide la altura', RULE_WHY[rule], [
        [RULE_TEX[rule], 'Esta fórmula dice en qué valor de $x$ se mide la altura del rectángulo número $i$.'],
        [`x_{1},\\dots,x_{${n}}=${list(xs)}`, 'Son los valores de $x$ para $i=1,\\dots,n$.'],
      ]),
      S('Alturas de los rectángulos', 'La altura de cada rectángulo es $f$ evaluada en su punto.', [
        [`f(x_{i})=${list(hs)}`, `Se reemplaza cada $x_{i}$ en $f(x)=${fTex}$.`],
      ]),
      S('Sumar las áreas', 'Cada rectángulo tiene área base por altura: $\\Delta x\\cdot f(x_{i})$.', [
        [`S_{${n}}=\\Delta x\\left[f(x_{1})+\\dots+f(x_{${n}})\\right]`, 'Como la base es común, se saca de la suma como factor.'],
        [`S_{${n}}=${ftex(dx)}\\left(${hs.map(ftex).join('+')}\\right)=${ftex(sum)}`, 'Se suman las alturas y se multiplica por el ancho.'],
      ], { warn: 'La base $\\Delta x$ se multiplica **una vez**, después de sumar las alturas.' }),
      S('Comparar con el área exacta', 'La integral definida es el valor al que se acercan las sumas cuando $n$ crece.', [
        [`\\int_{${a}}^{${b}}\\left(${fTex}\\right)dx=${ftex(exact)}`, 'Se calcula con una antiderivada, como en la lección de la integral definida.'],
        [`S_{${n}}-\\int_{${a}}^{${b}}f(x)\\,dx=${ftex(gap)}`, gap.n > 0 ? 'La suma se pasa un poco: sobra área.' : gap.n < 0 ? 'La suma se queda corta: falta área.' : 'Esta vez la suma coincide con el área.'],
      ]),
    ],
    answer: `S_{${n}}=${ftex(sum)},\\quad \\int_{${a}}^{${b}}f(x)\\,dx=${ftex(exact)}`,
    verification: [`\\Delta x\\sum_{i=1}^{${n}}f(x_{i})=${ftex(sum)}`],
    hints: ['Calcula primero $\\Delta x=\\frac{b-a}{n}$.', 'Escribe los puntos y evalúa $f$ en cada uno.', 'Suma las alturas y multiplica por $\\Delta x$.'],
    diff: { kind: 'riemann', f: exprP(f), a, b, n, rule, sum: val(sum), exact: val(exact) },
    asks: [
      num('dx', 'Ancho del rectángulo', 'Calcula $\\Delta x=\\frac{b-a}{n}$.', fexpr(dx), ['Resta los límites.', 'Divide entre el número de rectángulos.', 'Puedes dejarlo como fracción.'], 'Es la base de cada rectángulo.'),
      num('S', 'Suma de Riemann', `Calcula la suma $S_{${n}}$ ${RULE_NAME[rule]}.`, fexpr(sum), ['Evalúa $f$ en cada punto.', 'Suma las alturas.', 'Multiplica por $\\Delta x$.'], 'Es la suma de las áreas de los rectángulos.', { final: true }),
      num('I', 'Área exacta', `¿Cuánto vale la integral $\\int_{${a}}^{${b}}\\left(${fTex}\\right)dx$?`, fexpr(exact), ['Halla una antiderivada.', 'Evalúa arriba menos abajo.', 'Comparar con la suma muestra qué tan buena es la aproximación.'], 'Es el valor al que se acercan las sumas.'),
    ],
    plot: plot([curve(exprP(f), 'f(x)')], fit(fn(exprP(f)), a - 0.5, b + 0.5), 'Los rectángulos aproximan el área; con más rectángulos la aproximación mejora.'),
  })
}

const poly = (...t: [number, number][]): P => t.map(([c, n]) => [integer(c), n])

export const RIEMANN: DiffFamily = {
  T: () => riemann({ f: poly([1, 2]), a: 0, b: 2, n: 4, rule: 'right' }),
  G1: (g) => riemann({ f: poly([1, 2], [g.pick([0, 1, 2]), 0]), a: 0, b: g.pick([2, 3, 4]), n: 4, rule: 'right' }),
  G2: (g) => riemann({ f: poly([1, 2], [g.pick([0, 1, 3]), 0]), a: 1, b: 3, n: 4, rule: 'left' }),
  H1: (g) => riemann({ f: poly([1, 2], [g.pick([1, 2]), 0]), a: 0, b: 4, n: 4, rule: 'mid' }),
  H2: (g) => riemann({ f: poly([1, 3], [g.pick([0, 1]), 0]), a: 0, b: g.pick([2, 3]), n: g.pick([4, 6]), rule: g.pick<Rule>(['right', 'left']) }),
}

// ================================================================== 305 · potencias de seno y coseno

const TRIG_REVIEW = {
  steps: ['Identifiqué si la potencia es **impar** (se separa un factor) o **par** (ángulo mitad).', 'Usé la identidad pitagórica o la del ángulo doble que corresponde.', 'Derivé mi resultado y volvió el integrando.'],
  risks: ['**Alto:** el signo de $du=-\\sin x\\,dx$ cuando $u=\\cos x$.', '**Alto:** intentar sustituir con una potencia par sin usar el ángulo mitad.', '**Medio:** olvidar el factor $\\frac{1}{4}$ o $\\frac{1}{2}$ al integrar $\\cos 2x$.'],
}

const trig = (q: {
  fTex: string; FTex: string; f: string; F: string; method: string; why: string; steps: ReturnType<typeof S>[]; hints: string[]; pts?: number[]
}) =>
  antiDraft({
    ...q, title: 'Potencias de seno y coseno', review: TRIG_REVIEW, trig: true, lesson: 'trig', pts: q.pts ?? [0.4, 1.1, 2.3], view: [-7, 7, -3, 3],
  })

/** Derivada de la respuesta, para cerrar. */
const checkRow = (line: string, note = 'Al derivar y simplificar vuelve el integrando: la respuesta es correcta.'): [string, string] => [line, note]

function sinOdd(n: 3 | 5): Draft {
  const FTex = n === 3 ? '-\\cos x+\\frac{\\cos^{3}x}{3}' : '-\\cos x+\\frac{2\\cos^{3}x}{3}-\\frac{\\cos^{5}x}{5}'
  const F = n === 3 ? '-cos(x)+cos(x)^3/3' : '-cos(x)+2*cos(x)^3/3-cos(x)^5/5'
  const pu = n === 3 ? '1-u^{2}' : '1-2u^{2}+u^{4}'
  const inner = n === 3 ? '\\left(1-\\cos^{2}x\\right)' : '\\left(1-\\cos^{2}x\\right)^{2}'
  const integrated = n === 3 ? 'u-\\frac{u^{3}}{3}' : 'u-\\frac{2u^{3}}{3}+\\frac{u^{5}}{5}'
  return trig({
    fTex: `\\sin^{${n}}x`, FTex, f: `sin(x)^${n}`, F, pts: [0.4, 1.1, 2.3],
    method: 'Potencia impar de seno', why: 'Con una potencia impar se aparta un factor $\\sin x$: ese factor será $du$ si $u=\\cos x$, y lo demás se escribe con coseno.',
    hints: ['Aparta un $\\sin x$ y escribe el resto con $\\sin^{2}x=1-\\cos^{2}x$.', 'Usa $u=\\cos x$; recuerda $du=-\\sin x\\,dx$.', 'Integra el polinomio en $u$ y vuelve a $x$.'],
    steps: [
      S('Separar un seno', 'En una potencia impar de seno se aparta un seno y el resto se escribe con la identidad pitagórica.', [
        [`\\sin^{${n}}x=\\sin^{${n - 1}}x\\cdot\\sin x`, 'El factor apartado será el $du$.'],
        [`\\sin^{${n}}x=${inner}\\sin x`, `Con $\\sin^{2}x=1-\\cos^{2}x$ el exponente par se vuelve ${n === 3 ? 'un paréntesis' : 'un paréntesis al cuadrado'}.`],
      ]),
      S('Sustituir', 'Con $u=\\cos x$ todo queda en $u$ y el seno apartado hace de $du$.', [
        [`u=\\cos x,\\quad du=-\\sin x\\,dx`, 'La derivada del coseno es menos seno.'],
        [`\\int\\sin^{${n}}x\\,dx=-\\int\\left(${pu}\\right)du`, 'El signo menos viene de $du=-\\sin x\\,dx$.'],
      ], { warn: 'No olvides el signo menos de $du$.' }),
      S('Integrar en $u$', 'Es una integral de polinomio.', [
        [`-\\left(${integrated}\\right)+C`, 'Se integra término a término y se conserva el signo menos de afuera.'],
      ]),
      S('Volver a $x$', 'Se reemplaza $u$ por $\\cos x$.', [[`F(x)=${FTex}`, 'Es la antiderivada pedida.']]),
      S('Comprobar derivando', 'Derivar debe devolver el integrando.', [checkRow(`F'(x)=\\sin^{${n}}x`)]),
    ],
  })
}

function cosOdd(n: 3 | 5): Draft {
  const FTex = n === 3 ? '\\sin x-\\frac{\\sin^{3}x}{3}' : '\\sin x-\\frac{2\\sin^{3}x}{3}+\\frac{\\sin^{5}x}{5}'
  const F = n === 3 ? 'sin(x)-sin(x)^3/3' : 'sin(x)-2*sin(x)^3/3+sin(x)^5/5'
  const pu = n === 3 ? '1-u^{2}' : '1-2u^{2}+u^{4}'
  const inner = n === 3 ? '\\left(1-\\sin^{2}x\\right)' : '\\left(1-\\sin^{2}x\\right)^{2}'
  const integrated = n === 3 ? 'u-\\frac{u^{3}}{3}' : 'u-\\frac{2u^{3}}{3}+\\frac{u^{5}}{5}'
  return trig({
    fTex: `\\cos^{${n}}x`, FTex, f: `cos(x)^${n}`, F, pts: [0.4, 1.1, 2.3],
    method: 'Potencia impar de coseno', why: 'Con una potencia impar se aparta un factor $\\cos x$: ese factor será $du$ si $u=\\sin x$, y lo demás se escribe con seno.',
    hints: ['Aparta un $\\cos x$ y escribe el resto con $\\cos^{2}x=1-\\sin^{2}x$.', 'Usa $u=\\sin x$; aquí $du=\\cos x\\,dx$, sin signo menos.', 'Integra el polinomio en $u$ y vuelve a $x$.'],
    steps: [
      S('Separar un coseno', 'En una potencia impar de coseno se aparta un coseno y el resto se escribe con la identidad pitagórica.', [
        [`\\cos^{${n}}x=\\cos^{${n - 1}}x\\cdot\\cos x`, 'El factor apartado será el $du$.'],
        [`\\cos^{${n}}x=${inner}\\cos x`, `Con $\\cos^{2}x=1-\\sin^{2}x$ el exponente par se vuelve ${n === 3 ? 'un paréntesis' : 'un paréntesis al cuadrado'}.`],
      ]),
      S('Sustituir', 'Con $u=\\sin x$ todo queda en $u$.', [
        [`u=\\sin x,\\quad du=\\cos x\\,dx`, 'La derivada del seno es el coseno.'],
        [`\\int\\cos^{${n}}x\\,dx=\\int\\left(${pu}\\right)du`, 'Esta vez no aparece ningún signo menos.'],
      ]),
      S('Integrar en $u$', 'Es una integral de polinomio.', [[`${integrated}+C`, 'Se integra término a término.']]),
      S('Volver a $x$', 'Se reemplaza $u$ por $\\sin x$.', [[`F(x)=${FTex}`, 'Es la antiderivada pedida.']]),
      S('Comprobar derivando', 'Derivar debe devolver el integrando.', [checkRow(`F'(x)=\\cos^{${n}}x`)]),
    ],
  })
}

/** ∫ senᵃx cos x dx = sen^{a+1}x/(a+1) (o con coseno, con signo menos). */
function direct(kind: 'sin' | 'cos', a: number): Draft {
  const s = kind === 'sin'
  const u = s ? '\\sin x' : '\\cos x'
  const other = s ? '\\cos x' : '\\sin x'
  const FT = `${s ? '' : '-'}\\frac{\\${kind}^{${a + 1}}x}{${a + 1}}`
  const F = `${s ? '' : '-'}${kind}(x)^${a + 1}/${a + 1}`
  return trig({
    fTex: `\\${kind}^{${a}}x\\,${other}`, FTex: FT, f: `${kind}(x)^${a}*${s ? 'cos' : 'sin'}(x)`, F,
    method: 'Sustitución directa', why: `La derivada de ${s ? 'seno es coseno' : 'coseno es menos seno'}: el factor $${other}$ ya es el $du$ de $u=${u}$.`,
    hints: [`Haz $u=${u}$.`, `${s ? '$du=\\cos x\\,dx$.' : '$du=-\\sin x\\,dx$: aparece un signo menos.'}`, 'Integra $u^{n}$ con la regla de la potencia y vuelve a $x$.'],
    steps: [
      S('Elegir la sustitución', 'Se busca la parte cuya derivada aparece multiplicando.', [
        [`u=${u},\\quad du=${s ? '' : '-'}\\${s ? 'cos' : 'sin'} x\\,dx`, `El factor $${other}\\,dx$ es justamente ${s ? '$du$' : 'menos $du$'}.`],
      ]),
      S('Cambiar de variable', 'Todo se escribe en $u$.', [
        [`\\int\\${kind}^{${a}}x\\,${other}\\,dx=${s ? '' : '-'}\\int u^{${a}}\\,du`, s ? 'La integral queda como una potencia sencilla.' : 'El signo menos viene de $du=-\\sin x\\,dx$.'],
      ]),
      S('Integrar y volver a $x$', 'Regla de la potencia y deshacer la sustitución.', [
        [`${s ? '' : '-'}\\frac{u^{${a + 1}}}{${a + 1}}+C`, `El exponente sube de $${a}$ a $${a + 1}$ y se divide entre $${a + 1}$.`],
        [`F(x)=${FT}`, `Se reemplaza $u=${u}$.`],
      ]),
      S('Comprobar derivando', 'Derivar debe devolver el integrando.', [checkRow(`F'(x)=\\${kind}^{${a}}x\\,${other}`)]),
    ],
  })
}

/** ∫ sen²(kx) dx o ∫ cos²(kx) dx con el ángulo mitad. */
function half(kind: 'sin' | 'cos', k: number): Draft {
  const s = kind === 'sin'
  const arg = k === 1 ? 'x' : `${k}x`
  const dbl = `${2 * k}x`
  const FTex = `\\frac{x}{2}${s ? '-' : '+'}\\frac{\\sin ${dbl}}{${4 * k}}`
  return trig({
    fTex: `\\${kind}^{2}\\left(${arg}\\right)`, FTex, f: `${kind}(${k}*x)^2`, F: `x/2${s ? '-' : '+'}sin(${2 * k}*x)/${4 * k}`,
    method: 'Potencia par: ángulo mitad', why: 'Con una potencia par no hay un factor suelto para $du$. Se baja el grado con la identidad del ángulo doble y queda un coseno sencillo.',
    hints: [`Usa $\\${kind}^{2}\\theta=\\frac{1${s ? '-' : '+'}\\cos 2\\theta}{2}$.`, 'Integra $1$ y el coseno por separado.', `La integral de $\\cos ${dbl}$ lleva un factor $\\frac{1}{${2 * k}}$.`],
    steps: [
      S('Bajar el grado', 'La identidad del ángulo doble convierte el cuadrado en un coseno de ángulo doble.', [
        [`\\${kind}^{2}\\theta=\\frac{1${s ? '-' : '+'}\\cos 2\\theta}{2}`, `Es la identidad que sirve para ${s ? 'el seno' : 'el coseno'} al cuadrado.`],
        [`\\${kind}^{2}\\left(${arg}\\right)=\\frac{1${s ? '-' : '+'}\\cos ${dbl}}{2}`, `Aquí $\\theta=${arg}$, así que el ángulo doble es $${dbl}$.`],
      ]),
      S('Integrar', 'Se integra cada parte por separado.', [
        [`\\int\\frac{1${s ? '-' : '+'}\\cos ${dbl}}{2}\\,dx=\\frac{x}{2}${s ? '-' : '+'}\\frac{1}{2}\\int\\cos ${dbl}\\,dx`, 'El factor $\\frac{1}{2}$ sale de la integral.'],
        [`\\int\\cos ${dbl}\\,dx=\\frac{\\sin ${dbl}}{${2 * k}}`, `Con $${dbl}$ adentro, la antiderivada lleva el factor $\\frac{1}{${2 * k}}$.`],
      ], { warn: 'Al integrar $\\cos(ax)$ hay que dividir entre $a$.' }),
      S('Juntar', 'Se reúnen los términos.', [[`F(x)=${FTex}`, `Queda $\\frac{x}{2}$ más o menos un seno dividido entre $${4 * k}$.`]]),
      S('Comprobar derivando', 'Derivar debe devolver el integrando.', [checkRow(`F'(x)=\\frac{1}{2}${s ? '-' : '+'}\\frac{\\cos ${dbl}}{2}=\\${kind}^{2}\\left(${arg}\\right)`)]),
    ],
  })
}

export const TRIG_POWERS: DiffFamily = {
  T: () => sinOdd(3),
  G1: (g) => direct(g.pick<'sin' | 'cos'>(['sin', 'cos']), g.int(2, 4)),
  G2: (g) => (g.int(0, 1) ? cosOdd(g.pick<3 | 5>([3, 5])) : sinOdd(5)),
  H1: (g) => half(g.pick<'sin' | 'cos'>(['sin', 'cos']), 1),
  H2: (g) => half(g.pick<'sin' | 'cos'>(['sin', 'cos']), g.pick([2, 3])),
}

// ================================================================== 306 · integrales impropias

interface ImproperSpec {
  fTex: string; f: string; F: string; a: number; aTex?: string; value: Frac | null
  title: string; why: string; integrate: [string, string][]; limit: [string, string][]; hints: string[]; extra?: ReturnType<typeof S>[]; view: [number, number, number, number]
  divergeWhy?: string
}

const CHOICES = ['Converge', 'Diverge']

function improper(q: ImproperSpec): Draft {
  const conv = q.value !== null
  const verdict = conv ? `\\int_{${q.a}}^{\\infty}f(x)\\,dx=${ftex(q.value!)}` : `\\int_{${q.a}}^{\\infty}f(x)\\,dx\\ \\text{diverge}`
  const asks: Ask[] = [
    {
      id: 'conv', label: '¿Converge?', prompt: `¿La integral impropia $\\int_{${q.a}}^{\\infty}${q.fTex}\\,dx$ converge o diverge?`, type: 'choice', answer: CHOICES[conv ? 0 : 1], choices: CHOICES, correct: conv ? 0 : 1,
      hints: ['Escríbela como un límite con una variable $b$.', 'Integra de $a$ a $b$ y mira qué pasa cuando $b$ crece.', 'Converge si el límite es un número finito.'],
      explain: conv ? 'El límite es un número finito: el área acumulada se estabiliza.' : 'El límite crece sin parar: el área acumulada no se estabiliza.', final: !conv, lesson: 'fracciones',
    },
    ...(conv
      ? [num('val', 'Valor de la integral', `Calcula $\\int_{${q.a}}^{\\infty}${q.fTex}\\,dx$.`, fexpr(q.value!), ['Calcula $\\int_{a}^{b}$ y luego el límite.', 'Los términos con $b$ en el denominador tienden a $0$.', 'Puedes dejarlo como fracción.'], 'Es el límite de las áreas acumuladas.', { final: true })]
      : []),
  ]
  return draft({
    title: 'Integrales impropias',
    statement: `\\int_{${q.a}}^{\\infty}${q.fTex}\\,dx`,
    task: 'Decide si la integral **converge o diverge** y, si converge, calcula su valor.',
    method: q.title,
    methodWhy: q.why,
    steps: [
      S('Escribir como límite', 'El infinito no se puede reemplazar: se integra hasta una cota $b$ y se hace crecer $b$.', [
        [`\\int_{${q.a}}^{\\infty}f(x)\\,dx=\\lim_{b\\to\\infty}\\int_{${q.a}}^{b}f(x)\\,dx`, 'Esa es la definición de una integral impropia de primera especie.'],
      ]),
      ...(q.extra ?? []),
      S('Integrar hasta $b$', 'Se aplica el Teorema Fundamental con límite superior $b$.', q.integrate),
      S('Tomar el límite', conv ? 'Se mira a qué número se acerca la expresión cuando $b$ crece.' : 'Se mira qué hace la expresión cuando $b$ crece.', q.limit, conv ? {} : { warn: 'Si el límite no es un número finito, la integral **diverge**: no tiene valor.' }),
    ],
    answer: verdict,
    verification: conv ? [`\\int_{${q.a}}^{b}f(x)\\,dx\\xrightarrow[b\\to\\infty]{}${ftex(q.value!)}`] : ['\\lim_{b\\to\\infty}\\int_{' + q.a + '}^{b}f(x)\\,dx=\\infty'],
    hints: q.hints,
    diff: { kind: 'improper', f: q.f, F: q.F, a: q.a, value: conv ? val(q.value!) : null },
    asks,
    plot: plot([curve(q.f, 'f(x)')], q.view, conv ? 'El área hasta el infinito es finita.' : 'El área hasta el infinito no se estabiliza.'),
  })
}

/** ∫ₐ^∞ k/xᵖ dx con p entero mayor que 1. */
function powerTail(k: number, p: number, a: number): Draft {
  const q = p - 1
  const D = q * a ** q
  const value = fr(k, D)
  const bt = q === 1 ? `\\frac{${k}}{b}` : `\\frac{${k}}{${q}b^{${q}}}`
  const FTex = q === 1 ? `-\\frac{${k}}{x}` : `-\\frac{${k}}{${q}x^{${q}}}`
  return improper({
    fTex: `\\frac{${k}}{x^{${p}}}`, f: `${k}/x^${p}`, F: q === 1 ? `-${k}/x` : `-${k}/(${q}*x^${q})`, a, value,
    title: 'Convergencia de una potencia', why: 'Una potencia $\\frac{1}{x^{p}}$ con $p>1$ decrece lo bastante rápido para que el área hasta el infinito sea finita.',
    view: [0, 8, -0.5, k * 1.6],
    hints: ['Escríbela como $\\lim_{b\\to\\infty}$.', `La antiderivada de $${k}x^{-${p}}$ es $${FTex}$.`, 'El término con $b$ abajo tiende a $0$.'],
    integrate: [
      [`\\int_{${a}}^{b}${k}x^{-${p}}\\,dx=\\left[${FTex}\\right]_{${a}}^{b}`, `Regla de la potencia con exponente $-${p}$: sube a $-${q}$ y se divide entre $-${q}$.`],
      [`=-${bt}+\\frac{${k}}{${D}}`, `Se evalúa arriba ($b$) menos abajo ($${a}$): el segundo término es una constante.`],
    ],
    limit: [
      [`\\lim_{b\\to\\infty}\\left(\\frac{${k}}{${D}}-${bt}\\right)`, 'Solo el término con $b$ cambia al crecer $b$.'],
      [`=\\frac{${k}}{${D}}-0=${ftex(value)}`, 'Un número dividido entre una potencia de $b$ que crece se acerca a $0$.'],
    ],
  })
}

/** ∫₀^∞ k e^{−cx} dx = k/c */
function expTail(k: number, c: number): Draft {
  const value = fr(k, c)
  const coef = ftex(value)
  return improper({
    fTex: `${k}e^{-${c === 1 ? '' : c}x}`, f: `${k}*exp(-${c}*x)`, F: `-(${k}/${c})*exp(-${c}*x)`, a: 0, value,
    title: 'Cola exponencial', why: 'Una exponencial decreciente se apaga tan rápido que el área hasta el infinito es finita.',
    view: [0, 6, -0.3, k * 1.3],
    hints: ['$\\int e^{-cx}dx=-\\frac{1}{c}e^{-cx}$.', 'Evalúa en $b$ y en $0$.', '$e^{-cb}\\to 0$ cuando $b$ crece.'],
    integrate: [
      [`\\int_{0}^{b}${k}e^{-${c === 1 ? '' : c}x}\\,dx=\\left[-${coef === '1' ? '' : coef}e^{-${c === 1 ? '' : c}x}\\right]_{0}^{b}`, 'La antiderivada de una exponencial con exponente $-cx$ lleva el factor $-\\frac{1}{c}$.'],
      [`=-${coef === '1' ? '' : coef}e^{-${c === 1 ? '' : c}b}+${coef}`, 'En $0$ la exponencial vale $1$, así que queda la constante.'],
    ],
    limit: [
      [`\\lim_{b\\to\\infty}\\left(${coef}-${coef === '1' ? '' : coef}e^{-${c === 1 ? '' : c}b}\\right)`, 'La exponencial negativa tiende a cero cuando $b$ crece.'],
      [`=${coef}-0=${coef}`, 'La integral converge.'],
    ],
  })
}

/** ∫₁^∞ 1/x dx o ∫₁^∞ 1/√x dx: divergen. */
function divergent(kind: 'log' | 'root'): Draft {
  const log = kind === 'log'
  return improper({
    fTex: log ? '\\frac{1}{x}' : '\\frac{1}{\\sqrt{x}}', f: log ? '1/x' : '1/sqrt(x)', F: log ? 'log(x)' : '2*sqrt(x)', a: 1, value: null,
    title: 'Una potencia que no alcanza', why: 'Para $\\frac{1}{x^{p}}$ la integral hasta el infinito converge solo si $p>1$. Con $p\\le 1$ el área crece sin límite.',
    view: [0.2, 8, -0.2, 3],
    hints: ['Escríbela como límite.', log ? 'La antiderivada de $\\frac{1}{x}$ es $\\ln x$.' : 'Escribe $\\frac{1}{\\sqrt{x}}=x^{-\\frac{1}{2}}$.', 'Mira qué hace el resultado cuando $b$ crece.'],
    integrate: log
      ? [[`\\int_{1}^{b}\\frac{1}{x}\\,dx=\\Big[\\ln x\\Big]_{1}^{b}=\\ln b-\\ln 1`, 'La antiderivada de $\\frac{1}{x}$ es $\\ln x$.'], [`=\\ln b`, 'Como $\\ln 1=0$, solo queda $\\ln b$.']]
      : [[`\\int_{1}^{b}x^{-\\frac{1}{2}}\\,dx=\\left[2\\sqrt{x}\\right]_{1}^{b}`, 'El exponente sube de $-\\frac{1}{2}$ a $\\frac{1}{2}$ y se divide entre $\\frac{1}{2}$.'], [`=2\\sqrt{b}-2`, 'Se evalúa arriba menos abajo.']],
    limit: log
      ? [[`\\lim_{b\\to\\infty}\\ln b=\\infty`, 'El logaritmo crece sin límite, aunque lentamente.']]
      : [[`\\lim_{b\\to\\infty}\\left(2\\sqrt{b}-2\\right)=\\infty`, 'La raíz crece sin límite cuando $b$ crece.']],
  })
}

/** ∫₀^∞ x e^{−cx} dx = 1/c², por partes. */
function byParts(c: number): Draft {
  const c2 = c * c
  const e = `e^{-${c === 1 ? '' : c}x}`
  const value = fr(1, c2)
  const cx = c === 1 ? '' : `${c}`
  return improper({
    fTex: `x\\,${e}`, f: `x*exp(-${c}*x)`, F: `-exp(-${c}*x)*(x/${c}+1/${c2})`, a: 0, value,
    title: 'Impropia con integración por partes', why: 'La antiderivada de $xe^{-cx}$ se obtiene por partes; después, el término con $b$ tiende a cero porque la exponencial gana al polinomio.',
    view: [0, 6, -0.1, 0.6],
    hints: ['Usa integración por partes con $u=x$.', '$dv=e^{-cx}dx$ da $v=-\\frac{1}{c}e^{-cx}$.', '$b\\,e^{-cb}\\to 0$ (la exponencial es más fuerte).'],
    extra: [
      S('Antiderivada por partes', 'Se elige $u=x$ (baja de grado al derivar) y $dv=e^{-cx}dx$.', [
        [`u=x,\\quad dv=${e}dx\\ \\Rightarrow\\ du=dx,\\quad v=-\\frac{1}{${c}}${e}`, `Integrar la exponencial lleva el factor $-\\frac{1}{${c}}$.`],
        [`\\int x${e}dx=-\\frac{x}{${c}}${e}+\\frac{1}{${c}}\\int ${e}dx=-\\frac{x}{${c}}${e}-\\frac{1}{${c2}}${e}`, 'Se aplica $\\int u\\,dv=uv-\\int v\\,du$ y se integra lo que queda.'],
      ]),
    ],
    integrate: [
      [`\\int_{0}^{b}x${e}dx=\\left[-${e}\\left(\\frac{x}{${c}}+\\frac{1}{${c2}}\\right)\\right]_{0}^{b}`, 'Se saca la exponencial como factor común.'],
      [`=-${e.replace('x', 'b')}\\left(\\frac{b}{${c}}+\\frac{1}{${c2}}\\right)+\\frac{1}{${c2}}`, 'En $0$ el paréntesis vale $\\frac{1}{c^{2}}$ y la exponencial vale $1$.'],
    ],
    limit: [
      [`\\lim_{b\\to\\infty}\\left(\\frac{1}{${c2}}-${e.replace('x', 'b')}\\left(\\frac{b}{${c}}+\\frac{1}{${c2}}\\right)\\right)`, `El término con $b$ es de la forma $b\\,e^{-${cx}b}$: tiende a $0$ (se ve con L’Hôpital).`],
      [`=\\frac{1}{${c2}}`, 'La integral converge.'],
    ],
  })
}

export const IMPROPER: DiffFamily = {
  T: () => powerTail(1, 2, 1),
  G1: (g) => powerTail(g.int(1, 4), g.pick([2, 3]), g.pick([1, 2])),
  G2: (g) => expTail(g.pick([1, 2, 3, 4]), g.pick([1, 2, 3])),
  H1: (g) => divergent(g.pick<'log' | 'root'>(['log', 'root'])),
  H2: (g) => byParts(g.pick([1, 2, 3])),
}

// ================================================================== 307 · longitud de arco

interface ArcSpec {
  fTex: string; f: string; dfTex: string; df: string; a: number; b: number; value: number; valueTex: string; valueExpr: string
  why: string; steps: [string, string][]; hints: string[]; view: [number, number, number, number]; trig?: boolean
}

function arc(q: ArcSpec): Draft {
  return draft({
    title: 'Longitud de arco',
    statement: `y=${q.fTex},\\quad ${q.a}\\le x\\le ${q.b}`,
    task: `Calcula la **longitud de la curva** $y=${q.fTex}$ entre $x=${q.a}$ y $x=${q.b}$.`,
    method: 'Longitud de arco',
    methodWhy: q.why,
    steps: [
      S('La fórmula', 'La longitud se obtiene sumando segmentos diminutos de la curva: cada uno mide $\\sqrt{dx^{2}+dy^{2}}$.', [
        ['L=\\int_{a}^{b}\\sqrt{1+\\left(f\'(x)\\right)^{2}}\\,dx', 'Es el teorema de Pitágoras aplicado a un trocito de curva y sumado con una integral.'],
      ]),
      S('Derivar', 'Se necesita la derivada de la función.', [[`f'(x)=${q.dfTex}`, 'La pendiente de la curva en cada punto.']]),
      S('Simplificar la raíz', 'Estos ejercicios están hechos para que $1+(f\')^{2}$ sea un cuadrado perfecto y la raíz desaparezca.', q.steps.slice(0, 2)),
      S('Integrar y evaluar', 'Con la raíz resuelta, es una integral definida común.', q.steps.slice(2)),
    ],
    answer: `L=${q.valueTex}`,
    verification: [`L\\approx ${fmtRead(q.value)}`],
    hints: q.hints,
    diff: { kind: 'arc', f: q.f, df: q.df, a: q.a, b: q.b, value: q.value },
    usesTrig: q.trig,
    asks: [
      expr('df', "Derivada $f'(x)$", "Escribe $f'(x)$.", q.df, [Math.max(q.a, 0.5) + 0.3, Math.max(q.a, 0.5) + 0.9, Math.max(q.a, 0.5) + 1.4], ['Deriva con la regla de la potencia o de la cadena.', 'Comprueba con la secante de la gráfica.', 'Puedes dejarla sin simplificar.'], 'La derivada es la pendiente de la curva en cada punto.'),
      num('L', 'Longitud de la curva', 'Calcula la longitud $L$.', q.valueExpr, ['Simplifica $1+(f\')^{2}$ hasta un cuadrado perfecto.', 'Saca la raíz cuadrada y integra.', 'Evalúa arriba menos abajo.'], 'La longitud siempre es positiva y mayor que la distancia en línea recta.', { final: true }),
    ],
    plot: plot([curve(q.f, 'f(x)')], q.view, 'La longitud es lo que mediría un hilo pegado sobre la curva.'),
  })
}


/** y = (2/3) x^{3/2} entre x = s²−1 y x = t²−1. */
function arcPower(s: number, t: number): Draft {
  const a = s * s - 1
  const b = t * t - 1
  const value = fr(2 * (t ** 3 - s ** 3), 3)
  return arc({
    fTex: '\\frac{2}{3}x^{\\frac{3}{2}}', f: '(2/3)*x^(3/2)', dfTex: 'x^{\\frac{1}{2}}', df: 'sqrt(x)', a, b, value: val(value), valueTex: ftex(value), valueExpr: fexpr(value),
    why: 'La derivada de $\\frac{2}{3}x^{\\frac{3}{2}}$ es $\\sqrt{x}$, y $1+\\left(\\sqrt{x}\\right)^{2}=1+x$: la integral queda sencilla.', view: [0, b + 1, -1, ((2 / 3) * (b + 1) ** 1.5) + 1],
    hints: ['Deriva: el exponente baja y se resta uno.', '$\\left(\\sqrt{x}\\right)^{2}=x$.', 'Integra $\\sqrt{1+x}$ con $u=1+x$.'],
    steps: [
      ['1+\\left(f\'(x)\\right)^{2}=1+\\left(\\sqrt{x}\\right)^{2}=1+x', 'Elevar al cuadrado deshace la raíz.'],
      [`L=\\int_{${a}}^{${b}}\\sqrt{1+x}\\,dx`, 'La integral de longitud ya no tiene raíces anidadas.'],
      [`L=\\left[\\frac{2}{3}(1+x)^{\\frac{3}{2}}\\right]_{${a}}^{${b}}`, 'Con $u=1+x$ la antiderivada de $\\sqrt{u}$ es $\\frac{2}{3}u^{\\frac{3}{2}}$.'],
      [`L=\\frac{2}{3}\\left(${b + 1}^{\\frac{3}{2}}-${a + 1}^{\\frac{3}{2}}\\right)=\\frac{2}{3}\\left(${t ** 3}-${s ** 3}\\right)=${ftex(value)}`, `Como $${b + 1}=${t}^{2}$ y $${a + 1}=${s}^{2}$, las potencias $\\frac{3}{2}$ son enteras.`],
    ],
  })
}

/** y = (1/3)(x²+2)^{3/2} en [0, a]. */
function arcSquare(a: number): Draft {
  const value = fr(a ** 3 + 3 * a, 3)
  return arc({
    fTex: '\\frac{1}{3}\\left(x^{2}+2\\right)^{\\frac{3}{2}}', f: '(1/3)*(x^2+2)^(3/2)', dfTex: 'x\\sqrt{x^{2}+2}', df: 'x*sqrt(x^2+2)', a: 0, b: a, value: val(value), valueTex: ftex(value), valueExpr: fexpr(value),
    why: 'Al derivar con la cadena queda $x\\sqrt{x^{2}+2}$; al elevarla al cuadrado y sumar $1$ sale $\\left(x^{2}+1\\right)^{2}$, un cuadrado perfecto.', view: [-0.5, a + 1, 0, ((a + 1) ** 2 + 2) ** 1.5 / 3 + 1],
    hints: ['Deriva con la regla de la cadena.', 'Eleva al cuadrado $x\\sqrt{x^{2}+2}$ y suma $1$.', 'Verás que es $\\left(x^{2}+1\\right)^{2}$.'],
    steps: [
      ['1+\\left(f\'(x)\\right)^{2}=1+x^{2}\\left(x^{2}+2\\right)=x^{4}+2x^{2}+1', 'Se eleva al cuadrado, y el cuadrado de la raíz es lo de adentro.'],
      ['x^{4}+2x^{2}+1=\\left(x^{2}+1\\right)^{2}', 'Es un trinomio cuadrado perfecto: la raíz sale exacta.'],
      [`L=\\int_{0}^{${a}}\\left(x^{2}+1\\right)dx=\\left[\\frac{x^{3}}{3}+x\\right]_{0}^{${a}}`, 'La raíz de un cuadrado es la expresión misma (positiva).'],
      [`L=\\frac{${a ** 3}}{3}+${a}=${ftex(value)}`, 'En $0$ la antiderivada vale $0$.'],
    ],
  })
}

/** y = x³/6 + 1/(2x) en [1, b]. */
function arcReciprocal(b: number): Draft {
  const value = add(add(fr(b ** 3, 6), fr(-1, 2 * b)), fr(1, 3))
  return arc({
    fTex: '\\frac{x^{3}}{6}+\\frac{1}{2x}', f: 'x^3/6+1/(2*x)', dfTex: '\\frac{x^{2}}{2}-\\frac{1}{2x^{2}}', df: 'x^2/2-1/(2*x^2)', a: 1, b, value: val(value), valueTex: ftex(value), valueExpr: fexpr(value),
    why: 'Con $f\'=\\frac{x^{2}}{2}-\\frac{1}{2x^{2}}$ se cumple $1+(f\')^{2}=\\left(\\frac{x^{2}}{2}+\\frac{1}{2x^{2}}\\right)^{2}$: otro cuadrado perfecto.', view: [0.5, b + 0.5, 0, (b ** 3) / 6 + 1],
    hints: ['Deriva cada término.', 'Desarrolla $\\left(\\frac{x^{2}}{2}-\\frac{1}{2x^{2}}\\right)^{2}$: el término cruzado vale $-\\frac{1}{2}$.', 'Al sumar $1$ queda $\\left(\\frac{x^{2}}{2}+\\frac{1}{2x^{2}}\\right)^{2}$.'],
    steps: [
      ['1+\\left(f\'(x)\\right)^{2}=\\frac{x^{4}}{4}+\\frac{1}{2}+\\frac{1}{4x^{4}}=\\left(\\frac{x^{2}}{2}+\\frac{1}{2x^{2}}\\right)^{2}', 'El término cruzado de $(a-b)^{2}$ es $-2ab=-\\frac{1}{2}$; sumarle $1$ lo vuelve $+\\frac{1}{2}$.'],
      ['\\sqrt{1+\\left(f\'(x)\\right)^{2}}=\\frac{x^{2}}{2}+\\frac{1}{2x^{2}}', 'Todo es positivo para $x>0$, así que la raíz sale exacta.'],
      [`L=\\int_{1}^{${b}}\\left(\\frac{x^{2}}{2}+\\frac{1}{2}x^{-2}\\right)dx=\\left[\\frac{x^{3}}{6}-\\frac{1}{2x}\\right]_{1}^{${b}}`, 'La antiderivada de $x^{-2}$ es $-x^{-1}$.'],
      [`L=\\left(\\frac{${b ** 3}}{6}-\\frac{1}{${2 * b}}\\right)-\\left(\\frac{1}{6}-\\frac{1}{2}\\right)=${ftex(value)}`, 'Se evalúa arriba menos abajo y se suman las fracciones.'],
    ],
  })
}

/** y = cosh x = (eˣ + e⁻ˣ)/2 en [0, b]. */
function arcCosh(b: number): Draft {
  const value = (Math.exp(b) - Math.exp(-b)) / 2
  return arc({
    fTex: '\\frac{e^{x}+e^{-x}}{2}', f: '(exp(x)+exp(-x))/2', dfTex: '\\frac{e^{x}-e^{-x}}{2}', df: '(exp(x)-exp(-x))/2', a: 0, b, value, valueTex: `\\frac{e^{${b}}-e^{-${b}}}{2}`, valueExpr: `(exp(${b})-exp(-${b}))/2`,
    why: 'Con $f\'=\\frac{e^{x}-e^{-x}}{2}$ se cumple $1+(f\')^{2}=\\left(\\frac{e^{x}+e^{-x}}{2}\\right)^{2}$: la raíz es la propia función.', view: [-0.5, b + 0.5, 0, Math.cosh(b) + 1],
    hints: ['La derivada de $e^{-x}$ es $-e^{-x}$.', 'Eleva al cuadrado y suma $1$: sale un cuadrado perfecto.', 'La integral de la función es su derivada con el signo cambiado.'],
    steps: [
      ['1+\\left(f\'(x)\\right)^{2}=1+\\frac{e^{2x}-2+e^{-2x}}{4}=\\frac{e^{2x}+2+e^{-2x}}{4}', 'Al elevar al cuadrado, $e^{x}e^{-x}=1$ y el término cruzado vale $-2$.'],
      ['\\frac{e^{2x}+2+e^{-2x}}{4}=\\left(\\frac{e^{x}+e^{-x}}{2}\\right)^{2}', 'Es el cuadrado del binomio con el signo más.'],
      [`L=\\int_{0}^{${b}}\\frac{e^{x}+e^{-x}}{2}\\,dx=\\left[\\frac{e^{x}-e^{-x}}{2}\\right]_{0}^{${b}}`, 'La antiderivada de $e^{-x}$ lleva un signo menos.'],
      [`L=\\frac{e^{${b}}-e^{-${b}}}{2}-0=\\frac{e^{${b}}-e^{-${b}}}{2}`, 'En $0$ la antiderivada vale $\\frac{1-1}{2}=0$.'],
    ],
  })
}

export const ARC_LENGTH: DiffFamily = {
  T: () => arcPower(1, 2),
  G1: (g) => arcPower(...g.pick<[number, number]>([[1, 2], [1, 3], [2, 3], [2, 4]])),
  G2: (g) => arcSquare(g.int(1, 4)),
  H1: (g) => arcReciprocal(g.int(2, 3)),
  H2: (g) => arcCosh(g.int(1, 2)),
}

// ================================================================== 308 · trabajo

interface WorkSpec {
  fTex: string; FTex: string; f: string; F: string; a: number; b: number; value: number; valueTex: string; valueExpr: string
  context: string; evalRows: [string, string][]; hints: string[]
}

function work(q: WorkSpec): Draft {
  return draft({
    title: 'Trabajo de una fuerza variable',
    statement: `F(x)=${q.fTex},\\quad ${q.a}\\le x\\le ${q.b}`,
    task: q.context,
    method: 'Trabajo como integral',
    methodWhy: 'Con fuerza constante, trabajo es fuerza por distancia. Si la fuerza cambia con la posición, se suma fuerza por distancia en cada trocito: una integral.',
    steps: [
      S('Plantear la integral', 'El trabajo es la acumulación de $F(x)\\,dx$ a lo largo del recorrido.', [
        ['W=\\int_{a}^{b}F(x)\\,dx', 'Cada trocito $dx$ aporta $F(x)\\,dx$ de trabajo.'],
        [`W=\\int_{${q.a}}^{${q.b}}\\left(${q.fTex}\\right)dx`, 'Se reemplazan la fuerza y los límites del enunciado.'],
      ]),
      S('Antiderivada', 'Se integra la fuerza respecto a la posición.', [[`\\int\\left(${q.fTex}\\right)dx=${q.FTex}`, 'La constante no hace falta: se cancela al restar.']]),
      S('Evaluar y restar', 'Teorema Fundamental: arriba menos abajo.', q.evalRows, { tip: 'Con fuerza en newtons y distancia en metros, el trabajo queda en joules.' }),
    ],
    answer: `W=${q.valueTex}\\ \\text{J}`,
    verification: [`W\\approx ${fmtRead(q.value)}\\ \\text{J}`],
    hints: q.hints,
    diff: { kind: 'definite', f: q.f, F: q.F, a: q.a, b: q.b, value: q.value },
    asks: [num('W', 'Trabajo realizado', 'Calcula el trabajo $W$ en joules.', q.valueExpr, ['Escribe $W=\\int_{a}^{b}F(x)\\,dx$.', 'Halla una antiderivada de la fuerza.', 'Evalúa arriba menos abajo.'], 'Es el área bajo la curva de la fuerza.', { final: true })],
    plot: plot([curve(q.f, 'F(x)')], fit(fn(q.f), q.a - 0.5, q.b + 0.5), 'El trabajo es el área bajo la curva de la fuerza entre las dos posiciones.'),
  })
}

const spring = (k: number, a: number, b: number): Draft => {
  const value = fr(k * (b * b - a * a), 2)
  const half = fr(k, 2)
  return work({
    fTex: `${k}x`, FTex: `${ftex(half)}x^{2}`, f: `${k}*x`, F: `(${half.n}/${half.d})*x^2`, a, b, value: val(value), valueTex: ftex(value), valueExpr: fexpr(value),
    context: `Un resorte ejerce una fuerza de $F(x)=${k}x$ newtons cuando está estirado $x$ metros. Calcula el **trabajo** para estirarlo de $x=${a}$ a $x=${b}$ metros.`,
    hints: ['El trabajo es la integral de la fuerza.', `Una antiderivada de $${k}x$ es $${ftex(half)}x^{2}$.`, 'Resta arriba menos abajo.'],
    evalRows: [
      [`W=\\left[${ftex(half)}x^{2}\\right]_{${a}}^{${b}}=${ftex(mul(half, fr(b * b)))}-${ftex(mul(half, fr(a * a)))}`, `Se evalúa $${ftex(half)}x^{2}$ en $${b}$ y en $${a}$.`],
      [`W=${ftex(value)}\\ \\text{J}`, 'La resta da el trabajo en joules.'],
    ],
  })
}

const linearForce = (m: number, c0: number, a: number, b: number): Draft => {
  const F = [[fr(m, 2), 2], [fr(c0), 1]] as P
  const value = add(evalP(F, fr(b)), mul(evalP(F, fr(a)), fr(-1)))
  return work({
    fTex: `${m}x+${c0}`, FTex: texP(F), f: `${m}*x+${c0}`, F: exprP(F), a, b, value: val(value), valueTex: ftex(value), valueExpr: fexpr(value),
    context: `Una fuerza empuja un carrito con $F(x)=${m}x+${c0}$ newtons, donde $x$ son los metros recorridos. Calcula el **trabajo** entre $x=${a}$ y $x=${b}$.`,
    hints: ['Integra la fuerza respecto a $x$.', `La antiderivada es $${texP(F)}$.`, 'Evalúa arriba menos abajo.'],
    evalRows: [
      [`W=\\left[${texP(F)}\\right]_{${a}}^{${b}}=${ftex(evalP(F, fr(b)))}-${ftex(evalP(F, fr(a)))}`, `Se evalúa la antiderivada en $${b}$ y en $${a}$.`],
      [`W=${ftex(value)}\\ \\text{J}`, 'El resultado es el trabajo en joules.'],
    ],
  })
}

const inverseSquare = (k: number, a: number, b: number): Draft => {
  const value = mul(fr(k), add(fr(1, a), fr(-1, b)))
  return work({
    fTex: `\\frac{${k}}{x^{2}}`, FTex: `-\\frac{${k}}{x}`, f: `${k}/x^2`, F: `-${k}/x`, a, b, value: val(value), valueTex: ftex(value), valueExpr: fexpr(value),
    context: `Una fuerza de atracción vale $F(x)=\\frac{${k}}{x^{2}}$ newtons a una distancia de $x$ metros. Calcula el **trabajo** para llevar un objeto de $x=${a}$ a $x=${b}$.`,
    hints: ['Escribe $\\frac{k}{x^{2}}=kx^{-2}$.', `Una antiderivada es $-\\frac{${k}}{x}$.`, 'Evalúa arriba menos abajo con cuidado con los signos.'],
    evalRows: [
      [`W=\\left[-\\frac{${k}}{x}\\right]_{${a}}^{${b}}=-\\frac{${k}}{${b}}-\\left(-\\frac{${k}}{${a}}\\right)`, 'Restar un número negativo es sumarlo.'],
      [`W=\\frac{${k}}{${a}}-\\frac{${k}}{${b}}=${ftex(value)}\\ \\text{J}`, 'Se llevan las fracciones a un denominador común.'],
    ],
  })
}

const decay = (k: number, b: number): Draft => {
  const value = k * (1 - Math.exp(-b))
  return work({
    fTex: `${k}e^{-x}`, FTex: `-${k}e^{-x}`, f: `${k}*exp(-x)`, F: `-${k}*exp(-x)`, a: 0, b, value, valueTex: `${k}\\left(1-e^{-${b}}\\right)`, valueExpr: `${k}*(1-exp(-${b}))`,
    context: `La fuerza sobre una pieza disminuye con la posición según $F(x)=${k}e^{-x}$ newtons. Calcula el **trabajo** entre $x=0$ y $x=${b}$ metros.`,
    hints: ['La antiderivada de $e^{-x}$ es $-e^{-x}$.', 'Evalúa arriba menos abajo.', '$e^{0}=1$.'],
    evalRows: [
      [`W=\\left[-${k}e^{-x}\\right]_{0}^{${b}}=-${k}e^{-${b}}-\\left(-${k}\\right)`, 'En $0$ la exponencial vale $1$.'],
      [`W=${k}\\left(1-e^{-${b}}\\right)\\ \\text{J}`, 'Se factoriza el número que multiplica.'],
    ],
  })
}

export const WORK: DiffFamily = {
  T: () => spring(8, 0, 3),
  G1: (g) => spring(g.pick([4, 6, 10, 12]), g.int(1, 2), g.int(3, 5)),
  G2: (g) => linearForce(g.pick([2, 4, 6]), g.pick([3, 5, 8]), g.int(0, 1), g.int(2, 4)),
  H1: (g) => inverseSquare(g.pick([4, 6, 12]), g.pick([1, 2]), g.pick([3, 4, 6])),
  H2: (g) => decay(g.pick([3, 5, 8]), g.pick([1, 2, 3])),
}
