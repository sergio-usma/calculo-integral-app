/* Cómo comprobar con la Casio fx-570ES PLUS un ejercicio de Cálculo I. Solo teclas verificadas. */
import type { CasioKeys, Problem } from '../types'
import { fmtNum, fn, toCasio } from '../util'

const PREP = (trig: boolean): CasioKeys => ({
  title: 'Preparar la calculadora',
  keys: trig ? ['MODE', '1 (COMP)', 'SHIFT', 'MODE (SETUP)', '4 (Rad)'] : ['MODE', '1 (COMP)'],
  note: trig ? 'Con funciones trigonométricas la calculadora debe estar en RADIANES (aparece una R pequeña arriba).' : 'MODE 1 es el modo de cálculo normal (COMP).',
})

const num = (v: number) => fmtNum(Math.abs(v) < 1e-9 ? 0 : v, 4)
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
    case 'rates':
      items.push(derivative('Derivada respecto al tiempo', d.f, d.t0, d.rate, `Aquí $X$ hace de tiempo: la expresión es la cantidad pedida escrita en función de $t$ y se deriva en $t\\approx ${num(d.t0)}$.`))
      break
  }
  return items
}
