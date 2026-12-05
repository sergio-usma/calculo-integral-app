import type { CasioKeys, Problem } from './types'
import { fmtNum, fmtRead, fn, simpson, toCasio } from './util'

const PREP = (trig: boolean): CasioKeys => ({
  title: 'Preparar la calculadora',
  keys: trig ? ['MODE', '1 (COMP)', 'SHIFT', 'MODE (SETUP)', '4 (Rad)'] : ['MODE', '1 (COMP)'],
  note: trig
    ? 'Esta integral lleva funciones trigonométricas: la calculadora debe estar en RADIANES (aparece una R pequeña arriba).'
    : 'MODE 1 es el modo de cálculo normal (COMP). Las integrales y derivadas numéricas solo funcionan ahí.',
})

export function casioForIntegral(p: Omit<Problem, 'casio'>): CasioKeys[] {
  const f = fn(p.fExpr!)
  const F = fn(p.FExpr!)
  const [lo, hi] = p.bounds!
  const pt = p.testPts?.[Math.floor((p.testPts?.length ?? 1) / 2)] ?? (lo + hi) / 2
  const num = simpson(f, lo, hi)
  return [
    PREP(!!p.usesTrig),
    {
      title: 'Comprobar tu antiderivada derivándola',
      keys: ['SHIFT', '∫ (d/dx)', toCasio(p.FExpr!), '▶', fmtNum(pt, 4), '='],
      expect: `$\\approx ${fmtRead(f(pt))}$`,
      note: `Escribe tu respuesta $F(X)$ dentro de $\\frac{d}{dx}$ y evalúa en $X=${fmtNum(pt, 4)}$. Debe darte el mismo número que el integrando evaluado ahí: $f(${fmtNum(pt, 4)})\\approx ${fmtRead(f(pt))}$. Si coincide, tu antiderivada es correcta (salvo la constante $C$).`,
    },
    {
      title: `Comprobar el valor de la integral definida de ${fmtNum(lo, 4)} a ${fmtNum(hi, 4)}`,
      keys: ['∫', toCasio(p.fExpr!), '▶', fmtNum(lo, 4), '▶', fmtNum(hi, 4), '='],
      expect: `$\\approx ${fmtRead(num)}$`,
      note: `La calculadora integra numéricamente. Compárala con $F(${fmtNum(hi, 4)})-F(${fmtNum(lo, 4)})=${fmtRead(F(hi) - F(lo))}$. Si tu pantalla pide primero otra casilla, muévete con las flechas: lo importante es que queden el integrando y los dos límites.`,
    },
    {
      title: 'Evaluar $F(X)$ en varios puntos sin reescribir (CALC)',
      keys: [toCasio(p.FExpr!), 'CALC', fmtNum(lo, 4), '=', 'CALC', fmtNum(hi, 4), '='],
      note: 'Escribe $F(X)$ una sola vez; CALC te pide el valor de $X$ cada vez. Útil para $F(b)-F(a)$.',
    },
  ]
}

export function casioForArea(p: Omit<Problem, 'casio'>): CasioKeys[] {
  const a = p.area!
  const [c1, c2] = a.curves
  const diff = `${toCasio(c1.expr)}-(${toCasio(c2.expr)})`
  const cuts = a.points.filter((q) => Math.abs(q.x) > 1e-9)
  const trig = !!p.usesTrig
  const lo = Math.min(...a.regions.map((r) => r.a))
  const hi = Math.max(...a.regions.map((r) => r.b))
  const items: CasioKeys[] = [PREP(trig)]
  if (cuts.length) {
    const c = cuts[0]
    items.push({
      title: 'Encontrar un punto de corte con SOLVE',
      keys: [diff, 'SHIFT', 'CALC (SOLVE)', fmtNum(c.x + 0.2, 3), '=', '='],
      expect: `$X\\approx ${fmtRead(c.x)}$`,
      note: 'Escribe $f(X)-g(X)$ (la calculadora lo iguala a $0$). Te pide un valor inicial de $X$: pon uno cercano al corte que buscas; con otro valor inicial encontrarás otro corte. SOLVE da solo UNA solución a la vez.',
    })
  }
  items.push({
    title: 'Ver quién está arriba (TABLE)',
    keys: ['MODE', '7 (TABLE)', diff, '=', fmtNum(lo, 3), '=', fmtNum(hi, 3), '=', fmtNum((hi - lo) / 6, 3), '='],
    note: 'La tabla muestra $f(X)-g(X)$. Positivo: $f$ está arriba. Negativo: $g$ está arriba. Donde cambia de signo hay un cruce. (Máximo 30 filas; si dice Stack ERROR, aumenta el paso.)',
  })
  items.push({
    title: 'Comprobar el área total',
    keys: ['MODE', '1 (COMP)', '∫', `Abs(${diff})`, '▶', fmtNum(lo, 4), '▶', fmtNum(hi, 4), '='],
    expect: `$\\approx ${fmtRead(a.value)}$`,
    note: 'La función Abs vuelve positiva la diferencia, así que suma las áreas aunque las curvas se crucen. Con cruces la calculadora puede perder precisión: mejor integra cada región por separado (de corte a corte) y suma.',
  })
  return items
}

/** Varios tramos o área + volumen (parcial final). */
function casioForParcial(p: Omit<Problem, 'casio'>): CasioKeys[] {
  const a = p.area!
  const items: CasioKeys[] = [PREP(false)]
  const lim = (v: number) => fmtNum(v, 6)
  if (a.areaValue !== undefined) {
    const reg = a.regions[0]
    const diff = `${toCasio(reg.top)}-(${toCasio(reg.bottom)})`
    items.push(
      { title: 'Encontrar los cortes con SOLVE', keys: [diff, 'SHIFT', 'CALC (SOLVE)', fmtNum(reg.b + 0.2, 3), '=', '='], expect: `$X\\approx ${fmtRead(reg.b)}$`, note: `Para el otro corte repite con un valor inicial cercano a ${fmtNum(reg.a, 3)}.` },
      { title: 'Comprobar el área', keys: ['∫', diff, '▶', lim(reg.a), '▶', lim(reg.b), '='], expect: `$\\approx ${fmtRead(a.areaValue)}$`, note: 'Integra arriba $-$ abajo. Si el corte es una raíz, escríbelo con $\\sqrt{\\ }$ en el límite.' },
    )
  }
  a.regions.forEach((reg, i) => {
    const washer = reg.bottom !== '0'
    const R = toCasio(reg.top)
    const part = washer ? `(${R})²-(${toCasio(reg.bottom)})²` : `(${R})²`
    const top = fn(reg.top)
    const bottom = fn(reg.bottom)
    const v = Math.PI * simpson((x) => top(x) ** 2 - bottom(x) ** 2, reg.a, reg.b)
    items.push({
      title: a.regions.length > 1 ? `Volumen del tramo ${i + 1} (${washer ? 'arandela' : 'disco'})` : 'Comprobar el volumen: $\\pi$ por la integral',
      keys: ['SHIFT', '×10ˣ (π)', '×', '∫', part, '▶', lim(reg.a), '▶', lim(reg.b), '='],
      expect: `$\\approx ${fmtRead(v)}$`,
      note: a.regions.length > 1 ? 'Anota el resultado: al final se suman todos los tramos.' : 'Cada radio se eleva al cuadrado por separado.',
    })
  })
  items.push({ title: 'Comparar con tu respuesta exacta', keys: ['Tu respuesta exacta', 'S⇔D'], expect: `$\\approx ${fmtRead(a.value)}$`, note: 'El volumen total (suma de los tramos) debe coincidir con este decimal.' })
  return items
}

export function casioForVolume(p: Omit<Problem, 'casio'>): CasioKeys[] {
  if (p.py?.kind === 'parcial') return casioForParcial(p)
  const a = p.area!
  const reg = a.regions[0]
  const washer = reg.bottom !== '0'
  const trig = !!p.usesTrig
  const R = toCasio(reg.top)
  const r = toCasio(reg.bottom)
  const integrand = washer ? `(${R})²-(${r})²` : `(${R})²`
  const lo = reg.a
  const hi = reg.b
  const items: CasioKeys[] = [PREP(trig)]
  const cut = a.points.find((q) => Math.abs(q.x) > 1e-9)
  if (washer && cut) {
    const diff = `${R}-(${r})`
    items.push({
      title: 'Encontrar un punto de corte con SOLVE',
      keys: [diff, 'SHIFT', 'CALC (SOLVE)', fmtNum(cut.x + 0.2, 3), '=', '='],
      expect: `$X\\approx ${fmtRead(cut.x)}$`,
      note: 'Escribe $R(X)-r(X)$ (la calculadora lo iguala a $0$) y un valor inicial cercano al corte que buscas. SOLVE da UNA solución a la vez: cambia el valor inicial para encontrar la otra.',
    })
  }
  items.push({
    title: 'Comprobar el volumen: $\\pi$ por la integral',
    keys: ['SHIFT', '×10ˣ (π)', '×', '∫', integrand, '▶', fmtNum(lo, 4), '▶', fmtNum(hi, 4), '='],
    expect: `$\\approx ${fmtRead(a.value)}$`,
    note: `Es $V=\\pi\\int ${washer ? '(R^{2}-r^{2})' : 'R^{2}'}\\,dx$. Escribe $\\pi$, multiplica y abre la integral $\\int$ con el integrando${washer ? ' (cada radio al cuadrado y restados)' : ''}. ${a.note ? a.note + ' ' : ''}Si la pantalla pide los límites en otra casilla, muévete con las flechas.`,
  })
  items.push({
    title: 'Comparar con tu respuesta exacta',
    keys: ['Tu respuesta exacta', 'S⇔D'],
    expect: `$\\approx ${fmtRead(a.value)}$`,
    note: 'Escribe tu resultado en forma exacta (por ejemplo una fracción por $\\pi$) y pulsa S⇔D para verlo en decimal. Debe coincidir con el valor anterior.',
  })
  return items
}
