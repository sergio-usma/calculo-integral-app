/* Versión en SymPy de un ejercicio de Cálculo I: cada guion termina comprobando el resultado con `assert`. */
import type { PyBlock } from '../python'
import type { Problem } from '../types'
import { fn } from '../util'

/** mathjs → texto que entiende sympify (los números exactos se conservan). */
const q = (s: string) => JSON.stringify(s.replace(/\^/g, '**').replace(/\blog\(/g, 'log(').replace(/\s+/g, ''))
const num = (v: number) => Number(v.toPrecision(12)).toString()

const setup = (p: Problem): PyBlock => ({
  title: 'Preparación: importar SymPy',
  math: p.statement,
  note: 'SymPy trabaja con letras como `x`. En Python la potencia es `**`, no `^`.',
  code: `from sympy import symbols, sympify, diff, limit, solve, simplify, factor, N, oo, pi, E, Rational

x, y, k = symbols('x y k', real=True)
VARS = {"x": x, "y": y, "k": k, "pi": pi, "e": E}

def leer(texto):
    """Convierte texto en una expresión simbólica."""
    return sympify(texto, locals=VARS)`,
})

const block = (title: string, math: string | undefined, note: string, code: string): PyBlock => ({ title, math, note, code })

export function diffScript(p: Problem): PyBlock[] {
  const d = p.diff!
  const head = setup(p)
  switch (d.kind) {
    case 'function': {
      const checks = [
        ...d.zeros.map((z) => `assert abs(float(N(f.subs(x, ${num(z)})))) < 1e-8   # corte con el eje X`),
        ...(d.y0 === null ? [] : [`assert abs(float(N(f.subs(x, 0))) - (${num(d.y0)})) < 1e-8   # corte con el eje Y`]),
        ...(d.vertex ? [`assert abs(float(N(diff(f, x).subs(x, ${num(d.vertex[0])})))) < 1e-8   # vértice`, `assert abs(float(N(f.subs(x, ${num(d.vertex[0])}))) - (${num(d.vertex[1])})) < 1e-8`] : []),
        ...(d.horizontal === undefined ? [] : [`assert limit(f, x, oo) == ${num(d.horizontal)}   # asíntota horizontal`]),
        ...(d.points ?? []).map(([a, b]) => `assert abs(float(N(f.subs(x, ${num(a)}))) - (${num(b)})) < 1e-8   # punto`),
      ]
      return [
        head,
        block('La función', undefined, 'Se escribe en la variable x.', `f = leer(${q(d.f)})\nprint("f(x) =", f)`),
        block('Cortes', undefined, 'Dónde vale cero y cuánto vale en cero.', `print("ceros:", solve(f, x))\nprint("f(0) =", f.subs(x, 0))`),
        block('Forma de la función', undefined, 'La derivada y la forma factorizada ayudan a leerla.', `print("factorizada:", factor(f))\nprint("derivada:", simplify(diff(f, x)))`),
        block('Comprobación', undefined, 'Cada dato de la app debe cumplirse.', `${checks.join('\n')}\nprint("✔ Coincide")`),
      ]
    }
    case 'circle':
      return [
        head,
        block('La circunferencia', '(x-h)^2+(y-k)^2=r^2', 'Todo se escribe en un lado.', `F = (x - (${d.h}))**2 + (y - (${d.k}))**2 - ${d.r * d.r}`),
        block('Dos mitades', undefined, 'Al despejar y salen dos soluciones: no es función.', `mitades = solve(F, y)\nprint(mitades)`),
        block('Puntos', undefined, 'Los cuatro extremos.', `extremos = [(${d.h + d.r}, ${d.k}), (${d.h - d.r}, ${d.k}), (${d.h}, ${d.k + d.r}), (${d.h}, ${d.k - d.r})]`),
        block('Comprobación', undefined, 'Los extremos cumplen la ecuación y hay dos mitades.', `assert all(F.subs({x: a, y: b}) == 0 for a, b in extremos)\nassert len(mitades) == 2\nprint("✔ Coincide")`),
      ]
    case 'sets':
      return [
        head,
        block('Los conjuntos', undefined, 'Un conjunto se escribe con llaves.', `A = [${d.A.join(', ')}]\nB = [${d.B.join(', ')}]`),
        block('Producto cartesiano', 'A\\times B', 'Cada elemento de A con cada elemento de B.', `AxB = [(a, b) for a in A for b in B]\nprint(AxB)`),
        block('Contar', undefined, 'La cantidad de parejas.', `print(len(AxB), "parejas")`),
        block('Comprobación', undefined, 'Coincide con la app y el orden importa.', `assert len(AxB) == ${d.count} == len(A) * len(B)\nassert set(AxB) != {(b, a) for a, b in AxB}\nprint("✔ Coincide")`),
      ]
    case 'limit': {
      const to = d.at === 'inf' ? 'oo' : `${d.at}`
      return [
        head,
        block('La función', undefined, 'Se escribe igual que en el enunciado.', `f = leer(${q(d.f)})\nprint("f(x) =", f)`),
        block('Probar cerca del punto', undefined, 'Antes de calcular, se mira hacia dónde van los valores.', d.at === 'inf' ? 'for t in (10, 20, 30):\n    print(t, N(f.subs(x, t)))' : `for t in (${d.at} + 0.1, ${d.at} + 0.01, ${d.at} + 0.001):\n    print(t, N(f.subs(x, t)))`),
        block('El límite', undefined, '`limit` hace el trabajo simbólico.', `L = limit(f, x, ${to})\nprint("límite =", L)`),
        block('Comprobación', undefined, 'Se compara con el resultado de la app.', `assert abs(float(N(L)) - (${num(d.value)})) < 1e-8\nprint("✔ Coincide")`),
      ]
    }
    case 'continuity':
      return [
        head,
        block('Los dos trozos', undefined, 'El trozo de la izquierda lleva la incógnita `k`.', `izq = leer(${q(d.left)})\nder = leer(${q(d.right)})`),
        block('Límite del trozo sin k', undefined, 'Es la altura a la que hay que llegar.', `L = limit(der, x, ${d.at})\nprint("se acerca a", L)`),
        block('Despejar k', undefined, 'Se iguala el otro trozo a ese valor.', `sol = solve(izq.subs(x, ${d.at}) - L, k)\nprint("k =", sol)`),
        block('Comprobación', undefined, 'El valor debe ser el de la app.', `assert abs(float(sol[0]) - (${num(d.k)})) < 1e-9\nprint("✔ Coincide")`),
      ]
    case 'deriv':
      return [
        head,
        block('La función', undefined, 'Se declara f.', `f = leer(${q(d.f)})`),
        d.byDefinition
          ? block('La definición de derivada', "f'(x)=\\lim_{h\\to 0}\\frac{f(x+h)-f(x)}{h}", 'Es exactamente el cociente que hiciste a mano.', `h = symbols('h')\ncociente = (f.subs(x, x + h) - f) / h\ndf = simplify(limit(cociente, h, 0))\nprint("f'(x) =", df)`)
          : block('Derivar', undefined, '`diff` aplica las reglas de derivación.', `df = simplify(diff(f, x))\nprint("f'(x) =", df)`),
        block('Evaluar en el punto', undefined, 'La derivada en un punto es un número.', `m = N(df.subs(x, ${d.x0}))\nprint("f'(${d.x0}) ≈", m)`),
        block('Comprobación', undefined, 'Tu derivada y la de SymPy deben valer lo mismo en varios puntos.', `mia = leer(${q(d.df)})\nfor t in (${d.x0}, ${d.x0} + 0.3, ${d.x0} + 0.7):\n    assert abs(float(N((diff(f, x) - mia).subs(x, t)))) < 1e-8\nprint("✔ Coincide")`),
      ]
    case 'tangent':
      return [
        head,
        block('La función y el punto', undefined, 'x0 es la abscisa del punto de tangencia.', `f = leer(${q(d.f)})\nx0 = ${d.x0}\ny0 = f.subs(x, x0)\nprint("P =", (x0, y0))`),
        block('Pendiente', "m=f'(x_0)", 'La derivada en el punto.', `m = diff(f, x).subs(x, x0)\nprint("m =", m)`),
        block('Las rectas', 'y-y_0=m(x-x_0)', 'Punto-pendiente, y la normal con la pendiente opuesta e inversa.', `tangente = simplify(y0 + m * (x - x0))\nnormal = simplify(y0 - (x - x0) / m)\nprint("tangente: y =", tangente)\nprint("normal:   y =", normal)`),
        block('Comprobación', undefined, 'La tangente y la normal pasan por P y son perpendiculares.', `assert tangente.subs(x, x0) == y0 and normal.subs(x, x0) == y0\nassert simplify(diff(tangente, x) * diff(normal, x)) == -1\nassert abs(float(m) - (${num(fn(d.df)(d.x0))})) < 1e-9\nprint("✔ Coincide")`),
      ]
    case 'extrema':
      return [
        head,
        block('La función y sus derivadas', undefined, 'Primera y segunda derivada.', `f = leer(${q(d.f)})\nd1 = diff(f, x)\nd2 = diff(d1, x)\nprint(factor(d1))`),
        block('Puntos críticos', "f'(x)=0", 'Se resuelve la ecuación.', `criticos = sorted(solve(d1, x))\nprint("críticos:", criticos)`),
        block('Clasificar', undefined, 'El signo de la segunda derivada dice si es máximo o mínimo.', `maximo = [c for c in criticos if d2.subs(x, c) < 0][0]\nminimo = [c for c in criticos if d2.subs(x, c) > 0][0]\ninflexion = solve(d2, x)[0]\nprint("máx", maximo, "mín", minimo, "inflexión", inflexion)`),
        block('Comprobación', undefined, 'Deben ser los valores de la app.', `assert float(maximo) == ${num(d.max)} and float(minimo) == ${num(d.min)}\nassert abs(float(inflexion) - (${num(d.inflection)})) < 1e-9\nprint("✔ Coincide")`),
      ]
    case 'optim':
      return [
        head,
        block('La función a maximizar', undefined, 'Es el modelo que armaste con el enunciado.', `f = leer(${q(d.f)})\na, b = ${num(d.a)}, ${num(d.b)}`),
        block('Puntos críticos', "f'(x)=0", 'Solo sirven los que están dentro del intervalo.', `criticos = [c for c in solve(diff(f, x), x) if a <= c <= b]\nprint(criticos)`),
        block('Comparar con los extremos', undefined, 'El mayor valor puede estar en un crítico o en un borde.', `candidatos = criticos + [a, b]\nmejor = max(candidatos, key=lambda c: f.subs(x, c))\nprint("x =", mejor, " f =", f.subs(x, mejor))`),
        block('Comprobación', undefined, 'Debe coincidir con la app.', `assert abs(float(mejor) - (${num(d.at)})) < 1e-8\nprint("✔ Coincide")`),
      ]
    case 'implicit':
      return [
        head,
        block('La curva', 'F(x,y)=0', 'Se escribe todo en un lado de la ecuación.', `F = leer(${q(d.F)})`),
        block('El punto está en la curva', undefined, 'Al reemplazar debe dar cero.', `P = {x: ${d.x0}, y: ${d.y0}}\nassert F.subs(P) == 0`),
        block('Pendiente implícita', "y'=-\\frac{F_x}{F_y}", 'Es la derivación implícita escrita con derivadas parciales.', `yp = -diff(F, x) / diff(F, y)\nprint("y' =", simplify(yp))\nm = yp.subs(P)\nprint("pendiente en P:", m)`),
        block('Comprobación', undefined, 'Debe coincidir con la app.', `assert abs(float(m) - (${num(d.slope)})) < 1e-9\nprint("✔ Coincide")`),
      ]
    case 'rates':
      return [
        head,
        block('La cantidad en función del tiempo', undefined, 'Aquí `x` representa el tiempo t.', `f = leer(${q(d.f)})`),
        block('El instante', undefined, 'El momento en que se cumplen los datos.', `t0 = ${num(d.t0)}`),
        block('Derivar respecto al tiempo', undefined, 'La rapidez de cambio es la derivada.', `rapidez = N(diff(f, x).subs(x, t0))\nprint("rapidez ≈", rapidez)`),
        block('Comprobación', undefined, 'Debe coincidir con la app.', `assert abs(float(rapidez) - (${num(d.rate)})) < 1e-6\nprint("✔ Coincide")`),
      ]
  }
}
