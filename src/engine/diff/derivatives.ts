/* Derivada por definición, rectas y reglas de derivación. */
import type { Draft } from '../integrals'
import type { Ask, Step } from '../types'
import { S, draft, dTerms, evalTerms, ex, fexpr, fit, frac, ftex, line, minus, other, par, r, square, tx } from './common'
import type { DiffFamily, Term } from './common'
import { fn } from '../util'

/** La derivada como pregunta de resultado. */
const dfAsk = (answer: string, pts: number[], prompt = 'Escribe la **derivada** $f\'(x)$.', lesson = 'potencias'): Ask => ({
  id: 'df', label: 'Derivada $f\'(x)$', prompt, type: 'expr', answer, pts, final: true, lesson,
  hints: ['Identifica qué regla toca: suma, producto, cociente o cadena.', 'Deriva una parte a la vez y conserva los signos.', 'Puedes dejarla sin simplificar: se acepta cualquier forma equivalente.'],
  explain: '$f\'(x)$ da la pendiente de la curva en cada punto.',
})

const atAsk = (x0: number, value: string, id = 'm', label = `Valor de $f'(${x0})$`): Ask => ({
  id, label, prompt: `Evalúa la derivada: ¿cuánto vale $f'(${x0})$?`, type: 'num', answer: value, final: true, lesson: 'signos',
  hints: [`Reemplaza $x=${x0}$ en $f'(x)$.`, 'Usa paréntesis con los números negativos.', 'Puedes dejarlo como fracción o expresión.'],
  explain: `Es la pendiente de la recta tangente en $x=${x0}$.`,
})

// ------------------------------------------------------------------ por definición

const LIMIT = r`\lim_{h\to 0}`

const DEFINITION_REVIEW = {
  steps: [
    'Escribí $f(x+h)$ cambiando **cada** $x$ por $\\left(x+h\\right)$.',
    'Resté $f(x)$ completa, entre paréntesis.',
    'Simplifiqué hasta poder sacar $h$ como factor y la cancelé.',
    'Hice $h\\to 0$ solo después de cancelar.',
    'Evalué la derivada en el punto, no la función.',
  ],
  risks: [
    '**Alto:** olvidar el término $2xh$ al desarrollar $\\left(x+h\\right)^{2}$.',
    '**Alto:** perder un signo al restar $f(x)$: el menos afecta a todos sus términos.',
    '**Alto:** hacer $h=0$ antes de cancelar, y obtener $\\frac{0}{0}$.',
    '**Medio:** confundir la pendiente $m$ con el ángulo $\\theta=\\arctan m$.',
  ],
}

const LINES_REVIEW = {
  steps: [
    'Calculé $y_{0}=f(x_{0})$ con la función original.',
    'Derivé y evalué en $x_{0}$: esa es $m_{T}$.',
    'Usé $y-y_{0}=m\\left(x-x_{0}\\right)$ y despejé $y$.',
    'Para la normal invertí la pendiente **y** cambié el signo.',
    'Para la paralela usé el punto que pide el enunciado.',
  ],
  risks: [
    '**Alto:** en la normal, $m_{N}=-\\frac{1}{m_{T}}$: son dos cambios, no uno.',
    '**Medio:** usar el punto de tangencia en la paralela, cuando va por otro punto.',
    '**Medio:** signos al reemplazar un $x_{0}$ negativo.',
    '**Bajo:** dejar la recta sin despejar $y$.',
  ],
}

function definition(q: {
  statement: string; fTex: string; f: string; df: string; dfTex: string; x0: number; value: string; valueTex: string
  steps: Step[]; why: string; pts: number[]; view: [number, number, number, number]
}): Draft {
  const m = fn(q.df)(q.x0)
  const y0 = fn(q.f)(q.x0)
  return draft({
    review: DEFINITION_REVIEW,
    title: 'Derivada por definición',
    statement: q.statement,
    task: `Halla $f'(x)$ **usando la definición** y calcula la pendiente de la recta tangente en $x=${q.x0}$.`,
    method: 'Límite del cociente incremental',
    methodWhy: q.why,
    steps: [
      S('La definición', 'La derivada es el límite de las pendientes de las rectas secantes.', [
        [`f'(x)=${LIMIT}\\frac{f(x+h)-f(x)}{h}`, '$h$ es la distancia entre los dos puntos; al hacerla tender a $0$ la secante se vuelve tangente.'],
      ]),
      ...q.steps,
      S('Evaluar en el punto', 'La derivada es una función: en cada punto da una pendiente.', [
        [`m=f'(${q.x0})=${q.valueTex}`, `Se reemplaza $x=${q.x0}$ en la derivada.`],
      ]),
    ],
    answer: `f'(x)=${q.dfTex},\\quad f'(${q.x0})=${q.valueTex}`,
    verification: [`\\frac{f(${q.x0}+0.001)-f(${q.x0})}{0.001}\\approx ${((fn(q.f)(q.x0 + 0.001) - y0) / 0.001).toFixed(3)}\\approx ${q.valueTex}`],
    hints: ['Escribe $f(x+h)$ cambiando **cada** $x$ por $\\left(x+h\\right)$.', 'Resta $f(x)$: deben desaparecer los términos sin $h$.', 'Saca $h$ como factor, cancela y después haz $h=0$.'],
    diff: { kind: 'deriv', f: q.f, df: q.df, x0: q.x0, byDefinition: true },
    asks: [
      dfAsk(q.df, q.pts, 'Aplica la definición y escribe **la derivada** $f\'(x)$.'),
      atAsk(q.x0, q.value),
    ],
    plot: { curves: [{ expr: q.f, label: `$y=${q.fTex}$`, color: 'blue' }], points: [{ x: q.x0, y: y0, label: 'P' }], view: q.view, secant: { f: q.f, x0: q.x0, slope: m } },
  })
}

/** f = a x² + b x + c */
function defQuadratic(a: number, b: number, c: number, x0: number): Draft {
  const terms: Term[] = [[a, 2], [b, 1], [c, 0]]
  const fTex = tx(...terms)
  const A = a === 1 ? '' : a === -1 ? '-' : `${a}`
  const piece = (coef: number, body: string) => (coef === 0 ? '' : `${coef < 0 ? '-' : '+'}${Math.abs(coef) === 1 && body ? '' : Math.abs(coef)}${body}`)
  const shifted = `${A}\\left(x+h\\right)^{2}${piece(b, '\\left(x+h\\right)')}${piece(c, '')}`
  const open = `${A}x^{2}${piece(2 * a, 'xh')}${piece(a, 'h^{2}')}${piece(b, 'x')}${piece(b, 'h')}${piece(c, '')}`
  const diff = `${(2 * a === 1 ? '' : 2 * a === -1 ? '-' : `${2 * a}`)}xh${piece(a, 'h^{2}')}${piece(b, 'h')}`
  const inside = `${(2 * a === 1 ? '' : 2 * a === -1 ? '-' : `${2 * a}`)}x${piece(a, 'h')}${piece(b, '')}`
  const dfTerms = dTerms(terms)
  const value = evalTerms(dfTerms, x0)
  const ys = (x: number) => evalTerms(terms, x)
  return definition({
    statement: `f(x)=${fTex}`, fTex, f: ex(...terms), df: ex(...dfTerms), dfTex: tx(...dfTerms), x0, value: `${value}`, valueTex: `${value}`,
    why: 'Se calcula el cambio $f(x+h)-f(x)$, se divide entre $h$ y se mira a qué se acerca cuando $h$ tiende a $0$.',
    pts: [-1.3, 0.4, 1.7], view: fit(ys, x0 - 4, x0 + 4),
    steps: [
      S('Calcular $f(x+h)$', 'Se reemplaza cada $x$ por $\\left(x+h\\right)$.', [
        [`f(x+h)=${shifted}`, 'Los paréntesis evitan perder signos y cuadrados.'],
        [`f(x+h)=${open}`, 'Se usa $\\left(x+h\\right)^{2}=x^{2}+2xh+h^{2}$ y se distribuye.'],
      ], { warn: 'El error más común es olvidar el término del medio: $2xh$.' }),
      S('Restar $f(x)$', 'Se resta la función original completa.', [
        [`f(x+h)-f(x)=${diff}`, 'Todo lo que no tiene $h$ se cancela: si queda algo sin $h$, hay un error.'],
      ]),
      S('Dividir entre $h$', 'Se saca $h$ como factor común y se cancela.', [
        [`\\frac{h\\left(${inside}\\right)}{h}`, 'Cada término del numerador tiene al menos una $h$.'],
        [`=${inside}`, 'Se cancela $h$, que todavía no es cero.'],
      ]),
      S('Aplicar el límite', 'Ahora sí se puede hacer $h=0$.', [
        [`f'(x)=${LIMIT}\\left(${inside}\\right)=${tx(...dfTerms)}`, 'El término que conserva $h$ desaparece.'],
      ]),
    ],
  })
}

/** f = x³ + c x */
function defCubic(c: number, x0: number): Draft {
  const terms: Term[] = [[1, 3], [c, 1]]
  const fTex = tx(...terms)
  const cx = c === 0 ? '' : `${c < 0 ? '-' : '+'}${Math.abs(c)}`
  const dfTerms = dTerms(terms)
  const value = evalTerms(dfTerms, x0)
  return definition({
    statement: `f(x)=${fTex}`, fTex, f: ex(...terms), df: ex(...dfTerms), dfTex: tx(...dfTerms), x0, value: `${value}`, valueTex: `${value}`,
    why: 'Es el mismo camino que con una cuadrática, con el binomio al cubo.', pts: [-1.3, 0.4, 1.7], view: fit((x) => evalTerms(terms, x), -3, 3),
    steps: [
      S('Calcular $f(x+h)$', 'Se usa el binomio al cubo.', [
        [`f(x+h)=\\left(x+h\\right)^{3}${cx}\\left(x+h\\right)`, 'Cada $x$ se cambia por $\\left(x+h\\right)$.'],
        [`f(x+h)=x^{3}+3x^{2}h+3xh^{2}+h^{3}${cx}x${cx}h`, '$\\left(a+b\\right)^{3}=a^{3}+3a^{2}b+3ab^{2}+b^{3}$.'],
      ]),
      S('Restar $f(x)$', 'Se cancelan los términos sin $h$.', [
        [`f(x+h)-f(x)=3x^{2}h+3xh^{2}+h^{3}${cx}h`, 'Solo sobreviven los términos que tienen $h$.'],
      ]),
      S('Dividir entre $h$', 'Se saca factor común.', [
        [`\\frac{h\\left(3x^{2}+3xh+h^{2}${cx}\\right)}{h}`, 'Se factoriza $h$ en todo el numerador.'],
        [`=3x^{2}+3xh+h^{2}${cx}`, 'Se cancela $h$.'],
      ]),
      S('Aplicar el límite', 'Se hace $h=0$.', [
        [`f'(x)=${tx(...dfTerms)}`, 'Desaparecen los dos términos que todavía tienen $h$.'],
      ]),
    ],
  })
}

/** f = √(a x + b) */
function defRoot(a: number, b: number, x0: number): Draft {
  const inner = tx([a, 1], [b, 0])
  const innerExpr = ex([a, 1], [b, 0])
  const root = `\\sqrt{${inner}}`
  const shiftedInner = `${a === 1 ? '' : a}\\left(x+h\\right)${b === 0 ? '' : b > 0 ? `+${b}` : b}`
  const rootH = `\\sqrt{${shiftedInner}}`
  const n = Math.sqrt(a * x0 + b)
  const value = frac(a, 2 * n)
  const A = a === 1 ? '' : `${a}`
  return definition({
    statement: `f(x)=${root}`, fTex: root, f: `sqrt(${innerExpr})`, df: `${a}/(2*sqrt(${innerExpr}))`, dfTex: `\\frac{${a}}{2${root}}`, x0, value: fexpr(value), valueTex: ftex(value),
    why: 'Con raíces, restar $f(x)$ no cancela nada. Se multiplica por el **conjugado** para que las raíces desaparezcan del numerador.',
    pts: [1.3, 2.4, 3.7].map((p) => p + Math.max(0, -b / a)), view: [Math.max(-b / a, -2), x0 + 6, -1, Math.sqrt(a * (x0 + 6) + b) + 1],
    steps: [
      S('Escribir el cociente', 'Se reemplaza en la definición.', [
        [`f'(x)=${LIMIT}\\frac{${rootH}-${root}}{h}`, 'Si se hace $h=0$ ahora, sale $\\frac{0}{0}$.'],
      ]),
      S('Multiplicar por el conjugado', 'Arriba y abajo por la misma suma de raíces.', [
        [`${LIMIT}\\frac{\\left(${shiftedInner}\\right)-\\left(${inner}\\right)}{h\\left(${rootH}+${root}\\right)}`, 'En el numerador las raíces al cuadrado desaparecen.'],
        [`${LIMIT}\\frac{${A}h}{h\\left(${rootH}+${root}\\right)}`, 'Se cancelan los términos iguales: solo queda lo que tiene $h$.'],
        [`${LIMIT}\\frac{${a}}{${rootH}+${root}}`, 'Se cancela $h$.'],
      ]),
      S('Aplicar el límite', 'Al hacer $h=0$ las dos raíces son iguales.', [
        [`f'(x)=\\frac{${a}}{2${root}}`, 'Sumar dos veces la misma raíz es multiplicarla por $2$.'],
      ]),
    ],
  })
}

/** f = 1 / (x + a) */
function defReciprocal(a: number, x0: number): Draft {
  const den = minus(-a)
  const denH = a === 0 ? 'x+h' : `x+h${a > 0 ? `+${a}` : a}`
  const value = frac(-1, (x0 + a) ** 2)
  const D = a === 0 ? 'x' : `\\left(${den}\\right)`
  return definition({
    statement: `f(x)=\\frac{1}{${den}}`, fTex: `\\frac{1}{${den}}`, f: `1/(${den})`, df: `-1/(${den})^2`, dfTex: `-\\frac{1}{${D}^{2}}`, x0, value: fexpr(value), valueTex: ftex(value),
    why: 'Con fracciones, primero se restan las dos fracciones con denominador común; así aparece la $h$ que hay que cancelar.',
    pts: [1.3 - a, 2.4 - a, 3.7 - a], view: [-a - 5, -a + 5, -4, 4],
    steps: [
      S('Escribir el cociente', 'Se reemplaza en la definición.', [
        [`f'(x)=${LIMIT}\\frac{\\frac{1}{${denH}}-\\frac{1}{${den}}}{h}`, 'Es una fracción de fracciones.'],
      ]),
      S('Restar las fracciones', 'El denominador común es el producto de los dos.', [
        [`${LIMIT}\\frac{\\left(${den}\\right)-\\left(${denH}\\right)}{h\\left(${denH}\\right)\\left(${den}\\right)}`, 'Se multiplica en cruz; la división entre $h$ pasa al denominador.'],
        [`${LIMIT}\\frac{-h}{h\\left(${denH}\\right)\\left(${den}\\right)}`, 'El menos se reparte en todo el segundo paréntesis.'],
        [`${LIMIT}\\frac{-1}{\\left(${denH}\\right)\\left(${den}\\right)}`, 'Se cancela $h$.'],
      ], { warn: 'No olvides que el signo menos cambia todos los términos del paréntesis.' }),
      S('Aplicar el límite', 'Se hace $h=0$.', [
        [`f'(x)=-\\frac{1}{${D}^{2}}`, 'Los dos factores del denominador quedan iguales.'],
      ]),
    ],
  })
}

export const DEF_POLY: DiffFamily = {
  T: () => defQuadratic(-1, 0, 6, 1),
  G1: (g) => defQuadratic(1, -g.int(2, 6), 0, g.int(1, 3)),
  G2: (g) => defQuadratic(1, 0, g.int(1, 6), g.pick([1, 2, 3, -1, -2])),
  H1: (g) => defQuadratic(g.pick([2, 3, -2, -3]), g.pick([-5, -3, -1, 2, 4]), g.int(-5, 5), g.pick([-2, -1, 1, 2])),
  H2: (g) => defCubic(g.pick([-4, -3, -2, 2, 3, 5]), g.pick([-2, -1, 1, 2])),
}

export const DEF_ROOT: DiffFamily = {
  T: () => defRoot(1, 0, 4),
  G1: (g) => { const b = g.int(1, 6); const n = g.int(3, 5); return defRoot(1, b, n * n - b) },
  G2: (g) => defReciprocal(0, g.pick([1, 2, 3, -1, -2])),
  H1: (g) => { const a = g.pick([1, 2, 3, -1]); return defReciprocal(a, other(g, 1, 4, [-a]) ) },
  H2: (g) => { const a = g.int(2, 4); const n = g.int(2, 5); const x0 = g.int(1, 3); return defRoot(a, n * n - a * x0, x0) },
}

// ------------------------------------------------------------------ rectas

/** f = a x³ + b x² + c x + d, en x0, con paralela opcional por un punto. */
function tangent(terms: Term[], x0: number, through?: [number, number]): Draft {
  const dfTerms = dTerms(terms)
  const fTex = tx(...terms)
  const y0 = evalTerms(terms, x0)
  const m = evalTerms(dfTerms, x0)
  const tan = line(frac(m), x0, y0)
  const mn = frac(-1, m)
  const nor = line(mn, x0, y0)
  const par_ = through ? line(frac(m), through[0], through[1]) : null
  const point = (x: number, y: number) => `\\left(${x},\\,${y}\\right)`
  const Q = through ? point(through[0], through[1]) : ''
  const pointSlope = (slope: string, x: number, y: number) => `y${y === 0 ? '' : y > 0 ? `-${y}` : `+${-y}`}=${slope}\\left(${minus(x)}\\right)`
  const steps: Step[] = [
    S('El punto de tangencia', 'La recta toca la curva en un punto: hacen falta sus dos coordenadas.', [
      [`y_{0}=f(${x0})=${y0}`, `Se evalúa la función **original** en $x=${x0}$.`],
      [`P=${point(x0, y0)}`, 'Ese es el punto de tangencia.'],
    ]),
    S('La pendiente: derivar', 'La derivada da la pendiente de la tangente.', [
      [`f'(x)=${tx(...dfTerms)}`, 'Regla de la potencia en cada término.'],
      [`m_{T}=f'(${x0})=${m}`, `Se evalúa la derivada en $x=${x0}$.`],
    ]),
    S('Recta tangente', 'Fórmula punto-pendiente: $y-y_{0}=m\\left(x-x_{0}\\right)$.', [
      [pointSlope(`${m}`, x0, y0), 'Se reemplazan el punto y la pendiente.'],
      [`y=${tan.tex}`, 'Se distribuye y se despeja $y$.'],
    ]),
    S('Recta normal', 'La normal es perpendicular a la tangente en el mismo punto: $m_{T}\\cdot m_{N}=-1$.', [
      [`m_{N}=-\\frac{1}{m_{T}}=${ftex(mn)}`, 'Se invierte la pendiente y se cambia el signo.'],
      [pointSlope(ftex(mn), x0, y0), 'Mismo punto, pendiente nueva.'],
      [`y=${nor.tex}`, 'Se distribuye y se despeja $y$.'],
    ], { warn: 'Son dos cambios: invertir **y** cambiar el signo.' }),
  ]
  if (par_ && through)
    steps.push(
      S('Recta paralela', 'Las paralelas tienen la misma pendiente; cambia el punto por donde pasan.', [
        [`m_{\\parallel}=m_{T}=${m}`, 'No se calcula nada nuevo: es la misma inclinación.'],
        [pointSlope(`${m}`, through[0], through[1]), `Ahora se usa el punto $Q=${Q}$, no el de tangencia.`],
        [`y=${par_.tex}`, 'Se distribuye y se despeja $y$.'],
      ]),
    )
  const pts = [-1.3, 0.4, 1.7]
  const eq = (id: string, label: string, prompt: string, expr: string, hints: string[]): Ask => ({
    id, label, prompt, type: 'expr', answer: expr, pts, hints, explain: 'Se comprueba reemplazando el punto: debe cumplir la ecuación.', final: true, lesson: 'despejar',
  })
  const asks: Ask[] = [
    { id: 'm', label: 'Pendiente de la tangente', prompt: `¿Cuál es la pendiente de la recta tangente en $x=${x0}$?`, type: 'num', answer: `${m}`, hints: ['Deriva la función.', `Evalúa la derivada en $x=${x0}$.`, 'No uses la función original.'], explain: '$m_{T}=f\'(x_{0})$.', lesson: 'signos' },
    eq('tan', 'Recta tangente: $y=$', `Escribe la **recta tangente** en $x=${x0}$ (lo que va después de $y=$).`, tan.expr, ['Usa $y-y_{0}=m\\left(x-x_{0}\\right)$.', `El punto es $${point(x0, y0)}$.`, 'Despeja $y$.']),
    eq('nor', 'Recta normal: $y=$', 'Escribe la **recta normal** en el mismo punto (lo que va después de $y=$).', nor.expr, ['Su pendiente es $-\\frac{1}{m_{T}}$.', 'Pasa por el mismo punto.', 'Despeja $y$.']),
  ]
  if (par_) asks.push(eq('par', 'Recta paralela: $y=$', `Escribe la recta **paralela** a la tangente que pasa por $Q=${Q}$ (lo que va después de $y=$).`, par_.expr, ['Tiene la misma pendiente que la tangente.', `Pasa por $${Q}$.`, 'Despeja $y$.']))
  // Misma escala en los dos ejes: así la normal se ve perpendicular.
  const half = Math.max(6, Math.min(14, Math.abs(y0)))
  return draft({
    review: LINES_REVIEW,
    title: 'Rectas tangente y normal',
    statement: `f(x)=${fTex},\\quad P=${point(x0, y0)}`,
    task: `En el punto $P$, halla la recta **tangente** y la recta **normal**${through ? `; además, la recta **paralela** a la tangente por $Q=${Q}$` : ''}.`,
    method: 'Derivada y punto-pendiente',
    methodWhy: 'Para escribir una recta hacen falta un punto y una pendiente. El punto ya está; la pendiente la da la derivada.',
    steps,
    answer: `y=${tan.tex}\\quad\\text{(tangente)},\\quad y=${nor.tex}\\quad\\text{(normal)}${par_ ? `,\\quad y=${par_.tex}\\quad\\text{(paralela)}` : ''}`,
    verification: [`m_{T}\\cdot m_{N}=${par(m)}\\cdot ${ftex(mn).startsWith('-') ? `\\left(${ftex(mn)}\\right)` : ftex(mn)}=-1`],
    hints: ['Primero halla el punto y la derivada.', 'La pendiente de la tangente es $f\'(x_{0})$.', 'Usa $y-y_{0}=m\\left(x-x_{0}\\right)$.'],
    diff: { kind: 'tangent', f: ex(...terms), df: ex(...dfTerms), x0, through },
    asks,
    plot: {
      curves: [
        { expr: ex(...terms), label: '$y=f(x)$', color: 'blue' },
        { expr: tan.expr, label: 'tangente', color: 'red' },
        { expr: nor.expr, label: 'normal', color: 'green' },
        ...(par_ ? [{ expr: par_.expr, label: 'paralela', color: 'red' as const, dashed: true }] : []),
      ],
      points: [{ x: x0, y: y0, label: 'P' }, ...(through ? [{ x: through[0], y: through[1], label: 'Q' }] : [])],
      view: square(x0, y0, half),
    },
  })
}

/** Repite hasta que la pendiente no sea 0 (la normal sería vertical). */
function sloped(make: () => { terms: Term[]; x0: number }): { terms: Term[]; x0: number } {
  for (let i = 0; i < 40; i++) {
    const q = make()
    if (evalTerms(dTerms(q.terms), q.x0) !== 0) return q
  }
  return { terms: [[1, 2], [2, 0]], x0: 2 }
}

export const TANGENT: DiffFamily = {
  T: () => tangent([[1, 2], [2, 0]], 2),
  G1: (g) => { const q = sloped(() => ({ terms: [[1, 2], [-g.int(2, 5), 1]], x0: g.pick([1, 3, -1]) })); return tangent(q.terms, q.x0) },
  G2: (g) => { const q = sloped(() => ({ terms: [[-1, 2], [g.int(2, 8), 0]], x0: g.pick([1, 2, -1, -2]) })); return tangent(q.terms, q.x0, [g.int(1, 3), g.int(-3, 3)]) },
  H1: (g) => { const q = sloped(() => ({ terms: [[g.pick([2, 3, -2]), 2], [g.pick([-3, -1, 2, 5]), 1], [g.int(-4, 4), 0]], x0: g.pick([1, -1, 2]) })); return tangent(q.terms, q.x0, [g.pick([-2, 0, 3]), g.int(-4, 4)]) },
  H2: (g) => { const q = sloped(() => ({ terms: [[1, 3], [g.pick([-4, -2, 1, 2]), 1]], x0: g.pick([1, -1, 2]) })); return tangent(q.terms, q.x0, [g.pick([0, 2, -2]), g.int(-3, 3)]) },
}

// ------------------------------------------------------------------ reglas

/** Una derivada por reglas: f, f', los pasos y el punto donde evaluarla. */
function rule(q: {
  fTex: string; f: string; dfTex: string; df: string; x0: number; value: string; valueTex: string
  method: string; why: string; steps: Step[]; hints: string[]; pts: number[]; view?: [number, number, number, number]; trig?: boolean; lesson?: string
}): Draft {
  const y0 = fn(q.f)(q.x0)
  const m = fn(q.df)(q.x0)
  return draft({
    title: q.method,
    statement: `f(x)=${q.fTex}`,
    task: `Deriva la función y evalúa la derivada en $x=${q.x0}$.`,
    method: q.method,
    methodWhy: q.why,
    steps: [
      ...q.steps,
      S('Evaluar', 'La derivada en un punto es un número: la pendiente allí.', [
        [`f'(${q.x0})=${q.valueTex}`, `Se reemplaza $x=${q.x0}$ en $f'(x)$.`],
      ]),
    ],
    answer: `f'(x)=${q.dfTex},\\quad f'(${q.x0})=${q.valueTex}`,
    verification: [`\\frac{f(${q.x0}+0.001)-f(${q.x0}-0.001)}{0.002}\\approx ${((fn(q.f)(q.x0 + 0.001) - fn(q.f)(q.x0 - 0.001)) / 0.002).toFixed(3)}`],
    hints: q.hints,
    diff: { kind: 'deriv', f: q.f, df: q.df, x0: q.x0 },
    usesTrig: q.trig,
    asks: [dfAsk(q.df, q.pts, undefined, q.lesson), atAsk(q.x0, q.value)],
    plot: { curves: [{ expr: q.f, label: '$y=f(x)$', color: 'blue' }, { expr: q.df, label: '$y=f\'(x)$', color: 'red', dashed: true }], points: [{ x: q.x0, y: y0, label: 'P' }], view: q.view ?? fit(fn(q.f), q.x0 - 3, q.x0 + 3), secant: { f: q.f, x0: q.x0, slope: m } },
  })
}

// potencias -----------------------------------------------------------

function powerRule(terms: Term[], x0: number): Draft {
  const d = dTerms(terms)
  const value = evalTerms(d, x0)
  const each: [string, string][] = terms.map(([c, n]) => [
    `\\frac{d}{dx}\\left(${tx([c, n])}\\right)=${n === 0 ? '0' : tx([c * n, n - 1])}`,
    n === 0 ? 'La derivada de una constante es $0$.' : n === 1 ? 'La derivada de $x$ es $1$: queda el coeficiente.' : `El exponente $${n}$ baja a multiplicar y se le resta $1$.`,
  ])
  return rule({
    fTex: tx(...terms), f: ex(...terms), dfTex: tx(...d), df: ex(...d), x0, value: `${value}`, valueTex: `${value}`,
    method: 'Regla de la potencia', why: 'Es un polinomio: se deriva término a término con $\\frac{d}{dx}x^{n}=nx^{n-1}$.',
    pts: [-1.3, 0.4, 1.7], view: fit((x) => evalTerms(terms, x), -3, 3),
    hints: ['Deriva cada término por separado.', 'El exponente baja y se le resta $1$.', 'Las constantes desaparecen.'],
    steps: [
      S('Separar', 'La derivada de una suma es la suma de las derivadas.', [
        [`f'(x)=${terms.map(([c, n], i) => `${i ? '+' : ''}\\frac{d}{dx}\\left(${tx([c, n])}\\right)`).join('')}`, 'Cada término se trabaja solo; los signos van dentro.'],
      ]),
      S('Derivar cada término', 'Regla de la potencia.', each),
      S('Juntar', 'Se escriben los resultados en orden.', [[`f'(x)=${tx(...d)}`, 'Esa es la función derivada completa.']]),
    ],
  })
}

/** a/x^n + b√x */
function negativeAndRoot(a: number, n: number, b: number, x0: number): Draft {
  const A = Math.abs(a)
  const first = `${a < 0 ? '-' : ''}\\frac{${A}}{x${n === 1 ? '' : `^{${n}}`}}`
  const fTex = `${first}${b < 0 ? '-' : '+'}${Math.abs(b)}\\sqrt{x}`
  const half = frac(b, 2)
  const na = -n * a
  const d1 = `${na < 0 ? '-' : ''}\\frac{${Math.abs(na)}}{x^{${n + 1}}}`
  const d2 = `${half.n < 0 ? '-' : '+'}\\frac{${Math.abs(half.n)}}{${half.d === 1 ? '' : half.d}\\sqrt{x}}`
  const sq = Math.sqrt(x0)
  const at = frac(na, x0 ** (n + 1))
  const root = frac(b, 2 * sq)
  const total = frac(at.n * root.d + root.n * at.d, at.d * root.d)
  return rule({
    fTex, f: `(${a})/x^${n}+(${b})*sqrt(x)`, dfTex: `${d1}${d2}`, df: `(${na})/x^${n + 1}+(${b})/(2*sqrt(x))`, x0, value: fexpr(total), valueTex: ftex(total),
    method: 'Potencias negativas y fraccionarias', why: 'Antes de derivar, cada fracción y cada raíz se escribe como potencia: así sirve la misma regla.',
    pts: [0.6, 1.4, 2.7], view: [0.15, 9, -6, 10],
    hints: ['$\\frac{1}{x^{n}}=x^{-n}$ y $\\sqrt{x}=x^{\\frac12}$.', 'Aplica la regla de la potencia.', 'Al restar $1$ a un exponente negativo se vuelve más negativo.'],
    steps: [
      S('Escribir como potencias', 'Así todo tiene la forma $x^{n}$.', [
        [`f(x)=${a}x^{-${n}}${b < 0 ? '-' : '+'}${Math.abs(b)}x^{\\frac{1}{2}}`, 'Dividir es exponente negativo; la raíz cuadrada es exponente un medio.'],
      ]),
      S('Derivar', 'Regla de la potencia en los dos términos.', [
        [`f'(x)=${na}x^{-${n + 1}}${half.n < 0 ? '-' : '+'}${ftex(frac(Math.abs(half.n), half.d))}x^{-\\frac{1}{2}}`, 'Cada exponente baja y se le resta $1$.'],
        [`f'(x)=${d1}${d2}`, 'Los exponentes negativos regresan al denominador.'],
      ]),
    ],
    lesson: 'potencias',
  })
}

/** x^(p/2) + x^(q) / q */
function fractional(p: number, k: number, x0: number): Draft {
  const half = frac(p, 2)
  const exp = frac(p - 2, 2)
  const fTex = `x^{\\frac{${p}}{2}}+\\frac{x^{${k}}}{${k}}`
  const dfTex = `${ftex(half)}x^{${ftex(exp)}}+x^{${k - 1}}`
  const total = frac(p * Math.round(Math.sqrt(x0)) ** (p - 2) + 2 * x0 ** (k - 1), 2)
  return rule({
    fTex, f: `x^(${p}/2)+x^${k}/${k}`, dfTex, df: `(${p}/2)*x^(${p - 2}/2)+x^${k - 1}`, x0, value: fexpr(total), valueTex: ftex(total),
    method: 'Exponentes fraccionarios', why: 'La regla de la potencia sirve igual con exponentes que son fracciones.',
    pts: [0.6, 1.4, 2.7], view: [0, 6, -2, 40],
    hints: ['El exponente baja completo, con su denominador.', 'Resta $1$ al exponente: $\\frac{3}{2}-1=\\frac12$.', 'El $\\frac{1}{k}$ se cancela con el exponente que baja.'],
    steps: [
      S('Derivar cada término', 'Regla de la potencia.', [
        [`\\frac{d}{dx}x^{\\frac{${p}}{2}}=${ftex(half)}x^{${ftex(exp)}}`, `Baja $\\frac{${p}}{2}$ y el exponente queda en $\\frac{${p}}{2}-1$.`],
        [`\\frac{d}{dx}\\frac{x^{${k}}}{${k}}=x^{${k - 1}}`, 'El número que baja se cancela con el denominador.'],
      ]),
      S('Juntar', 'Se suman las dos derivadas.', [[`f'(x)=${dfTex}`, 'Esa es la derivada completa.']]),
    ],
    lesson: 'fracciones',
  })
}

export const POWER_RULE: DiffFamily = {
  T: () => powerRule([[3, 4], [-5, 2], [7, 1], [-2, 0]], 1),
  G1: (g) => powerRule([[g.int(2, 6), 3], [-g.int(1, 6), 2], [g.int(1, 9), 0]], g.pick([1, -1, 2])),
  G2: (g) => powerRule([[g.int(1, 4), 5], [g.pick([-6, -3, 2, 4]), 3], [g.pick([-8, -2, 5, 9]), 1]], g.pick([1, -1])),
  H1: (g) => negativeAndRoot(g.pick([2, 3, 4, -2, -3]), g.int(1, 3), g.pick([2, 4, 6, -2]), g.pick([1, 4])),
  H2: (g) => fractional(g.pick([3, 5]), g.pick([2, 3, 4]), g.pick([1, 4])),
}

// producto y cociente --------------------------------------------------

function product(u: Term[], v: Term[], x0: number): Draft {
  const du = dTerms(u)
  const dv = dTerms(v)
  const expanded = new Map<number, number>()
  for (const [a, m] of u) for (const [b, n] of v) expanded.set(m + n, (expanded.get(m + n) ?? 0) + a * b)
  const full: Term[] = [...expanded].map(([n, c]) => [c, n] as Term).sort((a, b) => b[1] - a[1])
  const d = dTerms(full)
  const value = evalTerms(d, x0)
  const U = `\\left(${tx(...u)}\\right)`
  const V = `\\left(${tx(...v)}\\right)`
  return rule({
    fTex: `${U}${V}`, f: `(${ex(...u)})*(${ex(...v)})`, dfTex: tx(...d), df: ex(...d), x0, value: `${value}`, valueTex: `${value}`,
    method: 'Regla del producto', why: 'Son dos funciones multiplicadas: $\\left(uv\\right)\'=u\'v+uv\'$.',
    pts: [-1.3, 0.4, 1.7], view: fit(fn(`(${ex(...u)})*(${ex(...v)})`), -3, 3),
    hints: ['Nombra $u$ y $v$.', 'Calcula $u\'$ y $v\'$ aparte.', '$u\'v+uv\'$; no multipliques las derivadas entre sí.'],
    steps: [
      S('Nombrar los factores', 'Separar evita confusiones.', [
        [`u=${tx(...u)},\\quad v=${tx(...v)}`, 'El primer paréntesis es $u$ y el segundo es $v$.'],
        [`u'=${tx(...du)},\\quad v'=${tx(...dv)}`, 'Se deriva cada uno por separado.'],
      ]),
      S('Aplicar la regla', 'Derivada del primero por el segundo, más el primero por la derivada del segundo.', [
        [`f'(x)=\\left(${tx(...du)}\\right)${V}+${U}\\left(${tx(...dv)}\\right)`, 'Los paréntesis son obligatorios.'],
        [`f'(x)=${tx(...d)}`, 'Se distribuye y se suman los términos semejantes.'],
      ], { warn: 'La derivada de un producto **no** es el producto de las derivadas.' }),
    ],
  })
}

/** (a x + b) / (x + c) */
function quotientLinear(a: number, b: number, c: number, x0: number): Draft {
  const top = tx([a, 1], [b, 0])
  const bottom = minus(-c)
  const k = a * c - b
  const dfTex = `${k < 0 ? '-' : ''}\\frac{${Math.abs(k)}}{\\left(${bottom}\\right)^{2}}`
  const value = frac(k, (x0 + c) ** 2)
  return rule({
    fTex: `\\frac{${top}}{${bottom}}`, f: `(${ex([a, 1], [b, 0])})/(${bottom})`, dfTex, df: `(${k})/(${bottom})^2`, x0, value: fexpr(value), valueTex: ftex(value),
    method: 'Regla del cociente', why: 'Es una función dividida entre otra: $\\left(\\frac{u}{v}\\right)\'=\\frac{u\'v-uv\'}{v^{2}}$.',
    pts: [1.3 - c, 2.4 - c, 3.7 - c], view: [-c - 5, -c + 5, -10, 12],
    hints: ['$u$ es lo de arriba y $v$ lo de abajo.', 'El orden importa: $u\'v-uv\'$.', 'El denominador queda al cuadrado.'],
    steps: [
      S('Nombrar', 'Arriba y abajo.', [
        [`u=${top},\\quad v=${bottom}`, '$u$ es el numerador y $v$ el denominador.'],
        [`u'=${a},\\quad v'=1`, 'Derivadas de dos expresiones lineales.'],
      ]),
      S('Aplicar la regla', 'Empieza por derivar el de arriba.', [
        [`f'(x)=\\frac{${a}\\left(${bottom}\\right)-\\left(${top}\\right)\\cdot 1}{\\left(${bottom}\\right)^{2}}`, 'El paréntesis después del menos es obligatorio.'],
        [`f'(x)=${dfTex}`, 'Al distribuir, los términos con $x$ se cancelan.'],
      ]),
    ],
    lesson: 'signos',
  })
}

/** (x² + a) / (x + b) */
function quotientQuadratic(a: number, b: number, x0: number): Draft {
  const top = tx([1, 2], [a, 0])
  const bottom = minus(-b)
  const num: Term[] = [[1, 2], [2 * b, 1], [-a, 0]]
  const dfTex = `\\frac{${tx(...num)}}{\\left(${bottom}\\right)^{2}}`
  const value = frac(evalTerms(num, x0), (x0 + b) ** 2)
  return rule({
    fTex: `\\frac{${top}}{${bottom}}`, f: `(${ex([1, 2], [a, 0])})/(${bottom})`, dfTex, df: `(${ex(...num)})/(${bottom})^2`, x0, value: fexpr(value), valueTex: ftex(value),
    method: 'Regla del cociente', why: 'Cociente de polinomios: $\\left(\\frac{u}{v}\\right)\'=\\frac{u\'v-uv\'}{v^{2}}$.',
    pts: [1.3 - b, 2.4 - b, 3.7 - b], view: [-b - 6, -b + 6, -15, 18],
    hints: ['Deriva arriba y abajo por separado.', '$u\'v-uv\'$ y todo sobre $v^{2}$.', 'No desarrolles el denominador.'],
    steps: [
      S('Nombrar', 'Arriba y abajo.', [
        [`u=${top},\\quad v=${bottom}`, 'Numerador y denominador.'],
        [`u'=2x,\\quad v'=1`, 'Se deriva cada uno.'],
      ]),
      S('Aplicar la regla', 'Se reemplaza y se simplifica el numerador.', [
        [`f'(x)=\\frac{2x\\left(${bottom}\\right)-\\left(${top}\\right)}{\\left(${bottom}\\right)^{2}}`, 'El menos afecta a todo $u$.'],
        [`f'(x)=${dfTex}`, 'Se distribuye y se juntan términos semejantes.'],
      ]),
    ],
    lesson: 'signos',
  })
}

export const PRODUCT_RULE: DiffFamily = {
  T: () => product([[1, 2], [1, 0]], [[3, 1], [-2, 0]], 1),
  G1: (g) => product([[1, 2], [-g.int(1, 5), 0]], [[g.int(2, 5), 1], [g.int(1, 4), 0]], g.pick([1, -1, 2])),
  G2: (g) => quotientLinear(g.int(2, 6), g.pick([-5, -3, -1, 1]), g.int(1, 4), g.pick([0, 1, 2])),
  H1: (g) => { const b = g.int(1, 4); return quotientQuadratic(g.int(1, 6), b, other(g, 0, 3, [-b])) },
  H2: (g) => product([[g.int(1, 3), 2], [-g.int(1, 4), 1]], [[1, 3], [g.int(1, 6), 0]], g.pick([1, -1])),
}

// cadena ---------------------------------------------------------------

/** (interior)^n */
function chainPower(inner: Term[], n: number, x0: number): Draft {
  const di = dTerms(inner)
  const I = `\\left(${tx(...inner)}\\right)`
  const u0 = evalTerms(inner, x0)
  const value = n * u0 ** (n - 1) * evalTerms(di, x0)
  const simpleCoef = di.length === 1
  const dfTex = simpleCoef ? `${tx([n * di[0][0], di[0][1]])}${I}^{${n - 1}}` : `${n}${I}^{${n - 1}}\\left(${tx(...di)}\\right)`
  return rule({
    fTex: `${I}^{${n}}`, f: `(${ex(...inner)})^${n}`, dfTex, df: `${n}*(${ex(...inner)})^${n - 1}*(${ex(...di)})`, x0, value: `${value}`, valueTex: `${value}`,
    method: 'Regla de la cadena', why: 'Hay una función **dentro** de otra: se deriva la de afuera dejando lo de adentro igual y se multiplica por la derivada de lo de adentro.',
    pts: [-0.7, 0.4, 0.9], view: fit(fn(`(${ex(...inner)})^${n}`), x0 - 0.6, x0 + 0.6),
    hints: ['¿Cuál es la función de adentro?', 'Deriva la potencia sin tocar el paréntesis.', 'Multiplica por la derivada del paréntesis.'],
    steps: [
      S('Reconocer las capas', 'Adentro hay un polinomio; afuera, una potencia.', [
        [`u=${tx(...inner)},\\quad f=u^{${n}}`, 'Nombrar lo de adentro como $u$ ayuda a no olvidarlo.'],
        [`u'=${tx(...di)}`, 'Esta derivada es la que se suele olvidar.'],
      ]),
      S('Aplicar la cadena', 'Derivada de afuera por derivada de adentro.', [
        [`f'(x)=${n}u^{${n - 1}}\\cdot u'`, 'Regla de la potencia sobre $u$, multiplicada por $u\'$.'],
        [`f'(x)=${dfTex}`, 'Se vuelve a escribir $u$ en términos de $x$.'],
      ], { warn: 'Sin el factor $u\'$ la respuesta está mal.' }),
    ],
  })
}

/** √(x² + a) */
function chainRoot(a: number, x0: number): Draft {
  const inner = tx([1, 2], [a, 0])
  const n = Math.sqrt(x0 * x0 + a)
  const value = frac(x0, n)
  return rule({
    fTex: `\\sqrt{${inner}}`, f: `sqrt(${ex([1, 2], [a, 0])})`, dfTex: `\\frac{x}{\\sqrt{${inner}}}`, df: `x/sqrt(${ex([1, 2], [a, 0])})`, x0, value: fexpr(value), valueTex: ftex(value),
    method: 'Regla de la cadena', why: 'La raíz es la capa de afuera y el polinomio la de adentro.', pts: [-0.7, 0.4, 1.9], view: [-6, 6, -1, 7],
    hints: ['Escribe la raíz como potencia un medio.', 'Deriva afuera y multiplica por la derivada de adentro.', 'El $2$ se cancela.'],
    steps: [
      S('Escribir como potencia', 'La raíz cuadrada es exponente un medio.', [
        [`f(x)=\\left(${inner}\\right)^{\\frac{1}{2}}`, 'Así se puede usar la regla de la potencia.'],
      ]),
      S('Aplicar la cadena', 'Afuera por adentro.', [
        [`f'(x)=\\frac{1}{2}\\left(${inner}\\right)^{-\\frac{1}{2}}\\cdot 2x`, 'La derivada de adentro es $2x$.'],
        [`f'(x)=\\frac{x}{\\sqrt{${inner}}}`, 'Se cancela el $2$ y el exponente negativo baja como raíz.'],
      ]),
    ],
  })
}

/** 1/(x² + a)^k */
function chainReciprocal(a: number, k: number, x0: number): Draft {
  const inner = tx([1, 2], [a, 0])
  const value = frac(-2 * k * x0, (x0 * x0 + a) ** (k + 1))
  return rule({
    fTex: `\\frac{1}{\\left(${inner}\\right)^{${k}}}`, f: `1/(${ex([1, 2], [a, 0])})^${k}`, dfTex: `-\\frac{${2 * k}x}{\\left(${inner}\\right)^{${k + 1}}}`, df: `-${2 * k}*x/(${ex([1, 2], [a, 0])})^${k + 1}`, x0, value: fexpr(value), valueTex: ftex(value),
    method: 'Regla de la cadena', why: 'Escrito con exponente negativo es una potencia con algo adentro: no hace falta la regla del cociente.',
    pts: [-0.7, 0.4, 1.9], view: [-4, 4, -0.5, 1.5],
    hints: ['Sube el paréntesis con exponente negativo.', 'Regla de la potencia y cadena.', 'El exponente nuevo es $-k-1$.'],
    steps: [
      S('Exponente negativo', 'Se sube al numerador.', [[`f(x)=\\left(${inner}\\right)^{-${k}}`, 'Dividir entre una potencia es multiplicar por el exponente negativo.']]),
      S('Aplicar la cadena', 'Afuera por adentro.', [
        [`f'(x)=-${k}\\left(${inner}\\right)^{-${k + 1}}\\cdot 2x`, `Baja $-${k}$, se resta $1$ y se multiplica por $2x$.`],
        [`f'(x)=-\\frac{${2 * k}x}{\\left(${inner}\\right)^{${k + 1}}}`, 'Se ordena y el paréntesis vuelve abajo.'],
      ]),
    ],
  })
}

export const CHAIN_RULE: DiffFamily = {
  T: () => chainPower([[3, 2], [1, 0]], 5, 1),
  G1: (g) => chainPower([[g.int(2, 4), 1], [g.pick([-3, -1, 1, 5]), 0]], g.int(3, 6), g.pick([0, 1])),
  G2: (g) => chainPower([[1, 3], [-g.int(1, 4), 0]], g.int(2, 5), g.pick([1, -1])),
  H1: (g) => g.pick([() => chainRoot(16, 3), () => chainRoot(9, 4), () => chainRoot(5, 2), () => chainRoot(3, 1), () => chainRoot(7, -3)])(),
  H2: (g) => chainReciprocal(g.int(1, 5), g.int(2, 3), g.pick([1, -1])),
}

// trascendentes ---------------------------------------------------------

function trigExp(a: number, b: number): Draft {
  return rule({
    fTex: `\\sin\\left(${a}x\\right)+e^{${b}x}`, f: `sin(${a}*x)+exp(${b}*x)`, dfTex: `${a}\\cos\\left(${a}x\\right)+${b}e^{${b}x}`, df: `${a}*cos(${a}*x)+${b}*exp(${b}*x)`, x0: 0, value: `${a + b}`, valueTex: `${a + b}`,
    method: 'Seno y exponencial', why: 'Son dos funciones conocidas con algo adentro: cada una se deriva con la cadena.', pts: [-0.7, 0.4, 0.9], view: [-2, 2, -4, 8], trig: true,
    hints: ['$\\frac{d}{dx}\\sin u=\\cos u\\cdot u\'$.', '$\\frac{d}{dx}e^{u}=e^{u}\\cdot u\'$.', '$\\cos 0=1$ y $e^{0}=1$.'],
    steps: [
      S('El seno', 'Derivada del seno: coseno, por la derivada de adentro.', [[`\\frac{d}{dx}\\sin\\left(${a}x\\right)=${a}\\cos\\left(${a}x\\right)`, `La derivada de $${a}x$ es $${a}$.`]]),
      S('La exponencial', '$e^{u}$ se deriva como ella misma, por la derivada del exponente.', [[`\\frac{d}{dx}e^{${b}x}=${b}e^{${b}x}`, `La derivada del exponente $${b}x$ es $${b}$.`]]),
      S('Sumar', 'La derivada de una suma es la suma de las derivadas.', [[`f'(x)=${a}\\cos\\left(${a}x\\right)+${b}e^{${b}x}`, 'Se juntan los dos resultados.']]),
    ],
    lesson: 'trig',
  })
}

function cosLog(a: number, b: number): Draft {
  return rule({
    fTex: `${a}\\cos x+${b}\\ln x`, f: `${a}*cos(x)+${b}*log(x)`, dfTex: `-${a}\\sin x+\\frac{${b}}{x}`, df: `-${a}*sin(x)+${b}/x`, x0: 1, value: `-${a}*sin(1)+${b}`, valueTex: `-${a}\\sin 1+${b}`,
    method: 'Coseno y logaritmo', why: 'Dos derivadas de tabla: la del coseno (con signo menos) y la del logaritmo natural.', pts: [0.6, 1.4, 2.7], view: [0.1, 7, -8, 10], trig: true,
    hints: ['La derivada del coseno es **menos** seno.', '$\\frac{d}{dx}\\ln x=\\frac{1}{x}$.', 'Calculadora en radianes para $\\sin 1$.'],
    steps: [
      S('Derivar cada término', 'Dos reglas de tabla.', [
        [`\\frac{d}{dx}\\left(${a}\\cos x\\right)=-${a}\\sin x`, 'El número se conserva y el coseno deriva en menos seno.'],
        [`\\frac{d}{dx}\\left(${b}\\ln x\\right)=\\frac{${b}}{x}`, 'El logaritmo natural deriva en uno sobre $x$.'],
      ]),
      S('Juntar', 'Se suman.', [[`f'(x)=-${a}\\sin x+\\frac{${b}}{x}`, 'Esa es la derivada completa.']]),
    ],
    lesson: 'trig',
  })
}

function xExp(a: number): Draft {
  return rule({
    fTex: `x\\,e^{${a}x}`, f: `x*exp(${a}*x)`, dfTex: `e^{${a}x}\\left(1${a < 0 ? a : `+${a}`}x\\right)`, df: `exp(${a}*x)*(1+(${a})*x)`, x0: 0, value: '1', valueTex: '1',
    method: 'Producto con exponencial', why: 'Es $x$ multiplicada por una exponencial: regla del producto y, dentro de ella, la cadena.', pts: [-0.7, 0.4, 0.9], view: [-3, 2, -3, 6],
    hints: ['$u=x$ y $v=e^{ax}$.', '$v\'$ necesita la cadena.', 'Saca la exponencial como factor común.'],
    steps: [
      S('Nombrar', 'Los dos factores.', [
        [`u=x,\\quad v=e^{${a}x}`, 'Es un producto, no una composición.'],
        [`u'=1,\\quad v'=${a}e^{${a}x}`, 'La exponencial lleva el factor del exponente.'],
      ]),
      S('Regla del producto', 'Se arma y se factoriza.', [
        [`f'(x)=1\\cdot e^{${a}x}+x\\cdot\\left(${a}e^{${a}x}\\right)`, 'Se reemplaza en $u\'v+uv\'$.'],
        [`f'(x)=e^{${a}x}\\left(1${a < 0 ? a : `+${a}`}x\\right)`, 'La exponencial está en los dos términos.'],
      ]),
    ],
    lesson: 'logs',
  })
}

function logChain(a: number, x0: number): Draft {
  const inner = tx([1, 2], [a, 0])
  const value = frac(2 * x0, x0 * x0 + a)
  return rule({
    fTex: `\\ln\\left(${inner}\\right)`, f: `log(${ex([1, 2], [a, 0])})`, dfTex: `\\frac{2x}{${inner}}`, df: `2*x/(${ex([1, 2], [a, 0])})`, x0, value: fexpr(value), valueTex: ftex(value),
    method: 'Logaritmo con la cadena', why: '$\\frac{d}{dx}\\ln u=\\frac{u\'}{u}$: la derivada de adentro, sobre lo de adentro.', pts: [-0.7, 0.4, 1.9], view: [-6, 6, -1, 5],
    hints: ['¿Qué hay dentro del logaritmo?', 'Deriva eso.', 'Ponlo sobre lo de adentro.'],
    steps: [
      S('Identificar lo de adentro', 'El argumento del logaritmo.', [
        [`u=${inner},\\quad u'=2x`, 'Se nombra y se deriva.'],
      ]),
      S('Aplicar la regla', '$\\frac{u\'}{u}$.', [[`f'(x)=\\frac{2x}{${inner}}`, 'Derivada de adentro arriba, lo de adentro abajo.']]),
    ],
    lesson: 'logs',
  })
}

function expCos(a: number, b: number): Draft {
  const B = `${b}x`
  return rule({
    fTex: `e^{${a}x}\\cos\\left(${B}\\right)`, f: `exp(${a}*x)*cos(${b}*x)`, dfTex: `e^{${a}x}\\left(${a}\\cos\\left(${B}\\right)-${b}\\sin\\left(${B}\\right)\\right)`, df: `exp(${a}*x)*(${a}*cos(${b}*x)-${b}*sin(${b}*x))`, x0: 0, value: `${a}`, valueTex: `${a}`,
    method: 'Producto y cadena juntos', why: 'Un producto de dos funciones que a su vez tienen algo adentro.', pts: [-0.7, 0.4, 0.9], view: [-2, 2, -5, 8], trig: true,
    hints: ['Primero identifica el producto.', 'Cada factor se deriva con la cadena.', 'Factoriza la exponencial.'],
    steps: [
      S('Derivar los factores', 'Cada uno con la cadena.', [
        [`u=e^{${a}x},\\quad u'=${a}e^{${a}x}`, 'La exponencial por la derivada de su exponente.'],
        [`v=\\cos\\left(${B}\\right),\\quad v'=-${b}\\sin\\left(${B}\\right)`, 'El coseno deriva en menos seno, por la derivada del ángulo.'],
      ]),
      S('Regla del producto', 'Se arma y se factoriza.', [
        [`f'(x)=${a}e^{${a}x}\\cos\\left(${B}\\right)-${b}e^{${a}x}\\sin\\left(${B}\\right)`, 'Se reemplaza en $u\'v+uv\'$.'],
        [`f'(x)=e^{${a}x}\\left(${a}\\cos\\left(${B}\\right)-${b}\\sin\\left(${B}\\right)\\right)`, 'La exponencial sale como factor.'],
      ]),
    ],
    lesson: 'trig',
  })
}

export const TRANSCENDENTAL: DiffFamily = {
  T: () => trigExp(3, 2),
  G1: (g) => cosLog(g.int(2, 6), g.int(2, 7)),
  G2: (g) => xExp(g.pick([2, 3, 4, -1, -2])),
  H1: (g) => logChain(g.int(1, 6), g.pick([1, 2, 3])),
  H2: (g) => expCos(g.int(2, 4), g.int(2, 5)),
}
