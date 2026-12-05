import { compile, derivative, parse } from 'mathjs/number'
import type { Ask, Problem } from './types'
import { exactOr, fmtNum, fn, rng, fmtRead } from './util'

/* ---------- entrada del alumno: texto plano → función evaluable ---------- */
export function normalizeInput(s: string): string {
  return s
    .replace(/\*\*/g, '^')
    .replace(/π/g, 'pi')
    .replace(/√/g, 'sqrt')
    .replace(/\bln\s*\(/gi, 'log(')
    .replace(/\bsen\s*\(/gi, 'sin(')
    .replace(/\barcsin\b/gi, 'asin')
    .replace(/\barctan\b/gi, 'atan')
    .replace(/\be\^/g, 'exp(1)^')
    .replace(/[×·]/g, '*')
    .replace(/[−–]/g, '-')
    .replace(/,/g, '.')
    .replace(/\+\s*c\s*$/i, '')
    .trim()
}

export function toFn(src: string, vars: string[]): ((...a: number[]) => number) | null {
  try {
    const node = parse(normalizeInput(src))
    const c = node.compile()
    return (...args: number[]) => {
      const scope: Record<string, number> = {}
      vars.forEach((v, i) => (scope[v] = args[i]))
      const r = c.evaluate(scope)
      return typeof r === 'number' ? r : Number(r)
    }
  } catch {
    return null
  }
}

export function texPreview(src: string): string | null {
  if (!src.trim()) return null
  try {
    return parse(normalizeInput(src)).toTex({ parenthesis: 'auto', implicit: 'hide' })
  } catch {
    return null
  }
}

const PTS: Record<string, number[]> = { x: [0.37, 0.83, 1.21, 1.77], u: [0.41, 0.93, 1.6, 2.3], theta: [-1.1, -0.5, 0.25, 0.8, 1.2] }

/** ¿La expresión del alumno coincide numéricamente con la esperada en varios puntos? */
export function sameExpr(student: string, expected: string, v: string, pts?: number[]): boolean {
  const a = toFn(student, [v])
  const b = toFn(expected, [v])
  if (!a || !b) return false
  const P = pts ?? PTS[v] ?? PTS.x
  let n = 0
  for (const p of P) {
    let ya: number, yb: number
    try {
      ya = a(p)
      yb = b(p)
    } catch {
      return false
    }
    if (!Number.isFinite(yb)) continue
    if (!Number.isFinite(ya)) return false
    n++
    if (Math.abs(ya - yb) > 1e-6 * Math.max(1, Math.abs(yb))) return false
  }
  return n > 0
}

/** ¿La derivada de la expresión del alumno es `target`? (cualquier constante C sirve) */
export function derivativeIs(student: string, target: (x: number) => number, pts: number[], v = 'x'): boolean {
  const a = toFn(student, [v])
  if (!a) return false
  let n = 0
  for (const p of pts) {
    const h = 1e-5
    let d: number
    try {
      d = (a(p + h) - a(p - h)) / (2 * h)
    } catch {
      return false
    }
    const t = target(p)
    if (!Number.isFinite(t)) continue
    if (!Number.isFinite(d)) return false
    n++
    if (Math.abs(d - t) > 1e-4 * Math.max(1, Math.abs(t))) return false
  }
  return n > 0
}

export function numberOf(student: string): number | null {
  try {
    const v = compile(normalizeInput(student)).evaluate({ pi: Math.PI, e: Math.E })
    const n = typeof v === 'number' ? v : Number(v)
    return Number.isFinite(n) ? n : null
  } catch {
    return null
  }
}

/* ---------- preguntas ---------- */
export interface Question {
  id: string
  label: string
  /** Enunciado: markdown con $LaTeX$. */
  prompt: string
  kind: 'expr' | 'num' | 'nums' | 'choice'
  /** Variable de la expresión pedida. */
  v?: string
  /** Respuesta esperada en texto plano (para revelar). */
  expected: string
  /** Respuesta como fórmula, cuando no hay versión en texto plano. */
  expectedTex?: string
  choices?: string[]
  correct?: number
  hints: string[]
  explain: string
  /** Forma parte del resultado que se pide al intentar. */
  final?: boolean
  /** Lección de Pre-cálculo que más ayuda. */
  lesson?: string
  chips?: string[]
  /** Lado izquierdo con el que nace el campo cuando la respuesta es una función o una recta («F(x)=», «y=»). */
  lead?: string
  check: (answer: string, choice?: number) => boolean
}

/** El lado izquierdo de cada pregunta que pide una función: así se escribe siempre «f'(x)=», «F(x)=» o «y=». */
const LEADS: Record<string, string> = {
  df: "f'(x)=",
  d: "F'(x)=",
  F: 'F(x)=',
  final: 'F(x)=',
  tan: 'y=',
  nor: 'y=',
  par: 'y=',
  recta: 'y=',
  model: 'f(x)=',
  f: 'f(x)=',
  u: 'u=',
  du: '\\frac{du}{dx}=',
  g: 'g(u)=',
  dv: 'v=',
  x: 'x=',
  R: 'R(x)=',
  r: 'r(x)=',
}

/** Solo las expresiones que son una función tienen lado izquierdo; «h» es h(x) salvo cuando el integrando va en θ. */
const withLead = (q: Question): Question => {
  if (q.kind !== 'expr' || q.lead) return q
  const lead = q.id === 'h' ? (q.v === 'x' ? 'h(x)=' : undefined) : LEADS[q.id]
  return lead ? { ...q, lead } : q
}

const J = (s: string) => s.replace(/\*\*/g, '^')
const nonPy = (s: string) => J(s).replace(/\s+/g, '')

export const METHODS = ['Sustitución (cambio de variable)', 'Integración por partes', 'Sustitución trigonométrica', 'Fracciones parciales']

function methodIndex(p: Problem): number {
  switch (p.py?.kind) {
    case 'subst': return 0
    case 'parts': return 1
    case 'trig': return 2
    case 'pf': return 3
    default: return -1
  }
}

function finalQ(p: Problem): Question {
  const f = fn(p.fExpr!)
  return {
    id: 'final',
    label: 'Resultado final',
    prompt: 'Escribe la **antiderivada final** $F(x)$ (sin la constante $+C$).',
    kind: 'expr',
    v: 'x',
    expected: J(p.FExpr!),
    hints: ['Reúne lo que obtuviste en los pasos anteriores y vuelve a la variable $x$.', 'Comprueba derivando: al derivar tu respuesta debe volver el integrando.', 'Revisa signos y constantes (el $\\frac12$, el $-\\frac13$…).'],
    explain: 'Se acepta cualquier expresión cuya derivada sea el integrando (la constante C no importa).',
    check: (a) => derivativeIs(a, f, p.testPts ?? [0.4, 0.8, 1.3]),
  }
}

/** La forma de una expresión, con sus números tapados. */
const shape = (expr: string) => `Tiene la forma: $${parse(normalizeInput(expr)).toTex({ parenthesis: 'auto', implicit: 'hide' }).replace(/\d+/g, '\\square ')}$`

/** La primera `v` escrita en el procedimiento (no siempre queda en `vars`). */
const firstV = (p: Problem) =>
  p.steps.flatMap((s) => s.lines).map((l) => l.match(/(?:^|\\quad\s*)v=(.*)$/)?.[1]).find(Boolean)

/** Quita el «y =», «f'(x) =» o «m =» que se escribe por costumbre delante de la respuesta. */
export const dropLeft = (answer: string) => answer.replace(/^\s*[a-zA-Z](?:'|\^\(?'?\)?)?(?:\*?\(x\))?\s*=/, '')

const near = (a: number | null, b: number) => a !== null && Math.abs(a - b) < 1e-3 * Math.max(1, Math.abs(b))

function askQ(ask: Ask): Question {
  const check = (answer: string, choice?: number): boolean => {
    if (ask.type === 'choice') return choice === ask.correct
    const text = dropLeft(answer)
    if (ask.type === 'expr') return sameExpr(text, ask.answer, 'x', ask.pts)
    if (ask.type === 'num') return near(numberOf(text), numberOf(ask.answer)!)
    const mine = text.split(';').map(numberOf)
    const want = ask.answer.split(';').map((s) => numberOf(s)!)
    return mine.length === want.length && mine.every((v, i) => near(v, want[i]))
  }
  return {
    id: ask.id,
    label: ask.label,
    prompt: ask.prompt,
    kind: ask.type,
    v: ask.type === 'expr' ? 'x' : undefined,
    expected: ask.type === 'choice' ? ask.choices![ask.correct!] : ask.answer,
    choices: ask.choices,
    correct: ask.correct,
    hints: ask.hints,
    explain: ask.explain,
    final: ask.final,
    lesson: ask.lesson,
    check,
  }
}

/** Número fijo a partir de un texto (FNV-1a). */
const seedFrom = (text: string) => [...text].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261)

/** Las opciones salen en un orden sin patrón, fijo para cada variante (al recargar no cambian). */
function mixed(q: Question, id: string): Question {
  if (q.kind !== 'choice') return q
  const r = rng(seedFrom(`${id}:${q.id}`))
  const order = q.choices!.map((_, i) => i)
  for (let i = order.length - 1; i > 0; i--) {
    const j = r.int(0, i)
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  return {
    ...q,
    choices: order.map((i) => q.choices![i]),
    correct: order.indexOf(q.correct!),
    check: (answer, choice) => q.check(answer, choice === undefined ? undefined : order[choice]),
  }
}

export const buildQuiz = (p: Problem): Question[] => ordered(p).map((q) => withLead(mixed(q, p.id)))

function ordered(p: Problem): Question[] {
  if (p.asks) return p.asks.map(askQ)
  const qs: Question[] = []
  const mi = methodIndex(p)
  if (mi >= 0 && p.kind === 'integral')
    qs.push({
      id: 'method',
      label: 'Identificar el método',
      prompt: `Mira el integrando: $${p.statement}$\n\n¿Qué método conviene usar?`,
      kind: 'choice',
      choices: METHODS,
      correct: mi,
      expected: METHODS[mi],
      hints: ['¿Hay una función "dentro" de otra y su derivada afuera? $\\to$ sustitución.', '¿Hay un producto de tipos distintos, o un logaritmo solo? $\\to$ por partes.', '¿Hay una raíz de $a^{2}-x^{2}$? $\\to$ trigonométrica. ¿Cociente de polinomios? $\\to$ fracciones parciales.'],
      explain: p.methodWhy,
      check: (_a, c) => c === mi,
    })
  const m = p.py
  if (p.kind === 'integral' && m?.kind === 'subst') {
    const u = J(m.u)
    const g = J(m.g)
    qs.push(
      {
        id: 'u', label: 'Elegir u', prompt: 'Escribe la **sustitución** $u=\\;?$ (la parte "de adentro" cuya derivada aparece en el resto).', kind: 'expr', v: 'x', expected: u,
        hints: ['Busca una expresión dentro de un paréntesis, una raíz, un exponente o el argumento de un seno.', 'Su derivada debe aparecer (salvo una constante) fuera de ella.', 'Es la expresión de adentro completa, con todos sus términos.'],
        explain: 'u es la expresión interna: así du aparece en la integral.',
        check: (a) => sameExpr(a, u, 'x', p.testPts),
      },
      {
        id: 'du', label: 'Calcular du/dx', prompt: `Con $u=${p.steps[0].vars?.u ?? 'u(x)'}$, escribe la **derivada** $\\dfrac{du}{dx}$.`, kind: 'expr', v: 'x',
        expected: derivative(u, 'x').toString(),
        hints: ['Deriva término a término; la derivada de una constante es 0.', 'Regla de la cadena: deriva "lo de afuera" y multiplica por la derivada de "lo de adentro".', 'Usa $\\frac{d}{dx}x^{n}=nx^{n-1}$.'],
        explain: 'du = u′(x) dx. De aquí se despeja el pedazo que aparece en la integral.',
        check: (a) => derivativeIs(u, (x) => toFn(a, ['x'])?.(x) ?? NaN, p.testPts ?? [0.4, 0.8, 1.3]),
      },
      {
        id: 'g', label: 'Integrando en u', prompt: 'Escribe la integral **ya cambiada a la variable $u$** (solo la función $g(u)$, sin $du$). Incluye las constantes que salen de $du$.', kind: 'expr', v: 'u', expected: g,
        hints: ['Reemplaza todo lo de adentro por $u$ y el pedazo $dx$ por $\\frac{du}{\\text{constante}}$.', 'Si te sobra una $x$, despéjala de la ecuación de $u$.', shape(g)],
        explain: 'No debe quedar ninguna x mezclada con la u.',
        check: (a) => sameExpr(a, g, 'u'),
      },
      finalQ(p),
    )
  } else if (p.kind === 'integral' && m?.kind === 'parts') {
    const u1 = J(m.us[0])
    const f = fn(p.fExpr!)
    const u1f = fn(u1)
    qs.push(
      {
        id: 'u', label: 'Elegir u (LIATE)', prompt: 'Con la regla **LIATE**, escribe la función que conviene como $u$.', kind: 'expr', v: 'x', expected: u1,
        hints: ['LIATE: Logarítmica, Inversa trig., Algebraica, Trigonométrica, Exponencial.', 'Lo que aparezca primero en LIATE es $u$.', 'Es la que queda más simple al derivarla.'],
        explain: 'u debe simplificarse al derivar; dv debe poder integrarse.',
        check: (a) => sameExpr(a, u1, 'x', [0.6, 1.1, 1.7, 2.4]),
      },
      {
        id: 'dv', label: 'Hallar v', prompt: 'Con ese $u$, $dv$ es lo que sobra (integrando ÷ $u$). Escribe $v=\\int dv$ (sin constante).', kind: 'expr', v: 'x', expected: '', expectedTex: firstV(p),
        hints: ['Primero halla $dv=\\dfrac{f(x)}{u}$.', 'Integra $dv$ con la regla de la potencia o de la exponencial.', 'Compruébalo: al derivar $v$ debe volver $dv$.'],
        explain: 'v es la antiderivada de dv.',
        check: (a) => derivativeIs(a, (x) => f(x) / u1f(x), [0.6, 1.1, 1.7, 2.4]),
      },
      finalQ(p),
    )
  } else if (p.kind === 'integral' && m?.kind === 'trig') {
    const xt = J(m.x)
    const h = J(m.integrand)
    qs.push(
      {
        id: 'x', label: 'Sustitución trigonométrica', prompt: 'La raíz es de la forma $\\sqrt{a^{2}-x^{2}}$ (o con $b\\,x$). Escribe la sustitución $x=\\;?$ en función de $\\theta$.', kind: 'expr', v: 'theta', expected: xt,
        hints: ['Para $a^{2}-x^{2}$ se usa seno: $x=a\\sin\\theta$.', 'Si es $a^{2}-b^{2}x^{2}$ entonces $x=\\frac{a}{b}\\sin\\theta$.', 'Recuerda: $a=\\sqrt{\\text{(número)}}$.'],
        explain: 'Con $x=a\\sin\\theta$ la raíz se vuelve $a\\cos\\theta$.',
        check: (a) => sameExpr(a, xt, 'theta'),
      },
      {
        id: 'h', label: 'Integrando en $\\theta$', prompt: 'Después de sustituir ($f(x)\\,dx$) y simplificar con $\\sin^{2}+\\cos^{2}=1$, ¿cuál es el integrando **en $\\theta$**?', kind: 'expr', v: 'theta', expected: h,
        hints: ['La raíz se vuelve $a\\cos\\theta$ y $dx=\\dots\\cos\\theta\\,d\\theta$.', 'Multiplica: queda una constante por $\\cos^{2}\\theta$ (o $\\sin^{2}\\theta$ si $x^{2}$ está arriba).', shape(h)],
        explain: 'Un seno o coseno al cuadrado: luego se baja la potencia con el ángulo doble.',
        check: (a) => sameExpr(a, h, 'theta'),
      },
      finalQ(p),
    )
  } else if (p.kind === 'integral' && m?.kind === 'pf') {
    const labels = ['A', 'B', 'C']
    m.roots.forEach((r, i) => {
      const den = m.dens?.[i] ?? (r === 0 ? 'x' : r > 0 ? `x-${r}` : `x+${-r}`)
      qs.push({
        id: labels[i], label: `Hallar ${labels[i]}`, prompt: `En la descomposición, ${labels[i]} es el número sobre $\\dfrac{${labels[i]}}{${den}}$. Usa el valor $x=${r}$ que anula los otros factores. Escribe ${labels[i]} (puede ser una fracción, como $-\\tfrac32$).`,
        kind: 'num', expected: fmtNum(m.coefs[i], 6),
        hints: [`Sustituye $x=${r}$ en la ecuación sin denominadores: solo sobrevive un término.`, 'Despeja la letra: queda una ecuación de primer grado.', `El resultado vale ${fmtRead(m.coefs[i])}… (verifica el signo).`],
        explain: 'Cada raíz anula todos los términos menos uno.',
        check: (a) => { const n = numberOf(a); return n !== null && Math.abs(n - m.coefs[i]) < 1e-6 },
      })
    })
    qs.push(finalQ(p))
  } else if (p.kind === 'area' && p.area) {
    const a = p.area
    const bs = [...new Set(a.regions.flatMap((r) => [r.a, r.b]))].sort((x, y) => x - y)
    const top0 = a.regions[0].top === a.curves[0].expr ? 0 : 1
    const h0 = `(${a.regions[0].top})-(${a.regions[0].bottom})`
    qs.push(
      {
        id: 'cuts', label: 'Límites de integración', prompt: `Halla los **puntos de corte / límites** (valores de $x$) de la región${bs.length > 2 ? ' (hay varias regiones)' : ''}. Escríbelos de menor a mayor **separados por punto y coma**: p. ej. $0;\\ \\frac{\\pi}{2}$.`, kind: 'nums', expected: bs.map((b) => fmtNum(b, 6)).join('; '),
        hints: ['Iguala $f(x)=g(x)$ y despeja $x$.', 'Si el enunciado trae una recta vertical o el eje y ($x=0$), también es un límite.', `Hay ${bs.length} valores.`],
        explain: 'Los cortes son los límites a y b de la integral.',
        check: (s) => { const v = s.split(';').map(numberOf); return v.length === bs.length && v.every((n, i) => n !== null && Math.abs(n - bs[i]) < 1e-3) },
      },
      {
        id: 'top', label: '¿Quién está arriba?', prompt: `En la **primera región** (de $x=${exactOr(a.regions[0].a)}$ a $x=${exactOr(a.regions[0].b)}$), ¿cuál curva queda **arriba**? (usa un punto de prueba en el medio)`, kind: 'choice',
        choices: a.curves.map((c) => `$${c.tex}$`), correct: top0, expected: a.curves[top0].label,
        hints: ['Evalúa ambas funciones en el punto medio de la región.', 'La que da el número mayor está arriba.', 'Sin graficar: sustituye y compara.'],
        explain: 'Arriba $-$ abajo siempre da una altura positiva.', check: (_a, c) => c === top0,
      },
      {
        id: 'h', label: 'Altura del rectángulo', prompt: 'Escribe la **altura** $h(x)=\\text{arriba}-\\text{abajo}$ de la primera región (¡con paréntesis al restar!).', kind: 'expr', v: 'x', expected: J(h0),
        hints: ['Resta la curva de abajo a la de arriba.', 'Pon la segunda entre paréntesis para que cambien todos sus signos.', 'Simplifica si puedes (no es obligatorio).'],
        explain: 'dA = h dx; la integral suma todos los rectángulos.',
        check: (s) => sameExpr(s, h0, 'x', [0.3 + a.regions[0].a, (a.regions[0].a + a.regions[0].b) / 2, a.regions[0].b - 0.1]),
      },
      {
        id: 'area', label: 'Área total', prompt: `Calcula el **área total**. Puedes escribir un número o una expresión. Verifica con tu Casio.`, kind: 'num', expected: fmtNum(a.value, 6),
        hints: ['Evalúa $F(b)-F(a)$ con paréntesis.', 'Si hay varias regiones, suma las áreas (todas positivas).', `El área es aproximadamente ${fmtRead(a.value)}.`],
        explain: 'Comprueba con la Casio: $\\int(\\text{arriba}-\\text{abajo})\\,dx$ entre los límites.',
        check: (s) => { const n = numberOf(s); return n !== null && Math.abs(n - a.value) < 1e-3 * Math.max(1, Math.abs(a.value)) },
      },
    )
  } else if (p.py?.kind === 'parcial' && p.area) {
    const a = p.area
    const area = a.areaValue
    const bs = [...new Set(a.regions.flatMap((r) => [r.a, r.b]))].sort((x, y) => x - y)
    // Tramo con hueco: el que tiene curva interior.
    const ring = a.regions.find((r) => r.bottom !== '0')!
    const pts = [0.2, 0.4, 0.6, 0.8].map((t) => ring.a + (ring.b - ring.a) * t)
    const mixed = a.regions.length > 1
    const near = (s: string, v: number) => { const n = numberOf(s); return n !== null && Math.abs(n - v) < 1e-3 * Math.max(1, Math.abs(v)) }
    const expr = (id: string, label: string, prompt: string, expected: string, hints: string[], explain: string): Question => ({
      id, label, prompt, kind: 'expr', v: 'x', expected: J(expected), hints, explain,
      check: (t) => sameExpr(t, expected, 'x', pts),
    })
    qs.push(
      {
        id: 'elem', label: 'Elemento de integración', prompt: 'Al girar la región alrededor del eje X, ¿qué rebanadas aparecen?', kind: 'choice',
        choices: ['Solo discos', 'Solo arandelas', 'Discos en unos tramos y arandelas en otro'], correct: mixed ? 2 : 1, expected: mixed ? 'Discos y arandelas' : 'Arandelas',
        hints: ['Mira dónde la región toca el eje X.', 'Donde hay una curva interior queda un hueco.', 'Recorre la región de izquierda a derecha.'],
        explain: 'Disco: $\\pi R^{2}\\,dx$. Arandela: $\\pi(R^{2}-r^{2})\\,dx$.', check: (_a, c) => c === (mixed ? 2 : 1),
      },
      {
        id: 'cuts', label: 'Límites', prompt: 'Escribe **todos** los límites de integración, de menor a mayor, separados por punto y coma.', kind: 'nums', expected: bs.map((v) => fmtNum(v, 6)).join('; '),
        hints: [area !== undefined ? 'Iguala $f(x)=G(x)$.' : 'Busca dónde cada curva corta al eje X.', 'Si sale una raíz, recuerda el ±.', `Son ${bs.length} valores.`],
        explain: 'Cada cambio de frontera es un límite.',
        check: (t) => { const v = t.split(';').map(numberOf); return v.length === bs.length && v.every((n, i) => n !== null && Math.abs(n - bs[i]) < 1e-3) },
      },
    )
    if (area !== undefined)
      qs.push({
        id: 'area', label: 'Área', prompt: 'Calcula el **área** entre las curvas (número o expresión).', kind: 'num', expected: fmtNum(area, 6),
        hints: ['$A=\\int(\\text{arriba}-\\text{abajo})\\,dx$.', 'Evalúa entre los cortes.', `Aproximadamente ${fmtRead(area)}.`],
        explain: '$dA=(G-f)\\,dx$.', check: (t) => near(t, area),
      })
    qs.push(
      expr('R', 'Radio exterior', 'En el tramo **con hueco**, escribe el radio exterior $R(x)$.', ring.top, ['Es la curva más lejos del eje X.', 'Prueba un punto del tramo.', 'Copia la función completa.'], 'R es el borde de afuera.'),
      expr('r', 'Radio interior', 'En el mismo tramo, escribe el radio interior $r(x)$.', ring.bottom, ['Es la curva más cerca del eje X.', 'Es la otra función.', 'Copia la función completa.'], 'r es el borde del hueco.'),
      expr('dV', 'Integrando $R^{2}-r^{2}$', 'Escribe $R^{2}-r^{2}$ para ese tramo (sin el $\\pi$).', `(${ring.top})^2-(${ring.bottom})^2`, ['Eleva cada radio por separado.', 'La raíz al cuadrado desaparece.', 'Resta con paréntesis.'], '$dV=\\pi(R^{2}-r^{2})\\,dx$.'),
      {
        id: 'vol', label: 'Volumen total', prompt: 'Calcula el **volumen total** (número o expresión).', kind: 'num', expected: fmtNum(a.value, 6),
        hints: [mixed ? 'Suma el volumen de todos los tramos.' : '$V=\\pi\\int(R^{2}-r^{2})\\,dx$.', 'No olvides el $\\pi$.', `Aproximadamente ${fmtRead(a.value)}.`],
        explain: 'Comprueba con la Casio.', check: (t) => near(t, a.value),
      },
    )
  } else if (p.kind === 'volume' && p.area) {
    const a = p.area
    const reg = a.regions[0]
    const washer = reg.bottom !== '0'
    const note = a.note ? `\n\n_(${a.note})_` : ''
    const pts = [0.2, 0.4, 0.6, 0.8].map((t) => reg.a + (reg.b - reg.a) * t)
    const dV = washer ? `(${reg.top})^2-(${reg.bottom})^2` : `(${reg.top})^2`
    const dVf = fn(dV)
    qs.push(
      {
        id: 'elem', label: 'Disco o arandela', prompt: `Al girar la región alrededor del eje X, ¿qué forma tiene la rebanada (el elemento de integración)?${note}`, kind: 'choice',
        choices: ['Disco (sin hueco: la región toca el eje de giro)', 'Arandela (con hueco: hay una curva de adentro y otra de afuera)'], correct: washer ? 1 : 0, expected: washer ? 'Arandela' : 'Disco',
        hints: ['Mira la gráfica: ¿la región está pegada al eje X en todo el intervalo?', 'Si entre la región y el eje queda espacio vacío, al girar queda un hueco.', washer ? 'Hay dos curvas distintas del eje: arandela.' : 'Una sola curva sobre el eje X: disco.'],
        explain: 'Disco: $dV=\\pi R^{2}\\,dx$. Arandela: $dV=\\pi(R^{2}-r^{2})\\,dx$.', check: (_a, c) => c === (washer ? 1 : 0),
      },
      {
        id: 'cuts', label: 'Límites de integración', prompt: `Escribe los **límites** $a$ y $b$ (valores de $x$), de menor a mayor **separados por punto y coma**: p. ej. $0;\\ \\frac{\\pi}{2}$.${note}`, kind: 'nums', expected: `${fmtNum(reg.a, 6)}; ${fmtNum(reg.b, 6)}`,
        hints: [washer ? 'Iguala las dos funciones y despeja x.' : 'Mira dónde la curva corta al eje X (y = 0) y si el enunciado trae otra frontera (x = número).', 'Si sale una raíz cuadrada, recuerda las dos soluciones ±.', 'Para ángulos usa $\\pi$.'],
        explain: 'Los límites marcan dónde empieza y dónde termina la región.',
        check: (t) => { const v = t.split(';').map(numberOf); return v.length === 2 && v.every((n, i) => n !== null && Math.abs(n - (i ? reg.b : reg.a)) < 1e-3) },
      },
      {
        id: 'R', label: washer ? 'Radio exterior $R(x)$' : 'Radio del disco $R(x)$', prompt: washer ? `Escribe el **radio exterior** $R(x)$: la curva **más lejos** del eje X.${note}` : `Escribe el **radio** $R(x)$ del disco: la distancia del eje X a la curva.${note}`, kind: 'expr', v: 'x', expected: J(reg.top),
        hints: ['El radio es la altura de la curva sobre el eje X.', washer ? 'Prueba un punto en medio de los límites: la que da el valor mayor es el radio exterior.' : 'Es la función del enunciado.', 'Copia la función completa, con sus raíces y potencias.'],
        explain: '$R(x)$ es lo que se eleva al cuadrado en el integrando.',
        check: (t) => sameExpr(t, reg.top, 'x', pts),
      },
    )
    if (washer)
      qs.push({
        id: 'r', label: 'Radio interior $r(x)$', prompt: `Escribe el **radio interior** $r(x)$: la curva **más cerca** del eje X.${note}`, kind: 'expr', v: 'x', expected: J(reg.bottom),
        hints: ['Es la otra curva del enunciado.', 'La que da el valor menor en un punto de prueba.', 'Si es un número, escríbelo (p. ej. $3$).'],
        explain: '$r(x)$ es el borde del hueco.',
        check: (t) => sameExpr(t, reg.bottom, 'x', pts),
      })
    qs.push(
      {
        id: 'dV', label: washer ? 'Integrando $R^{2}-r^{2}$' : 'Integrando $R^{2}$', prompt: washer ? `Escribe el **integrando sin el $\\pi$**: $R(x)^{2}-r(x)^{2}$. Eleva cada radio al cuadrado COMPLETO y luego resta.${note}` : `Escribe el **integrando sin el $\\pi$**: $R(x)^{2}$.${note}`, kind: 'expr', v: 'x', expected: J(dV),
        hints: [washer ? 'Es $(R)^{2}-(r)^{2}$: pon paréntesis alrededor de cada radio.' : 'Es la función al cuadrado: la raíz desaparece.', 'Puedes dejarlo sin expandir, se acepta cualquier forma equivalente.', washer ? '$(a+b)^{2}=a^{2}+2ab+b^{2}$ (no $a^{2}+b^{2}$).' : '$(\\sqrt{u})^{2}=u$.'],
        explain: washer ? '$dV=\\pi(R^{2}-r^{2})\\,dx$, NO $\\pi(R-r)^{2}\\,dx$.' : '$dV=\\pi R^{2}\\,dx$.',
        check: (t) => sameExpr(t, dV, 'x', pts) && !!toFn(t, ['x']) && Number.isFinite(dVf(pts[1])),
      },
      {
        id: 'vol', label: 'Volumen', prompt: `Calcula el **volumen** $V=\\pi\\int_{a}^{b}\\ldots\\,dx$. Puedes escribir un número o una expresión. Verifica con tu Casio.${note}`, kind: 'num', expected: fmtNum(a.value, 6),
        hints: ['Evalúa $F(b)-F(a)$ con paréntesis y multiplica por $\\pi$ al final.', 'Comprueba con la Casio: $\\pi\\times\\int(\\dots)$ entre los límites.', `El volumen es aproximadamente ${fmtRead(a.value)}.`],
        explain: 'Comprueba con la Casio: $\\pi\\times\\int(R^{2}-r^{2})\\,dx$.',
        check: (t) => { const n = numberOf(t); return n !== null && Math.abs(n - a.value) < 1e-3 * Math.max(1, Math.abs(a.value)) },
      },
    )
  }
  return qs
}

/** Parte de `expected` que aún no se ha escrito (autocompletado fantasma). */
export function ghostOf(typed: string, expected: string): string {
  const t = typed.replace(/\s+/g, '')
  const e = expected.replace(/\s+/g, '')
  if (!t) return e
  if (e.toLowerCase().startsWith(t.toLowerCase())) return e.slice(t.length)
  return ''
}

export { nonPy }
