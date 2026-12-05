import { eqTex } from '../util'
/* Lo que el formato de Pre-cálculo añade a las 14 lecciones originales: módulo, idea, errores, puente y reto. */
import type { LessonExtra } from './base'
import { choice, expr, fracTex, fracText, num, xp } from './helpers'

export const LEGACY: Record<string, LessonExtra> = {
  signos: {
    unit: 'lenguaje',
    section: 'alg',
    idea: 'Un menos delante de un paréntesis le cambia el signo a **todo** lo que hay adentro.',
    visual: [{ kind: 'numberLine', caption: 'El menos es un espejo: $-3$ es el reflejo de $3$ al otro lado del cero.', from: -5, to: 5, marks: [{ at: 3, label: '3' }, { at: -3, label: '-3' }] }],
    mistakes: [
      { wrong: '-(x-4)=-x-4', right: '-(x-4)=-x+4', why: 'El menos también le toca al $-4$: menos por menos da más.' },
      { wrong: '-3^{2}=9', right: '-3^{2}=-9\\quad(-3)^{2}=9', why: 'Sin paréntesis, el cuadrado solo le toca al $3$; el menos queda afuera.' },
    ],
    bridge: 'En Cálculo II el área entre dos curvas es $\\int(f-g)\\,dx$: si $g=x^{2}-4$, restar mal $-(x^{2}-4)$ cambia toda la respuesta.',
    glossary: ['signo', 'parentesis'],
    challenge: (r) => {
      const a = r.int(2, 5), b = r.int(1, 6), c = r.int(2, 5)
      return expr(`Simplifica: $${a}-\\left(${c}x-${b}\\right)-\\left(-x+${a}\\right)$ .`, `${b}-${c - 1}*x`, 'Abre cada paréntesis cambiando los signos y luego junta lo que tiene $x$ y lo que no.', `$${a}-${c}x+${b}+x-${a}=${b}-${c - 1}x$`)
    },
  },
  fracciones: {
    unit: 'operaciones',
    section: 'alg',
    idea: 'Para sumar o restar fracciones, primero hay que partirlas en pedazos **del mismo tamaño** (denominador común).',
    visual: [{ kind: 'fractionBars', caption: 'Para restar $\\frac34-\\frac16$ se cortan las dos barras en doceavos: $\\frac{9}{12}-\\frac{2}{12}=\\frac{7}{12}$.', a: [3, 4], b: [1, 6], op: '-' }],
    more: [
      {
        title: 'Restar $\\frac34-\\frac16$ con el mínimo común múltiplo',
        steps: [
          { tex: '\\text{mcm}(4,6)=12', say: 'Múltiplos de 4: 4, 8, **12**. Múltiplos de 6: 6, **12**. El primero que se repite es 12.' },
          { tex: '\\frac34=\\frac{9}{12}\\qquad\\frac16=\\frac{2}{12}', say: '$12\\div4=3$, así que se multiplica arriba y abajo por 3. $12\\div6=2$: por 2.' },
          { tex: '\\frac{9}{12}-\\frac{2}{12}=\\frac{7}{12}', say: 'Pedazos iguales: se restan solo los de arriba. El de abajo se queda.' },
        ],
      },
    ],
    mistakes: [
      { wrong: '\\frac12+\\frac13=\\frac25', right: '\\frac12+\\frac13=\\frac36+\\frac26=\\frac56', why: 'Nunca se suman los denominadores: dicen el **tamaño** del pedazo, no cuántos hay.' },
      { wrong: '\\frac{x+2}{2}=x+1\\ \\text{tachando los 2}', right: '\\frac{x+2}{2}=\\frac{x}{2}+1', why: 'Solo se tacha lo que **multiplica** a todo el numerador y a todo el denominador.' },
    ],
    bridge: 'Al evaluar $\\int_{1}^{2}x^{2}dx=\\frac{8}{3}-\\frac{1}{3}=\\frac{7}{3}$ terminas restando fracciones. En fracciones parciales, todo es sumar fracciones al revés.',
    glossary: ['fraccion', 'mcm', 'denominador'],
    challenge: (r) => {
      const [b, d, f] = r.pick([[4, 6, 3], [6, 8, 4], [10, 4, 5], [9, 6, 2], [12, 8, 3]])
      const a = 1, c = 1, e = 1
      const n = a * d * f + c * b * f - e * b * d, m = b * d * f
      return num(`Calcula $\\frac{${a}}{${b}}+\\frac{${c}}{${d}}-\\frac{${e}}{${f}}$ .`, n / m, 'Busca el mcm de los tres denominadores y convierte cada fracción.', `$=${fracTex(n, m)}$`, fracText(n, m))
    },
  },
  potencias: {
    unit: 'radicales',
    section: 'alg',
    idea: 'Una potencia dice cuántas veces se multiplica un número por sí mismo; una raíz es una potencia con exponente fraccionario.',
    visual: [{ kind: 'table', caption: 'Las leyes de los exponentes salen de contar factores.', head: ['Regla', 'Por qué'], rows: [['$x^{2}\\cdot x^{3}=x^{5}$', '$(x\\cdot x)(x\\cdot x\\cdot x)$: cinco $x$'], ['$\\frac{x^{5}}{x^{2}}=x^{3}$', 'se tachan dos $x$ de arriba con las dos de abajo'], ['$(x^{2})^{3}=x^{6}$', 'tres grupos de dos $x$'], ['$x^{0}=1$', '$\\frac{x^{2}}{x^{2}}=1$']] }],
    mistakes: [
      { wrong: 'x^{2}\\cdot x^{3}=x^{6}', right: 'x^{2}\\cdot x^{3}=x^{5}', why: 'Al multiplicar con la misma base, los exponentes se **suman**, no se multiplican.' },
      { wrong: '(a+b)^{2}=a^{2}+b^{2}', right: '(a+b)^{2}=a^{2}+2ab+b^{2}', why: 'La potencia no se reparte en una suma. Falta el término del medio.' },
    ],
    bridge: 'La regla de la potencia, $\\frac{d}{dx}x^{n}=nx^{n-1}$, solo sirve si escribes $\\sqrt{x}=x^{1/2}$ y $\\frac{1}{x^{3}}=x^{-3}$.',
    glossary: ['potencia', 'exponente', 'base'],
    challenge: (r) => {
      const a = r.int(2, 5), b = r.int(2, 4)
      return expr(`Simplifica a una sola potencia de $x$: $\\frac{x^{${a}}\\cdot x^{${b}}}{x^{2}}$ .`, `x^${a + b - 2}`, 'Arriba se suman los exponentes; luego se resta el de abajo.', `$x^{${a}+${b}-2}=x^{${a + b - 2}}$`)
    },
  },
  factorizar: {
    unit: 'factorizacion',
    section: 'alg',
    idea: 'Para factorizar $x^{2}+bx+c$ se buscan dos números que **multiplicados** den $c$ y **sumados** den $b$.',
    visual: [{ kind: 'areaModel', caption: 'El rectángulo de área $x^{2}+5x+6$ tiene lados $x+2$ y $x+3$.', p: 2, q: 3 }],
    more: [
      {
        title: 'Factorizar $x^{2}-7x+12$',
        steps: [
          { tex: '?\\cdot ?=12\\qquad ?+?=-7', say: 'Producto positivo y suma negativa: los dos números son negativos.' },
          { tex: '(-3)(-4)=12\\qquad -3-4=-7', say: 'Probando parejas de 12: $1\\cdot12$, $2\\cdot6$, $3\\cdot4$. La de $3$ y $4$ suma 7.' },
          { tex: 'x^{2}-7x+12=(x-3)(x-4)', say: 'Se comprueba multiplicando: $x^{2}-4x-3x+12$. ¡Coincide!' },
        ],
      },
    ],
    mistakes: [
      { wrong: 'x^{2}+5x+6=(x+1)(x+6)', right: 'x^{2}+5x+6=(x+2)(x+3)', why: '$1\\cdot6=6$, pero $1+6=7$, no $5$. Hay que cumplir **las dos** condiciones.' },
      { wrong: 'x^{2}-9=(x-3)^{2}', right: 'x^{2}-9=(x-3)(x+3)', why: '$(x-3)^{2}=x^{2}-6x+9$. La diferencia de cuadrados lleva un más y un menos.' },
    ],
    bridge: 'El límite $\\lim_{x\\to 3}\\frac{x^{2}-9}{x-3}$ da $\\frac00$; factorizando, $\\frac{(x-3)(x+3)}{x-3}=x+3\\to6$.',
    glossary: ['factorizar', 'trinomio'],
    challenge: (r) => {
      const p = r.int(1, 6)
      let q = r.int(-7, -1)
      if (q === -p) q = -p - 1
      return expr(`Factoriza $x^{2}${p + q >= 0 ? '+' : '-'}${Math.abs(p + q) === 1 ? '' : Math.abs(p + q)}x-${Math.abs(p * q)}$ . Escribe el producto de dos paréntesis.`, `(${xp(p)})*(${xp(q)})`, `Dos números que multiplicados den $${p * q}$ y sumados den $${p + q}$: uno positivo y otro negativo.`, `$(${xp(p)})(${xp(q)})$`)
    },
  },
  despejar: {
    unit: 'ecuaciones',
    section: 'alg',
    idea: 'Una ecuación es una balanza: lo que haces de un lado, lo haces del otro, hasta dejar la $x$ sola.',
    visual: [{ kind: 'balance', caption: 'Para resolver $3x+4=19$: se quita 4 de cada platillo y luego se reparte entre 3.', a: 3, b: 4, c: 19 }],
    mistakes: [
      { wrong: '3x=12\\Rightarrow x=12-3', right: '3x=12\\Rightarrow x=\\frac{12}{3}=4', why: 'El 3 **multiplica** a la $x$: pasa a dividir, no a restar.' },
      { wrong: 'x+5=2\\Rightarrow x=2+5', right: 'x+5=2\\Rightarrow x=2-5=-3', why: 'Lo que suma pasa a restar. En realidad se resta 5 en los dos lados.' },
    ],
    bridge: 'Para hallar un máximo se iguala la derivada a cero: $f\'(x)=6x-12=0\\Rightarrow x=2$. Es despejar.',
    glossary: ['ecuacion', 'despejar', 'incognita'],
    challenge: (r) => {
      const a = r.int(2, 5), b = r.int(1, 9), c = r.int(1, 4), x = r.int(-4, 6)
      const d = a * x + b - c * x
      return num(`Resuelve $${a}x+${b}=${c}x${d >= 0 ? '+' : '-'}${Math.abs(d)}$ .`, x, 'Junta las $x$ a un lado y los números al otro.', `$${a - c}x=${d - b}\\Rightarrow x=${x}$`)
    },
  },
  trig: {
    unit: 'trigonometria',
    section: 'trig',
    idea: 'En el círculo de radio 1, cada ángulo marca un punto: su $x$ es el coseno y su $y$ es el seno.',
    visual: [{ kind: 'unitCircle', caption: 'Mueve el ángulo: la sombra horizontal es $\\cos\\theta$ y la vertical es $\\sin\\theta$.' }],
    mistakes: [
      { wrong: '\\cos\\pi=1', right: '\\cos\\pi=-1', why: 'Media vuelta te deja en el punto $(-1,0)$: la $x$ es $-1$.' },
      { wrong: '\\sin 30=\\tfrac12\\ \\text{en radianes}', right: '\\sin 30^{\\circ}=\\tfrac12\\qquad\\sin\\tfrac{\\pi}{6}=\\tfrac12', why: 'En Cálculo los ángulos van en **radianes**. Pon la calculadora en RAD.' },
    ],
    bridge: 'Evaluar $\\int_{0}^{\\pi}\\sin x\\,dx=\\left[-\\cos x\\right]_{0}^{\\pi}=2$ exige saber $\\cos\\pi$ y $\\cos 0$ de memoria.',
    glossary: ['seno', 'coseno', 'circulo-unitario', 'radian'],
    challenge: (r) => {
      const t = r.pick([
        { a: '\\frac{2\\pi}{3}', f: 'cos', v: -0.5 }, { a: '\\frac{5\\pi}{6}', f: 'sin', v: 0.5 }, { a: '\\frac{3\\pi}{2}', f: 'sin', v: -1 },
        { a: '\\frac{7\\pi}{6}', f: 'cos', v: -Math.sqrt(3) / 2 }, { a: '\\frac{3\\pi}{4}', f: 'cos', v: -Math.SQRT1_2 },
      ])
      return num(`Calcula $\\${t.f}\\left(${t.a}\\right)$ . Fíjate en el cuadrante.`, t.v, 'Busca el ángulo de referencia en el primer cuadrante y luego pon el signo del cuadrante.', `$${eqTex(`\\${t.f}\\left(${t.a}\\right)`, t.v)}$`, `${+t.v.toFixed(4)}`, 1e-3)
    },
  },
  logs: {
    unit: 'explog',
    section: 'log',
    idea: '$\\ln$ y $e$ se deshacen: $\\ln$ pregunta "¿a qué exponente hay que elevar $e$?".',
    visual: [{ kind: 'graph', caption: '$y=e^{x}$ y $y=\\ln x$ son reflejo una de la otra sobre la recta $y=x$.', curves: [{ expr: 'exp(x)', label: 'e^x' }, { expr: 'log(x)', label: 'ln x' }, { expr: 'x', label: 'y=x' }], view: [-4, 6, -4, 6] }],
    mistakes: [
      { wrong: '\\ln(a+b)=\\ln a+\\ln b', right: '\\ln(ab)=\\ln a+\\ln b', why: 'El logaritmo convierte **productos** en sumas, no sumas en sumas.' },
      { wrong: '\\ln 0=1', right: '\\ln 1=0\\quad\\ln 0\\ \\text{no existe}', why: '$e^{0}=1$, así que $\\ln1=0$. Ninguna potencia de $e$ da cero.' },
    ],
    bridge: '$\\int\\frac{1}{x}dx=\\ln|x|+C$ y $\\frac{d}{dx}e^{x}=e^{x}$: sin $\\ln$ y $e$ no se cierra el curso.',
    glossary: ['logaritmo', 'ln', 'e'],
    challenge: (r) => {
      const k = r.int(2, 5)
      return num(`Calcula $\\ln\\left(e^{${k}}\\right)+e^{\\ln ${k}}-\\ln 1$ .`, 2 * k, 'Cada pareja $\\ln$, $e$ se cancela; $\\ln 1=0$.', `$${k}+${k}-0=${2 * k}$`)
    },
  },
  intervalos: {
    unit: 'conjuntos',
    section: 'conceptos',
    idea: 'Un intervalo es un pedazo de la recta numérica: el corchete **incluye** el borde y el paréntesis no.',
    visual: [{ kind: 'numberLine', caption: '$[-2,5)$: punto relleno en $-2$ (entra) y punto hueco en $5$ (no entra).', from: -4, to: 7, ranges: [{ a: -2, b: 5, openB: true }] }],
    mistakes: [
      { wrong: '[3,\\infty]', right: '[3,\\infty)', why: 'El infinito no es un número al que se llegue: siempre va con paréntesis.' },
      { wrong: '(5,2)', right: '(2,5)', why: 'El extremo izquierdo es siempre el menor.' },
    ],
    bridge: 'El resultado de "¿dónde crece $f$?" se escribe como intervalo: $f$ crece en $(-\\infty,1)\\cup(3,\\infty)$.',
    glossary: ['intervalo', 'infinito', 'union'],
    challenge: (r) => {
      const a = r.int(-6, -1), b = r.int(1, 5), c = r.int(b + 1, b + 5)
      return num(`¿Cuántos enteros hay en $[${a},${b})\\cup(${b},${c}]$ ?`, b - a + (c - b), 'Cuenta los enteros de cada pedazo por separado; el $' + b + '$ no está en ninguno.', `$${b - a}+${c - b}=${c - a}$`)
    },
  },
  desigualdades: {
    unit: 'conjuntos',
    section: 'conceptos',
    idea: 'Una desigualdad se resuelve como una ecuación, con una regla extra: si multiplicas o divides por un negativo, el símbolo **se voltea**.',
    visual: [{ kind: 'numberLine', caption: '$2x-3<7$ da $x<5$: todos los números a la izquierda de 5, sin el 5.', from: -2, to: 8, ranges: [{ a: null, b: 5, openB: true }] }],
    mistakes: [
      { wrong: '-2x<6\\Rightarrow x<-3', right: '-2x<6\\Rightarrow x>-3', why: 'Se dividió entre $-2$, un negativo: hay que voltear el símbolo.' },
      { wrong: '|x|<3\\Rightarrow x<3', right: '|x|<3\\Rightarrow -3<x<3', why: 'También $-5<3$, pero $|-5|=5$ no es menor que 3. Falta el lado izquierdo.' },
    ],
    bridge: 'Para saber dónde crece $f$, se resuelve $f\'(x)>0$. El dominio de $\\sqrt{4-x}$ sale de $4-x\\geq0$.',
    glossary: ['desigualdad', 'valor-absoluto'],
    challenge: (r) => {
      const a = r.int(1, 4), c = r.int(2, 6)
      return num(`¿Cuántos enteros cumplen $|x-${a}|\\leq ${c}$ ?`, 2 * c + 1, `Es $-${c}\\leq x-${a}\\leq ${c}$: suma $${a}$ en las tres partes.`, `$${a - c}\\leq x\\leq ${a + c}$: son $${2 * c + 1}$ enteros.`)
    },
  },
  plano: {
    unit: 'plano',
    section: 'geo',
    idea: 'Cada punto del plano es una pareja $(x,y)$: primero cuánto a la derecha, luego cuánto hacia arriba.',
    visual: [{ kind: 'plane', caption: 'Los cuatro cuadrantes y sus signos. Toca el plano para ver las coordenadas del punto.', mode: 'quadrants' }],
    mistakes: [
      { wrong: '(2,5)\\ \\text{: 2 arriba y 5 a la derecha}', right: '(2,5)\\ \\text{: 2 a la derecha y 5 arriba}', why: 'El orden importa: primero $x$ (horizontal) y luego $y$ (vertical). Como en el alfabeto.' },
      { wrong: 'A\\times B=B\\times A', right: 'A\\times B\\neq B\\times A', why: 'Son parejas **ordenadas**: $(1,3)$ y $(3,1)$ son puntos distintos.' },
    ],
    bridge: 'Una gráfica es el conjunto de parejas $(x,f(x))$. La recta tangente toca la curva en una de esas parejas.',
    glossary: ['plano-cartesiano', 'cuadrante', 'pareja-ordenada', 'producto-cartesiano'],
    challenge: (r) => {
      const x = r.int(1, 6) * r.pick([-1, 1]), y = r.int(1, 6) * r.pick([-1, 1])
      const q = x > 0 ? (y > 0 ? 'I' : 'IV') : y > 0 ? 'II' : 'III'
      return choice(r, `El punto $(${x},${y})$ se refleja sobre el eje $y$ (se cambia el signo de $x$). ¿En qué cuadrante queda?`, `Cuadrante ${{ I: 'II', II: 'I', III: 'IV', IV: 'III' }[q]}`, ['Cuadrante I', 'Cuadrante II', 'Cuadrante III', 'Cuadrante IV'], 'Primero escribe el punto reflejado: $(-x,y)$.', `Queda en $(${-x},${y})$.`)
    },
  },
  funciones: {
    unit: 'funciones',
    section: 'cat',
    idea: 'El dominio son los valores de $x$ que **se pueden** meter en la función: no se divide entre cero ni se saca raíz par de negativos.',
    visual: [{ kind: 'graph', caption: '$f(x)=\\sqrt{x-3}$ empieza en $x=3$: antes no existe.', curves: [{ expr: 'sqrt(x-3)', label: 'f' }], view: [-1, 10, -1, 4], points: [{ x: 3, y: 0, label: '(3,0)' }] }],
    mistakes: [
      { wrong: '\\text{Dom}\\,\\frac{1}{x-2}=x>2', right: '\\text{Dom}\\,\\frac{1}{x-2}=\\mathbb{R}\\setminus\\{2\\}', why: 'Solo se prohíbe el cero del denominador; los negativos sí se pueden dividir.' },
      { wrong: '\\text{Dom}\\,\\sqrt{x-3}=x>3', right: '\\text{Dom}\\,\\sqrt{x-3}=[3,\\infty)', why: '$\\sqrt{0}=0$ existe: el 3 entra.' },
    ],
    bridge: 'Una integral impropia como $\\int_{0}^{1}\\frac{1}{\\sqrt x}dx$ aparece justo en el borde del dominio.',
    glossary: ['dominio', 'rango', 'funcion'],
    challenge: (r) => {
      const a = r.int(1, 6), b = r.int(a + 2, a + 8)
      return num(`¿Cuántos enteros hay en el dominio de $f(x)=\\frac{\\sqrt{x-${a}}}{x-${b}}$ que sean menores que $${b + 3}$ ?`, b + 3 - a - 1, `Necesitas $x\\geq ${a}$ y $x\\neq ${b}$.`, `De $${a}$ a $${b + 2}$ hay $${b + 3 - a}$ enteros; quitando el $${b}$ quedan $${b + 2 - a}$.`)
    },
  },
  rectas: {
    unit: 'plano',
    section: 'cat',
    idea: 'Una recta es $y=mx+b$: $m$ dice cuánto sube por cada paso a la derecha y $b$ dónde corta el eje $y$.',
    visual: [{ kind: 'plane', caption: 'Mueve la pendiente y el corte: mira cómo el escalón subida / avance siempre da $m$.', mode: 'slope', m: 2, b: 1 }],
    mistakes: [
      { wrong: 'm=\\frac{x_{2}-x_{1}}{y_{2}-y_{1}}', right: 'm=\\frac{y_{2}-y_{1}}{x_{2}-x_{1}}', why: 'Pendiente = lo que **sube** (y) entre lo que **avanza** (x).' },
      { wrong: 'y-3=2(x+1)\\ \\text{para el punto}\\ (1,3)', right: 'y-3=2(x-1)', why: 'En $y-y_{1}=m(x-x_{1})$ el punto entra con signo menos.' },
    ],
    bridge: 'La recta tangente a $f$ en $a$ es $y-f(a)=f\'(a)(x-a)$: la misma fórmula punto-pendiente con $m=f\'(a)$.',
    glossary: ['pendiente', 'recta', 'intercepto'],
    challenge: (r) => {
      const x1 = r.int(-3, 2), y1 = r.int(-3, 4), dx = r.int(1, 4), m = r.int(-3, 3) || 2
      const x2 = x1 + dx, y2 = y1 + m * dx
      return expr(`Escribe la recta que pasa por $(${x1},${y1})$ y $(${x2},${y2})$ en la forma $y=mx+b$ (escribe solo la expresión en $x$).`, `${m}*x+${y1 - m * x1}`, 'Primero la pendiente, luego despeja $b$ con uno de los puntos.', `$m=\\frac{${y2}-${y1 < 0 ? `(${y1})` : y1}}{${x2}-${x1 < 0 ? `(${x1})` : x1}}=${m}$, $b=${y1 - m * x1}$`)
    },
  },
  cuadratica: {
    unit: 'graficas',
    section: 'cat',
    idea: 'La gráfica de $ax^{2}+bx+c$ es una parábola: abre hacia arriba si $a>0$ y su vértice está en $x=-\\frac{b}{2a}$.',
    visual: [{ kind: 'transform', caption: 'Mueve $a$, $h$ y $k$ en $y=a(x-h)^{2}+k$: el vértice es $(h,k)$.', base: 'x^2' }],
    mistakes: [
      { wrong: 'x_{v}=\\frac{b}{2a}', right: 'x_{v}=-\\frac{b}{2a}', why: 'Falta el signo menos. Compruébalo: $x^{2}-6x$ tiene el vértice en $x=3$, no en $-3$.' },
      { wrong: '(x-3)^{2}+1\\ \\text{vértice}\\ (-3,1)', right: '\\text{vértice}\\ (3,1)', why: '$x-3=0$ cuando $x=3$: el desplazamiento va al revés de lo que parece.' },
    ],
    bridge: 'Optimizar es hallar vértices: el área máxima de un corral de perímetro 40 es la cima de una parábola $A=x(20-x)$.',
    glossary: ['parabola', 'vertice', 'discriminante'],
    challenge: (r) => {
      const h = r.int(-4, 4), k = r.int(-6, 6)
      return num(`¿Cuál es el valor **mínimo** de $f(x)=x^{2}${h === 0 ? '' : h > 0 ? `-${2 * h}x` : `+${-2 * h}x`}${h * h + k === 0 ? '' : h * h + k > 0 ? `+${h * h + k}` : h * h + k}$ ?`, k, 'Completa el cuadrado o usa $x=-\\frac{b}{2a}$ y evalúa.', `Vértice en $x=${h}$, $f(${h})=${k}$.`)
    },
  },
  otras: {
    unit: 'graficas',
    section: 'cat',
    idea: 'Cada familia de funciones tiene su forma: la raíz empieza en un punto, la racional tiene asíntotas, la exponencial despega y el logaritmo crece despacio.',
    visual: [{ kind: 'graph', caption: 'Cuatro formas que debes reconocer de un vistazo.', curves: [{ expr: 'sqrt(x)', label: 'raíz' }, { expr: '1/x', label: 'racional' }, { expr: '2^x', label: 'exponencial' }, { expr: 'log(x)', label: 'logaritmo' }], view: [-5, 6, -4, 6] }],
    mistakes: [
      { wrong: '\\frac{2x+1}{x-3}\\ \\text{asíntota horizontal}\\ y=0', right: 'y=2', why: 'Mismo grado arriba y abajo: la asíntota es el cociente de los coeficientes principales, $\\frac21$.' },
      { wrong: 'e^{x}\\ \\text{corta el eje}\\ x', right: 'e^{x}>0\\ \\text{siempre}', why: 'La exponencial se acerca al eje $x$ pero nunca lo toca.' },
    ],
    bridge: 'Los límites al infinito, $\\lim_{x\\to\\infty}\\frac{2x+1}{x-3}=2$, son las asíntotas horizontales.',
    glossary: ['asintota', 'exponencial'],
    challenge: (r) => {
      const a = r.int(2, 6), c = r.int(1, 5)
      return num(`¿Cuál es la asíntota horizontal de $y=\\frac{${a}x^{2}+1}{x^{2}-${c}}$ ? Escribe el valor de $y$.`, a, 'Mismo grado: divide los coeficientes de mayor grado.', `$y=\\frac{${a}}{1}=${a}$`)
    },
  },
}
