/* Cómo comprobar con la Casio fx-570ES PLUS un ejercicio de Cálculo I. Solo teclas verificadas. */
import type { CasioKeys, Problem } from '../types'
import { fmtNum, fmtRead, fn, toCasio } from '../util'
import { riemannPoints } from './integration2'

const PREP = (trig: boolean): CasioKeys => ({
  title: 'Preparar la calculadora',
  keys: trig ? ['MODE', '1 (COMP)', 'SHIFT', 'MODE (SETUP)', '4 (Rad)'] : ['MODE', '1 (COMP)'],
  note: trig ? 'Con funciones trigonométricas la calculadora debe estar en RADIANES (aparece una R pequeña arriba).' : 'MODE 1 es el modo de cálculo normal (COMP).',
})

/** Lo que muestra la pantalla, para leer: 2 decimales (`fmtRead`). Lo que se teclea va con `fmtNum` y su precisión. */
const num = (v: number) => fmtRead(Math.abs(v) < 1e-9 ? 0 : v)
const X = (expr: string) => toCasio(expr)

/** Escribir una expresión una vez y evaluarla con CALC en varios valores. */
function calc(title: string, expr: string, at: number[], note: string, expect?: string): CasioKeys {
  return { title, keys: [X(expr), ...at.flatMap((v) => ['CALC', fmtNum(v, 6), '='])], note, expect }
}

const derivative = (title: string, expr: string, x0: number, value: number, note: string): CasioKeys => ({
  title,
  keys: ['SHIFT', '∫ (d/dx)', X(expr), '▶', fmtNum(x0, 6), '='],
  expect: `$\\approx ${num(value)}$`,
  note,
})

export function casioForDiff(p: Omit<Problem, 'casio'>): CasioKeys[] {
  const d = p.diff!
  const items: CasioKeys[] = [PREP(!!p.usesTrig)]
  switch (d.kind) {
    case 'function': {
      const centre = d.vertex?.[0] ?? d.points?.[0]?.[0] ?? d.vertical ?? d.zeros[0] ?? 0
      items.push({ title: 'Explorar la función (TABLE)', keys: ['MODE', '7 (TABLE)', X(d.f), '=', fmtNum(centre - 5, 2), '=', fmtNum(centre + 5, 2), '=', '0.5', '='], note: 'La tabla deja ver dónde sube, dónde baja y dónde cambia de signo. Un ERROR marca un valor fuera del dominio. Para volver: MODE 1.' })
      if (d.zeros.length) items.push(calc('Comprobar los cortes con el eje $X$ (CALC)', d.f, d.zeros, 'En cada corte la función debe dar cero (o un número diminuto).', '$0$'))
      if (d.vertex) items.push(calc('Altura del vértice (CALC)', d.f, [d.vertex[0]], 'Evalúa la función en la coordenada del vértice.', `$\\approx ${num(d.vertex[1])}$`))
      else if (d.horizontal !== undefined) items.push(calc('Ver la asíntota horizontal (CALC)', d.f, [1000], 'Con un valor muy grande de $X$ el resultado se pega a la asíntota.', `valores cercanos a $${num(d.horizontal)}$`))
      else if (d.points?.length) items.push(calc('Comprobar un punto (CALC)', d.f, [d.points[0][0]], 'La función debe pasar por ese punto.', `$\\approx ${num(d.points[0][1])}$`))
      break
    }
    case 'circle':
      items.push({ title: 'Comprobar un punto de la circunferencia', keys: ['(', `${d.h + d.r}`, '−', `(${d.h})`, ')', 'x²', '+', '(', `${d.k}`, '−', `(${d.k})`, ')', 'x²', '='], expect: `$${d.r * d.r}$`, note: 'Un punto está en la circunferencia si la suma de los cuadrados da el radio al cuadrado.' })
      break
    case 'sets':
      items.push({ title: 'Contar las parejas', keys: [`${d.A.length}`, '×', `${d.B.length}`, '='], expect: `$${d.count}$`, note: 'La calculadora no maneja conjuntos: solo sirve para multiplicar las cantidades.' })
      break
    case 'limit': {
      const at = d.at === 'inf' ? [10, 100, 1000] : [d.at + 0.1, d.at + 0.001, d.at - 0.001]
      const f = d.lhopital && d.at === 'inf' ? [5, 10, 20] : at
      items.push(
        calc(
          d.at === 'inf' ? 'Ver a qué se acerca cuando $X$ crece (CALC)' : 'Acercarse al punto por los dos lados (CALC)',
          d.f,
          f,
          'La calculadora no calcula límites: evalúas muy cerca y miras hacia dónde van los resultados.',
          `valores cada vez más cercanos a $${num(d.value)}$`,
        ),
      )
      break
    }
    case 'continuity': {
      const left = d.left.replace(/\bk\b/g, `(${d.k})`)
      items.push(
        calc('Comprobar el trozo sin $k$ junto al punto', d.right, [d.at + 0.001], 'Evalúa muy cerca del punto donde cambia la función.', `$\\approx ${num(fn(d.right)(d.at + 0.001))}$`),
        calc('Comprobar el otro trozo con tu $k$', left, [d.at - 0.001], 'Si los dos resultados casi coinciden, tu $k$ es correcto.', `$\\approx ${num(fn(left)(d.at - 0.001))}$`),
      )
      break
    }
    case 'deriv':
      items.push(
        derivative('Derivada numérica en el punto', d.f, d.x0, fn(d.df)(d.x0), 'Con SHIFT, la tecla de la integral **deriva** (no integra). El resultado debe coincidir con tu derivada evaluada en ese punto.'),
        calc('Evaluar tu derivada (CALC)', d.df, [d.x0], 'Escribe TU derivada y evalúala: debe dar el mismo número que la tecla de derivada.', `$\\approx ${num(fn(d.df)(d.x0))}$`),
      )
      break
    case 'tangent':
      items.push(
        derivative('Pendiente de la tangente', d.f, d.x0, fn(d.df)(d.x0), 'La derivada numérica en el punto es la pendiente de la recta tangente.'),
        calc('Altura del punto de tangencia', d.f, [d.x0], 'Esa es la coordenada $y$ por donde deben pasar la tangente y la normal.', `$\\approx ${num(fn(d.f)(d.x0))}$`),
      )
      break
    case 'extrema':
      items.push(
        { title: 'Hallar un punto crítico con SOLVE', keys: [X(d.df), 'SHIFT', 'CALC (SOLVE)', fmtNum(d.max + 0.3, 2), '=', '='], expect: `$X\\approx ${num(d.max)}$`, note: `Para el otro crítico repite con un valor inicial cercano a $${num(d.min)}$.` },
        { title: 'Ver dónde sube y dónde baja (TABLE)', keys: ['MODE', '7 (TABLE)', X(d.f), '=', fmtNum(Math.min(d.max, d.min) - 2, 2), '=', fmtNum(Math.max(d.max, d.min) + 2, 2), '=', '0.5', '='], note: 'Mira la columna de resultados: el máximo es donde deja de subir y el mínimo donde deja de bajar. Para volver: MODE 1.' },
      )
      break
    case 'optim':
      items.push(
        { title: 'Explorar la función (TABLE)', keys: ['MODE', '7 (TABLE)', X(d.f), '=', fmtNum(d.a, 4), '=', fmtNum(d.b, 4), '=', fmtNum((d.b - d.a) / 20, 4), '='], note: 'El mayor valor de la tabla está cerca de tu respuesta. Para volver: MODE 1.' },
        derivative('La derivada en tu respuesta debe ser casi cero', d.f, d.at, 0, 'En un máximo la tangente es horizontal. Un número muy pequeño cuenta como cero.'),
        calc('Valor máximo', d.f, [d.at], 'Evalúa la función en tu valor de $X$.', `$\\approx ${num(fn(d.f)(d.at))}$`),
      )
      break
    case 'implicit':
      items.push({ title: 'Comprobar la pendiente', keys: ['Tu fracción de pendiente', 'S⇔D'], expect: `$\\approx ${num(d.slope)}$`, note: 'Escribe los números del punto en tu fórmula de la pendiente y pásala a decimal.' })
      break
    case 'antiderivative': {
      const pt = 1.5
      items.push(
        derivative('Comprobar tu antiderivada derivándola', d.F, pt, fn(d.f)(pt), `Escribe $F(X)$ dentro de la derivada numérica y evalúa en $X=${pt}$: debe dar lo mismo que el integrando evaluado ahí.`),
        calc('Evaluar el integrando en ese punto (CALC)', d.f, [pt], 'Debe coincidir con el resultado de la derivada numérica. La constante $C$ no afecta.', `$\\approx ${num(fn(d.f)(pt))}$`),
      )
      break
    }
    case 'definite':
      items.push(
        { title: 'Comprobar el valor de la integral definida', keys: ['∫', X(d.f), '▶', fmtNum(d.a, 6), '▶', fmtNum(d.b, 6), '='], expect: `$\\approx ${num(d.value)}$`, note: 'La calculadora integra numéricamente: debe coincidir con $F(b)-F(a)$ hecho a mano.' },
        calc('Comprobar con $F(b)-F(a)$ (CALC)', d.F, [d.b, d.a], 'Escribe tu antiderivada una vez y evalúala en los dos límites; resta el segundo resultado al primero.', `$F(b)-F(a)\\approx ${num(d.value)}$`),
      )
      break
    case 'riemann':
      items.push(
        calc('Evaluar $f$ en cada punto (CALC)', d.f, riemannPoints(d.a, d.b, d.n, d.rule), `Suma los resultados y multiplica por $\\Delta x=${fmtNum((d.b - d.a) / d.n, 4)}$: debe dar $S\\approx ${num(d.sum)}$.`),
        { title: 'Comparar con la integral exacta', keys: ['∫', X(d.f), '▶', fmtNum(d.a, 6), '▶', fmtNum(d.b, 6), '='], expect: `$\\approx ${num(d.exact)}$`, note: 'La suma de Riemann se acerca a este valor cuando $n$ crece.' },
      )
      break
    case 'ftc': {
      const answer = `${d.lower ? '-' : ''}${d.h.replace(/\bx\b/g, `(${d.g})`)}*(${d.dg})`
      items.push(calc('Evaluar tu derivada (CALC)', answer, [d.x0], 'Escribe $h(g(x))\\cdot g\'(x)$ una sola vez y evalúala en el punto. La calculadora no puede derivar una integral con límite variable.', `$\\approx ${num(d.value)}$`))
      break
    }
    case 'improper': {
      const big = [100, 1000]
      const F = fn(d.F)
      items.push(
        { title: 'Aproximar con un límite superior grande', keys: ['∫', X(d.f), '▶', fmtNum(d.a, 6), '▶', `${big[0]}`, '='], expect: d.value === null ? undefined : `$\\approx ${num(F(big[0]) - F(d.a))}$`, note: 'La calculadora no maneja el infinito: se sustituye por un número grande.' },
        { title: 'Subir el límite superior', keys: ['∫', X(d.f), '▶', fmtNum(d.a, 6), '▶', `${big[1]}`, '='], expect: d.value === null ? undefined : `$\\approx ${num(F(big[1]) - F(d.a))}$`, note: d.value === null ? 'El resultado sigue creciendo cuando subes el límite: la integral diverge.' : 'El resultado casi no cambia: se estabiliza en el valor de la integral.' },
      )
      break
    }
    case 'arc':
      items.push({ title: 'Comprobar la longitud con la integral', keys: ['∫', `√(1+(${X(d.df)})²)`, '▶', fmtNum(d.a, 6), '▶', fmtNum(d.b, 6), '='], expect: `$\\approx ${num(d.value)}$`, note: 'Es la fórmula de longitud de arco escrita tal cual: el integrando es $\\sqrt{1+(f\')^{2}}$.' })
      break
    case 'rates':
      items.push(derivative('Derivada respecto al tiempo', d.f, d.t0, d.rate, `Aquí $X$ hace de tiempo: la expresión es la cantidad pedida escrita en función de $t$ y se deriva en $t\\approx ${num(d.t0)}$.`))
      break
  }
  return items
}
