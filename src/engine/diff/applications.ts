/* Extremos, optimización, derivación implícita y razones relacionadas. */
import type { Draft } from '../integrals'
import type { Ask, Plot, Step } from '../types'
import { S, draft, dTerms, evalTerms, ex, fit, frac, ftex, fexpr, line, minus, par, r, square, tx } from './common'
import type { DiffFamily, Term } from './common'
import { exactOr, fmtNum, fn, fmtRead, withApprox } from '../util'

const numAsk = (id: string, label: string, prompt: string, answer: string, hints: string[], explain: string, final = true, lesson = 'despejar'): Ask => ({ id, label, prompt, type: 'num', answer, hints, explain, final, lesson })

// ------------------------------------------------------------------ extremos y concavidad

/** f' = 3k (x − p)(x − q) */
function cubic(k: number, p: number, q: number, d: number): Draft {
  const terms: Term[] = [[k, 3], [(-3 * k * (p + q)) / 2, 2], [3 * k * p * q, 1], [d, 0]]
  const df = dTerms(terms)
  const ddf = dTerms(df)
  const f = (x: number) => evalTerms(terms, x)
  const [lo, hi] = p < q ? [p, q] : [q, p]
  const max = k > 0 ? lo : hi
  const min = k > 0 ? hi : lo
  const inflection = (p + q) / 2
  const sign = (x: number) => (evalTerms(df, x) > 0 ? '+' : '-')
  const infTex = ftex(frac(p + q, 2))
  const steps: Step[] = [
    S('Derivar', 'La derivada dice dónde la función sube o baja.', [
      [`f'(x)=${tx(...df)}`, 'Regla de la potencia en cada término.'],
    ]),
    S('Puntos críticos', 'Donde la pendiente es cero puede haber un máximo o un mínimo.', [
      [`${tx(...df)}=0`, 'Se iguala la derivada a cero.'],
      [`${3 * k}\\left(${minus(lo)}\\right)\\left(${minus(hi)}\\right)=0`, 'Se saca factor común y se factoriza la cuadrática.'],
      [`x=${lo},\\quad x=${hi}`, 'Un producto es cero cuando alguno de sus factores es cero.'],
    ]),
    S('Signo de la derivada', 'Se prueba un valor en cada intervalo.', [
      [`f'(${lo - 1})=${evalTerms(df, lo - 1)}\\quad(${sign(lo - 1)})`, `A la izquierda de $${lo}$ la función ${sign(lo - 1) === '+' ? 'sube' : 'baja'}.`],
      [`f'(${exactOr(inflection)})=${exactOr(evalTerms(df, inflection))}\\quad(${sign(inflection)})`, `Entre los dos puntos críticos la función ${sign(inflection) === '+' ? 'sube' : 'baja'}.`],
      [`f'(${hi + 1})=${evalTerms(df, hi + 1)}\\quad(${sign(hi + 1)})`, `A la derecha de $${hi}$ la función ${sign(hi + 1) === '+' ? 'sube' : 'baja'}.`],
    ], { tip: 'Sube y luego baja: máximo. Baja y luego sube: mínimo.' }),
    S('Máximo y mínimo', 'Se evalúa la función original.', [
      [`\\text{máximo en }x=${max}:\\ f(${max})=${f(max)}`, 'Ahí la derivada pasa de positiva a negativa.'],
      [`\\text{mínimo en }x=${min}:\\ f(${min})=${f(min)}`, 'Ahí la derivada pasa de negativa a positiva.'],
    ], { warn: 'La altura del punto se calcula con $f$, no con $f\'$.' }),
    S('Concavidad e inflexión', 'La segunda derivada dice hacia dónde se curva la gráfica.', [
      [`f''(x)=${tx(...ddf)}`, 'Se deriva la derivada.'],
      [`${tx(...ddf)}=0\\ \\Rightarrow\\ x=${infTex}`, 'Donde la segunda derivada cambia de signo hay punto de inflexión.'],
      [`f''(${max})=${evalTerms(ddf, max)}<0,\\quad f''(${min})=${evalTerms(ddf, min)}>0`, 'Negativa: cóncava hacia abajo (máximo). Positiva: hacia arriba (mínimo).'],
    ]),
  ]
  const span = hi - lo
  return draft({
    title: 'Extremos y concavidad',
    statement: `f(x)=${tx(...terms)}`,
    task: 'Halla los puntos críticos, dónde está el **máximo** local, el **mínimo** local y el punto de **inflexión**.',
    method: 'Criterios de la primera y segunda derivada',
    methodWhy: 'En un máximo o un mínimo suave la tangente es horizontal: $f\'(x)=0$. El signo de las derivadas dice qué tipo de punto es.',
    steps,
    answer: `\\text{máx en }x=${max},\\quad\\text{mín en }x=${min},\\quad\\text{inflexión en }x=${infTex}`,
    verification: [`f'(${lo})=0,\\quad f'(${hi})=0`],
    hints: ['Deriva e iguala a cero.', 'Mira el signo de $f\'$ antes y después de cada punto.', 'La inflexión está donde $f\'\'(x)=0$.'],
    diff: { kind: 'extrema', f: ex(...terms), df: ex(...df), max, min, inflection },
    asks: [
      { id: 'crit', label: 'Puntos críticos', prompt: 'Escribe los **puntos críticos** (valores de $x$), de menor a mayor, separados por punto y coma.', type: 'nums', answer: `${lo}; ${hi}`, hints: ['Iguala $f\'(x)=0$.', 'Saca factor común antes de factorizar.', 'Son dos valores.'], explain: 'Ahí la tangente es horizontal.', lesson: 'factorizar' },
      numAsk('max', 'Máximo: $x=$', '¿En qué valor de $x$ está el **máximo** local?', `${max}`, ['Usa el signo de $f\'$.', 'En un máximo la función sube y luego baja.', 'Es uno de los puntos críticos.'], '$f\'$ pasa de positiva a negativa.'),
      numAsk('min', 'Mínimo: $x=$', '¿En qué valor de $x$ está el **mínimo** local?', `${min}`, ['Es el otro punto crítico.', 'La función baja y luego sube.', 'Comprueba con $f\'\'$ positiva.'], '$f\'$ pasa de negativa a positiva.'),
      numAsk('inf', 'Inflexión: $x=$', '¿En qué valor de $x$ está el punto de **inflexión**?', fexpr(frac(p + q, 2)), ['Deriva otra vez.', 'Iguala $f\'\'(x)=0$.', 'Queda a la mitad entre los dos críticos.'], 'Ahí cambia la concavidad.'),
    ],
    plot: {
      curves: [{ expr: ex(...terms), label: '$y=f(x)$', color: 'blue' }, { expr: ex(...df), label: '$y=f\'(x)$', color: 'red', dashed: true }],
      points: [{ x: max, y: f(max), label: 'máx' }, { x: min, y: f(min), label: 'mín' }, { x: inflection, y: f(inflection), label: 'inflexión' }],
      view: fit(f, lo - Math.max(1.5, span * 0.5), hi + Math.max(1.5, span * 0.5)),
    },
  })
}

/** Dos críticos enteros con suma par (así los coeficientes son enteros). */
const pair = (g: { int: (a: number, b: number) => number }, lo: number, hi: number): [number, number] => {
  const p = g.int(lo, hi)
  return [p, p + 2 * g.int(1, 2)]
}

export const EXTREMA: DiffFamily = {
  T: () => cubic(1, -1, 3, 5),
  G1: (g) => { const [p, q] = pair(g, -3, 0); return cubic(1, p, q, g.int(-5, 5)) },
  G2: (g) => { const [p, q] = pair(g, -2, 1); return cubic(1, p, q, g.int(-8, 8)) },
  H1: (g) => { const [p, q] = pair(g, -3, 0); return cubic(-1, p, q, g.int(-5, 5)) },
  H2: (g) => { const p = g.int(-3, 0); return cubic(2, p, p + g.pick([1, 3]), g.int(-4, 4)) },
}

// ------------------------------------------------------------------ optimización

interface Optim {
  /** De qué va, en pocas palabras (LaTeX): es lo que se ve en las listas. */
  short: string
  statement: string
  /** Cómo se arma la función. */
  model: [string, string][]
  variable: string
  fTex: string
  f: string
  a: number
  b: number
  derivative: [string, string][]
  at: number
  atTex: string
  best: number
  bestTex: string
  meaning: string
  second: [string, string]
  plot?: Plot
}

function optimize(q: Optim): Draft {
  const pts = [0.2, 0.4, 0.6, 0.8].map((t) => q.a + (q.b - q.a) * t)
  return draft({
    title: 'Optimización',
    statement: q.short,
    task: `${q.statement} Llama $x$ a ${q.variable}.`,
    method: 'Modelar, derivar e igualar a cero',
    methodWhy: 'Primero se escribe lo que se quiere maximizar como función de **una sola** variable. El máximo está donde esa función deja de subir: $f\'(x)=0$.',
    steps: [
      S('Modelar', 'La parte decisiva: convertir el enunciado en una función.', q.model, { tip: 'Haz un dibujo y marca qué se llama $x$.' }),
      S('Derivar e igualar a cero', 'Se busca dónde la función deja de subir.', q.derivative),
      S('Comprobar que es máximo', 'Un punto crítico puede ser máximo o mínimo: hay que confirmarlo.', [q.second]),
      S('Responder', 'La respuesta debe decir qué significa el número.', [
        [`f\\left(${q.atTex}\\right)=${withApprox(q.bestTex, q.best)}`, q.meaning],
      ]),
    ],
    answer: `x=${withApprox(q.atTex, q.at)},\\quad f_{\\text{máx}}=${withApprox(q.bestTex, q.best)}`,
    verification: [`f\\left(${fmtRead(q.at - 0.1)}\\right)\\approx ${fmtRead(fn(q.f)(q.at - 0.1))},\\quad f\\left(${fmtRead(q.at + 0.1)}\\right)\\approx ${fmtRead(fn(q.f)(q.at + 0.1))}`],
    hints: ['Escribe la cantidad que quieres maximizar usando solo $x$.', 'Deriva esa función e iguala a cero.', 'Descarta soluciones que no tengan sentido en el problema.'],
    diff: { kind: 'optim', f: q.f, a: q.a, b: q.b, goal: 'max', at: q.at },
    asks: [
      { id: 'model', label: 'La función', prompt: `Escribe la función $f(x)$ que hay que maximizar.`, type: 'expr', answer: q.f, pts, hints: ['Relee qué se quiere hacer lo más grande posible.', 'Usa el dato fijo para eliminar la otra variable.', 'La función debe depender solo de $x$.'], explain: 'Sin una función de una variable no hay qué derivar.', lesson: 'despejar' },
      numAsk('x', 'Valor de $x$', '¿Qué valor de $x$ da el máximo?', fmtNum(q.at, 6), ['Deriva $f$.', 'Iguala a cero y resuelve.', 'Elige la solución que está dentro del intervalo.'], 'Es el punto crítico que sí tiene sentido.'),
      numAsk('best', 'Valor máximo', '¿Cuál es el **valor máximo** de $f$?', fmtNum(q.best, 6), ['Reemplaza ese $x$ en $f$, no en $f\'$.', 'Cuida el orden de las operaciones.', 'Escribe el número.'], q.meaning),
    ],
    plot: { curves: [{ expr: q.f, label: `$y=${q.fTex}$`, color: 'blue' }], points: [{ x: q.at, y: q.best, label: 'máx' }], view: fit(fn(q.f), q.a, q.b) },
  })
}

function rectangle(P: number): Draft {
  const half = P / 2
  const at = half / 2
  return optimize({
    short: `\\text{Rectángulo con }${P}\\text{ m de borde}`,
    statement: `Con $${P}$ metros de cuerda se marca el borde de un rectángulo. ¿Cuál es el mayor **área** posible?`,
    variable: 'un lado del rectángulo', fTex: `x\\left(${half}-x\\right)`, f: `x*(${half}-x)`, a: 0, b: half, at, atTex: exactOr(at), best: at * at, bestTex: exactOr(at * at),
    model: [
      [`2x+2y=${P}\\ \\Rightarrow\\ y=${half}-x`, 'El perímetro es fijo: permite escribir el otro lado.'],
      [`f(x)=x\\left(${half}-x\\right)=${half}x-x^{2}`, 'El área es lado por lado.'],
    ],
    derivative: [[`f'(x)=${half}-2x`, 'Regla de la potencia.'], [`${half}-2x=0\\ \\Rightarrow\\ x=${exactOr(at)}`, 'Se despeja $x$.']],
    second: [`f''(x)=-2<0`, 'La curva es cóncava hacia abajo: es un máximo.'],
    meaning: 'El área máxima se logra cuando el rectángulo es un cuadrado.',
  })
}

function wallFence(L: number): Draft {
  const at = L / 4
  return optimize({
    short: `\\text{Cerca junto a un muro: }${L}\\text{ m}`,
    statement: `Se cercan tres lados de un terreno rectangular que da a un muro (ese lado no se cerca). Hay $${L}$ metros de cerca. ¿Cuál es el mayor **área** posible?`,
    variable: 'cada uno de los dos lados perpendiculares al muro', fTex: `x\\left(${L}-2x\\right)`, f: `x*(${L}-2*x)`, a: 0, b: L / 2, at, atTex: exactOr(at), best: at * (L - 2 * at), bestTex: exactOr(at * (L - 2 * at)),
    model: [
      [`2x+y=${L}\\ \\Rightarrow\\ y=${L}-2x`, 'La cerca cubre dos lados cortos y uno largo.'],
      [`f(x)=x\\left(${L}-2x\\right)=${L}x-2x^{2}`, 'Área del rectángulo.'],
    ],
    derivative: [[`f'(x)=${L}-4x`, 'Regla de la potencia.'], [`${L}-4x=0\\ \\Rightarrow\\ x=${exactOr(at)}`, 'Se despeja $x$.']],
    second: [`f''(x)=-4<0`, 'Segunda derivada negativa: máximo.'],
    meaning: 'El lado largo mide el doble que cada lado corto.',
  })
}

function revenue(a: number, b: number): Draft {
  const at = b / (2 * a)
  const best = -a * at * at + b * at
  const A = a === 1 ? '' : `${a}`
  return optimize({
    short: `I(x)=-${A}x^{2}+${b}x`,
    statement: `El ingreso por vender $x$ unidades de un producto es $I(x)=-${A}x^{2}+${b}x$. ¿Cuál es el **ingreso máximo**?`,
    variable: 'el número de unidades', fTex: `-${A}x^{2}+${b}x`, f: `-${a}*x^2+${b}*x`, a: 0, b: b / a, at, atTex: exactOr(at), best, bestTex: exactOr(best),
    model: [[`f(x)=-${A}x^{2}+${b}x`, 'El enunciado ya entrega la función en una sola variable.']],
    derivative: [[`f'(x)=-${2 * a}x+${b}`, 'Regla de la potencia.'], [`-${2 * a}x+${b}=0\\ \\Rightarrow\\ x=${exactOr(at)}`, 'Es el vértice de la parábola.']],
    second: [`f''(x)=-${2 * a}<0`, 'Parábola hacia abajo: el crítico es un máximo.'],
    meaning: 'Vender más que esa cantidad hace bajar el ingreso total.',
  })
}

function openBox(L: number): Draft {
  const at = L / 6
  const best = at * (L - 2 * at) ** 2
  return optimize({
    short: `\\text{Caja sin tapa de un cartón de }${L}\\text{ cm}`,
    statement: `De un cartón cuadrado de $${L}$ cm de lado se recortan cuadrados iguales en las esquinas y se doblan los bordes para armar una caja sin tapa. ¿Cuál es el mayor **volumen** posible?`,
    variable: 'el lado de cada cuadrado recortado', fTex: `x\\left(${L}-2x\\right)^{2}`, f: `x*(${L}-2*x)^2`, a: 0, b: L / 2, at, atTex: exactOr(at), best, bestTex: exactOr(best),
    model: [
      [`\\text{base}=${L}-2x,\\quad\\text{altura}=x`, 'Cada lado pierde dos recortes; lo doblado forma la altura.'],
      [`f(x)=x\\left(${L}-2x\\right)^{2}`, 'Volumen: área de la base por altura.'],
    ],
    derivative: [
      [`f'(x)=\\left(${L}-2x\\right)^{2}-4x\\left(${L}-2x\\right)`, 'Regla del producto y de la cadena.'],
      [`f'(x)=\\left(${L}-2x\\right)\\left(${L}-6x\\right)`, 'Se saca el paréntesis como factor común.'],
      [`x=${exactOr(at)}\\quad\\text{o}\\quad x=${exactOr(L / 2)}`, 'La segunda solución deja la caja sin base: se descarta.'],
    ],
    second: [`f'(${exactOr(at * 0.5)})>0,\\quad f'(${exactOr(at * 1.5)})<0`, 'La derivada pasa de positiva a negativa: máximo.'],
    meaning: 'Ese recorte, la sexta parte del lado, da la caja más grande.',
  })
}

function numbers(sum: number): Draft {
  const at = (2 * sum) / 3
  const best = at * at * (sum - at)
  return optimize({
    short: `\\text{Dos números que suman }${sum}`,
    statement: `Dos números positivos suman $${sum}$. ¿Cuál es el mayor valor posible del producto del **cuadrado** de uno por el otro?`,
    variable: 'el número que va al cuadrado', fTex: `x^{2}\\left(${sum}-x\\right)`, f: `x^2*(${sum}-x)`, a: 0, b: sum, at, atTex: exactOr(at), best, bestTex: exactOr(best),
    model: [
      [`x+y=${sum}\\ \\Rightarrow\\ y=${sum}-x`, 'La suma fija permite eliminar una variable.'],
      [`f(x)=x^{2}\\left(${sum}-x\\right)=${sum}x^{2}-x^{3}`, 'Cuadrado del primero por el segundo.'],
    ],
    derivative: [
      [`f'(x)=${2 * sum}x-3x^{2}`, 'Regla de la potencia.'],
      [`x\\left(${2 * sum}-3x\\right)=0`, 'Se saca factor común.'],
      [`x=${exactOr(at)}`, 'La otra solución, $x=0$, da producto cero.'],
    ],
    second: [`f''(${exactOr(at)})=${2 * sum}-6\\cdot ${exactOr(at)}<0`, 'Segunda derivada negativa en el crítico: máximo.'],
    meaning: 'El número al cuadrado se lleva dos tercios de la suma.',
  })
}

export const OPTIMIZATION: DiffFamily = {
  T: () => rectangle(40),
  G1: (g) => wallFence(4 * g.int(8, 30)),
  G2: (g) => { const a = g.int(1, 4); return revenue(a, 2 * a * g.int(10, 40)) },
  H1: (g) => openBox(6 * g.int(2, 8)),
  H2: (g) => numbers(3 * g.int(3, 12)),
}

// ------------------------------------------------------------------ implícita

interface Implicit {
  statement: string
  F: string
  x0: number
  y0: number
  slope: [number, number]
  derived: [string, string][]
  isolated: [string, string][]
  evaluated: string
  plot?: Plot['curves']
}

function implicit(q: Implicit): Draft {
  const m = frac(q.slope[0], q.slope[1])
  const tan = line(m, q.x0, q.y0)
  const P = `\\left(${q.x0},\\,${q.y0}\\right)`
  const half = Math.max(7, Math.abs(q.x0) * 2, Math.abs(q.y0) * 2)
  return draft({
    title: 'Derivación implícita',
    statement: `${q.statement},\\quad P=${P}`,
    task: 'Halla la pendiente de la curva en $P$ y la ecuación de la recta tangente.',
    method: 'Derivación implícita',
    methodWhy: '$y$ no está despejada. Se derivan los dos lados respecto a $x$ tratando a $y$ como una función de $x$: cada vez que se deriva una $y$, aparece $y\'$.',
    steps: [
      S('Comprobar el punto', 'El punto debe estar en la curva.', [[`P=${P}`, 'Al reemplazar $x$ e $y$ la ecuación se cumple.']]),
      S('Derivar los dos lados', 'Regla de la cadena en cada término con $y$.', q.derived, { warn: 'La derivada de $y^{2}$ no es $2y$: es $2y\\,y\'$.' }),
      S('Despejar $y\'$','Los términos con $y\'$ a un lado, los demás al otro.', q.isolated),
      S('Evaluar y escribir la recta', 'Se usan las dos coordenadas del punto.', [
        [`y'=${q.evaluated}=${ftex(m)}`, 'Se reemplazan $x$ e $y$.'],
        [`y=${tan.tex}`, 'Punto-pendiente y se despeja $y$.'],
      ]),
    ],
    answer: `y'=${ftex(m)},\\quad y=${tan.tex}`,
    verification: [`\\text{La recta pasa por }P\\text{ y tiene pendiente }${ftex(m)}`],
    hints: ['Deriva término a término, con $y\'$ cada vez que derives $y$.', 'Despeja $y\'$.', 'Reemplaza el punto.'],
    diff: { kind: 'implicit', F: q.F, x0: q.x0, y0: q.y0, slope: m.n / m.d },
    asks: [
      numAsk('slope', 'Pendiente $y\'$', `¿Cuánto vale $y'$ en $P=${P}$?`, fexpr(m), ['Deriva implícitamente.', 'Despeja $y\'$.', 'Reemplaza $x$ e $y$.'], 'Es la pendiente de la tangente en ese punto.'),
      { id: 'tan', label: 'Recta tangente', prompt: 'Escribe la **recta tangente** en $P$.', type: 'expr', answer: tan.expr, pts: [-1.3, 0.4, 1.7], hints: ['Usa $y-y_{0}=m\\left(x-x_{0}\\right)$.', `El punto es $${P}$.`, 'Despeja $y$.'], explain: 'Misma fórmula punto-pendiente.', final: true, lesson: 'despejar' },
    ],
    plot: q.plot ? { curves: [...q.plot, { expr: tan.expr, label: 'tangente', color: 'red' }], points: [{ x: q.x0, y: q.y0, label: 'P' }], view: square(0, 0, half * 1.6) } : undefined,
  })
}

function circle(x0: number, y0: number): Draft {
  const R2 = x0 * x0 + y0 * y0
  const R = Math.sqrt(R2)
  return implicit({
    statement: `x^{2}+y^{2}=${R2}`, F: `x^2+y^2-${R2}`, x0, y0, slope: [-x0, y0],
    derived: [[`2x+2y\\,y'=0`, 'La derivada de $x^{2}$ es $2x$; la de $y^{2}$ lleva $y\'$; la de una constante es $0$.']],
    isolated: [[`2y\\,y'=-2x`, 'Se pasa $2x$ restando.'], [`y'=-\\frac{x}{y}`, 'Se divide entre $2y$.']],
    evaluated: `-\\frac{${x0}}{${y0}}`,
    plot: [{ expr: `sqrt(${R2}-x^2)`, label: 'circunferencia', color: 'blue' }, { expr: `-sqrt(${R * R}-x^2)`, label: '', color: 'blue' }],
  })
}

function ellipse(a: number, x0: number, y0: number): Draft {
  const c = x0 * x0 + a * y0 * y0
  return implicit({
    statement: `x^{2}+${a}y^{2}=${c}`, F: `x^2+${a}*y^2-${c}`, x0, y0, slope: [-x0, a * y0],
    derived: [[`2x+${2 * a}y\\,y'=0`, 'El número que multiplica se conserva y aparece $y\'$.']],
    isolated: [[`${2 * a}y\\,y'=-2x`, 'Se deja el término con $y\'$ solo.'], [`y'=-\\frac{x}{${a}y}`, 'Se divide y se simplifica el $2$.']],
    evaluated: `-\\frac{${x0}}{${a}\\cdot ${par(y0)}}`,
    plot: [{ expr: `sqrt((${c}-x^2)/${a})`, label: 'elipse', color: 'blue' }, { expr: `-sqrt((${c}-x^2)/${a})`, label: '', color: 'blue' }],
  })
}

function mixed(x0: number, y0: number): Draft {
  const c = x0 * x0 + x0 * y0 + y0 * y0
  return implicit({
    statement: `x^{2}+xy+y^{2}=${c}`, F: `x^2+x*y+y^2-${c}`, x0, y0, slope: [-(2 * x0 + y0), x0 + 2 * y0],
    derived: [
      [`2x+\\left(y+x\\,y'\\right)+2y\\,y'=0`, 'El término $xy$ es un producto: regla del producto.'],
    ],
    isolated: [[`\\left(x+2y\\right)y'=-2x-y`, 'Se agrupan los términos con $y\'$ y se saca factor común.'], [`y'=-\\frac{2x+y}{x+2y}`, 'Se divide entre el paréntesis para dejar sola la derivada.']],
    evaluated: `-\\frac{2\\cdot ${par(x0)}+${par(y0)}}{${par(x0)}+2\\cdot ${par(y0)}}`,
  })
}

function cubicCurve(x0: number, y0: number): Draft {
  const c = x0 * x0 * y0 + y0 ** 3
  return implicit({
    statement: `x^{2}y+y^{3}=${c}`, F: `x^2*y+y^3-${c}`, x0, y0, slope: [-2 * x0 * y0, x0 * x0 + 3 * y0 * y0],
    derived: [[`\\left(2xy+x^{2}y'\\right)+3y^{2}y'=0`, 'Producto en el primer término y cadena en el segundo.']],
    isolated: [[`\\left(x^{2}+3y^{2}\\right)y'=-2xy`, 'Factor común $y\'$.'], [`y'=-\\frac{2xy}{x^{2}+3y^{2}}`, 'Se divide entre el paréntesis para dejar sola la derivada.']],
    evaluated: `-\\frac{2\\cdot ${par(x0)}\\cdot ${par(y0)}}{${par(x0)}^{2}+3\\cdot ${par(y0)}^{2}}`,
  })
}

export const IMPLICIT: DiffFamily = {
  T: () => circle(3, 4),
  G1: (g) => { const [a, b] = g.pick([[4, 3], [6, 8], [5, 12], [8, 6], [12, 5]]); return circle(a * g.pick([1, -1]), b * g.pick([1, -1])) },
  G2: (g) => ellipse(g.int(2, 5), g.pick([1, 2, 3, -2]), g.pick([1, 2, -1])),
  H1: (g) => mixed(g.pick([1, 2, 3]), g.pick([1, 2, 4])),
  H2: (g) => cubicCurve(g.pick([1, 2, 3, -2]), g.pick([1, 2])),
}

// ------------------------------------------------------------------ razones relacionadas

interface Rates {
  statement: string
  task: string
  relation: [string, string]
  choices: string[]
  /** Cantidad pedida en función del tiempo x. */
  f: string
  t0: number
  rate: number
  rateTex: string
  rateExpr: string
  derived: [string, string][]
  evaluated: [string, string][]
  unit: string
}

function rates(q: Rates): Draft {
  return draft({
    title: 'Razones relacionadas',
    statement: q.statement,
    task: q.task,
    method: 'Relacionar y derivar respecto al tiempo',
    methodWhy: 'Hay cantidades que cambian a la vez. Se escribe la ecuación que las une y se deriva respecto al tiempo: cada una aporta su rapidez.',
    steps: [
      S('La relación', 'Una ecuación válida en todo instante.', [q.relation], { warn: 'No reemplaces los valores del instante antes de derivar.' }),
      S('Derivar respecto al tiempo', 'Regla de la cadena: cada variable depende de $t$.', q.derived),
      S('Reemplazar el instante', 'Ahora sí entran los números.', q.evaluated),
    ],
    answer: `${q.rateTex}\\ ${q.unit}`,
    verification: [`\\text{Cambio en una milésima de segundo}\\approx ${fmtRead((fn(q.f)(q.t0 + 0.001) - fn(q.f)(q.t0)) / 0.001)}`],
    hints: ['¿Qué ecuación relaciona las cantidades?', 'Deriva los dos lados respecto a $t$.', 'Después reemplaza los datos del instante.'],
    diff: { kind: 'rates', f: q.f, t0: q.t0, rate: q.rate },
    asks: [
      { id: 'rel', label: 'La relación', prompt: '¿Qué ecuación relaciona las cantidades?', type: 'choice', answer: '0', choices: q.choices, correct: 0, hints: ['Piensa en la figura.', 'Debe unir lo que se conoce con lo que se pide.', 'Es una fórmula de geometría.'], explain: 'Todo lo demás sale de derivar esa ecuación.', lesson: 'despejar' },
      numAsk('rate', 'Rapidez de cambio', `Escribe la rapidez pedida, solo el número (puedes usar $\\pi$). Unidad: $${q.unit}$.`, q.rateExpr, ['Deriva respecto a $t$.', 'Reemplaza los valores del instante.', 'Ojo con el signo: negativo significa que disminuye.'], 'El signo indica si la cantidad crece o disminuye.'),
    ],
  })
}

function ripple(v: number, R: number): Draft {
  const rate = 2 * Math.PI * R * v
  return rates({
    statement: `r'=${v}\\ \\text{cm/s},\\quad r=${R}\\ \\text{cm}`,
    task: `El radio de un círculo crece a $${v}$ cm por segundo. ¿Con qué rapidez crece el **área** cuando el radio mide $${R}$ cm?`,
    relation: [`A=\\pi r^{2}`, 'Área del círculo.'], choices: ['$A=\\pi r^{2}$', '$A=2\\pi r$', '$A=\\frac{4}{3}\\pi r^{3}$'],
    f: `pi*(${v}*x)^2`, t0: R / v, rate, rateTex: `${2 * R * v}\\pi`, rateExpr: `${2 * R * v}*pi`, unit: '\\text{cm}^{2}\\text{/s}',
    derived: [[`\\frac{dA}{dt}=2\\pi r\\,\\frac{dr}{dt}`, 'Se deriva $r^{2}$ y se multiplica por la rapidez del radio.']],
    evaluated: [[`\\frac{dA}{dt}=2\\pi\\cdot ${R}\\cdot ${v}=${2 * R * v}\\pi`, 'Se reemplazan el radio y su rapidez.']],
  })
}

function balloon(v: number, R: number): Draft {
  return rates({
    statement: `r'=${v}\\ \\text{cm/s},\\quad r=${R}\\ \\text{cm}`,
    task: `Un globo esférico se infla y su radio crece a $${v}$ cm por segundo. ¿Con qué rapidez crece el **volumen** cuando el radio mide $${R}$ cm?`,
    relation: [`V=\\frac{4}{3}\\pi r^{3}`, 'Volumen de la esfera.'], choices: ['$V=\\frac{4}{3}\\pi r^{3}$', '$V=4\\pi r^{2}$', '$V=\\pi r^{2}$'],
    f: `(4/3)*pi*(${v}*x)^3`, t0: R / v, rate: 4 * Math.PI * R * R * v, rateTex: `${4 * R * R * v}\\pi`, rateExpr: `${4 * R * R * v}*pi`, unit: '\\text{cm}^{3}\\text{/s}',
    derived: [[`\\frac{dV}{dt}=4\\pi r^{2}\\,\\frac{dr}{dt}`, 'El $3$ del exponente se cancela con el denominador.']],
    evaluated: [[`\\frac{dV}{dt}=4\\pi\\cdot ${R}^{2}\\cdot ${v}=${4 * R * R * v}\\pi`, 'Se reemplazan los datos.']],
  })
}

function squareSide(v: number, s: number): Draft {
  return rates({
    statement: `s'=${v}\\ \\text{cm/s},\\quad s=${s}\\ \\text{cm}`,
    task: `El lado de un cuadrado crece a $${v}$ cm por segundo. ¿Con qué rapidez crece el **área** cuando el lado mide $${s}$ cm?`,
    relation: [`A=s^{2}`, 'Área del cuadrado.'], choices: ['$A=s^{2}$', '$A=4s$', '$A=s^{3}$'],
    f: `(${v}*x)^2`, t0: s / v, rate: 2 * s * v, rateTex: `${2 * s * v}`, rateExpr: `${2 * s * v}`, unit: '\\text{cm}^{2}\\text{/s}',
    derived: [[`\\frac{dA}{dt}=2s\\,\\frac{ds}{dt}`, 'Regla de la cadena.']],
    evaluated: [[`\\frac{dA}{dt}=2\\cdot ${s}\\cdot ${v}=${2 * s * v}`, 'Se reemplazan el lado y su rapidez.']],
  })
}

function ladder(x0: number, y0: number, L: number, v: number): Draft {
  const rate = frac(-x0 * v, y0)
  return rates({
    statement: `L=${L}\\ \\text{m},\\quad x'=${v}\\ \\text{m/s},\\quad x=${x0}\\ \\text{m}`,
    task: `Una escalera de $${L}$ m está apoyada en una pared. Su base se aleja a $${v}$ m por segundo. ¿Con qué rapidez cambia la **altura** del extremo de arriba cuando la base está a $${x0}$ m de la pared?`,
    relation: [`x^{2}+y^{2}=${L}^{2}`, 'Pitágoras: la escalera es la hipotenusa.'], choices: [`$x^{2}+y^{2}=${L * L}$`, `$x+y=${L}$`, `$xy=${L}$`],
    f: `sqrt(${L * L}-(${v}*x)^2)`, t0: x0 / v, rate: rate.n / rate.d, rateTex: ftex(rate), rateExpr: fexpr(rate), unit: '\\text{m/s}',
    derived: [[`2x\\,\\frac{dx}{dt}+2y\\,\\frac{dy}{dt}=0`, 'La longitud de la escalera no cambia: su derivada es cero.'], [`\\frac{dy}{dt}=-\\frac{x}{y}\\,\\frac{dx}{dt}`, 'Se despeja la rapidez pedida.']],
    evaluated: [
      [`y=\\sqrt{${L}^{2}-${x0}^{2}}=${y0}`, 'La altura en ese instante, por Pitágoras.'],
      [`\\frac{dy}{dt}=-\\frac{${x0}}{${y0}}\\cdot ${v}=${ftex(rate)}`, 'Negativo: la altura disminuye.'],
    ],
  })
}

function cone(Q: number, h: number): Draft {
  const rateCoef = frac(4 * Q, h * h)
  const t0 = (Math.PI * h ** 3) / (12 * Q)
  return rates({
    statement: `V'=${Q}\\ \\text{m}^{3}\\text{/min},\\quad r=\\frac{h}{2},\\quad h=${h}\\ \\text{m}`,
    task: `Se llena un tanque en forma de cono invertido a razón de $${Q}$ m³ por minuto. En todo momento el radio del agua es la mitad de su altura. ¿Con qué rapidez sube el **nivel** cuando el agua tiene $${h}$ m de altura?`.replace('m³', '$\\text{m}^{3}$'),
    relation: [`V=\\frac{1}{3}\\pi\\left(\\frac{h}{2}\\right)^{2}h=\\frac{\\pi h^{3}}{12}`, 'Volumen del cono, escrito solo con la altura usando que el radio es la mitad.'],
    choices: [r`$V=\frac{\pi h^{3}}{12}$`, r`$V=\pi h^{3}$`, r`$V=\frac{\pi h^{2}}{4}$`],
    f: `(12*${Q}*x/pi)^(1/3)`, t0, rate: (4 * Q) / (Math.PI * h * h), rateTex: `\\frac{${rateCoef.n}}{${rateCoef.d === 1 ? '' : rateCoef.d}\\pi}`, rateExpr: `${rateCoef.n}/(${rateCoef.d}*pi)`, unit: '\\text{m/min}',
    derived: [[`\\frac{dV}{dt}=\\frac{\\pi h^{2}}{4}\\,\\frac{dh}{dt}`, 'Se deriva $h^{3}$ y se simplifica con el $12$.']],
    evaluated: [
      [`${Q}=\\frac{\\pi\\cdot ${h}^{2}}{4}\\,\\frac{dh}{dt}`, 'Se reemplazan el caudal y la altura.'],
      [`\\frac{dh}{dt}=\\frac{${rateCoef.n}}{${rateCoef.d === 1 ? '' : rateCoef.d}\\pi}`, 'Se despeja la rapidez del nivel.'],
    ],
  })
}

export const RATES: DiffFamily = {
  T: () => ripple(2, 5),
  G1: (g) => balloon(g.int(1, 4), g.int(3, 9)),
  G2: (g) => squareSide(g.int(2, 6), g.int(4, 15)),
  H1: (g) => { const [a, b, c] = g.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 6, 10], [12, 5, 13]]); return ladder(a, b, c, g.int(1, 3)) },
  H2: (g) => cone(g.int(1, 5), g.pick([2, 4, 6, 8])),
}
