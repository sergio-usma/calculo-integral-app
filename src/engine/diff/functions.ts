/* Fundamentos: analizar una función, construir cuadráticas, problemas con parábolas y relaciones. */
import type { Draft } from '../integrals'
import type { Ask, Step } from '../types'
import { S, draft, ex, fexpr, fit, frac, ftex, line, minus, other, square, tx } from './common'
import type { DiffFamily } from './common'
import { fmtNum, fn } from '../util'
import type { Frac } from '../util'

const num = (id: string, label: string, prompt: string, answer: string, hints: string[], explain: string, lesson = 'funciones', final = true): Ask => ({ id, label, prompt, type: 'num', answer, hints, explain, lesson, final })

const pick = (id: string, label: string, prompt: string, choices: string[], hints: string[], explain: string, lesson = 'funciones'): Ask => ({ id, label, prompt, type: 'choice', answer: '0', choices, correct: 0, hints, explain, lesson })

const signed = (n: number) => (n === 0 ? '' : n > 0 ? `+${n}` : `${n}`)

// ------------------------------------------------------------------ recta

/** y = m x + b con corte entero en el eje X. */
function straight(m: number, z: number, general = false): Draft {
  const b = -m * z
  const f = ex([m, 1], [b, 0])
  const fTex = tx([m, 1], [b, 0])
  const statement = general ? `${-m === 1 ? '' : -m === -1 ? '-' : -m}x+y=${b}` : `f(x)=${fTex}`
  const steps: Step[] = [
    ...(general ? [S('Despejar $y$', 'Con $y$ sola se leen la pendiente y el corte.', [[`y=${fTex}`, 'El término con $x$ pasa al otro lado cambiando de signo.']])] : []),
    S('Pendiente', 'En $y=mx+b$, el número que multiplica a $x$ es la pendiente.', [[`m=${m}`, m > 0 ? 'Positiva: la recta sube hacia la derecha.' : 'Negativa: la recta baja hacia la derecha.']]),
    S('Cortes con los ejes', 'En el eje $Y$ se cumple $x=0$; en el eje $X$ se cumple $y=0$.', [
      [`f(0)=${b}`, 'Corte con el eje $Y$: queda el término independiente.'],
      [`${fTex}=0\\ \\Rightarrow\\ x=${z}`, 'Corte con el eje $X$: se iguala a cero y se despeja.'],
    ]),
    S('Dominio y rango', 'Una recta inclinada recorre todos los valores.', [[`\\text{Dom}=\\mathbb{R},\\quad\\text{Ran}=\\mathbb{R}`, 'Entra cualquier número y puede salir cualquier número.']]),
  ]
  return draft({
    title: 'Análisis de una recta',
    statement,
    task: 'Halla la **pendiente** y los **cortes** con los ejes.',
    method: 'Leer la forma $y=mx+b$',
    methodWhy: 'Toda la información de una recta está en dos números: la pendiente $m$ y el corte $b$.',
    steps,
    answer: `m=${m},\\quad (0,${b}),\\quad (${z},0)`,
    verification: [`f(${z})=0`],
    hints: ['Deja $y$ sola.', 'La pendiente multiplica a $x$.', 'Para cada corte, la otra variable vale cero.'],
    diff: { kind: 'function', f, zeros: [z], y0: b },
    asks: [
      pick('forma', 'Crece o decrece', '¿La función crece o decrece?', m > 0 ? ['Crece', 'Decrece', 'Es constante'] : ['Decrece', 'Crece', 'Es constante'], ['Mira el signo de la pendiente.', 'Avanza hacia la derecha y observa.', 'Positiva sube.'], 'El signo de $m$ lo decide.', 'rectas'),
      num('m', 'Pendiente', '¿Cuál es la **pendiente**?', `${m}`, ['Escribe la recta como $y=mx+b$.', 'Es el coeficiente de $x$.', 'Incluye el signo.'], 'Cuánto cambia $y$ por cada unidad de $x$.', 'rectas'),
      num('y0', 'Corte con el eje $Y$: $y=$', '¿En qué valor de $y$ corta al eje $Y$?', `${b}`, ['Haz $x=0$.', 'Queda un solo número.', 'Es $b$.'], 'Es $f(0)$.', 'rectas'),
      num('zero', 'Corte con el eje $X$: $x=$', '¿En qué valor de $x$ corta al eje $X$?', `${z}`, ['Haz $y=0$.', 'Despeja $x$.', 'Pasa el número y divide.'], 'Es la raíz de la función.', 'despejar'),
    ],
    plot: { curves: [{ expr: f, label: `$y=${fTex}$`, color: 'blue' }], points: [{ x: 0, y: b, label: 'corte Y' }, { x: z, y: 0, label: 'corte X' }], view: fit(fn(f), Math.min(z, 0) - 3, Math.max(z, 0) + 3) },
  })
}

/** Recta por dos puntos. */
function twoPoints(x1: number, y1: number, m: number, dx: number): Draft {
  const x2 = x1 + dx
  const y2 = y1 + m * dx
  const l = line(frac(m), x1, y1)
  return draft({
    title: 'Recta por dos puntos',
    statement: `\\begin{gathered}P=\\left(${x1},\\,${y1}\\right)\\\\Q=\\left(${x2},\\,${y2}\\right)\\end{gathered}`,
    task: 'Halla la **pendiente** y la **ecuación** de la recta que pasa por $P$ y $Q$.',
    method: 'Pendiente y punto-pendiente',
    methodWhy: 'Con dos puntos se calcula la pendiente; con ella y uno de los puntos sale la ecuación.',
    steps: [
      S('Pendiente', 'Cambio en $y$ sobre cambio en $x$.', [[`m=\\frac{${y2}-\\left(${y1}\\right)}{${x2}-\\left(${x1}\\right)}=${m}`, 'Se restan en el mismo orden arriba y abajo.']]),
      S('Punto-pendiente', 'Se usa cualquiera de los dos puntos.', [
        [`y-\\left(${y1}\\right)=${m}\\left(x-\\left(${x1}\\right)\\right)`, 'Se reemplazan el punto $P$ y la pendiente.'],
        [`y=${l.tex}`, 'Se distribuye y se despeja $y$.'],
      ]),
    ],
    answer: `y=${l.tex}`,
    verification: [`${m}\\cdot\\left(${x2}\\right)${signed(y1 - m * x1)}=${y2}`],
    hints: ['Primero la pendiente.', 'Usa $y-y_{1}=m\\left(x-x_{1}\\right)$.', 'Comprueba con el otro punto.'],
    diff: { kind: 'function', f: l.expr, zeros: [], y0: y1 - m * x1, points: [[x1, y1], [x2, y2]] },
    asks: [
      num('m', 'Pendiente', '¿Cuál es la **pendiente**?', `${m}`, ['Resta las $y$.', 'Resta las $x$.', 'Divide.'], 'Es el cambio de $y$ por unidad de $x$.', 'rectas'),
      { id: 'recta', label: 'Ecuación: $y=$', prompt: 'Escribe la ecuación de la recta (lo que va después de $y=$).', type: 'expr', answer: l.expr, hints: ['Punto-pendiente.', 'Distribuye.', 'Despeja $y$.'], explain: 'Pasa por los dos puntos.', final: true, lesson: 'rectas' },
    ],
    plot: { curves: [{ expr: l.expr, label: 'recta', color: 'blue' }], points: [{ x: x1, y: y1, label: 'P' }, { x: x2, y: y2, label: 'Q' }], view: square((x1 + x2) / 2, (y1 + y2) / 2, Math.max(6, Math.abs(y2 - y1), Math.abs(dx) * 1.5)) },
  })
}

export const LINES: DiffFamily = {
  T: () => straight(2, 2),
  G1: (g) => straight(g.int(2, 5), other(g, -5, 5, [0])),
  G2: (g) => straight(-g.int(2, 5), other(g, -5, 5, [0])),
  H1: (g) => straight(g.pick([-4, -3, -2, 2, 3, 4]), other(g, -4, 4, [0]), true),
  H2: (g) => twoPoints(g.int(-4, 2), g.int(-5, 5), g.pick([-3, -2, 2, 3]), g.int(1, 4)),
}

// ------------------------------------------------------------------ parábola

const ft = (a: Frac) => ftex(a)

/** y = a x² + b x + c, con sus raíces si las tiene (como fracciones). */
function parabola(a: Frac, b: Frac, c: Frac, zeros: Frac[]): Draft {
  const val = (q: Frac) => q.n / q.d
  const [A, B, C] = [val(a), val(b), val(c)]
  const coef = (q: Frac, body: string, first = false) => {
    if (q.n === 0) return ''
    const sign = q.n < 0 ? '-' : first ? '' : '+'
    const mag = { n: Math.abs(q.n), d: q.d }
    const shown = body && mag.n === 1 && mag.d === 1 ? '' : ft(mag)
    return `${sign}${shown}${body}`
  }
  const fTex = `${coef(a, 'x^{2}', true)}${coef(b, 'x')}${coef(c, '')}`
  const f = `(${fexpr(a)})*x^2+(${fexpr(b)})*x+(${fexpr(c)})`
  const h = frac(-b.n * a.d, 2 * a.n * b.d)
  const H = val(h) + 0 // sin el «-0» de las fracciones
  const K = A * H * H + B * H + C
  const k = frac(Math.round(K * 16), 16)
  const delta = frac(Math.round((B * B - 4 * A * C) * 16), 16)
  const up = A > 0
  const range = up ? `[${ft(k)},\\ \\infty)` : `(-\\infty,\\ ${ft(k)}]`
  const cuts = zeros.map(val).sort((x, y) => x - y)
  const sorted = [...zeros].sort((x, y) => val(x) - val(y))
  const span = Math.max(3, cuts.length ? Math.abs(cuts[cuts.length - 1] - cuts[0]) : 3)
  const rows: [string, string][] =
    sorted.length === 2
      ? [[`x=\\frac{-b\\pm\\sqrt{\\Delta}}{2a}`, 'Fórmula general, útil cuando no se ve la factorización.'], [`x_{1}=${ft(sorted[0])},\\quad x_{2}=${ft(sorted[1])}`, 'Son los dos puntos donde la parábola cruza el eje $X$.']]
      : sorted.length === 1
        ? [[`x=-\\frac{b}{2a}=${ft(sorted[0])}`, 'Con discriminante cero hay un solo corte: el propio vértice.']]
        : [[`\\Delta<0`, 'La raíz de un número negativo no es real: la parábola no toca el eje $X$.']]
  return draft({
    title: 'Elementos de una parábola',
    statement: `f(x)=${fTex}`,
    task: 'Halla el **vértice**, los **cortes** con los ejes, el eje de simetría y el rango.',
    method: 'Vértice y discriminante',
    methodWhy: 'El signo de $a$ dice hacia dónde abre, el vértice es el punto más bajo o más alto y el discriminante cuenta los cortes con el eje $X$.',
    steps: [
      S('Identificar los coeficientes', 'En $ax^{2}+bx+c$.', [[`a=${ft(a)},\\quad b=${ft(b)},\\quad c=${ft(c)}`, `Como $a${up ? '>' : '<'}0$, la parábola abre hacia ${up ? 'arriba' : 'abajo'}.`]]),
      S('Vértice', '$x_{v}=-\\frac{b}{2a}$ y después se evalúa.', [
        [`x_{v}=-\\frac{b}{2a}=${ft(h)}`, 'Es también el eje de simetría.'],
        [`y_{v}=f\\left(${ft(h)}\\right)=${ft(k)}`, `El vértice es el punto ${up ? 'mínimo' : 'máximo'}.`],
      ]),
      S('Corte con el eje $Y$', 'Se hace $x=0$.', [[`f(0)=${ft(c)}`, 'Queda el término independiente.']]),
      S('Cortes con el eje $X$', 'El discriminante dice cuántos hay.', [[`\\Delta=b^{2}-4ac=${ft(delta)}`, 'Positivo: dos cortes. Cero: uno. Negativo: ninguno.'], ...rows]),
      S('Dominio y rango', 'La parábola llega solo hasta la altura del vértice.', [[`\\text{Dom}=\\mathbb{R},\\quad\\text{Ran}=${range}`, `El rango ${up ? 'empieza' : 'termina'} en la coordenada $y$ del vértice.`]]),
    ],
    answer: `V=\\left(${ft(h)},\\,${ft(k)}\\right),\\quad\\text{Ran}=${range}`,
    verification: [`f\\left(${ft(h)}\\right)=${ft(k)}`],
    hints: ['Escribe $a$, $b$ y $c$ con sus signos.', 'Calcula $-\\frac{b}{2a}$.', 'Evalúa la función para la altura.'],
    diff: { kind: 'function', f, zeros: cuts, y0: C, vertex: [H, K] },
    asks: [
      pick('abre', 'Concavidad', '¿Hacia dónde abre?', up ? ['Hacia arriba', 'Hacia abajo'] : ['Hacia abajo', 'Hacia arriba'], ['Mira el signo de $a$.', '$a$ acompaña a $x^{2}$.', 'Positivo: hacia arriba.'], 'El signo de $a$ decide.', 'cuadratica'),
      num('vx', 'Vértice: $x=$', 'Coordenada $x$ del **vértice**.', fexpr(h), ['$-\\frac{b}{2a}$.', 'Cuida los signos.', 'Puede ser fracción.'], 'Es el eje de simetría.', 'cuadratica'),
      num('vy', 'Vértice: $y=$', 'Coordenada $y$ del **vértice**.', fexpr(k), ['Reemplaza $x_{v}$ en la función.', 'Usa paréntesis.', 'Puede ser fracción.'], `Es el valor ${up ? 'mínimo' : 'máximo'}.`, 'cuadratica'),
      num('y0', 'Corte con el eje $Y$: $y=$', '¿En qué $y$ corta al eje $Y$?', fexpr(c), ['Haz $x=0$.', 'Queda un término.', 'Es $c$.'], 'Es $f(0)$.', 'cuadratica', false),
      pick('cuantos', 'Cortes con el eje $X$', '¿Cuántas veces corta al eje $X$?', [['Ninguna', 'Una', 'Dos'][sorted.length], ...['Ninguna', 'Una', 'Dos'].filter((_, i) => i !== sorted.length)], ['Calcula el discriminante.', '$b^{2}-4ac$.', 'Mira su signo.'], 'El discriminante lo dice sin resolver.', 'cuadratica'),
      ...(sorted.length ? [{ id: 'zeros', label: 'Cortes con $X$ (de menor a mayor)', prompt: 'Escribe los **cortes** con el eje $X$, de menor a mayor, separados por punto y coma.', type: 'nums' as const, answer: sorted.map(fexpr).join('; '), hints: ['Iguala a cero.', 'Factoriza o usa la fórmula general.', 'Ordena los valores.'], explain: 'Son las raíces.', final: true, lesson: 'factorizar' }] : []),
    ],
    plot: { curves: [{ expr: f, label: '$y=f(x)$', color: 'blue' }], points: [{ x: H, y: K, label: 'V' }, ...cuts.map((x) => ({ x, y: 0, label: '' }))], view: fit(fn(f), H - span, H + span) },
  })
}

const whole = (a: number, b: number, c: number, zeros: number[]) => parabola(frac(a), frac(b), frac(c), zeros.map((z) => frac(z)))

export const PARABOLA: DiffFamily = {
  T: () => whole(1, -6, 5, [1, 5]),
  G1: (g) => { const h = other(g, -6, 6, [0]); const a = g.pick([1, 2]); return whole(a, -2 * a * h, a * h * h, [h]) },
  G2: (g) => { const r1 = g.int(-6, 0); const r2 = r1 + 2 * g.int(1, 4); const a = g.pick([1, -1, 2, -2]); return whole(a, -a * (r1 + r2), a * r1 * r2, [r1, r2]) },
  H1: (g) => { const h = other(g, -4, 4, [0]); const a = g.pick([1, -1, 2]); const k = Math.sign(a) * g.int(1, 6); return whole(a, -2 * a * h, a * h * h + k, []) },
  H2: (g) => g.pick([
    () => parabola(frac(1), frac(2), frac(-5, 4), [frac(-5, 2), frac(1, 2)]),
    () => parabola(frac(2), frac(5), frac(3), [frac(-3, 2), frac(-1)]),
    () => parabola(frac(-2), frac(-6), frac(0), [frac(-3), frac(0)]),
    () => parabola(frac(1, 2), frac(0), frac(1), []),
    () => parabola(frac(-1), frac(7), frac(30), [frac(-3), frac(10)]),
  ])(),
}

// ------------------------------------------------------------------ construir la cuadrática

function build(q: { statement: string; given: string; steps: Step[]; a: number; h: number; k: number }): Draft {
  const { a, h, k } = q
  const f = ex([a, 2], [-2 * a * h, 1], [a * h * h + k, 0])
  const fTex = tx([a, 2], [-2 * a * h, 1], [a * h * h + k, 0])
  const A = a === 1 ? '' : a === -1 ? '-' : `${a}`
  const canon = `${A}\\left(${minus(h)}\\right)^{2}${signed(k)}`
  return draft({
    title: 'Construir una función cuadrática',
    statement: q.statement,
    task: `${q.given} Halla la función cuadrática.`,
    method: 'Forma canónica',
    methodWhy: 'Cuando se conoce el vértice, $f(x)=a\\left(x-h\\right)^{2}+k$ ya trae media respuesta: solo falta el número que no se conoce.',
    steps: [
      ...q.steps,
      S('Desarrollar', 'Se expande para llegar a la forma $ax^{2}+bx+c$.', [
        [`f(x)=${canon}`, 'Forma canónica con los tres números ya conocidos.'],
        [`f(x)=${fTex}`, 'Se desarrolla el cuadrado, se multiplica por $a$ y se suma $k$.'],
      ]),
    ],
    answer: `f(x)=${fTex}`,
    verification: [`f(${h})=${k}`],
    hints: ['Escribe $a\\left(x-h\\right)^{2}+k$.', 'Usa el dato extra para hallar lo que falta.', 'Comprueba el vértice.'],
    diff: { kind: 'function', f, zeros: [], y0: a * h * h + k, vertex: [h, k] },
    asks: [
      num('a', 'Coeficiente $a$', '¿Cuánto vale $a$?', `${a}`, ['Usa el dato del punto o la raíz.', 'Reemplaza en la forma canónica.', 'Despeja $a$.'], '$a$ decide la apertura y lo estrecha que es.', 'cuadratica', false),
      { id: 'f', label: 'Función: $f(x)=$', prompt: 'Escribe la función cuadrática (puedes dejarla en forma canónica).', type: 'expr', answer: f, hints: ['Forma canónica.', 'El signo de $h$ cambia dentro del paréntesis.', 'Comprueba $f(h)=k$.'], explain: 'Se acepta cualquier forma equivalente.', final: true, lesson: 'cuadratica' },
    ],
    plot: { curves: [{ expr: f, label: '$y=f(x)$', color: 'blue' }], points: [{ x: h, y: k, label: 'V' }], view: fit(fn(f), h - 5, h + 5) },
  })
}

const vertexAndA = (a: number, h: number, k: number) =>
  build({
    statement: `V=\\left(${h},\\,${k}\\right),\\quad a=${a}`,
    given: 'Se conocen el **vértice** y el coeficiente principal.',
    a, h, k,
    steps: [S('Reemplazar', 'El vértice es $\\left(h,k\\right)$.', [[`h=${h},\\quad k=${k},\\quad a=${a}`, 'Se identifican los tres datos de la forma canónica.']])],
  })

const rootsAndA = (a: number, r1: number, r2: number) => {
  const h = (r1 + r2) / 2
  const k = a * (h - r1) * (h - r2)
  return build({
    statement: `\\begin{gathered}\\text{cortes }\\left(${r1},0\\right),\\ \\left(${r2},0\\right)\\\\a=${a}\\end{gathered}`,
    given: 'Se conocen los **cortes con el eje X** y el coeficiente principal.',
    a, h, k,
    steps: [S('Usar las raíces', 'El vértice queda a la mitad de los dos cortes.', [
      [`f(x)=${a}\\left(${minus(r1)}\\right)\\left(${minus(r2)}\\right)`, 'Forma factorizada.'],
      [`h=\\frac{${r1}+\\left(${r2}\\right)}{2}=${h}`, 'Por simetría, la mitad entre las raíces.'],
      [`k=f(${h})=${k}`, 'Se evalúa en esa mitad.'],
    ])],
  })
}

const vertexAndPoint = (a: number, h: number, k: number, x: number) => {
  const y = a * (x - h) ** 2 + k
  return build({
    statement: `V=\\left(${h},\\,${k}\\right),\\quad P=\\left(${x},\\,${y}\\right)`,
    given: 'Se conocen el **vértice** y un punto por donde pasa.',
    a, h, k,
    steps: [S('Hallar $a$ con el punto', 'El punto debe cumplir la ecuación.', [
      [`${y}=a\\left(${x}-\\left(${h}\\right)\\right)^{2}${signed(k)}`, 'Se reemplazan $x$ e $y$ del punto.'],
      [`${y - k}=a\\cdot ${(x - h) ** 2}`, 'Se pasa $k$ al otro lado y se calcula el cuadrado.'],
      [`a=${a}`, 'Se divide: ya están los tres números.'],
    ])],
  })
}

const maximumAndRoot = (h: number, k: number, d: number) => {
  const a = -k / (d * d)
  const root = h + d
  return build({
    statement: `\\begin{gathered}f_{\\text{máx}}=${k}\\ \\text{en }x=${h}\\\\\\text{raíz }x=${root}\\end{gathered}`,
    given: 'Se conocen el **valor máximo**, dónde ocurre y una raíz.',
    a, h, k,
    steps: [S('Leer el vértice', 'El máximo es la altura del vértice.', [
      [`V=\\left(${h},\\,${k}\\right)`, 'Dónde ocurre es $h$; cuánto vale es $k$.'],
      [`0=a\\left(${root}-\\left(${h}\\right)\\right)^{2}${signed(k)}`, 'En una raíz la función vale cero.'],
      [`a=${a}`, 'Se despeja: debe ser negativo porque hay un máximo.'],
    ])],
  })
}

export const BUILD_QUADRATIC: DiffFamily = {
  T: () => vertexAndA(-2, -3, 2),
  G1: (g) => vertexAndA(g.pick([-3, -2, -1, 2, 3]), other(g, -5, 5, [0]), g.int(-6, 6)),
  G2: (g) => { const r1 = g.int(-6, 0); return rootsAndA(g.pick([-2, -1, 1, 2]), r1, r1 + 2 * g.int(1, 4)) },
  H1: (g) => { const h = other(g, -4, 4, [0]); return vertexAndPoint(g.pick([-2, -1, 1, 2, 3]), h, g.int(-12, 6), h + g.pick([1, 2, 3, -2])) },
  H2: (g) => { const d = g.int(2, 4); return maximumAndRoot(other(g, -5, 5, [0]), d * d * g.int(1, 3), d * g.pick([1, -1])) },
}

// ------------------------------------------------------------------ problemas con parábolas

interface Problem_ {
  task: string
  statement: string
  /** Letra de la variable en el enunciado. */
  fTex: string
  f: string
  vertex: [number, number]
  zero?: number
  expand: [string, string][]
  meanX: string
  meanY: string
  zeroAsk?: string
  domain: [number, number]
}

function applied(q: Problem_): Draft {
  const [h, k] = q.vertex
  return draft({
    title: 'Problema con una parábola',
    statement: q.statement,
    task: q.task,
    method: 'El máximo está en el vértice',
    methodWhy: 'El modelo es una parábola que abre hacia abajo ($a<0$): su punto más alto es el vértice.',
    steps: [
      S('El modelo', 'Se escribe como $ax^{2}+bx+c$.', q.expand),
      S('Vértice', '$x_{v}=-\\frac{b}{2a}$.', [
        [`x_{v}=${fmtNum(h, 4)}`, q.meanX],
        [`y_{v}=f\\left(${fmtNum(h, 4)}\\right)=${fmtNum(k, 4)}`, q.meanY],
      ]),
      ...(q.zero !== undefined ? [S('Cuándo vale cero', 'Se resuelve la ecuación y se toma la solución que tiene sentido.', [[`f(x)=0\\ \\Rightarrow\\ x=${fmtNum(q.zero, 4)}`, 'La otra solución es negativa y en el problema no existe.']])] : []),
    ],
    answer: `x=${fmtNum(h, 4)},\\quad f_{\\text{máx}}=${fmtNum(k, 4)}${q.zero !== undefined ? `,\\quad f=0\\ \\text{en }x=${fmtNum(q.zero, 4)}` : ''}`,
    verification: [`f\\left(${fmtNum(h, 4)}\\right)=${fmtNum(k, 4)}`],
    hints: ['Escribe la función en la forma $ax^{2}+bx+c$.', 'Usa $-\\frac{b}{2a}$.', 'La pregunta puede pedir $x$, el valor máximo o ambos.'],
    diff: { kind: 'function', f: q.f, zeros: q.zero !== undefined ? [q.zero] : [], y0: fn(q.f)(0), vertex: q.vertex },
    asks: [
      num('xv', 'Dónde ocurre el máximo: $x=$', '¿En qué valor de $x$ ocurre el máximo?', fmtNum(h, 6), ['Es el vértice.', '$-\\frac{b}{2a}$.', 'Cuida los signos.'], q.meanX, 'cuadratica'),
      num('yv', 'Valor máximo', '¿Cuál es el **valor máximo**?', fmtNum(k, 6), ['Evalúa la función en el vértice.', 'Usa paréntesis.', 'Escribe el número.'], q.meanY, 'cuadratica'),
      ...(q.zero !== undefined ? [num('cero', 'Cuándo vale cero: $x=$', q.zeroAsk!, fmtNum(q.zero, 6), ['Iguala a cero.', 'Fórmula general o factorización.', 'Toma la solución positiva.'], 'La solución negativa no tiene sentido aquí.', 'factorizar')] : []),
    ],
    plot: { curves: [{ expr: q.f, label: '$y=f(x)$', color: 'blue' }], points: [{ x: h, y: k, label: 'V' }], view: fit(fn(q.f), q.domain[0], q.domain[1]) },
  })
}

function areaProblem(p: number, q: number): Draft {
  const h = (q - p) / 2
  const k = (h + p) * (q - h)
  return applied({
    statement: `A(x)=\\left(x+${p}\\right)\\left(${q}-x\\right)`,
    task: `Un rectángulo mide $x+${p}$ de largo y $${q}-x$ de ancho. ¿Qué valor de $x$ da el área máxima y cuánto vale?`,
    fTex: '', f: `(x+${p})*(${q}-x)`, vertex: [h, k], domain: [-p, q],
    expand: [[`A(x)=${tx([-1, 2], [q - p, 1], [p * q, 0])}`, 'Se multiplica término por término.']],
    meanX: 'Con ese valor el área es la mayor posible.', meanY: 'El rectángulo se vuelve un cuadrado.',
  })
}

function revenueProblem(price: number, top: number): Draft {
  const h = top / 2
  const k = price * h * h
  return applied({
    statement: `I(x)=${price}\\left(${top}-x\\right)x`,
    task: `El ingreso mensual de un servicio, cuando la tarifa es $x$ dólares, es $I(x)=${price}\\left(${top}-x\\right)x$. ¿Qué tarifa da el mayor ingreso y cuál es?`,
    fTex: '', f: `${price}*(${top}-x)*x`, vertex: [h, k], domain: [0, top],
    expand: [[`I(x)=-${price}x^{2}+${price * top}x`, 'Se distribuye el número y la letra.']],
    meanX: 'Es la tarifa que conviene cobrar.', meanY: 'Es el mayor ingreso mensual posible.',
  })
}

function powerProblem(v: number, R: number): Draft {
  const h = v / (2 * R)
  const k = (v * v) / (4 * R)
  return applied({
    statement: `W(x)=${v}x-${R}x^{2}`,
    task: `La potencia de un circuito de $${v}$ voltios con resistencia de $${R}$ ohmios es $W=${v}x-${R}x^{2}$, donde $x$ es la corriente. ¿Qué corriente da la potencia máxima y cuál es?`,
    fTex: '', f: `${v}*x-${R}*x^2`, vertex: [h, k], domain: [0, v / R],
    expand: [[`W(x)=-${R}x^{2}+${v}x`, 'Se ordena de mayor a menor potencia.']],
    meanX: 'Es la corriente que aprovecha al máximo el circuito.', meanY: 'Es la mayor potencia que puede entregar.',
  })
}

/** h(t) = −16(t − t1)(t + t2), con alturas y tiempos limpios. */
function trajectory(g: number, t1: number, t2: number): Draft {
  const b = g * (t1 - t2)
  const c = g * t1 * t2
  const h = b / (2 * g)
  const k = -g * h * h + b * h + c
  return applied({
    statement: `h(t)=-${g}t^{2}${b < 0 ? b : `+${b}`}t+${c}`,
    task: `Una pelota sigue la altura $h(t)=-${g}t^{2}${b < 0 ? b : `+${b}`}t+${c}$, con $t$ en segundos (en las respuestas, $x$ es el tiempo). Halla cuándo alcanza la altura máxima, cuál es y cuándo llega al suelo.`,
    fTex: '', f: `-${g}*x^2+(${b})*x+${c}`, vertex: [h, k], zero: t1, domain: [0, t1],
    expand: [[`h(t)=-${g}t^{2}${b < 0 ? b : `+${b}`}t+${c}`, 'Ya viene en la forma que se necesita.']],
    meanX: 'Es el instante en que deja de subir y empieza a bajar.', meanY: 'Es la mayor altura que alcanza.',
    zeroAsk: '¿Cuántos segundos tarda en **llegar al suelo**?',
  })
}

function population(k_: number, a: number, b: number): Draft {
  const h = (b - a) / 2
  const k = k_ * (h + a) * (b - h)
  return applied({
    statement: `P(x)=-${k_}\\left(x+${a}\\right)\\left(x-${b}\\right)`,
    task: `La cantidad de abejas de una colmena $x$ días después de empezar a contar es $P(x)=-${k_}\\left(x+${a}\\right)\\left(x-${b}\\right)$. ¿Qué día hay más abejas, cuántas son y en qué día desaparecen?`,
    fTex: '', f: `-${k_}*(x+${a})*(x-${b})`, vertex: [h, k], zero: b, domain: [0, b],
    expand: [[`P(x)=${tx([-k_, 2], [k_ * (b - a), 1], [k_ * a * b, 0])}`, 'Se multiplican los dos paréntesis y después por el número.']],
    meanX: 'Es el día con la población más grande.', meanY: 'Es la mayor cantidad de abejas.',
    zeroAsk: '¿En qué día la población llega a **cero**?',
  })
}

export const APPLIED_QUADRATIC: DiffFamily = {
  T: () => areaProblem(3, 11),
  G1: (g) => revenueProblem(g.pick([5, 10, 20, 50]), 2 * g.int(40, 200)),
  G2: (g) => { const R = g.int(2, 12); return powerProblem(2 * R * g.int(2, 10), R) },
  H1: (g) => { const t2 = g.int(1, 3); return trajectory(g.pick([5, 16]), t2 + 2 * g.int(1, 3), t2) },
  H2: (g) => { const a = 2 * g.int(5, 12); return population(g.int(2, 6), a, a + 2 * g.int(15, 40)) },
}

// ------------------------------------------------------------------ raíz

function rootFunction(q: { statement: string; fTex: string; f: string; h: number; k: number; mirrored: boolean; zero?: number }): Draft {
  const { h, k, mirrored } = q
  const dom = mirrored ? `(-\\infty,\\ ${h}]` : `[${h},\\ \\infty)`
  const y0 = fn(q.f)(0)
  const has0 = Number.isFinite(y0)
  const inside = mirrored ? (h === 0 ? '-x' : `${h}-x`) : minus(h)
  return draft({
    title: 'Análisis de una función con raíz',
    statement: q.statement,
    task: 'Halla el **dominio**, el **rango** y los cortes con los ejes.',
    method: 'Lo de adentro no puede ser negativo',
    methodWhy: 'La raíz cuadrada solo existe cuando lo que tiene dentro es mayor o igual que cero, y nunca entrega un resultado negativo.',
    steps: [
      S('Dominio', 'Se exige que el radicando sea mayor o igual que cero.', [
        [`${inside}\\geq 0`, 'Condición para que la raíz exista.'],
        [`\\text{Dom}=${dom}`, mirrored ? 'Al despejar un $x$ con signo menos, la desigualdad se voltea.' : 'Se despeja $x$ y se escribe como intervalo.'],
      ]),
      S('Rango', 'La raíz empieza en $0$ y solo crece.', [[`\\text{Ran}=[${k},\\ \\infty)`, 'El número que se suma fuera de la raíz sube o baja toda la gráfica.']]),
      S('Cortes', 'Se hace $x=0$ y después $y=0$.', [
        [has0 ? `f(0)\\approx ${fmtNum(y0, 4)}` : `0\\notin\\text{Dom}`, has0 ? 'Corte con el eje $Y$.' : 'No hay corte con el eje $Y$ porque $x=0$ no está en el dominio.'],
        [q.zero !== undefined ? `f(x)=0\\ \\Rightarrow\\ x=${q.zero}` : `${q.fTex}>0\\ \\text{o no llega a }0`, q.zero !== undefined ? 'Se aísla la raíz y se eleva al cuadrado.' : 'La raíz sola no alcanza ese valor: no hay corte con el eje $X$.'],
      ]),
    ],
    answer: `\\text{Dom}=${dom},\\quad\\text{Ran}=[${k},\\ \\infty)`,
    verification: [`f(${h})=${k}`],
    hints: ['¿Cuándo es negativo lo de adentro?', 'La raíz mínima es cero.', 'Suma lo que está fuera.'],
    diff: { kind: 'function', f: q.f, zeros: q.zero !== undefined ? [q.zero] : [], y0: has0 ? y0 : null, points: [[h, k]] },
    asks: [
      pick('lado', 'Dirección del dominio', '¿Hacia dónde se extiende el dominio?', mirrored ? ['Hacia los valores menores', 'Hacia los valores mayores', 'Son todos los reales'] : ['Hacia los valores mayores', 'Hacia los valores menores', 'Son todos los reales'], ['Prueba un número muy grande.', '¿La raíz existe?', 'Mira el signo que acompaña a $x$.'], 'Depende del signo de $x$ dentro de la raíz.'),
      num('dom', 'Extremo del dominio', '¿Qué número es el **extremo** del dominio?', `${h}`, ['Iguala el radicando a cero.', 'Despeja.', 'Es un solo número.'], 'Ahí empieza la gráfica.'),
      num('ran', 'Menor valor del rango', '¿Cuál es el **menor valor** que toma la función?', `${k}`, ['La raíz vale como mínimo cero.', 'Mira lo que se suma fuera.', 'Es la altura del punto inicial.'], 'El rango empieza ahí.'),
      ...(q.zero !== undefined ? [num('zero', 'Corte con el eje $X$: $x=$', '¿En qué $x$ corta al eje $X$?', `${q.zero}`, ['Iguala a cero.', 'Aísla la raíz.', 'Eleva al cuadrado.'], 'Es la raíz de la función.', 'despejar', false)] : []),
    ],
    plot: { curves: [{ expr: q.f, label: `$y=${q.fTex}$`, color: 'blue' }], points: [{ x: h, y: k, label: 'inicio' }], view: [mirrored ? h - 10 : h - 2, mirrored ? h + 2 : h + 10, Math.min(-1, k - 1), Math.max(5, k + 4)] },
  })
}

const rootOf = (h: number, k: number, mirrored = false) => {
  const inside = mirrored ? (h === 0 ? '-x' : `${h}-x`) : minus(h)
  const fTex = `\\sqrt{${inside}}${signed(k)}`
  // Corta al eje X solo si la raíz puede valer −k.
  const zero = k <= 0 ? (mirrored ? h - k * k : h + k * k) : undefined
  return rootFunction({ statement: `f(x)=${fTex}`, fTex, f: `sqrt(${inside})+(${k})`, h, k, mirrored, zero })
}

export const ROOT_FUNCTION: DiffFamily = {
  T: () => rootOf(0, 2),
  G1: (g) => rootOf(other(g, -6, 6, [0]), 0),
  G2: (g) => rootOf(other(g, -6, 6, [0]), other(g, -4, 4, [0])),
  H1: (g) => rootOf(g.int(1, 6), g.int(-3, 3), true),
  H2: (g) => rootOf(g.int(-5, 5), -g.int(1, 3), g.next() < 0.5),
}

// ------------------------------------------------------------------ racional

/** (a x + b) / (x − c) */
function rational(a: number, b: number, c: number): Draft {
  const top = tx([a, 1], [b, 0])
  const bottom = minus(c)
  const f = `(${ex([a, 1], [b, 0])})/(${bottom})`
  const zero = a !== 0 ? frac(-b, a) : null
  const y0 = c !== 0 ? frac(b, -c) : null
  return draft({
    title: 'Análisis de una función racional',
    statement: `f(x)=\\frac{${top}}{${bottom}}`,
    task: 'Halla las **asíntotas**, el dominio y los cortes con los ejes.',
    method: 'Anular el denominador y comparar grados',
    methodWhy: 'La función no existe donde el denominador vale cero; para $x$ muy grande se parece al cociente de los términos principales.',
    steps: [
      S('Dominio y asíntota vertical', 'El denominador no puede ser cero.', [[`${bottom}=0\\ \\Rightarrow\\ x=${c}`, 'Ahí hay una asíntota vertical; ese número sale del dominio.']]),
      S('Asíntota horizontal', 'Mandan los términos de mayor grado.', [[`y=${a}`, a === 0 ? 'El numerador no tiene $x$: la fracción tiende a cero.' : 'Los grados son iguales: se dividen los coeficientes de $x$.']]),
      S('Cortes', 'Eje $Y$ con $x=0$; eje $X$ con el numerador igual a cero.', [
        [y0 ? `f(0)=${ft(y0)}` : `0\\notin\\text{Dom}`, y0 ? 'Corte con el eje $Y$.' : 'No existe en cero.'],
        [zero ? `${top}=0\\ \\Rightarrow\\ x=${ft(zero)}` : `${top}\\neq 0`, zero ? 'Una fracción es cero cuando su numerador es cero.' : 'El numerador nunca es cero: no corta al eje $X$.'],
      ]),
    ],
    answer: `x=${c}\\ \\text{(vertical)},\\quad y=${a}\\ \\text{(horizontal)}`,
    verification: [`f(1000)\\approx ${fn(f)(1000).toFixed(3)}`],
    hints: ['¿Cuándo es cero el denominador?', '¿Qué pasa con $x$ enorme?', 'El numerador decide el corte con $X$.'],
    diff: { kind: 'function', f, zeros: zero ? [zero.n / zero.d] : [], y0: y0 ? y0.n / y0.d : null, vertical: c, horizontal: a },
    asks: [
      num('va', 'Asíntota vertical: $x=$', '¿En qué $x$ está la **asíntota vertical**?', `${c}`, ['Anula el denominador.', 'Despeja.', 'Ojo con el signo.'], 'Ahí la función no existe.', 'otras'),
      num('ha', 'Asíntota horizontal: $y=$', '¿Cuál es la **asíntota horizontal**?', `${a}`, ['Piensa en $x$ enorme.', 'Compara los grados.', 'Divide los coeficientes principales.'], 'La gráfica se le acerca sin tocarla en los extremos.', 'otras'),
      ...(zero ? [num('zero', 'Corte con el eje $X$: $x=$', '¿En qué $x$ corta al eje $X$?', fexpr(zero), ['Numerador igual a cero.', 'Despeja.', 'Puede ser fracción.'], 'La fracción vale cero.', 'despejar')] : []),
      ...(y0 ? [num('y0', 'Corte con el eje $Y$: $y=$', '¿En qué $y$ corta al eje $Y$?', fexpr(y0), ['Haz $x=0$.', 'Simplifica la fracción.', 'Cuida el signo.'], 'Es $f(0)$.', 'fracciones', false)] : []),
    ],
    plot: { curves: [{ expr: f, label: '$y=f(x)$', color: 'blue' }, { expr: `${a}`, label: 'asíntota horizontal', color: 'red', dashed: true }], view: [c - 8, c + 8, a - 10, a + 10] },
  })
}

export const RATIONAL: DiffFamily = {
  T: () => rational(2, 1, 3),
  G1: (g) => rational(0, g.int(1, 6), other(g, -5, 5, [0])),
  G2: (g) => { const a = g.int(1, 4); const c = other(g, -5, 5, [0]); return rational(a, other(g, -6, 6, [0, -a * c]), c) },
  H1: (g) => { const a = -g.int(1, 4); const c = other(g, -5, 5, [0]); return rational(a, other(g, -6, 6, [0, -a * c]), c) },
  H2: (g) => { const a = g.int(2, 6); const c = other(g, -6, 6, [0]); return rational(a, other(g, -9, 9, [0, -a * c]), c) },
}

// ------------------------------------------------------------------ circunferencia (relación)

function circle(h: number, k: number, r: number, general: boolean): Draft {
  const part = (v: string, c: number) => (c === 0 ? `${v}^{2}` : `\\left(${minus(c, v)}\\right)^{2}`)
  const canon = `${part('x', h)}+${part('y', k)}=${r * r}`
  const D = -2 * h
  const E = -2 * k
  const F = h * h + k * k - r * r
  const term = (c: number, v: string) => (c === 0 ? '' : `${signed(c)}${v}`)
  const statement = general ? `x^{2}+y^{2}${term(D, 'x')}${term(E, 'y')}${signed(F)}=0` : canon
  return draft({
    title: 'Circunferencia: una relación que no es función',
    statement,
    task: 'Halla el **centro** y el **radio**.',
    method: general ? 'Completar cuadrados' : 'Leer la forma canónica',
    methodWhy: 'La forma $\\left(x-h\\right)^{2}+\\left(y-k\\right)^{2}=r^{2}$ dice el centro $\\left(h,k\\right)$ y el radio $r$ a simple vista.',
    steps: [
      ...(general
        ? [S('Completar cuadrados', 'Se agrupan las $x$ y las $y$ y se suma lo que falta a los dos lados.', [
            [`\\left(x^{2}${term(D, 'x')}\\right)+\\left(y^{2}${term(E, 'y')}\\right)=${-F}`, 'Se agrupan y el número pasa al otro lado.'],
            [canon, 'Se suma la mitad del coeficiente al cuadrado en cada grupo, a los dos lados.'],
          ])]
        : []),
      S('Centro y radio', 'El signo dentro del paréntesis es el contrario al de la coordenada.', [
        [`C=\\left(${h},\\,${k}\\right)`, 'Se lee cambiando los signos de los paréntesis.'],
        [`r=\\sqrt{${r * r}}=${r}`, 'El número de la derecha es el radio al cuadrado.'],
      ]),
      S('¿Es función?', 'A una misma $x$ le tocan dos valores de $y$.', [[`y=${k}\\pm\\sqrt{${r * r}-${part('x', h)}}`, 'El signo más y menos muestra las dos mitades: no es una función.']]),
    ],
    answer: `C=\\left(${h},\\,${k}\\right),\\quad r=${r}`,
    verification: [`\\left(${h + r},\\,${k}\\right)\\ \\text{cumple la ecuación}`],
    hints: ['Busca la forma con dos cuadrados.', 'Cambia los signos para leer el centro.', 'El radio es la raíz del número de la derecha.'],
    diff: { kind: 'circle', h, k, r },
    asks: [
      pick('funcion', '¿Es función?', '¿Esta ecuación define a $y$ como función de $x$?', ['No: una vertical puede cortarla dos veces', 'Sí: cada $x$ tiene un solo valor de $y$', 'Solo si el radio es positivo'], ['Dibújala.', 'Traza una recta vertical.', '¿Cuántas veces la corta?'], 'Prueba de la recta vertical.'),
      num('h', 'Centro: $x=$', 'Coordenada $x$ del **centro**.', `${h}`, ['Mira el paréntesis de $x$.', 'Cambia el signo.', 'Si no hay paréntesis es cero.'], 'Es $h$.'),
      num('k', 'Centro: $y=$', 'Coordenada $y$ del **centro**.', `${k}`, ['Mira el paréntesis de $y$.', 'Cambia el signo.', 'Si no hay paréntesis es cero.'], 'Es $k$.'),
      num('r', 'Radio', '¿Cuánto mide el **radio**?', `${r}`, ['El lado derecho es $r^{2}$.', 'Saca raíz.', 'El radio es positivo.'], 'La distancia del centro a cualquier punto.', 'plano'),
    ],
    plot: { curves: [{ expr: `(${k})+sqrt(${r * r}-(x-(${h}))^2)`, label: 'circunferencia', color: 'blue' }, { expr: `(${k})-sqrt(${r * r}-(x-(${h}))^2)`, label: '', color: 'blue' }], points: [{ x: h, y: k, label: 'C' }], view: square(h, k, r * 2.2) },
  })
}

export const CIRCLE: DiffFamily = {
  T: () => circle(0, 0, 2, false),
  G1: (g) => circle(other(g, -5, 5, [0]), other(g, -5, 5, [0]), g.int(2, 6), false),
  G2: (g) => circle(g.int(-5, 5), 0, g.int(2, 7), false),
  H1: (g) => circle(other(g, -4, 4, [0]), other(g, -4, 4, [0]), g.int(2, 6), true),
  H2: (g) => circle(other(g, -6, 6, [0]), other(g, -6, 6, [0]), g.int(3, 9), true),
}

// ------------------------------------------------------------------ producto cartesiano y relaciones

const set = (v: number[]) => `\\{${v.join(',\\ ')}\\}`
const pairs = (v: [number, number][]) => `\\{${v.map(([a, b]) => `\\left(${a},${b}\\right)`).join(',\\ ')}\\}`

type Shape = 'function' | 'repeated' | 'missing'

function sets(A: number[], B: number[], shape: Shape): Draft {
  // La relación: una función, una entrada con dos salidas, o una entrada sin salida.
  const R: [number, number][] = A.map((a, i) => [a, B[i % B.length]])
  if (shape === 'repeated') R.push([A[0], B[1]])
  if (shape === 'missing') R.pop()
  const product: [number, number][] = A.flatMap((a) => B.map((b) => [a, b] as [number, number]))
  const n = product.length
  const inside = product[product.length - 1]
  const swapped: [number, number] = [B[0], A[0]]
  const why = shape === 'function' ? 'cada elemento de $A$ aparece exactamente una vez como primera componente' : shape === 'repeated' ? 'un elemento de $A$ tiene dos imágenes distintas' : 'un elemento de $A$ se queda sin imagen'
  return draft({
    title: 'Producto cartesiano, relación y función',
    statement: `\\begin{gathered}A=${set(A)}\\\\B=${set(B)}\\end{gathered}`,
    task: `Cuenta las parejas de $A\\times B$ y decide si la relación $R=${pairs(R)}$ es una función de $A$ en $B$.`,
    method: 'Definiciones de producto cartesiano y función',
    methodWhy: 'Una relación es cualquier grupo de parejas de $A\\times B$; es función si cada elemento de $A$ tiene una y solo una imagen.',
    steps: [
      S('Producto cartesiano', 'Cada elemento de $A$ con cada elemento de $B$.', [
        [`A\\times B=${pairs(product)}`, 'El primer elemento siempre es de $A$.'],
        [`n(A\\times B)=${A.length}\\cdot ${B.length}=${n}`, 'Se multiplican las cantidades.'],
      ]),
      S('¿Es función?', 'Se revisan las primeras componentes de $R$.', [[`R=${pairs(R)}`, `${shape === 'function' ? 'Es función' : 'No es función'}: ${why}.`]]),
      S('El orden importa', 'Cambiar el orden cambia el producto.', [[`A\\times B\\neq B\\times A`, 'En $B\\times A$ el primer elemento es de $B$.']]),
    ],
    answer: `n(A\\times B)=${n},\\quad R\\ \\text{${shape === 'function' ? 'es' : 'no es'} función}`,
    verification: [`${A.length}\\cdot ${B.length}=${n}`],
    hints: ['Empareja en orden: primero de $A$.', 'Cuenta multiplicando.', 'Mira si algún elemento de $A$ se repite o falta.'],
    diff: { kind: 'sets', A, B, count: n },
    asks: [
      num('n', 'Cantidad de parejas', '¿Cuántas parejas tiene $A\\times B$?', `${n}`, ['Cuenta los elementos de cada conjunto.', 'No se suman.', 'Se multiplican.'], '$n(A)\\cdot n(B)$.', 'plano'),
      pick('pertenece', 'Pertenencia', `¿Cuál de estas parejas pertenece a $A\\times B$?`, [`$\\left(${inside[0]},${inside[1]}\\right)$`, `$\\left(${swapped[0]},${swapped[1]}\\right)$`, `$\\left(${A[0]},${A[0]}\\right)$`], ['El primero debe estar en $A$.', 'El segundo, en $B$.', 'Revisa las dos condiciones.'], 'El orden de la pareja importa.', 'plano'),
      pick('funcion', '¿Es función?', `¿$R=${pairs(R)}$ es una función de $A$ en $B$?`, shape === 'function' ? ['Sí', 'No: una entrada tiene dos salidas', 'No: una entrada queda sin salida'] : shape === 'repeated' ? ['No: una entrada tiene dos salidas', 'Sí', 'No: una entrada queda sin salida'] : ['No: una entrada queda sin salida', 'Sí', 'No: una entrada tiene dos salidas'], ['Revisa cada elemento de $A$.', '¿Aparece una vez?', '¿Alguno aparece dos veces o ninguna?'], `Aquí ${why}.`),
    ],
  })
}

/** n enteros distintos, ordenados. */
const distinct = (g: { int: (a: number, b: number) => number }, n: number, lo: number, hi: number) => {
  const out = new Set<number>()
  while (out.size < n) out.add(g.int(lo, hi))
  return [...out].sort((a, b) => a - b)
}
/** A y B sin elementos comunes, para que la pareja invertida no pertenezca. */
const two = (g: { int: (a: number, b: number) => number; pick: <T>(x: T[]) => T }, n: number, m: number, shape?: Shape) =>
  sets(distinct(g, n, -3, 3), distinct(g, m, 5, 12), shape ?? g.pick<Shape>(['function', 'repeated', 'missing']))

export const SETS: DiffFamily = {
  T: () => sets([1, 2], [3, 4], 'function'),
  G1: (g) => two(g, 2, 3),
  G2: (g) => two(g, 3, 2),
  H1: (g) => two(g, 3, 3),
  H2: (g) => two(g, 4, 3),
}
