/* Pre-cálculo, quinta parte: los temas que completan el temario (valor absoluto, estimar, extremos, comportamiento
   en el infinito, cambio de base, crecimiento exponencial, recíprocas e inversas, producto a suma). */
import type { Lesson } from './types'
import { choice, co, fracText, modes, num, sg, st } from './helpers'

/** El ángulo kx, listo para ir después de \sin o \cos (con espacio, para que "\sin x" no se lea "\sinx"). */
const ax = (k: number) => (k === 1 ? ' x' : `${k}x`)
const round2 = (v: number) => (Math.round(v * 100) / 100).toFixed(2)

export const NEW_LESSONS: Lesson[] = [
  // ------------------------------------------------------------ valor absoluto
  {
    unit: 'ecuaciones',
    section: 'alg',
    id: 'desigualdades-abs',
    title: 'Ecuaciones y desigualdades con valor absoluto',
    idea: '$|x-a|$ es la **distancia** entre $x$ y $a$. Así, $|x-a|<b$ son los puntos a menos de $b$ de $a$ (un solo intervalo) y $|x-a|>b$ son los que están más lejos (dos pedazos).',
    why: 'La definición de límite está escrita con valores absolutos: "si $x$ está cerca de $a$, entonces $f(x)$ está cerca de $L$".',
    visual: [
      {
        kind: 'numberLine',
        from: -2,
        to: 8,
        marks: [{ at: 3, label: 'a = 3' }],
        ranges: [{ a: 1, b: 5, openA: true, openB: true }],
        caption: '$|x-3|<2$: los puntos a menos de $2$ unidades de $3$ forman el intervalo $(1,5)$.',
      },
    ],
    rules: [
      { tex: '|x-a|=b\\iff x=a+b\\ \\text{o}\\ x=a-b', say: 'Dos soluciones: una a cada lado de $a$ (si $b\\geq0$; si $b<0$ no hay ninguna).' },
      { tex: '|x-a|<b\\iff a-b<x<a+b', say: '**Menor que**: un sándwich, un solo intervalo.' },
      { tex: '|x-a|>b\\iff x<a-b\\ \\text{o}\\ x>a+b', say: '**Mayor que**: dos pedazos que se alejan de $a$.' },
    ],
    example: {
      title: 'Resolver $|2x-1|\\leq5$',
      steps: [
        { tex: '-5\\leq2x-1\\leq5', say: 'Se arma el sándwich.' },
        { tex: '-4\\leq2x\\leq6', say: 'Se suma $1$ en las tres partes.' },
        { tex: '-2\\leq x\\leq3', say: 'Se divide entre $2$ (positivo: el sentido no cambia).' },
        { tex: 'x\\in[-2,3]', say: 'Con $\\leq$ los extremos entran: corchetes.' },
      ],
    },
    mistakes: [
      { wrong: '|x-3|<2\\Rightarrow x<5', right: '1<x<5', why: 'Son dos condiciones: también hace falta $x>1$.' },
      { wrong: '|x|=-4\\Rightarrow x=\\pm4', right: '\\text{sin solución}', why: 'Un valor absoluto es una distancia: nunca es negativo.' },
    ],
    memory: 'Menor que: sándwich (un intervalo). Mayor que: se separan (dos pedazos).',
    bridge: 'La definición formal de límite dice: si $|x-a|<\\delta$ entonces $|f(x)-L|<\\varepsilon$. Son distancias pequeñas, exactamente lo de esta lección.',
    glossary: ['valor-absoluto', 'desigualdad', 'intervalo'],
    gen: (r) =>
      modes(r, [
        (r) => {
          const a = r.int(1, 7), b = r.int(1, 6)
          return num(`Resuelve $|x-${a}|=${b}$ . Escribe la solución **mayor**.`, a + b, 'Dos puntos a distancia $' + b + '$ de $' + a + '$.', `$x=${a}+${b}=${a + b}$ o $x=${a}-${b}=${a - b}$.`)
        },
        (r) => {
          const a = r.int(1, 7), b = r.int(1, 6)
          return num(`Resuelve $|x-${a}|<${b}$ . La solución es un intervalo $(p,q)$: escribe $p$.`, a - b, 'Sándwich: $-b<x-a<b$.', `$${a - b}<x<${a + b}$, así que $p=${a - b}$.`)
        },
        (r) => {
          const a = r.int(1, 6), b = r.int(1, 5)
          return choice(r, `¿Qué resuelve $|x-${a}|>${b}$?`, `$x<${a - b}$ o $x>${a + b}$`, [`$${a - b}<x<${a + b}$`, `$x>${a + b}$`, `$x<${a - b}$`], 'Mayor que: dos pedazos.', `Los puntos a más de $${b}$ de $${a}$: $x<${a - b}$ o $x>${a + b}$.`)
        },
        (r) => {
          const a = r.int(1, 5), b = r.int(1, 4)
          return num(`Resuelve $|2x-${2 * a}|\\leq${2 * b}$ . Escribe el extremo **derecho** del intervalo.`, a + b, 'Sándwich y luego divide entre $2$.', `$-${2 * b}\\leq2x-${2 * a}\\leq${2 * b}$, de donde $${a - b}\\leq x\\leq${a + b}$.`)
        },
      ]),
    challenge: (r) => {
      const a = r.int(-3, 5), b = r.int(2, 6)
      return num(`¿Cuántos números **enteros** cumplen $|x${sg(-a)}|\\leq${b}$?`, 2 * b + 1, 'Escribe el intervalo y cuenta los enteros, con los extremos.', `$${a - b}\\leq x\\leq${a + b}$: son $${2 * b + 1}$ enteros.`)
    },
  },

  // ------------------------------------------------------------ estimar
  {
    unit: 'atajos',
    section: 'alg',
    id: 'estimacion',
    title: 'Estimar antes de calcular',
    idea: 'Redondear a números fáciles da una respuesta aproximada en segundos. Sirve para **detectar errores**: si tu resultado está muy lejos de la estimación, algo falló.',
    why: 'En un examen no hay tiempo de rehacer todo. Una estimación de cinco segundos te dice si vale la pena revisar.',
    visual: [
      {
        kind: 'table',
        head: ['Cuenta', 'Redondeo', 'Estimación', 'Exacto'],
        rows: [
          ['$49\\cdot21$', '$50\\cdot20$', '$1000$', '$1029$'],
          ['$\\sqrt{50}$', '$\\sqrt{49}$', '$7$', '$7.07\\ldots$'],
          ['$\\frac{598}{3.1}$', '$\\frac{600}{3}$', '$200$', '$192.9\\ldots$'],
          ['$19\\%$ de $41$', '$20\\%$ de $40$', '$8$', '$7.79$'],
        ],
        caption: 'Redondear a números con ceros, o a cuadrados perfectos, deja la cuenta para hacerla de cabeza.',
      },
    ],
    rules: [
      { tex: '49\\cdot21\\approx50\\cdot20=1000', say: 'Redondea a números con ceros.' },
      { tex: '\\sqrt{50}\\approx\\sqrt{49}=7', say: 'Para raíces, busca el cuadrado perfecto más cercano.' },
      { tex: '\\pi\\approx3.14,\\quad e\\approx2.72,\\quad\\sqrt2\\approx1.41', say: 'Constantes de bolsillo.' },
    ],
    example: {
      title: 'Estimar $\\frac{8.1\\cdot39}{2.05}$',
      steps: [
        { tex: '\\approx\\frac{8\\cdot40}{2}', say: 'Se redondea cada número.' },
        { tex: '=\\frac{320}{2}=160', say: 'La cuenta fácil.' },
        { tex: '\\text{exacto}\\approx154.1', say: 'La estimación queda cerca: el resultado exacto es razonable.' },
      ],
    },
    mistakes: [
      { wrong: '\\sqrt{50}\\approx25', right: '\\sqrt{50}\\approx7', why: 'La raíz no es la mitad: es el número que al cuadrado da $50$.' },
      { wrong: '0.48\\cdot0.21\\approx10', right: '\\approx0.5\\cdot0.2=0.1', why: 'Redondear no es quitar el punto decimal.' },
    ],
    memory: 'Primero adivina con números redondos, después calcula y al final compara.',
    bridge: 'En Cálculo se aproxima todo el tiempo: con la recta tangente, $\\sqrt{4.1}\\approx2.025$; con rectángulos se estima un área. Saber si un número es razonable te salva en el examen.',
    glossary: ['estimacion', 'raiz', 'porcentaje'],
    gen: (r) =>
      modes(r, [
        (r) => {
          const k = r.int(4, 12), n = k * k + r.pick([-2, -1, 1, 2, 3])
          return num(`Estima $\\sqrt{${n}}$ al **entero** más cercano, sin calculadora.`, k, 'Busca el cuadrado perfecto más cercano.', `$${n}$ está cerca de $${k * k}=${k}^{2}$, así que $\\sqrt{${n}}\\approx${k}$.`, `${k}`, 0.01)
        },
        (r) => {
          const m = r.int(2, 9), n = r.int(2, 9), a = 10 * m + r.pick([-1, 1]), b = 10 * n + r.pick([-1, 1])
          return num(`Estima $${a}\\cdot${b}$ redondeando cada número a la decena.`, 100 * m * n, 'Redondea a $' + 10 * m + '$ y $' + 10 * n + '$.', `$${a}\\cdot${b}\\approx${10 * m}\\cdot${10 * n}=${100 * m * n}$ (exacto: $${a * b}$).`, `${100 * m * n}`, 0.01)
        },
        (r) => {
          const [p, pr] = r.pick([[9, 10], [11, 10], [19, 20], [21, 20], [49, 50], [51, 50], [24, 25], [26, 25]] as [number, number][])
          const q = r.int(2, 9) * 100
          return num(`Estima el $${p}\\%$ de $${q}$ redondeando el porcentaje a $${pr}\\%$.`, (pr * q) / 100, 'El $10\\%$ es dividir entre $10$; el $50\\%$, la mitad; el $25\\%$, la cuarta parte.', `$${pr}\\%$ de $${q}$ es $${(pr * q) / 100}$.`, `${(pr * q) / 100}`, 0.01)
        },
        (r) => {
          const a = r.int(31, 98), b = r.int(31, 98), e = Math.round(a / 10) * Math.round(b / 10) * 100
          return choice(r, `¿Cuál es la mejor estimación de $${a}\\cdot${b}$?`, `$${e}$`, [`$${e / 10}$`, `$${e * 10}$`, `$${e / 100}$`], 'Redondea a decenas y cuenta los ceros.', `$${a}\\cdot${b}\\approx${Math.round(a / 10) * 10}\\cdot${Math.round(b / 10) * 10}=${e}$ (exacto: $${a * b}$).`)
        },
      ]),
    challenge: (r) => {
      const n = r.int(5, 9) * 100 + r.int(1, 20), d = r.pick([2.9, 3.1, 1.9, 2.1, 4.1, 3.9])
      const est = Math.round(Math.round(n / 100) * 100 / Math.round(d))
      return choice(r, `Alguien calculó $\\frac{${n}}{${d}}\\approx${Math.round((n / d) * 10)}$. ¿Es razonable?`, `No: debería estar cerca de $${est}$`, ['Sí, está bien', `No: debería estar cerca de $${Math.round(est / 10)}$`, `No: debería estar cerca de $${est * 100}$`], 'Redondea el numerador a centenas y el denominador al entero.', `$\\frac{${n}}{${d}}\\approx\\frac{${Math.round(n / 100) * 100}}{${Math.round(d)}}\\approx${est}$: el valor dado tiene un cero de más.`)
    },
  },

  // ------------------------------------------------------------ crecimiento y extremos
  {
    unit: 'graficas',
    section: 'conceptos',
    id: 'crecimiento-extremos',
    title: 'Dónde sube, dónde baja y los picos',
    idea: 'Una función es **creciente** donde su gráfica sube (leyendo de izquierda a derecha) y **decreciente** donde baja. Donde pasa de subir a bajar hay un **máximo**; donde pasa de bajar a subir, un **mínimo**.',
    why: 'Optimizar (la mayor ganancia, el menor costo, la caja de mayor volumen) es buscar estos picos. Es uno de los grandes temas de Cálculo I.',
    visual: [
      {
        kind: 'graph',
        curves: [{ expr: 'x^3-3*x', label: 'y = x³ - 3x' }],
        view: [-3, 3, -4, 4],
        points: [
          { x: -1, y: 2, label: 'máximo (-1, 2)' },
          { x: 1, y: -2, label: 'mínimo (1, -2)' },
        ],
        caption: 'Sube hasta $x=-1$, baja hasta $x=1$ y vuelve a subir. Los picos son los extremos locales.',
      },
    ],
    rules: [
      { tex: 'x_{1}<x_{2}\\Rightarrow f(x_{1})<f(x_{2})', say: '**Creciente**: al avanzar a la derecha, la altura aumenta.' },
      { tex: 'x_{1}<x_{2}\\Rightarrow f(x_{1})>f(x_{2})', say: '**Decreciente**: al avanzar, la altura baja.' },
      { tex: 'f(x)=a(x-h)^{2}+k\\ \\Rightarrow\\ \\text{extremo en }(h,k)', say: 'En una parábola el extremo es el vértice: **mínimo** si $a>0$, **máximo** si $a<0$.' },
    ],
    example: {
      title: 'Analizar $f(x)=-(x-2)^{2}+5$',
      steps: [
        { tex: 'a=-1<0', say: 'Abre hacia abajo: tiene un máximo.' },
        { tex: '\\text{vértice }(2,5)', say: 'El máximo ocurre en $x=2$ y vale $5$.' },
        { tex: '\\text{crece en }(-\\infty,2),\\ \\text{decrece en }(2,\\infty)', say: 'Sube hasta el vértice y luego baja.' },
      ],
    },
    mistakes: [
      { wrong: '\\text{máximo}=2', right: '\\text{máximo}=5\\text{ en }x=2', why: 'El máximo es la altura ($y$); el $x$ dice dónde ocurre.' },
      { wrong: '\\text{crece en }(5,\\infty)', right: '\\text{crece en }(-\\infty,2)', why: 'Los intervalos de crecimiento se escriben con valores de $x$, no de $y$.' },
    ],
    memory: 'Lee la gráfica de izquierda a derecha, como un texto: ¿subes o bajas?',
    bridge: 'La derivada dice todo esto sin dibujar: $f^{\\prime}>0$ donde crece, $f^{\\prime}<0$ donde decrece y $f^{\\prime}=0$ en los picos. Es la base de la optimización.',
    glossary: ['creciente', 'maximo', 'minimo', 'vertice'],
    gen: (r) => {
      const a = r.pick([-3, -2, -1, 1, 2, 3]), h = r.pick([-3, -2, -1, 1, 2, 3]), k = r.pick([-5, -3, -1, 2, 4, 6])
      const f = `f(x)=${co(a)}(x${sg(-h)})^{2}${sg(k)}`
      const kind = a > 0 ? 'mínimo' : 'máximo'
      return modes(r, [
        () => num(`¿En qué valor de $x$ tiene su extremo $${f}$?`, h, 'Forma de vértice: $a(x-h)^{2}+k$.', `El vértice es $(${h},${k})$: el extremo ocurre en $x=${h}$.`),
        () => num(`¿Cuánto vale el ${kind} de $${f}$?`, k, 'Es la altura del vértice.', `El vértice es $(${h},${k})$: el ${kind} vale $${k}$.`),
        (r) => choice(r, `La función $${f}$ tiene un…`, a > 0 ? 'Mínimo' : 'Máximo', [a > 0 ? 'Máximo' : 'Mínimo', 'Ni máximo ni mínimo'], 'Mira el signo de $a$.', `$a=${a}$: abre hacia ${a > 0 ? 'arriba' : 'abajo'}, así que tiene un ${kind}.`),
        (r) =>
          choice(r, `¿En qué intervalo **crece** $${f}$?`, a > 0 ? `$(${h},\\infty)$` : `$(-\\infty,${h})$`, [a > 0 ? `$(-\\infty,${h})$` : `$(${h},\\infty)$`, `$(${k},\\infty)$`, '$(-\\infty,\\infty)$'], 'Dibuja la parábola: ¿hacia dónde abre?', `Abre hacia ${a > 0 ? 'arriba: baja hasta el vértice y luego sube' : 'abajo: sube hasta el vértice y luego baja'}.`),
      ])
    },
    challenge: (r) => {
      const m = r.int(1, 4)
      return num(`Se lanza una pelota y su altura (en metros) es $h(t)=-5t^{2}+${10 * m}t$. ¿Cuál es la altura **máxima**?`, 5 * m * m, 'El máximo está en $t=-\\frac{b}{2a}$.', `$t=\\frac{${10 * m}}{10}=${m}$ y $h(${m})=-5(${m * m})+${10 * m * m}=${5 * m * m}$ m.`)
    },
  },

  // ------------------------------------------------------------ comportamiento en los extremos
  {
    unit: 'polinomios',
    section: 'conceptos',
    id: 'comportamiento-extremos',
    title: 'Hacia dónde se va un polinomio',
    idea: 'Lejos del origen manda el **término de mayor grado**. Si su grado es par o impar, y si su coeficiente es positivo o negativo, eso decide si cada brazo de la gráfica termina arriba o abajo.',
    why: 'Con esto dibujas cualquier polinomio en segundos y entiendes los límites al infinito.',
    visual: [
      {
        kind: 'graph',
        curves: [
          { expr: 'x^2', label: 'grado par, positivo: los dos brazos arriba' },
          { expr: '-x^2', label: 'grado par, negativo: los dos abajo' },
          { expr: 'x^3', label: 'grado impar, positivo: baja a la izquierda, sube a la derecha' },
        ],
        view: [-3, 3, -6, 6],
        caption: 'Mira solo los extremos de cada curva: el término de mayor grado decide.',
      },
    ],
    rules: [
      { tex: 'n\\text{ par},\\ a>0:\\quad\\nwarrow\\ \\ \\nearrow', say: '**Par y positivo**: los dos brazos arriba, como $x^{2}$.' },
      { tex: 'n\\text{ par},\\ a<0:\\quad\\swarrow\\ \\ \\searrow', say: '**Par y negativo**: los dos abajo.' },
      { tex: 'n\\text{ impar},\\ a>0:\\quad\\swarrow\\ \\ \\nearrow', say: '**Impar y positivo**: entra por abajo y sale por arriba, como $x^{3}$.' },
      { tex: 'n\\text{ impar},\\ a<0:\\quad\\nwarrow\\ \\ \\searrow', say: '**Impar y negativo**: al revés.' },
    ],
    example: {
      title: 'Hacia dónde va $f(x)=-2x^{3}+5x^{2}+1$',
      steps: [
        { tex: '\\text{término principal: }-2x^{3}', say: 'Lejos del origen, los otros términos casi no pesan.' },
        { tex: '\\text{grado }3\\text{ (impar)},\\ a=-2<0', say: 'Impar y negativo.' },
        { tex: 'x\\to-\\infty:\\ f\\to+\\infty;\\quad x\\to+\\infty:\\ f\\to-\\infty', say: 'Entra por arriba a la izquierda y sale por abajo a la derecha.' },
      ],
    },
    mistakes: [
      { wrong: '3x^{2}-x^{4}:\\ \\text{manda }3x^{2}', right: '\\text{manda }-x^{4}', why: 'Manda el de **mayor grado**, no el que está escrito primero.' },
      { wrong: '-x^{4}\\to+\\infty', right: '-x^{4}\\to-\\infty', why: 'El signo del coeficiente cuenta: con el menos, los brazos bajan.' },
    ],
    memory: 'Par: los brazos van juntos. Impar: van opuestos. El signo decide cuál sube.',
    bridge: 'Son límites al infinito: $\\lim_{x\\to\\infty}(-2x^{3}+5x^{2})=-\\infty$. En Cálculo I los calcularás formalmente; aquí ya sabes la respuesta de antemano.',
    glossary: ['grado', 'coeficiente', 'infinito'],
    gen: (r) => {
      const n = r.int(2, 5), a = r.pick([-4, -3, -2, -1, 1, 2, 3, 4]), c = r.int(2, 6), d = r.pick([-7, -4, -1, 3, 5, 9])
      const lower = n - 1 === 1 ? 'x' : `x^{${n - 1}}`
      const f = `f(x)=${c}${lower}${sg(d)}${st(a, `x^{${n}}`)}`
      const right = a > 0
      const left = n % 2 === 0 ? a > 0 : a < 0
      const up = '$+\\infty$ (sube)', down = '$-\\infty$ (baja)', zero = 'Se queda cerca de $0$'
      const desc = left && right ? 'Los dos brazos arriba' : !left && !right ? 'Los dos brazos abajo' : !left && right ? 'Baja a la izquierda y sube a la derecha' : 'Sube a la izquierda y baja a la derecha'
      const all = ['Los dos brazos arriba', 'Los dos brazos abajo', 'Baja a la izquierda y sube a la derecha', 'Sube a la izquierda y baja a la derecha']
      const why = `Manda $${co(a)}x^{${n}}$: grado ${n % 2 ? 'impar' : 'par'} y coeficiente ${a > 0 ? 'positivo' : 'negativo'}.`
      return modes(r, [
        (r) => choice(r, `Cuando $x\\to+\\infty$, ¿hacia dónde va $${f}$?`, right ? up : down, [right ? down : up, zero], 'Busca el término de mayor grado.', why),
        (r) => choice(r, `Cuando $x\\to-\\infty$, ¿hacia dónde va $${f}$?`, left ? up : down, [left ? down : up, zero], 'Mayor grado: ¿par o impar? ¿Signo?', why),
        (r) => choice(r, `¿Cómo terminan los brazos de la gráfica de $${f}$?`, desc, all.filter((x) => x !== desc), 'Grado par: brazos juntos. Impar: opuestos.', why),
        () => num(`¿Cuál es el grado de $${f}$ (el del término que manda lejos del origen)?`, n, 'El grado es el exponente más grande.', why),
      ])
    },
    challenge: (r) => {
      const k = r.int(2, 6)
      return choice(r, '¿Cuál podría ser $f$ si **los dos brazos** de su gráfica van hacia abajo?', `$-x^{4}+${k}x^{3}$`, [`$x^{4}-${k}x^{3}$`, `$-x^{3}+${k}x^{2}$`, `$x^{3}-${k}$`], 'Dos brazos juntos: grado par. Abajo: coeficiente negativo.', `Grado $4$ (par) con coeficiente $-1$: los dos brazos bajan.`)
    },
  },

  // ------------------------------------------------------------ cambio de base
  {
    unit: 'explog',
    section: 'log',
    id: 'cambio-base',
    title: 'Cambio de base en logaritmos',
    idea: 'La calculadora solo trae $\\ln$ y $\\log$ (base $10$). Para cualquier otra base se divide: $\\log_{b}a=\\frac{\\ln a}{\\ln b}$.',
    why: 'Para derivar o integrar logaritmos y exponenciales de cualquier base, primero se pasan a base $e$.',
    visual: [
      {
        kind: 'table',
        head: ['Logaritmo', 'Con $\\ln$', 'Valor'],
        rows: [
          ['$\\log_{2}8$', '$\\frac{\\ln8}{\\ln2}$', '$3$'],
          ['$\\log_{3}20$', '$\\frac{\\ln20}{\\ln3}$', '$\\approx2.727$'],
          ['$\\log_{5}0.2$', '$\\frac{\\ln0.2}{\\ln5}$', '$-1$'],
          ['$\\log_{4}2$', '$\\frac{\\ln2}{\\ln4}$', '$\\frac12$'],
        ],
        caption: 'Cualquier logaritmo se vuelve una división de dos logaritmos naturales.',
      },
    ],
    rules: [
      { tex: '\\log_{b}a=\\frac{\\ln a}{\\ln b}=\\frac{\\log a}{\\log b}', say: 'Arriba el número, abajo la base.' },
      { tex: '\\log_{b}a=\\frac{1}{\\log_{a}b}', say: 'Intercambiar los papeles invierte el resultado.' },
      { tex: 'b^{x}=e^{x\\ln b}', say: 'Toda exponencial se puede escribir con base $e$.' },
    ],
    example: {
      title: 'Calcular $\\log_{4}32$',
      steps: [
        { tex: '\\log_{4}32=\\frac{\\ln32}{\\ln4}', say: 'Cambio de base.' },
        { tex: '=\\frac{5\\ln2}{2\\ln2}', say: 'Porque $32=2^{5}$ y $4=2^{2}$: el exponente baja.' },
        { tex: '=\\frac{5}{2}', say: 'Se cancela $\\ln2$. Comprobación: $4^{5/2}=(\\sqrt4)^{5}=32$.' },
      ],
    },
    mistakes: [
      { wrong: '\\log_{2}8=\\frac{\\ln2}{\\ln8}', right: '\\frac{\\ln8}{\\ln2}', why: 'Arriba va el número, abajo la base.' },
      { wrong: '\\frac{\\ln a}{\\ln b}=\\ln a-\\ln b', right: '\\ln\\frac{a}{b}=\\ln a-\\ln b', why: 'Una división de logaritmos no es el logaritmo de una división.' },
    ],
    memory: 'La base se va al sótano: siempre en el denominador.',
    bridge: 'Para derivar $\\log_{b}x$ o $b^{x}$ se pasa a $\\ln$: $(\\log_{b}x)^{\\prime}=\\frac{1}{x\\ln b}$ y $(b^{x})^{\\prime}=b^{x}\\ln b$.',
    glossary: ['cambio-de-base', 'logaritmo', 'ln'],
    gen: (r) =>
      modes(r, [
        (r) => {
          const p = r.pick([2, 3]), m = r.int(2, 3), n = r.int(1, 6)
          return num(`Calcula $\\log_{${p ** m}}${p ** n}$ .`, n / m, `Escribe los dos como potencias de $${p}$.`, `$\\frac{\\ln${p ** n}}{\\ln${p ** m}}=\\frac{${n}\\ln${p}}{${m}\\ln${p}}=${n % m === 0 ? n / m : `\\frac{${n}}{${m}}`}$`, fracText(n, m))
        },
        (r) => {
          const b = r.pick([3, 5, 6, 7]), a = r.int(10, 50), v = Math.log(a) / Math.log(b)
          return num(`Usa $\\log_{b}a=\\frac{\\ln a}{\\ln b}$ para calcular $\\log_{${b}}${a}$ con dos decimales.`, v, 'Divide $\\ln a$ entre $\\ln b$.', `$\\frac{\\ln${a}}{\\ln${b}}\\approx${round2(v)}$`, round2(v), 0.01)
        },
        (r) => {
          const b = r.pick([2, 3, 5, 7]), a = r.pick([10, 11, 13, 17, 19])
          return choice(r, `¿Cuál es igual a $\\log_{${b}}${a}$?`, `$\\frac{\\ln${a}}{\\ln${b}}$`, [`$\\frac{\\ln${b}}{\\ln${a}}$`, `$\\ln${a}-\\ln${b}$`, `$\\ln\\frac{${a}}{${b}}$`], 'Arriba el número, abajo la base.', `$\\log_{${b}}${a}=\\frac{\\ln${a}}{\\ln${b}}$`)
        },
        (r) => {
          const k = r.int(2, 6)
          return num(`Si $\\log_{2}${2 ** k}=${k}$, ¿cuánto es $\\log_{${2 ** k}}2$?`, 1 / k, 'Intercambiar base y número invierte el resultado.', `$\\log_{${2 ** k}}2=\\frac{1}{${k}}$, porque $${2 ** k}^{1/${k}}=2$.`, fracText(1, k))
        },
      ]),
    challenge: (r) => {
      const b = r.pick([2, 3, 5]), a = r.pick([7, 12, 30, 45]), v = Math.log(a) / Math.log(b)
      return num(`Resuelve $${b}^{x}=${a}$ con dos decimales.`, v, 'Aplica $\\ln$ a los dos lados y despeja.', `$x\\ln${b}=\\ln${a}$, así que $x=\\frac{\\ln${a}}{\\ln${b}}\\approx${round2(v)}$.`, round2(v), 0.01)
    },
  },

  // ------------------------------------------------------------ crecimiento exponencial
  {
    unit: 'explog',
    section: 'log',
    id: 'aplicaciones-exp',
    title: 'Crecimiento, decaimiento e interés compuesto',
    idea: 'Cuando algo cambia en un **porcentaje fijo** cada periodo (el dinero en el banco, una población de bacterias, un medicamento en la sangre), se multiplica siempre por el mismo número: eso es una exponencial.',
    why: 'Es el ejemplo más real de toda la matemática previa a Cálculo, y el primer modelo de ecuaciones diferenciales.',
    visual: [
      {
        kind: 'graph',
        curves: [
          { expr: '100*1.1^x', label: 'crece 10 % por año' },
          { expr: '100*0.8^x', label: 'decae 20 % por año' },
        ],
        view: [-0.5, 10, -10, 280],
        caption: 'Empiezan iguales ($100$): una se multiplica por $1.1$ cada año y la otra por $0.8$.',
      },
    ],
    rules: [
      { tex: 'A(t)=A_{0}(1+r)^{t}', say: 'Crece un $r$ por periodo, escrito en decimal ($5\\%=0.05$).' },
      { tex: 'A(t)=A_{0}(1-r)^{t}', say: 'Decae un $r$ por periodo.' },
      { tex: 'A(t)=A_{0}e^{kt}', say: 'Cambio continuo: si $k>0$ crece, si $k<0$ decae.' },
      { tex: 't_{\\text{doble}}=\\frac{\\ln2}{\\ln(1+r)}', say: 'Tiempo para duplicarse: se despeja con logaritmos.' },
    ],
    example: {
      title: 'Invertir $1000$ al $5\\%$ anual compuesto durante $3$ años',
      steps: [
        { tex: 'A=1000(1.05)^{3}', say: 'Cada año se multiplica por $1.05$.' },
        { tex: '=1000\\cdot1.157625', say: 'Se calcula la potencia.' },
        { tex: '\\approx1157.63', say: 'Se ganaron $157.63$, más que $3\\cdot50=150$, porque los intereses también ganan intereses.' },
      ],
    },
    mistakes: [
      { wrong: '5\\%\\to(1+5)^{t}', right: '(1+0.05)^{t}', why: 'El porcentaje se pasa a decimal.' },
      { wrong: '\\text{pierde }20\\%\\to0.2^{t}', right: '0.8^{t}', why: 'Si se pierde el $20\\%$, queda el $80\\%$.' },
    ],
    memory: 'Porcentaje fijo es multiplicar siempre por lo mismo: $1+r$ si sube, $1-r$ si baja.',
    bridge: 'La ecuación $y^{\\prime}=ky$ (la rapidez de cambio es proporcional a lo que hay) tiene como solución $y=Ce^{kt}$. Es una de las primeras ecuaciones diferenciales que verás.',
    glossary: ['exponencial', 'interes-compuesto', 'porcentaje'],
    gen: (r) =>
      modes(r, [
        (r) => {
          const A = r.pick([100, 200, 500, 1000]), p = r.pick([5, 10, 20]), t = r.int(2, 3), v = A * (1 + p / 100) ** t
          return num(`Una cuenta tiene $${A}$ y gana el $${p}\\%$ anual compuesto. ¿Cuánto hay después de $${t}$ años? (dos decimales)`, v, `Multiplica por $${1 + p / 100}$ cada año.`, `$${A}(${1 + p / 100})^{${t}}\\approx${round2(v)}$`, round2(v), 0.01)
        },
        (r) => {
          const A = r.pick([100, 200, 400, 800]), p = r.pick([10, 20, 25, 50]), t = r.int(2, 3), v = A * (1 - p / 100) ** t
          return num(`Un medicamento pierde el $${p}\\%$ cada hora. Si hay $${A}$ mg, ¿cuántos mg quedan a las $${t}$ horas? (dos decimales)`, v, `Si pierde el $${p}\\%$, queda el $${100 - p}\\%$.`, `$${A}(${1 - p / 100})^{${t}}\\approx${round2(v)}$`, round2(v), 0.01)
        },
        (r) => {
          const p = r.pick([5, 10, 20, 25, 30])
          return choice(r, `Algo crece un $${p}\\%$ cada mes. ¿Por cuánto se multiplica cada mes?`, `$${1 + p / 100}$`, [`$${p}$`, `$${p / 100}$`, `$${1 - p / 100}$`], 'Lo que había más el porcentaje.', `$1+${p / 100}=${1 + p / 100}$`)
        },
        (r) => {
          const p = r.pick([5, 10, 20, 25]), v = Math.log(2) / Math.log(1 + p / 100)
          return num(`¿En cuántos años se duplica algo que crece el $${p}\\%$ anual? (dos decimales)`, v, 'Resuelve $(1+r)^{t}=2$ con logaritmos.', `$t=\\frac{\\ln2}{\\ln${1 + p / 100}}\\approx${round2(v)}$`, round2(v), 0.01)
        },
      ]),
    challenge: (r) => {
      const d = r.pick([2, 3, 4]), k = r.int(2, 5), A = r.pick([10, 50, 100])
      return num(`Una población de bacterias se **duplica** cada $${d}$ horas. Si empieza con $${A}$, ¿cuántas hay a las $${d * k}$ horas?`, A * 2 ** k, `¿Cuántas veces se duplicó en $${d * k}$ horas?`, `Se duplica $${k}$ veces: $${A}\\cdot2^{${k}}=${A * 2 ** k}$.`)
    },
  },

  // ------------------------------------------------------------ recíprocas e inversas
  {
    unit: 'trigonometria',
    section: 'trig',
    id: 'trig-inversas',
    title: 'Recíprocas e inversas: secante, cosecante, cotangente y arcoseno',
    idea: 'Las **recíprocas** voltean la fracción: $\\sec x=\\frac{1}{\\cos x}$. Las **inversas** hacen la pregunta contraria: $\\arcsin y$ es el ángulo cuyo seno vale $y$.',
    why: 'Aparecen en las derivadas ($\\sec^{2}x$ es la derivada de $\\tan x$) y en integrales clásicas que dan $\\arctan x$ o $\\arcsin x$.',
    visual: [
      {
        kind: 'table',
        head: ['Pregunta', 'Respuesta'],
        rows: [
          ['$\\arcsin\\frac12$: ¿qué ángulo tiene seno $\\frac12$?', '$\\frac{\\pi}{6}$'],
          ['$\\arccos0$: ¿qué ángulo tiene coseno $0$?', '$\\frac{\\pi}{2}$'],
          ['$\\arctan1$: ¿qué ángulo tiene tangente $1$?', '$\\frac{\\pi}{4}$'],
          ['$\\sec\\frac{\\pi}{3}=\\frac{1}{\\cos\\frac{\\pi}{3}}$', '$2$'],
          ['$\\csc\\frac{\\pi}{6}=\\frac{1}{\\sin\\frac{\\pi}{6}}$', '$2$'],
        ],
        caption: 'La inversa responde "¿qué ángulo?". La recíproca es "uno sobre".',
      },
      { kind: 'unitCircle', caption: 'Para la inversa, busca en el círculo el ángulo que tiene ese seno o coseno.' },
    ],
    rules: [
      { tex: '\\sec x=\\frac{1}{\\cos x},\\quad\\csc x=\\frac{1}{\\sin x},\\quad\\cot x=\\frac{\\cos x}{\\sin x}', say: 'Recíprocas: uno sobre la función.' },
      { tex: '\\arcsin y=\\theta\\iff\\sin\\theta=y,\\ \\ \\theta\\in\\left[-\\frac{\\pi}{2},\\frac{\\pi}{2}\\right]', say: 'El arcoseno devuelve un ángulo entre $-\\frac{\\pi}{2}$ y $\\frac{\\pi}{2}$.' },
      { tex: '\\arccos y\\in[0,\\pi],\\quad\\arctan y\\in\\left(-\\frac{\\pi}{2},\\frac{\\pi}{2}\\right)', say: 'Cada inversa tiene un rango fijo para dar una sola respuesta.' },
    ],
    example: {
      title: 'Calcular $\\arccos\\left(-\\frac12\\right)$',
      steps: [
        { tex: '\\cos\\theta=-\\frac12,\\ \\ \\theta\\in[0,\\pi]', say: 'Se busca el ángulo dentro del rango del arcocoseno.' },
        { tex: '\\cos\\frac{\\pi}{3}=\\frac12', say: 'El ángulo de referencia es $\\frac{\\pi}{3}$.' },
        { tex: '\\theta=\\pi-\\frac{\\pi}{3}=\\frac{2\\pi}{3}', say: 'El coseno es negativo en el segundo cuadrante.' },
      ],
    },
    mistakes: [
      { wrong: '\\sin^{-1}x=\\frac{1}{\\sin x}', right: '\\sin^{-1}x=\\arcsin x', why: 'El $-1$ sobre una función significa inversa; "uno sobre el seno" es $\\csc x$.' },
      { wrong: '\\arcsin\\frac12=\\frac{5\\pi}{6}', right: '\\arcsin\\frac12=\\frac{\\pi}{6}', why: 'También $\\sin\\frac{5\\pi}{6}=\\frac12$, pero está fuera del rango del arcoseno.' },
    ],
    memory: 'Recíproca: voltea la fracción. Inversa: pregunta por el ángulo.',
    bridge: 'En Cálculo II: $\\int\\frac{dx}{1+x^{2}}=\\arctan x+C$ y $\\int\\frac{dx}{\\sqrt{1-x^{2}}}=\\arcsin x+C$. Y en Cálculo I: $(\\tan x)^{\\prime}=\\sec^{2}x$.',
    glossary: ['arcoseno', 'reciproco', 'cosecante', 'inversa'],
    gen: (r) =>
      modes(r, [
        (r) => {
          const [v, a] = r.pick([['0', '0'], ['\\frac12', '\\frac{\\pi}{6}'], ['\\frac{\\sqrt2}{2}', '\\frac{\\pi}{4}'], ['\\frac{\\sqrt3}{2}', '\\frac{\\pi}{3}'], ['1', '\\frac{\\pi}{2}'], ['\\left(-\\frac12\\right)', '-\\frac{\\pi}{6}']] as [string, string][])
          const all = ['0', '\\frac{\\pi}{6}', '\\frac{\\pi}{4}', '\\frac{\\pi}{3}', '\\frac{\\pi}{2}', '-\\frac{\\pi}{6}', '\\frac{5\\pi}{6}', '\\pi'].filter((x) => x !== a)
          return choice(r, `Calcula $\\arcsin${v}$ .`, `$${a}$`, all.slice(0, 3).map((x) => `$${x}$`), 'Busca el ángulo entre $-\\frac{\\pi}{2}$ y $\\frac{\\pi}{2}$ con ese seno.', `$\\sin${a}=${v}$, y $${a}$ está en el rango del arcoseno.`)
        },
        (r) => {
          const [v, a] = r.pick([['1', '0'], ['\\frac12', '\\frac{\\pi}{3}'], ['0', '\\frac{\\pi}{2}'], ['\\left(-\\frac12\\right)', '\\frac{2\\pi}{3}'], ['(-1)', '\\pi'], ['\\frac{\\sqrt2}{2}', '\\frac{\\pi}{4}']] as [string, string][])
          const all = ['0', '\\frac{\\pi}{3}', '\\frac{\\pi}{2}', '\\frac{2\\pi}{3}', '\\pi', '\\frac{\\pi}{4}', '-\\frac{\\pi}{3}'].filter((x) => x !== a)
          return choice(r, `Calcula $\\arccos${v}$ .`, `$${a}$`, all.slice(1, 4).map((x) => `$${x}$`), 'Busca el ángulo entre $0$ y $\\pi$ con ese coseno.', `$\\cos${a}=${v}$, y $${a}$ está en $[0,\\pi]$.`)
        },
        (r) => {
          const [f, ang, val] = r.pick([['\\sec', '0', 1], ['\\sec', '\\frac{\\pi}{3}', 2], ['\\csc', '\\frac{\\pi}{6}', 2], ['\\csc', '\\frac{\\pi}{2}', 1], ['\\cot', '\\frac{\\pi}{4}', 1], ['\\sec', '\\frac{2\\pi}{3}', -2]] as [string, string, number][])
          return num(`Calcula $${f}${ang}$ .`, val, `Escríbelo como "uno sobre": $${f === '\\sec' ? '\\frac{1}{\\cos}' : f === '\\csc' ? '\\frac{1}{\\sin}' : '\\frac{\\cos}{\\sin}'}$.`, `$${f}${ang}=${val}$`)
        },
        (r) => {
          const [v, a] = r.pick([['0', '0'], ['1', '\\frac{\\pi}{4}'], ['\\sqrt3', '\\frac{\\pi}{3}'], ['(-1)', '-\\frac{\\pi}{4}'], ['\\frac{\\sqrt3}{3}', '\\frac{\\pi}{6}']] as [string, string][])
          const all = ['0', '\\frac{\\pi}{4}', '\\frac{\\pi}{3}', '-\\frac{\\pi}{4}', '\\frac{\\pi}{6}', '\\frac{3\\pi}{4}'].filter((x) => x !== a)
          return choice(r, `Calcula $\\arctan${v}$ .`, `$${a}$`, all.slice(0, 3).map((x) => `$${x}$`), 'Busca el ángulo entre $-\\frac{\\pi}{2}$ y $\\frac{\\pi}{2}$ con esa tangente.', `$\\tan${a}=${v}$.`)
        },
      ]),
    challenge: (r) => {
      const [a, b, c] = r.pick([[3, 4, 5], [5, 12, 13], [8, 15, 17]] as [number, number, number][])
      return choice(r, `Calcula $\\sin\\left(\\arccos\\frac{${a}}{${c}}\\right)$ .`, `$\\frac{${b}}{${c}}$`, [`$\\frac{${a}}{${c}}$`, `$\\frac{${c}}{${b}}$`, `$\\frac{${b}}{${a}}$`], 'Dibuja un triángulo con adyacente $' + a + '$ e hipotenusa $' + c + '$.', `El cateto opuesto es $\\sqrt{${c}^{2}-${a}^{2}}=${b}$, así que el seno es $\\frac{${b}}{${c}}$.`)
    },
  },

  // ------------------------------------------------------------ producto a suma
  {
    unit: 'identidades',
    section: 'trig',
    id: 'producto-suma',
    title: 'De producto a suma',
    idea: 'Un producto de senos y cosenos se puede reescribir como una suma. Parece un truco raro, pero es justo lo que se necesita para integrar algo como $\\sin3x\\cos x$.',
    why: 'Las sumas se integran término a término; los productos no. Esta identidad convierte lo difícil en fácil.',
    visual: [
      {
        kind: 'graph',
        curves: [
          { expr: 'sin(3*x)*cos(x)', label: 'sen 3x · cos x' },
          { expr: '(sin(4*x)+sin(2*x))/2', label: '(sen 4x + sen 2x) / 2' },
        ],
        view: [-3.5, 3.5, -1.5, 1.5],
        caption: 'Las dos curvas coinciden exactamente: es la misma función escrita de dos formas.',
      },
    ],
    rules: [
      { tex: '\\sin A\\cos B=\\frac12[\\sin(A+B)+\\sin(A-B)]', say: 'Seno por coseno: suma de senos.' },
      { tex: '\\cos A\\cos B=\\frac12[\\cos(A-B)+\\cos(A+B)]', say: 'Coseno por coseno: suma de cosenos.' },
      { tex: '\\sin A\\sin B=\\frac12[\\cos(A-B)-\\cos(A+B)]', say: 'Seno por seno: resta de cosenos. Las tres salen de sumar o restar las fórmulas de suma de ángulos.' },
    ],
    example: {
      title: 'Reescribir $\\sin3x\\cos x$',
      steps: [
        { tex: 'A=3x,\\ B=x', say: 'Se identifican los ángulos.' },
        { tex: '\\frac12[\\sin(3x+x)+\\sin(3x-x)]', say: 'Se aplica la fórmula.' },
        { tex: '=\\frac12\\sin4x+\\frac12\\sin2x', say: 'Ahora es una suma: cada término se integra fácil.' },
      ],
    },
    mistakes: [
      { wrong: '\\sin A\\cos B=\\sin(AB)', right: '\\frac12[\\sin(A+B)+\\sin(A-B)]', why: 'Los ángulos no se multiplican; hay que usar la identidad.' },
      { wrong: '\\sin A\\sin B=\\frac12[\\cos(A+B)-\\cos(A-B)]', right: '\\frac12[\\cos(A-B)-\\cos(A+B)]', why: 'El orden importa: primero $A-B$.' },
    ],
    memory: 'Seno por coseno da senos. Coseno por coseno da cosenos que se suman. Seno por seno da cosenos que se restan.',
    bridge: 'En Cálculo II: $\\int\\sin3x\\cos x\\,dx=-\\frac18\\cos4x-\\frac14\\cos2x+C$, gracias a esta identidad. También aparece en las series de Fourier.',
    glossary: ['identidad', 'seno', 'coseno'],
    gen: (r) => {
      const n = r.int(1, 4), m = n + r.int(1, 4)
      const S = `${ax(m + n)}`, D = `${ax(m - n)}`
      return modes(r, [
        (r) => choice(r, `Reescribe $\\sin${ax(m)}\\cos${ax(n)}$ como suma.`, `$\\frac12[\\sin${S}+\\sin${D}]$`, [`$\\sin${ax(m * n)}$`, `$\\frac12[\\cos${D}+\\cos${S}]$`, `$\\frac12[\\sin${S}-\\sin${D}]$`], 'Seno por coseno: suma de senos.', `$A=${ax(m)}$, $B=${ax(n)}$: $\\frac12[\\sin(${S})+\\sin(${D})]$.`),
        (r) => choice(r, `Reescribe $\\cos${ax(m)}\\cos${ax(n)}$ como suma.`, `$\\frac12[\\cos${D}+\\cos${S}]$`, [`$\\cos${ax(m * n)}$`, `$\\frac12[\\cos${D}-\\cos${S}]$`, `$\\frac12[\\sin${S}+\\sin${D}]$`], 'Coseno por coseno: cosenos que se suman.', `$\\frac12[\\cos(${D})+\\cos(${S})]$`),
        (r) => choice(r, `Reescribe $\\sin${ax(m)}\\sin${ax(n)}$ como suma.`, `$\\frac12[\\cos${D}-\\cos${S}]$`, [`$\\frac12[\\cos${S}-\\cos${D}]$`, `$\\sin${ax(m * n)}$`, `$\\frac12[\\cos${D}+\\cos${S}]$`], 'Seno por seno: cosenos que se restan, primero $A-B$.', `$\\frac12[\\cos(${D})-\\cos(${S})]$`),
        (r) => {
          const [A, B] = r.pick([[75, 15], [60, 30], [45, 15], [105, 15], [75, 45]] as [number, number][])
          const v = Math.sin((A * Math.PI) / 180) * Math.cos((B * Math.PI) / 180)
          return num(`Usa $\\sin A\\cos B=\\frac12[\\sin(A+B)+\\sin(A-B)]$ para calcular $\\sin${A}^{\\circ}\\cos${B}^{\\circ}$ (tres decimales).`, v, 'Calcula $A+B$ y $A-B$: son ángulos conocidos.', `$\\frac12[\\sin${A + B}^{\\circ}+\\sin${A - B}^{\\circ}]\\approx${(Math.round(v * 1000) / 1000).toFixed(3)}$`, (Math.round(v * 1000) / 1000).toFixed(3), 0.002)
        },
      ])
    },
    challenge: (r) =>
      choice(r, 'Usa $\\cos A\\cos B$ con $A=B=x$ para reescribir $\\cos^{2}x$.', '$\\frac12+\\frac12\\cos2x$', ['$\\cos2x$', '$\\frac12-\\frac12\\cos2x$', '$2\\cos x$'], 'Con $A=B$: $A-B=0$ y $\\cos0=1$.', '$\\cos x\\cos x=\\frac12[\\cos0+\\cos2x]=\\frac12+\\frac12\\cos2x$. Así se integra $\\cos^{2}x$.'),
  },
]
