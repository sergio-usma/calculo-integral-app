/* Fundamentos más allá del álgebra: números, plano, funciones y sus gráficas. */
import type { Lesson } from './algebra'
import { numberOf, sameExpr } from './quiz'

const num = (expected: number) => (a: string) => {
  const v = numberOf(a)
  return v !== null && Math.abs(v - expected) < 1e-6
}

/** "x+3", "x-3" o "x". */
const x_ = (a: number) => (a === 0 ? 'x' : a > 0 ? `x+${a}` : `x-${-a}`)
const sg = (n: number) => (n === 0 ? '' : n > 0 ? `+${n}` : `${n}`)

const answer = (prompt: string, value: number, hint: string, explain: string) => ({ prompt, expected: `${value}`, hint, explain, kind: 'num' as const, check: num(value) })
const formula = (prompt: string, expected: string, hint: string, explain: string) => ({ prompt, expected, hint, explain, kind: 'expr' as const, check: (a: string) => sameExpr(a, expected, 'x') })

export const FOUNDATION_LESSONS: Lesson[] = [
  {
    id: 'intervalos',
    unit: 'funciones',
    title: 'Números reales e intervalos',
    why: 'Los límites, los dominios y las respuestas de optimización se dan como intervalos: hay que leerlos sin dudar.',
    rules: [
      { tex: '\\mathbb{N}\\subset\\mathbb{Z}\\subset\\mathbb{Q}\\subset\\mathbb{R}', say: 'Naturales dentro de enteros, dentro de racionales, dentro de reales.' },
      { tex: '(a,b)=\\{x: a<x<b\\}', say: 'Paréntesis redondo: el extremo **no** entra.' },
      { tex: '[a,b]=\\{x: a\\leq x\\leq b\\}', say: 'Corchete: el extremo **sí** entra.' },
    ],
    example: {
      title: 'Escribir $-2\\leq x<5$ como intervalo',
      steps: [
        { tex: '-2\\leq x', say: 'El $-2$ está incluido: corchete.' },
        { tex: 'x<5', say: 'El $5$ no está incluido: paréntesis.' },
        { tex: '[-2,5)', say: 'Se escriben los dos extremos, de menor a mayor.' },
      ],
    },
    memory: 'Corchete **agarra** el número; paréntesis lo deja ir. El infinito siempre va con paréntesis.',
    gen: (r) => {
      const a = r.int(-9, 2)
      const b = a + r.int(3, 9)
      return r.next() < 0.5
        ? answer(`¿Cuál es el **menor entero** del intervalo $(${a},${b}]$?`, a + 1, 'Paréntesis: ese extremo no entra.', `$${a}$ no pertenece, así que el menor entero es $${a + 1}$.`)
        : answer(`¿Cuántos **enteros** hay en el intervalo $[${a},${b})$?`, b - a, 'Cuenta desde el primero; el último extremo no entra.', `Entran desde $${a}$ hasta $${b - 1}$: son $${b - a}$.`)
    },
  },
  {
    id: 'desigualdades',
    unit: 'funciones',
    title: 'Desigualdades y valor absoluto',
    why: 'Para hallar dominios y saber dónde una derivada es positiva hay que resolver desigualdades.',
    rules: [
      { tex: 'a<b\\Rightarrow -a>-b', say: 'Al multiplicar o dividir por un **negativo**, la desigualdad se voltea.' },
      { tex: '|x|<a\\iff -a<x<a', say: 'Menor que: el valor queda **entre** los dos.' },
      { tex: '|x|>a\\iff x<-a\\ \\text{o}\\ x>a', say: 'Mayor que: el valor queda **fuera**.' },
    ],
    example: {
      title: 'Resolver $-3x+6>0$',
      steps: [
        { tex: '-3x+6>0', say: 'Se quiere dejar $x$ sola.' },
        { tex: '-3x>-6', say: 'El $6$ pasa restando; la desigualdad no cambia.' },
        { tex: 'x<2', say: 'Se divide entre $-3$: como es negativo, se voltea.' },
      ],
    },
    memory: 'Negativo que divide, desigualdad que gira.',
    gen: (r) => {
      const a = r.int(2, 9)
      const c = r.int(-8, 8)
      if (r.next() < 0.5) {
        const k = r.int(2, 5)
        const x = r.int(-6, 6)
        return answer(`Al resolver $-${k}x${sg(k * x)}>0$ queda $x<n$. ¿Cuánto vale $n$?`, x, 'Pasa el número y divide; ojo con el sentido.', `$-${k}x>${-k * x}$ y al dividir entre $-${k}$ se voltea: $x<${x}$.`)
      }
      return answer(`¿Cuál es la **mayor** solución de $|${x_(-c)}|\\leq ${a}$?`, c + a, 'El valor absoluto es una distancia: ¿hasta dónde se puede alejar?', `$${c - a}\\leq x\\leq ${c + a}$.`)
    },
  },
  {
    id: 'plano',
    unit: 'funciones',
    title: 'Plano cartesiano y producto cartesiano',
    why: 'Una gráfica es un conjunto de parejas ordenadas. Entender las parejas es entender las gráficas.',
    rules: [
      { tex: 'A\\times B=\\{(a,b): a\\in A,\\ b\\in B\\}', say: 'Todas las parejas con el primero en $A$ y el segundo en $B$.' },
      { tex: 'n(A\\times B)=n(A)\\cdot n(B)', say: 'Se cuentan multiplicando.' },
      { tex: 'd=\\sqrt{(x_{2}-x_{1})^{2}+(y_{2}-y_{1})^{2}}', say: 'La distancia entre dos puntos es Pitágoras.' },
    ],
    example: {
      title: 'Hallar $A\\times B$ con $A=\\{1,2\\}$ y $B=\\{3,4\\}$',
      steps: [
        { tex: '(1,3),\\ (1,4)', say: 'El primer elemento de $A$ con cada uno de $B$.' },
        { tex: '(2,3),\\ (2,4)', say: 'Luego el segundo de $A$ con cada uno de $B$.' },
        { tex: 'n=2\\cdot 2=4', say: 'Cuatro parejas. El orden importa: $(1,3)$ no es $(3,1)$.' },
      ],
    },
    memory: 'Primero $x$, después $y$: se camina antes de subir.',
    gen: (r) => {
      if (r.next() < 0.5) {
        const m = r.int(2, 6)
        const n = r.int(2, 6)
        return answer(`Si $A$ tiene $${m}$ elementos y $B$ tiene $${n}$, ¿cuántas parejas tiene $A\\times B$?`, m * n, 'Cada elemento de $A$ se empareja con todos los de $B$.', `$${m}\\cdot ${n}=${m * n}$.`)
      }
      const [p, q, d] = r.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17]])
      const x = r.int(-4, 4)
      const y = r.int(-4, 4)
      return answer(`¿Qué distancia hay entre $(${x},${y})$ y $(${x + p},${y + q})$?`, d, 'Resta las coordenadas y usa Pitágoras.', `$\\sqrt{${p}^{2}+${q}^{2}}=${d}$.`)
    },
  },
  {
    id: 'funciones',
    unit: 'funciones',
    title: 'Funciones: dominio y rango',
    why: 'Cálculo es estudiar funciones. Antes de derivar o integrar hay que saber dónde existen.',
    rules: [
      { tex: 'f:A\\to B', say: 'Función: cada elemento de $A$ tiene **exactamente una** imagen en $B$.' },
      { tex: '\\frac{1}{g(x)}:\\ g(x)\\neq 0', say: 'No se puede dividir entre cero.' },
      { tex: '\\sqrt{g(x)}:\\ g(x)\\geq 0', say: 'Dentro de una raíz cuadrada no puede haber negativos.' },
      { tex: '\\ln g(x):\\ g(x)>0', say: 'El logaritmo solo admite positivos.' },
    ],
    example: {
      title: 'Dominio de $f(x)=\\sqrt{x-3}$',
      steps: [
        { tex: 'x-3\\geq 0', say: 'Lo de adentro de la raíz no puede ser negativo.' },
        { tex: 'x\\geq 3', say: 'Se despeja.' },
        { tex: '\\text{Dom}=[3,\\infty)', say: 'En intervalo; el $3$ entra.' },
      ],
    },
    memory: 'Tres prohibidos: dividir entre cero, raíz de negativo y logaritmo de lo que no es positivo. Prueba de la recta vertical: si corta dos veces, no es función.',
    gen: (r) => {
      const a = r.int(-8, 8)
      const k = r.int(2, 5)
      const kind = r.int(0, 2)
      if (kind === 0) return answer(`¿Qué valor de $x$ **no** está en el dominio de $f(x)=\\frac{${k}}{${x_(-a)}}$?`, a, 'Busca cuándo el denominador es cero.', `$${x_(-a)}=0$ cuando $x=${a}$.`)
      if (kind === 1) return answer(`El dominio de $f(x)=\\sqrt{${x_(-a)}}$ es $[n,\\infty)$. ¿Cuánto vale $n$?`, a, 'Lo de adentro debe ser mayor o igual que cero.', `$${x_(-a)}\\geq 0$ da $x\\geq ${a}$.`)
      const x = r.int(-4, 4)
      return answer(`Si $f(x)=x^{2}${sg(a)}$, ¿cuánto vale $f(${x})$?`, x * x + a, 'Reemplaza cada $x$ por el número, con paréntesis.', `$(${x})^{2}${sg(a)}=${x * x + a}$.`)
    },
  },
  {
    id: 'rectas',
    unit: 'funciones',
    title: 'La recta',
    why: 'La derivada es la pendiente de una recta. Si la recta no está clara, la derivada tampoco.',
    rules: [
      { tex: 'm=\\frac{y_{2}-y_{1}}{x_{2}-x_{1}}', say: 'Pendiente: cuánto sube por cada paso a la derecha.' },
      { tex: 'y-y_{1}=m(x-x_{1})', say: 'Con un punto y la pendiente ya está la recta.' },
      { tex: 'm_{1}=m_{2}\\qquad m_{1}\\cdot m_{2}=-1', say: 'Iguales: paralelas. Producto $-1$: perpendiculares.' },
    ],
    example: {
      title: 'Recta con pendiente $2$ que pasa por $(1,3)$',
      steps: [
        { tex: 'y-3=2(x-1)', say: 'Punto-pendiente.' },
        { tex: 'y-3=2x-2', say: 'Se distribuye.' },
        { tex: 'y=2x+1', say: 'Se despeja $y$.' },
      ],
    },
    memory: 'Sube sobre avanza: arriba las $y$, abajo las $x$.',
    gen: (r) => {
      const m = r.int(-5, 5) || 2
      const x = r.int(-4, 4)
      const y = r.int(-6, 6)
      if (r.next() < 0.4) {
        const dx = r.int(1, 4)
        return answer(`¿Qué pendiente tiene la recta por $(${x},${y})$ y $(${x + dx},${y + m * dx})$?`, m, 'Resta las $y$ y divide entre la resta de las $x$.', `$m=\\frac{${m * dx}}{${dx}}=${m}$.`)
      }
      return formula(`Escribe la recta de pendiente $${m}$ que pasa por $(${x},${y})$ (lo que va después de $y=$).`, `${m}*x+(${y - m * x})`, 'Usa punto-pendiente y despeja.', `$y=${m}x${sg(y - m * x)}$.`)
    },
  },
  {
    id: 'cuadratica',
    unit: 'funciones',
    title: 'La función cuadrática',
    why: 'La parábola es la primera curva en la que se ven máximos, mínimos, rectas tangentes y áreas.',
    rules: [
      { tex: 'x_{v}=-\\frac{b}{2a},\\quad y_{v}=f(x_{v})', say: 'El vértice es el punto más alto o más bajo.' },
      { tex: '\\Delta=b^{2}-4ac', say: 'Positivo: dos cortes con el eje $X$. Cero: uno. Negativo: ninguno.' },
      { tex: 'a>0\\ \\text{abre arriba},\\quad a<0\\ \\text{abre abajo}', say: 'El signo de $a$ decide la forma.' },
      { tex: 'f(x)=a(x-h)^{2}+k', say: 'En forma canónica el vértice se lee: $(h,k)$.' },
    ],
    example: {
      title: 'Elementos de $f(x)=x^{2}-6x+5$',
      steps: [
        { tex: 'x_{v}=-\\frac{-6}{2}=3', say: 'Coordenada $x$ del vértice.' },
        { tex: 'y_{v}=f(3)=-4', say: 'Se evalúa la función.' },
        { tex: '(x-1)(x-5)=0', say: 'Cortes con el eje $X$: $1$ y $5$.' },
        { tex: 'f(0)=5', say: 'Corte con el eje $Y$.' },
      ],
    },
    memory: 'Vértice: «menos be sobre dos a», y luego se evalúa. El rango empieza o termina en $y_{v}$.',
    gen: (r) => {
      const h = r.int(-5, 5)
      const k = r.int(-6, 6)
      const a = r.pick([1, -1, 2])
      const b = -2 * a * h
      const c = a * h * h + k
      const A = a === 1 ? '' : a === -1 ? '-' : `${a}`
      const f = `${A}x^{2}${b === 0 ? '' : `${sg(b)}x`}${sg(c)}`
      const kind = r.int(0, 2)
      if (kind === 0) return answer(`¿Cuál es la coordenada $x$ del vértice de $f(x)=${f}$?`, h, 'Usa $-\\frac{b}{2a}$.', `$x_{v}=${h}$.`)
      if (kind === 1) return answer(`¿Cuál es la coordenada $y$ del vértice de $f(x)=${f}$?`, k, 'Primero $x_{v}$, luego evalúa.', `$f(${h})=${k}$.`)
      return answer(`¿Cuánto vale el discriminante de $f(x)=${f}$?`, b * b - 4 * a * c, 'Es $b^{2}-4ac$, con sus signos.', `$\\Delta=${b * b - 4 * a * c}$.`)
    },
  },
  {
    id: 'otras',
    unit: 'funciones',
    title: 'Raíz, racional, exponencial y logaritmo',
    why: 'Son las demás piezas con las que se arman los ejercicios de límites, derivadas e integrales.',
    rules: [
      { tex: 'y=\\frac{1}{x-a}', say: 'Tiene una asíntota vertical en $x=a$.' },
      { tex: 'y=\\sqrt{x-a}', say: 'Empieza en $x=a$ y crece cada vez más despacio.' },
      { tex: 'e^{0}=1,\\quad \\ln 1=0,\\quad \\ln e=1', say: 'Los tres valores que más se usan.' },
      { tex: 'f(x-a)+b', say: 'Mueve la gráfica $a$ a la derecha y $b$ hacia arriba.' },
    ],
    example: {
      title: 'Asíntotas de $y=\\frac{2x+1}{x-3}$',
      steps: [
        { tex: 'x-3=0\\Rightarrow x=3', say: 'Asíntota vertical: se anula el denominador.' },
        { tex: 'y\\approx\\frac{2x}{x}=2', say: 'Para $x$ muy grande mandan los términos de mayor grado.' },
        { tex: 'y=2', say: 'Asíntota horizontal.' },
      ],
    },
    memory: 'Asíntota vertical: lo que anula abajo. Horizontal: lo que manda cuando $x$ es enorme.',
    gen: (r) => {
      const a = r.int(2, 7)
      const c = r.int(1, 6) * r.pick([1, -1])
      const kind = r.int(0, 2)
      if (kind === 0) return answer(`¿En qué $x$ tiene asíntota vertical $y=\\frac{${a}x}{${x_(-c)}}$?`, c, 'El denominador se anula ahí.', `$x=${c}$.`)
      if (kind === 1) return answer(`¿Cuál es la asíntota horizontal $y=n$ de $y=\\frac{${a}x+1}{${x_(-c)}}$? Escribe $n$.`, a, 'Compara los coeficientes de mayor grado.', `$y=${a}$.`)
      return answer(`¿Cuánto vale $e^{0}+\\ln e^{${a}}$?`, 1 + a, 'El logaritmo y la exponencial se deshacen.', `$1+${a}=${1 + a}$.`)
    },
  },
]
