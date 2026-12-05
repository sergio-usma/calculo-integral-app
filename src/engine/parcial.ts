/**
 * Parcial final: dos ejercicios tipo con variantes por dificultad.
 *  - Familia 12: región entre dos semicircunferencias y el eje X (discos + arandela).
 *  - Familia 13: área entre dos parábolas y volumen al girarla sobre el eje X.
 */
import type { Draft } from './integrals'
import type { Level, Step } from './types'
import type { Frac, Rng } from './util'
import { add, exactOr, fl, fr, mul, neg, readText, term, val, fmtRead } from './util'

const BLUE = '#1f5fa8'
const RED = '#c0392b'
const FILL = '#9ec5f4'

const S = (title: string, why: string, lines: string[], extra?: Partial<Step>): Step => ({ title, why, lines, ...extra })

/** Un número en una fórmula: exacto (√3, 3/2) si se reconoce; si no, con 2 decimales. */
const num = (v: number) => exactOr(v)
/** Número con paréntesis si es negativo. */
const par = (v: number) => (v < 0 ? `\\left(${v}\\right)` : `${v}`)
const piFrac = (q: Frac) => (q.d === 1 ? `${q.n === 1 ? '' : q.n}\\pi` : `\\frac{${q.n === 1 ? '' : q.n}\\pi}{${q.d}}`)

// ------------------------------------------------------------------ Familia 12: semicircunferencias

/** "x", "(x-2)" o "(x+2)". */
const shiftTex = (h: number) => (h === 0 ? 'x' : `\\left(x${h > 0 ? '-' : '+'}${Math.abs(h)}\\right)`)
const sqTex = (h: number) => `${shiftTex(h)}^{2}`
const arcTex = (R: number, h: number) => `\\sqrt{${R * R}-${sqTex(h)}}`
const arcExpr = (R: number, h: number) => (h === 0 ? `sqrt(${R * R}-x^2)` : `sqrt(${R * R}-(x${h > 0 ? '-' : '+'}${Math.abs(h)})^2)`)

interface Piece {
  a: number
  b: number
  washer: boolean
  /** Integrando R² − r² ya reducido (LaTeX). */
  integrand: string
  /** Antiderivada (LaTeX) y evaluación. */
  Ftex: string
  F: (x: number) => Frac
  /** Sustitución de x en F (LaTeX). */
  sub: (x: number) => string
}

/**
 * Semicircunferencia exterior (radio R, centro h) e interior (radio r, centro h + c), con |c| < R − r.
 * `half` recorta la región a x ≥ h (solo con c = 0).
 */
export function semicircles(R: number, r: number, h = 0, c = 0, half = false): Draft {
  const k = h + c
  const lo = half ? h : h - R
  const hi = h + R
  const i0 = half ? h : k - r
  const i1 = k + r
  const u = shiftTex(h)
  const cube = (x: number) => (x - h) ** 3

  const disk = (a: number, b: number): Piece => ({
    a,
    b,
    washer: false,
    integrand: `${R * R}-${sqTex(h)}`,
    Ftex: `${R * R}x-\\frac{${u}^{3}}{3}`,
    F: (x) => add(fr(R * R * x), fr(-cube(x), 3)),
    sub: (x) => `${R * R}\\cdot ${par(x)}-\\frac{${par(x - h)}^{3}}{3}`,
  })

  const K = R * R - r * r + c * c
  const lin = c === 0 ? '' : `${c > 0 ? '-' : '+'}${2 * Math.abs(c)}${u}`
  const ring: Piece = {
    a: i0,
    b: i1,
    washer: true,
    integrand: `${K}${lin}`,
    Ftex: c === 0 ? `${K}x` : `${K}x${c > 0 ? '-' : '+'}${Math.abs(c) === 1 ? '' : Math.abs(c)}${u}^{2}`,
    F: (x) => fr(K * x - c * (x - h) ** 2),
    sub: (x) => (c === 0 ? `${K}\\cdot ${par(x)}` : `${K}\\cdot ${par(x)}-${par(c)}\\cdot ${par(x - h)}^{2}`),
  }
  const pieces: Piece[] = half ? [ring, disk(i1, hi)] : [disk(lo, i0), ring, disk(i1, hi)]

  const values = pieces.map((p) => add(p.F(p.b), neg(p.F(p.a))))
  const total = values.reduce((s, v) => add(s, v), fr(0))
  const value = Math.PI * val(total)
  const f = arcTex(R, h)
  const g = arcTex(r, k)
  const statement = `f(x)=${f},\\quad g(x)=${g},\\quad y=0${half ? `,\\quad x=${h}` : ''}`
  const symmetric = c === 0 && !half

  const xs: number[] = []
  for (let x = lo; x <= hi; x++) xs.push(x)
  const heightAt = (x: number, rad: number, cx: number) => {
    const q = rad * rad - (x - cx) ** 2
    return q < 0 ? '\\text{—}' : num(Math.sqrt(q))
  }
  const tableTex = `\\begin{array}{c|${'c'.repeat(xs.length)}} x & ${xs.join(' & ')} \\\\ \\hline f(x) & ${xs.map((x) => heightAt(x, R, h)).join(' & ')} \\\\ g(x) & ${xs.map((x) => heightAt(x, r, k)).join(' & ')} \\end{array}`

  const circleLines = (name: string, rad: number, cx: number) => [
    `y=${arcTex(rad, cx)}\\ \\Rightarrow\\ y^{2}=${rad * rad}-${sqTex(cx)}`,
    `${sqTex(cx)}+y^{2}=${rad * rad}\\quad\\text{(${name}: centro }(${cx},0),\\text{ radio }${rad})`,
  ]

  const names = (p: Piece) => (p.washer ? 'arandela' : 'disco')
  const setup = pieces.map((p) => `\\pi\\int_{${p.a}}^{${p.b}}\\left(${p.integrand}\\right)dx`).join('+')

  const ringWork = S(
    'Radios al cuadrado en la zona con hueco',
    'En el tramo central hay dos curvas: $R=f(x)$ (la más lejos del eje) y $r=g(x)$ (la más cercana). Cada raíz se cancela con su cuadrado y se restan **en ese orden**, con paréntesis.' + (c === 0 ? ' Como los centros coinciden, los términos con $x$ **se anulan** y queda una constante.' : ' Como los centros **no** coinciden, sobrevive un término con $x$.'),
    [
      `R(x)^{2}=\\left(${f}\\right)^{2}=${R * R}-${sqTex(h)}`,
      `r(x)^{2}=\\left(${g}\\right)^{2}=${r * r}-${sqTex(k)}`,
      `R^{2}-r^{2}=\\left(${R * R}-${sqTex(h)}\\right)-\\left(${r * r}-${sqTex(k)}\\right)`,
      ...(c === 0 ? [] : [`${sqTex(k)}=${h === 0 ? '' : `\\left(${u}${c > 0 ? '-' : '+'}${Math.abs(c)}\\right)^{2}=`}${u}^{2}${c > 0 ? '-' : '+'}${2 * Math.abs(c)}${u}+${c * c}`]),
      `R^{2}-r^{2}=${ring.integrand}`,
    ],
    { warn: 'Es $\\pi(R^{2}-r^{2})$, nunca $\\pi(R-r)^{2}$.' },
  )

  const pieceSteps = pieces.map((p, i) =>
    S(
      `Resolver la integral ${i + 1}: ${names(p)} de x = ${p.a} a x = ${p.b}`,
      `Se integra término a término${p.washer ? '' : ' (la derivada interna de $' + u + '$ es 1, así que $\\int ' + u + '^{2}dx=\\frac{' + u + '^{3}}{3}$)'} y se aplica el teorema fundamental: $F(b)-F(a)$.`,
      [
        `V_{${i + 1}}=\\pi\\int_{${p.a}}^{${p.b}}\\left(${p.integrand}\\right)dx`,
        `F(x)=${p.Ftex}`,
        `F(${p.b})=${p.sub(p.b)}=${fl(p.F(p.b))}`,
        `F(${p.a})=${p.sub(p.a)}=${fl(p.F(p.a))}`,
        `V_{${i + 1}}=\\pi\\left[${fl(p.F(p.b))}-\\left(${fl(p.F(p.a))}\\right)\\right]=${piFrac(values[i])}`,
      ],
    ),
  )

  const ballCheck = fr((half ? 2 : 4) * (R ** 3 - r ** 3), 3)
  const check = `${half ? '\\tfrac12\\cdot' : ''}\\tfrac43\\pi\\left(${R}^{3}-${r}^{3}\\right)=${piFrac(ballCheck)}`

  const steps: Step[] = [
    S('Entender el enunciado', 'Hay **tres fronteras** (dos semicircunferencias y el eje $X$) y el eje de giro es el **eje X**. Se pide el volumen del sólido.', [`f(x)=${f}`, `g(x)=${g}`, `y=0\\quad\\text{(eje de giro)}`]),
    S(
      '1a. Reconocer las curvas',
      'Elevando al cuadrado, cada raíz se convierte en la ecuación de una circunferencia. Como una raíz nunca es negativa ($y\\ge 0$), solo queda la **mitad superior**.',
      [...circleLines('f', R, h), ...circleLines('g', r, k)],
    ),
    S(
      '1b. Puntos de corte con el eje X (límites)',
      'Cada semicircunferencia toca el eje donde $y=0$. Esos puntos marcan dónde **cambia** la frontera de la región, así que serán los límites de integración.',
      [`f(x)=0\\ \\Rightarrow\\ ${sqTex(h)}=${R * R}\\ \\Rightarrow\\ x=${h - R},\\ x=${h + R}`, `g(x)=0\\ \\Rightarrow\\ ${sqTex(k)}=${r * r}\\ \\Rightarrow\\ x=${k - r},\\ x=${k + r}`, ...(half ? [`\\text{además el enunciado corta en }x=${h}`] : [])],
    ),
    S('1c. Tabla de valores', 'Para dibujar, sustituye valores enteros de $x$. La raya (—) significa que la función **no existe** ahí (raíz de un número negativo).', [tableTex]),
    S(
      '1d. Construir la gráfica y sombrear la región',
      '1. Dibuja los ejes con la **misma escala** (para que los arcos se vean redondos).\n\n2. Marca los puntos de la tabla y traza el arco grande $f$ y el arco pequeño $g$.\n\n3. **Sombrea** lo que queda **debajo de $f$, encima de $g$** (donde $g$ existe) y **encima del eje X** (donde $g$ no existe).\n\n4. Resalta el eje X: es el eje de giro.',
      [`\\text{región: }g(x)\\le y\\le f(x)\\ \\text{en }[${i0},${i1}]`, `\\text{región: }0\\le y\\le f(x)\\ \\text{en el resto de }[${lo},${hi}]`],
      { tip: 'La pestaña Gráfica la construye etapa por etapa.' },
    ),
    S(
      '2a. El elemento de integración: ¿disco o arandela?',
      'Dibuja un rectángulo vertical de ancho $dx$ y míralo en distintos lugares. Donde **solo existe $f$**, el rectángulo llega hasta el eje: al girar forma un **disco**. Donde **también existe $g$**, el rectángulo no toca el eje: al girar forma una **arandela** (disco con agujero). Por eso la integral se **parte en tramos**.',
      pieces.map((p) => `x\\in[${p.a},${p.b}]:\\ \\text{${names(p).toUpperCase()}}\\quad R=f(x),\\ r=${p.washer ? 'g(x)' : '0'}`),
      { warn: 'El error típico es restar g en todo el intervalo: fuera de su dominio g no existe.' },
    ),
    S('2b. Volumen del elemento', 'Cada rebanada es un cilindro delgado de espesor $dx$: área de la cara circular por el espesor.', ['\\text{disco: }dV=\\pi\\,f(x)^{2}\\,dx', '\\text{arandela: }dV=\\pi\\left[f(x)^{2}-g(x)^{2}\\right]dx']),
    S(
      '3a. Plantear la integral',
      'Se suman todas las rebanadas: una integral por cada tramo, y $V$ es la suma.' + (symmetric ? ` Como la figura es **simétrica** respecto a la recta $x=${h}$, los dos tramos de discos valen lo mismo.` : ''),
      [`V=${setup}`],
      symmetric ? { tip: 'Atajo: calcula un solo tramo de discos y multiplícalo por 2.' } : undefined,
    ),
    S('3b. Integrando de los discos', 'La raíz cuadrada y el cuadrado son operaciones inversas: $(\\sqrt{w})^{2}=w$ porque $w\\ge 0$ entre los límites.', [`f(x)^{2}=\\left(${f}\\right)^{2}=${R * R}-${sqTex(h)}`]),
    ringWork,
    ...pieceSteps,
    S(
      'Sumar los tramos',
      'El volumen total es la suma de los volúmenes de cada tramo.',
      [`V=${values.map((_, i) => `V_{${i + 1}}`).join('+')}`, `V=${values.map((v) => piFrac(v)).join('+')}`, `V=${piFrac(total)}`, `V\\approx ${fmtRead(value)}`],
    ),
    S(
      'Comprobar con geometría',
      `Al girar, ${half ? 'cada cuarto de círculo forma media esfera' : 'cada semicírculo forma una esfera'}. La región es la diferencia entre ambos, así que el sólido es la ${half ? 'media esfera' : 'esfera'} grande **menos** la pequeña. Sirve para verificar, pero en el parcial debes justificar con integrales.`,
      [`V=${check}\\ \\checkmark`],
    ),
    S('Respuesta final', 'Un volumen se escribe con unidades cúbicas.', [`V=${piFrac(total)}\\ \\text{unidades}^{3}\\approx ${fmtRead(value)}`]),
  ]

  const m = R + 1.5
  const x0 = (half ? h - 1.5 : h - m)
  const x1 = h + m
  return {
    title: 'Región entre dos semicircunferencias girando sobre el eje X',
    statement,
    task: 'La ecuación de una semicircunferencia de radio $R$ y centro $(h,0)$ es $y=\\sqrt{R^{2}-(x-h)^{2}}$ (con centro en el origen, $h=0$). Halla el volumen del sólido generado al girar **sobre el eje X** la región limitada por las dos curvas dadas y el eje $X$' + (half ? ` y la recta $x=${h}$` : '') + ', **justificando cada paso**:\n\n1. Construye la gráfica y sombrea la región.\n2. Dibuja el elemento de integración y especifica de qué se trata.\n3. Plantea y resuelve la integral correspondiente.',
    method: 'Volumen por discos y arandelas (por tramos)',
    methodWhy: 'La frontera de abajo de la región **cambia**: en unos tramos es el eje $X$ (rebanadas tipo **disco**, $\\pi R^{2}dx$) y en otro es la semicircunferencia pequeña (rebanadas tipo **arandela**, $\\pi(R^{2}-r^{2})dx$). Se integra por tramos y se suma.',
    steps,
    answer: `V=${piFrac(total)}\\ \\text{unidades}^{3}\\approx ${fmtRead(value)}`,
    verification: [`V=${check}`],
    hints: ['Eleva al cuadrado cada función: son circunferencias.', `La región cambia de forma en x = ${half ? i1 : `${i0} y x = ${i1}`}: ahí se parte la integral.`, 'Fuera del círculo pequeño usa discos ($\\pi f^{2}$); sobre él usa arandelas ($\\pi(f^{2}-g^{2})$).'],
    py: { kind: 'parcial', pieces: pieces.map((p) => [arcExpr(R, h), p.washer ? arcExpr(r, k) : '0', `${p.a}`, `${p.b}`]) },
    area: {
      curves: [
        { label: 'f', tex: `f(x)=${f}`, expr: arcExpr(R, h), color: BLUE },
        { label: 'g', tex: `g(x)=${g}`, expr: arcExpr(r, k), color: RED },
      ],
      regions: pieces.map((p) => ({ a: p.a, b: p.b, top: arcExpr(R, h), bottom: p.washer ? arcExpr(r, k) : '0', color: FILL })),
      points: [
        { x: lo, y: 0, label: half ? '' : `(${lo}, 0)` },
        ...(half ? [] : [{ x: i0, y: 0, label: `(${i0}, 0)` }]),
        { x: i1, y: 0, label: `(${i1}, 0)` },
        { x: hi, y: 0, label: `(${hi}, 0)` },
      ],
      view: [x0, x1, -1.2, -1.2 + ((x1 - x0) * 440) / 760],
      value,
      vline: half ? h : undefined,
      table: xs.map((x) => ({ x, label: `${x}` })),
    },
  }
}

// ------------------------------------------------------------------ Familia 13: dos parábolas

/** q·√n en LaTeX (n sin cuadrados; n = 1 es racional). */
const surd = (q: Frac, n: number, pi = false): string => {
  const sym = `${pi ? '\\pi' : ''}${n === 1 ? '' : `\\sqrt{${n}}`}`
  if (!sym) return fl(q)
  const a = Math.abs(q.n)
  const top = `${a === 1 ? '' : a}${sym}`
  return `${q.n < 0 ? '-' : ''}${q.d === 1 ? top : `\\frac{${top}}{${q.d}}`}`
}

/** √t = k·√n con n libre de cuadrados. */
const splitRoot = (t: number): [number, number] => {
  let k = 1
  let n = t
  for (let d = 2; d * d <= n; d++)
    while (n % (d * d) === 0) {
      n /= d * d
      k *= d
    }
  return [k, n]
}

/** Polinomio dado por coeficientes [c0, c1, c2…] como LaTeX. */
const poly = (c: Frac[]): string => {
  let s = ''
  c.forEach((q, i) => {
    if (q.n === 0) return
    if (i === 0) s += s ? (q.n < 0 ? `-${fl(neg(q))}` : `+${fl(q)}`) : fl(q)
    else s += term(q, i === 1 ? 'x' : `x^{${i}}`, !s)
  })
  return s || '0'
}
const ints = (...c: number[]) => c.map((v) => fr(v))
const integ = (c: Frac[]): Frac[] => [fr(0), ...c.map((q, i) => mul(q, fr(1, i + 1)))]
const evalAt = (c: Frac[], x: number) => c.reduce((s, q, i) => add(s, mul(q, fr(x ** i))), fr(0))
const exprOf = (c: number[]) => c.map((v, i) => (v === 0 ? '' : `+(${v})${i === 0 ? '' : i === 1 ? '*x' : `*x^${i}`}`)).join('').slice(1) || '0'

/**
 * f(x) = p x² + s (abajo) y g(x) = c + b x − m x² (arriba).
 * Con b = 0 los cortes son ±√t; con b ≠ 0 deben ser enteros.
 */
export function parabolas(p: number, s: number, m: number, b: number, c: number): Draft {
  const M = p + m
  const symmetric = b === 0
  const fC = [s, 0, p]
  const gC = [c, b, -m]
  const fT = poly(ints(...fC))
  // El orden de escritura de g respeta el estilo del enunciado: −x² + bx + c.
  const gT = `${term(fr(-m), 'x^{2}', true)}${b ? term(fr(b), 'x') : ''}+${c}`
  const hC = ints(c - s, b, -M)
  const wC = ints(c * c - s * s, 2 * b * c, b * b - 2 * c * m - 2 * s * p, -2 * b * m, m * m - p * p)

  let a1: number
  let a2: number
  let x1T: string
  let x2T: string
  let cutLines: string[]
  /** Evalúa ∫ del polinomio entre los cortes: devuelve q (a multiplicar por √n) y las líneas. */
  let definite: (coef: Frac[], name: string) => { q: Frac; n: number; lines: string[] }

  if (symmetric) {
    const t = (c - s) / M
    const [k, n] = splitRoot(t)
    const alpha = n === 1 ? `${k}` : `${k === 1 ? '' : k}\\sqrt{${n}}`
    a2 = Math.sqrt(t)
    a1 = -a2
    x1T = `-${alpha}`
    x2T = alpha
    cutLines = [`${fT}=${gT}`, `${M === 1 ? '' : M}x^{2}=${c - s}`, `x^{2}=${t}`, `x=\\pm\\sqrt{${t}}${alpha === `\\sqrt{${t}}` ? '' : `=\\pm ${alpha}`}`]
    definite = (coef, name) => {
      const F = integ(coef)
      // F solo tiene potencias impares: F(α) = α · Σ F_k t^((k−1)/2)
      const inside = F.reduce((acc, q, i) => (i % 2 ? add(acc, mul(q, fr(t ** ((i - 1) / 2)))) : acc), fr(0))
      const half = mul(inside, fr(k))
      const q = mul(half, fr(2))
      return {
        q,
        n,
        lines: [
          `${name}(x)=${poly(F)}`,
          `\\text{El integrando es par: }\\int_{-\\alpha}^{\\alpha}=2\\int_{0}^{\\alpha},\\quad\\alpha=${alpha}`,
          `\\alpha^{2}=${t},\\ \\text{así que }\\alpha^{3}=${t}\\alpha${F.length > 5 && F[5].n !== 0 ? `,\\ \\alpha^{5}=${t * t}\\alpha` : ''}`,
          `${name}(\\alpha)=${surd(half, n)}`,
          `2\\,${name}(\\alpha)=${surd(q, n)}`,
        ],
      }
    }
  } else {
    // 2·… : M x² − b x − (c − s) = 0
    const disc = Math.sqrt(b * b + 4 * M * (c - s))
    a1 = (b - disc) / (2 * M)
    a2 = (b + disc) / (2 * M)
    x1T = `${a1}`
    x2T = `${a2}`
    const factor = (r: number) => `\\left(x${r < 0 ? '+' : '-'}${Math.abs(r)}\\right)`
    cutLines = [`${fT}=${gT}`, `${poly(ints(-(c - s), -b, M))}=0`, `${M}${factor(a1)}${factor(a2)}=0`, `x=${a1},\\qquad x=${a2}`]
    definite = (coef, name) => {
      const F = integ(coef)
      const Fb = evalAt(F, a2)
      const Fa = evalAt(F, a1)
      const q = add(Fb, neg(Fa))
      return { q, n: 1, lines: [`${name}(x)=${poly(F)}`, `${name}(${a2})=${fl(Fb)}`, `${name}(${a1})=${fl(Fa)}`, `${name}(${a2})-${name}\\left(${a1}\\right)=${fl(Fb)}-\\left(${fl(Fa)}\\right)=${fl(q)}`] }
    }
  }

  const A = definite(hC, 'H')
  const W = definite(wC, 'W')
  const areaValue = val(A.q) * Math.sqrt(A.n)
  const value = Math.PI * val(W.q) * Math.sqrt(W.n)
  const aTex = surd(A.q, A.n)
  const vTex = surd(W.q, W.n, true)

  const f = (x: number) => p * x * x + s
  const g = (x: number) => c + b * x - m * x * x
  const mid = (a1 + a2) / 2
  const vertex = b / (2 * m)
  const top = g(Math.min(Math.max(vertex, a1), a2))
  const lo = Math.floor(a1)
  const hi = Math.ceil(a2)
  const xs: number[] = []
  for (let x = lo; x <= hi; x++) xs.push(x)
  const tableTex = `\\begin{array}{c|${'c'.repeat(xs.length)}} x & ${xs.join(' & ')} \\\\ \\hline f(x) & ${xs.map((x) => num(f(x))).join(' & ')} \\\\ G(x) & ${xs.map((x) => num(g(x))).join(' & ')} \\end{array}`

  const statement = `f(x)=${fT},\\quad G(x)=${gT}`
  /** El rótulo de un corte en el dibujo (texto simple, no LaTeX): exacto, «(√3, 4)». */
  const cutPt = (x: number) => `(${readText(x)}, ${readText(f(x))})`

  const steps: Step[] = [
    S('Entender el enunciado', 'Se piden **dos cosas** sobre la misma región: (1) su **área** y (2) el **volumen** del sólido al girarla sobre el eje $X$.', [`f(x)=${fT}`, `G(x)=${gT}`, '\\text{pide: }A\\ (\\text{unidades}^{2})\\ \\text{y}\\ V\\ (\\text{unidades}^{3})']),
    S(
      'Reconocer las curvas',
      'Las dos son **parábolas**: $f$ abre hacia arriba (coeficiente de $x^{2}$ positivo) y $G$ abre hacia abajo (negativo).',
      [`f:\\ \\text{abre hacia arriba, vértice }(0,${s})`, `G:\\ \\text{abre hacia abajo, vértice }\\left(${num(vertex)},${num(g(vertex))}\\right)`],
    ),
    S('Puntos de corte (límites de integración)', 'La región está encerrada entre las dos curvas, así que empieza y termina donde se cruzan: se iguala $f(x)=G(x)$.', cutLines, { vars: { a: x1T, b: x2T } }),
    S('Tabla de valores', 'Valores enteros que cubren la región, para marcar puntos.', [tableTex]),
    S(
      'Construir la gráfica y sombrear',
      '1. Dibuja los ejes y marca los puntos de la tabla.\n\n2. Traza cada parábola con un color.\n\n3. Marca los **dos cortes**.\n\n4. Sombrea la zona encerrada entre ellas y resalta el eje X (eje de giro).',
      [`\\text{cortes: }x=${x1T}\\approx ${fmtRead(a1)},\\quad x=${x2T}\\approx ${fmtRead(a2)}`],
    ),
    S('¿Quién está arriba?', 'Se prueba un punto intermedio: la función con mayor valor es el borde superior.', [`f(${num(mid)})=${num(f(mid))}`, `G(${num(mid)})=${num(g(mid))}`, `G(x)\\ge f(x)\\ \\text{en }[${x1T},${x2T}]`]),
    S(
      'Área: elemento y planteamiento',
      'Rectángulo vertical de ancho $dx$ y altura **arriba $-$ abajo**. Se suman todos con la integral.',
      ['dA=\\left[G(x)-f(x)\\right]dx', `A=\\int_{${x1T}}^{${x2T}}\\left[\\left(${gT}\\right)-\\left(${fT}\\right)\\right]dx`, `A=\\int_{${x1T}}^{${x2T}}\\left(${poly(hC)}\\right)dx`],
      { warn: 'Pon f entre paréntesis: el signo menos cambia todos sus términos.' },
    ),
    S('Área: resolver la integral', 'Regla de la potencia término a término y teorema fundamental del cálculo.', [...A.lines, `A=${aTex}\\ \\text{unidades}^{2}\\approx ${fmtRead(areaValue)}`], { vars: { A: aTex } }),
    S(
      'Volumen: ¿qué elemento se forma?',
      'El mismo rectángulo **no toca el eje X** en general (su borde de abajo es $f$). Al girarlo se forma una **arandela**: radio exterior $R=G(x)$ y radio interior $r=f(x)$.',
      [`R(x)=${gT}`, `r(x)=${fT}`, 'dV=\\pi\\left(R^{2}-r^{2}\\right)dx'],
    ),
    S(
      'Volumen: plantear la integral',
      'Se suman las arandelas entre los mismos cortes del área. $\\pi$ es constante y sale de la integral.',
      [`V=\\pi\\int_{${x1T}}^{${x2T}}\\left[\\left(${gT}\\right)^{2}-\\left(${fT}\\right)^{2}\\right]dx`],
      { warn: 'No es $\\pi\\int(G-f)^{2}\\,dx$. Cada radio se eleva al cuadrado POR SEPARADO.' },
    ),
    S(
      'Volumen: desarrollar los cuadrados',
      'Eleva cada polinomio al cuadrado completo (con sus dobles productos) y resta agrupando términos semejantes.',
      [`R^{2}=${poly(ints(c * c, 2 * b * c, b * b - 2 * c * m, -2 * b * m, m * m))}`, `r^{2}=${poly(ints(s * s, 0, 2 * s * p, 0, p * p))}`, `R^{2}-r^{2}=${poly(wC)}`],
    ),
    S('Volumen: resolver la integral', 'Integra término a término, evalúa en los cortes y multiplica por $\\pi$ al final.', [...W.lines, `V=${vTex}\\ \\text{unidades}^{3}\\approx ${fmtRead(value)}`], { vars: { V: vTex } }),
    S('¿Tiene sentido?', 'Área y volumen deben ser positivos y menores que el rectángulo (o cilindro) que encierra la región.', [`${fmtRead(areaValue)}<${num(a2 - a1)}\\cdot ${num(top)}`, `${fmtRead(value)}<\\pi\\cdot ${num(top)}^{2}\\cdot ${num(a2 - a1)}`]),
    S('Respuesta final', 'Entrega las dos respuestas con sus unidades.', [`A=${aTex}\\ \\text{unidades}^{2}`, `V=${vTex}\\ \\text{unidades}^{3}`]),
  ]

  const x0 = a1 - 1
  const x1 = a2 + 1
  return {
    title: 'Área entre parábolas y volumen al girar sobre el eje X',
    statement,
    task: 'Halla el **área** entre las curvas dadas. Luego determina el **volumen** del sólido generado al girar **sobre el eje X** la región plana obtenida. Justifica cada paso.',
    method: 'Área entre curvas y volumen por arandelas',
    methodWhy: 'Los cortes de las dos parábolas dan los límites. Para el **área** se integra la altura $G-f$; para el **volumen** cada rectángulo gira formando una arandela y se integra $\\pi(G^{2}-f^{2})$.',
    steps,
    answer: `A=${aTex}\\ \\text{u}^{2}\\approx ${fmtRead(areaValue)},\\qquad V=${vTex}\\ \\text{u}^{3}\\approx ${fmtRead(value)}`,
    verification: [`A\\approx ${fmtRead(areaValue)}`, `V\\approx ${fmtRead(value)}`],
    hints: ['Iguala $f(x)=G(x)$ para hallar los límites.', 'Área: $\\int(G-f)\\,dx$. Volumen: $\\pi\\int(G^{2}-f^{2})\\,dx$.', symmetric ? 'La figura es simétrica: integra de 0 al corte positivo y multiplica por 2.' : 'Los cortes no son simétricos: evalúa $F(b)-F(a)$ con paréntesis.'],
    py: { kind: 'parcial', pieces: [[exprOf(gC), exprOf(fC), symmetric ? `-sqrt(${(c - s) / M})` : `${a1}`, symmetric ? `sqrt(${(c - s) / M})` : `${a2}`]], area: true },
    area: {
      curves: [
        { label: 'f', tex: `f(x)=${fT}`, expr: exprOf(fC), color: BLUE },
        { label: 'g', tex: `G(x)=${gT}`, expr: exprOf(gC), color: RED },
      ],
      regions: [{ a: a1, b: a2, top: exprOf(gC), bottom: exprOf(fC), color: FILL }],
      points: [
        { x: a1, y: f(a1), label: cutPt(a1) },
        { x: a2, y: f(a2), label: cutPt(a2) },
      ],
      view: [x0, x1, -top * 0.12, top * 1.15],
      value,
      areaValue,
      table: xs.map((x) => ({ x, label: `${x}` })),
    },
  }
}

// ------------------------------------------------------------------ niveles
type Gen = (r: Rng) => Draft

export const PARCIAL_FAMILIES: Record<number, Record<Level, Gen>> = {
  12: {
    T: () => semicircles(4, 2),
    // Básico: solo el primer cuadrante (dos tramos, sin límites negativos).
    G1: (r) => {
      const [R, q] = r.pick([[3, 1], [3, 2], [4, 1], [4, 2], [5, 2], [5, 3]])
      return semicircles(R, q, 0, 0, true)
    },
    // Intermedio: como el parcial, con otros radios.
    G2: (r) => {
      const [R, q] = r.pick([[3, 1], [3, 2], [5, 2], [5, 3], [6, 3], [6, 4]])
      return semicircles(R, q)
    },
    // Avanzado: centro común fuera del origen.
    H1: (r) => {
      const [R, q] = r.pick([[3, 1], [3, 2], [4, 2], [5, 3]])
      return semicircles(R, q, r.pick([-3, -2, -1, 1, 2, 3]))
    },
    // Experto: centros distintos.
    H2: (r) => {
      const [R, q] = r.pick([[4, 1], [4, 2], [5, 2], [5, 3], [6, 3]])
      const max = R - q - 1
      return semicircles(R, q, 0, r.pick([-1, 1]) * r.int(1, max))
    },
  },
  13: {
    T: () => parabolas(1, 0, 1, 0, 4),
    // Básico: cortes enteros.
    G1: (r) => parabolas(1, 0, 1, 0, r.pick([2, 8, 18])),
    // Intermedio: cortes irracionales, como el parcial.
    G2: (r) => parabolas(1, 0, 1, 0, r.pick([6, 10, 12, 14, 16])),
    // Avanzado: coeficientes distintos y vértice desplazado.
    H1: (r) => {
      const [p, m] = r.pick([[2, 1], [1, 2], [1, 1]])
      const s = r.int(1, 2)
      const t = r.int(2, 5)
      return parabolas(p, s, m, 0, s + t * (p + m))
    },
    // Experto: región no simétrica (G tiene término en x).
    H2: (r) => {
      const [x1, x2] = r.pick([[-1, 2], [-1, 3], [-2, 1], [-2, 3], [-3, 1]])
      return parabolas(1, 0, 1, 2 * (x1 + x2), -2 * x1 * x2)
    },
  },
}
