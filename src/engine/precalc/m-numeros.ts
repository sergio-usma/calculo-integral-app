/* Pre-cálculo, primera parte: lenguaje, conjuntos, operaciones, números grandes y atajos. */
import type { Lesson } from './types'
import { choice, expr, fracTex, fracText, gcd, lcm, modes, num } from './helpers'

const factorize = (n: number) => {
  const out: number[] = []
  for (let p = 2; n > 1; p++) while (n % p === 0) { out.push(p); n /= p }
  return out
}
/** 360 → 2^{3}\cdot3^{2}\cdot5 */
export const primeTex = (n: number) => {
  const f = factorize(n)
  const counts = [...new Set(f)].map((p) => [p, f.filter((x) => x === p).length])
  return counts.map(([p, k]) => (k > 1 ? `${p}^{${k}}` : `${p}`)).join('\\cdot ')
}

export const NUMBER_LESSONS: Lesson[] = [
  // ------------------------------------------------------------ lenguaje
  {
    unit: 'lenguaje',
    section: 'alg',
    id: 'expresiones',
    title: 'Expresión, ecuación, identidad y desigualdad',
    idea: 'Una **expresión** se simplifica, una **ecuación** se resuelve, una **identidad** siempre es cierta y una **desigualdad** compara.',
    why: 'Saber qué tienes delante te dice qué hacer: no se "despeja" una expresión ni se "simplifica" una ecuación hasta perder el igual.',
    visual: [{ kind: 'table', caption: 'Cuatro tipos de frases matemáticas.', head: ['Tipo', 'Ejemplo', 'Qué se hace'], rows: [['Expresión', '$3x+5$', 'simplificar o evaluar'], ['Ecuación', '$3x+5=11$', 'hallar la $x$ que la cumple'], ['Identidad', '$2(x+1)=2x+2$', 'se cumple con toda $x$'], ['Desigualdad', '$3x+5<11$', 'hallar todas las $x$ que la cumplen']] }],
    rules: [
      { tex: '3x+5', say: 'Sin signo igual: es una **expresión**. Es como una frase sin verbo; se puede simplificar o evaluar.' },
      { tex: '3x+5=11', say: 'Con un igual que solo se cumple para algunas $x$: es una **ecuación**.' },
      { tex: '(x+1)^{2}=x^{2}+2x+1', say: 'Un igual que se cumple **para toda** $x$: es una **identidad**.' },
      { tex: '3x+5<11', say: 'Con $<$, $>$, $\\leq$ o $\\geq$: es una **desigualdad**; la respuesta suele ser un intervalo.' },
    ],
    example: {
      title: 'Una caja con $x$ dentro: armar $3x+5$',
      steps: [
        { tex: 'x', say: 'Imagina una caja con un número escondido. La llamamos $x$ (la **variable**).' },
        { tex: '3x', say: 'Tres cajas iguales: $3\\cdot x$. El 3 se llama **coeficiente**.' },
        { tex: '3x+5', say: 'Le sumamos 5. El 5 es una **constante**: no cambia.' },
        { tex: '3x+5=11\\Rightarrow x=2', say: 'Si nos dicen que todo pesa 11, ya es una ecuación y la caja tiene un 2 adentro.' },
      ],
    },
    mistakes: [
      { wrong: '3x+5\\Rightarrow x=-\\tfrac53', right: '3x+5\\ \\text{no se resuelve: no hay igual}', why: 'Solo se resuelve algo que tiene signo igual o desigualdad.' },
      { wrong: 'x^{2}=4\\Rightarrow x=2', right: 'x^{2}=4\\Rightarrow x=\\pm2', why: 'Una ecuación puede tener más de una solución: $(-2)^{2}=4$ también.' },
    ],
    memory: 'Expresión = frase sin verbo. Ecuación = pregunta ("¿qué $x$?"). Identidad = verdad de siempre. Desigualdad = comparación.',
    bridge: 'En Cálculo se usan identidades como $\\sin^{2}x+\\cos^{2}x=1$ para transformar expresiones, y ecuaciones como $f\'(x)=0$ para hallar máximos.',
    glossary: ['variable', 'constante', 'coeficiente', 'expresion', 'ecuacion', 'identidad', 'desigualdad'],
    gen: (r) => modes(r, [
      (r) => choice(r, '¿Qué es $2(x+3)=2x+6$ ?', 'Una identidad', ['Una ecuación con una sola solución', 'Una expresión', 'Una desigualdad'], 'Prueba con $x=0$ y con $x=5$: ¿se cumple siempre?', 'Se cumple para toda $x$ (es la propiedad distributiva): es una identidad.'),
      (r) => { const a = r.int(2, 6), b = r.int(1, 9), x = r.int(1, 6); return choice(r, `¿Qué es $${a}x+${b}=${a * x + b}$ ?`, 'Una ecuación', ['Una expresión', 'Una identidad', 'Una desigualdad'], 'Hay un igual, pero ¿se cumple con cualquier $x$?', `Solo se cumple con $x=${x}$: es una ecuación.`) },
      (r) => { const a = r.int(2, 6), b = r.int(1, 9), x = r.int(-3, 5); return num(`Evalúa la expresión $${a}x+${b}$ cuando $x=${x}$ .`, a * x + b, 'Cambia la $x$ por el número, con paréntesis si es negativo.', `$${a}(${x})+${b}=${a * x + b}$`) },
      (r) => choice(r, '¿Cuál de estas es una **expresión** (no tiene nada que resolver)?', '$4x^{2}-1$', ['$4x^{2}=1$', '$4x^{2}>1$', '$x=\\frac12$'], 'Busca la que no tiene igual ni desigualdad.', 'Solo $4x^{2}-1$ no tiene igual ni desigualdad.'),
    ]),
    challenge: (r) => choice(r, '¿Cuántas soluciones tiene la ecuación $x^{2}=9$ ?', 'Dos', ['Una', 'Ninguna', 'Infinitas'], 'Piensa en negativos.', '$x=3$ y $x=-3$: dos soluciones.'),
  },
  {
    unit: 'lenguaje',
    section: 'alg',
    id: 'jerarquia',
    title: 'El orden de las operaciones',
    idea: 'Primero paréntesis, luego potencias, luego multiplicaciones y divisiones, y al final sumas y restas.',
    why: 'Una misma línea puede dar dos resultados distintos si se opera en otro orden. La calculadora sigue estas reglas; tú también debes.',
    visual: [{ kind: 'table', caption: 'La escalera: se sube de arriba hacia abajo.', head: ['Paso', 'Qué', 'Ejemplo'], rows: [['1', 'Paréntesis', '$(2+3)\\to5$'], ['2', 'Potencias y raíces', '$5^{2}\\to25$'], ['3', 'Multiplicar y dividir (izquierda a derecha)', '$12\\div3\\cdot2\\to8$'], ['4', 'Sumar y restar (izquierda a derecha)', '$10-4+1\\to7$']] }],
    rules: [
      { tex: '2+3\\cdot4=2+12=14', say: 'La multiplicación va **antes** que la suma, aunque esté después.' },
      { tex: '(2+3)\\cdot4=5\\cdot4=20', say: 'El paréntesis obliga a sumar primero.' },
      { tex: '12\\div3\\cdot2=4\\cdot2=8', say: 'Multiplicar y dividir tienen el mismo rango: se hacen de izquierda a derecha.' },
    ],
    example: {
      title: 'Calcular $3+2\\cdot(5-1)^{2}$',
      steps: [
        { tex: '3+2\\cdot(4)^{2}', say: 'Paréntesis: $5-1=4$.' },
        { tex: '3+2\\cdot16', say: 'Potencia: $4^{2}=16$.' },
        { tex: '3+32', say: 'Multiplicación: $2\\cdot16=32$.' },
        { tex: '35', say: 'Suma al final.' },
      ],
    },
    mistakes: [
      { wrong: '2+3\\cdot4=20', right: '2+3\\cdot4=14', why: 'Se sumó primero. La multiplicación tiene prioridad.' },
      { wrong: '-2^{2}=4', right: '-2^{2}=-4', why: 'La potencia va antes que el signo: es $-(2^{2})$.' },
    ],
    memory: '**PaPoMuDiSuRe**: Paréntesis, Potencias, Multiplicación y División, Suma y Resta.',
    bridge: 'Al evaluar $F(2)=2^{3}-3\\cdot2^{2}+1$ en una integral definida, un error de orden cambia todo el resultado.',
    glossary: ['jerarquia'],
    gen: (r) => modes(r, [
      (r) => { const a = r.int(2, 9), b = r.int(2, 6), c = r.int(2, 6); return num(`Calcula $${a}+${b}\\cdot${c}$ .`, a + b * c, 'Multiplica antes de sumar.', `$${a}+${b * c}=${a + b * c}$`) },
      (r) => { const a = r.int(2, 9), b = r.int(1, 5), c = r.int(2, 4); return num(`Calcula $${a}-(${b}+1)^{${c === 4 ? 2 : c}}$ .`, a - (b + 1) ** (c === 4 ? 2 : c), 'Paréntesis, luego potencia, luego resta.', `$${a}-${(b + 1) ** (c === 4 ? 2 : c)}=${a - (b + 1) ** (c === 4 ? 2 : c)}$`) },
      (r) => { const c = r.int(2, 5), b = r.int(2, 4), a = b * c * r.int(1, 3); return num(`Calcula $${a}\\div${b}\\cdot${c}$ .`, (a / b) * c, 'Misma prioridad: de izquierda a derecha.', `$${a / b}\\cdot${c}=${(a / b) * c}$`) },
      (r) => { const a = r.int(2, 5); return num(`Calcula $-${a}^{2}+(-${a})^{2}$ .`, 0, 'En el primero el menos queda afuera; en el segundo, adentro.', `$-${a * a}+${a * a}=0$`) },
    ]),
    challenge: (r) => { const a = r.int(2, 4), b = r.int(2, 5); return num(`Calcula $\\frac{${a * 2}+${b}\\cdot 2}{2}-${a}^{2}$ .`, (a * 2 + b * 2) / 2 - a * a, 'La raya de fracción funciona como un paréntesis: primero todo lo de arriba.', `$${a + b}-${a * a}=${a + b - a * a}$`) },
  },
  {
    unit: 'lenguaje',
    section: 'alg',
    id: 'distributiva',
    title: 'La propiedad distributiva',
    idea: 'Lo que está afuera del paréntesis multiplica a **cada** término de adentro.',
    why: 'Es la herramienta que abre paréntesis y, al revés, la que factoriza. Se usa en casi todas las líneas de un ejercicio de cálculo.',
    visual: [{ kind: 'areaModel', caption: 'Un rectángulo de base $x+3$ y altura $x$: su área es $x\\cdot x+x\\cdot 3$.', p: 0, q: 3 }],
    rules: [
      { tex: 'a(b+c)=ab+ac', say: 'El de afuera saluda a cada uno de adentro.' },
      { tex: '-(b-c)=-b+c', say: 'Con un menos afuera, todos cambian de signo.' },
      { tex: '(a+b)(c+d)=ac+ad+bc+bd', say: 'Dos paréntesis: cada término del primero por cada término del segundo (4 productos).' },
    ],
    example: {
      title: 'Desarrollar $3x(2x-5)$',
      steps: [
        { tex: '3x\\cdot2x+3x\\cdot(-5)', say: 'El $3x$ multiplica al $2x$ y también al $-5$.' },
        { tex: '6x^{2}-15x', say: 'Números con números, letras con letras: $x\\cdot x=x^{2}$.' },
      ],
    },
    more: [
      {
        title: 'Desarrollar $(x+2)(x-5)$',
        steps: [
          { tex: 'x\\cdot x+x\\cdot(-5)+2\\cdot x+2\\cdot(-5)', say: 'Cuatro productos: primero, de afuera, de adentro, últimos.' },
          { tex: 'x^{2}-5x+2x-10', say: 'Se multiplica cada pareja.' },
          { tex: 'x^{2}-3x-10', say: 'Se juntan los términos con $x$.' },
        ],
      },
    ],
    mistakes: [
      { wrong: '2(x+3)=2x+3', right: '2(x+3)=2x+6', why: 'El 2 multiplica **también** al 3.' },
      { wrong: '(x+2)(x+3)=x^{2}+6', right: '(x+2)(x+3)=x^{2}+5x+6', why: 'Faltan los productos cruzados $3x$ y $2x$.' },
    ],
    memory: 'El de afuera es un cartero: entrega una copia a **cada** casa del paréntesis.',
    bridge: 'Antes de integrar $\\int x(x^{2}+1)\\,dx$ se puede distribuir: $\\int(x^{3}+x)\\,dx$.',
    glossary: ['distributiva'],
    gen: (r) => modes(r, [
      (r) => { const a = r.int(2, 7), b = r.int(1, 9); return expr(`Desarrolla $${a}(x-${b})$ .`, `${a}*x-${a * b}`, 'El número de afuera multiplica a los dos.', `$${a}x-${a * b}$`) },
      (r) => { const a = r.int(2, 5), b = r.int(2, 6); return expr(`Desarrolla $${a}x(x+${b})$ .`, `${a}*x^2+${a * b}*x`, '$x\\cdot x=x^{2}$.', `$${a}x^{2}+${a * b}x$`) },
      (r) => { const a = r.int(1, 6), b = r.int(1, 6); return expr(`Desarrolla $(x+${a})(x-${b})$ .`, `x^2+${a - b}*x-${a * b}`, 'Cuatro productos y luego junta los de $x$.', `$x^{2}${a - b >= 0 ? '+' : ''}${a - b}x-${a * b}$`) },
    ]),
    challenge: (r) => { const a = r.int(2, 4), b = r.int(1, 5); return expr(`Desarrolla y simplifica $${a}(x+${b})-(x-${b})$ .`, `${a - 1}*x+${a * b + b}`, 'Distribuye el $' + a + '$ y el menos; luego junta.', `$${a}x+${a * b}-x+${b}=${a - 1}x+${a * b + b}$`) },
  },
  {
    unit: 'lenguaje',
    section: 'alg',
    id: 'traducir',
    title: 'Del español al álgebra',
    idea: 'Cada frase tiene su traducción: "el doble" es $2x$, "tres más que" es $x+3$, "el cuadrado" es $x^{2}$.',
    why: 'Los problemas de optimización y de razones relacionadas vienen en palabras. El primer paso es siempre traducirlos.',
    visual: [{ kind: 'table', caption: 'Diccionario español $\\to$ álgebra.', head: ['En palabras', 'En símbolos'], rows: [['el doble de un número', '$2x$'], ['la mitad de un número', '$\\frac{x}{2}$'], ['tres más que un número', '$x+3$'], ['cinco menos que un número', '$x-5$'], ['el cuadrado de un número', '$x^{2}$'], ['dos números consecutivos', '$x$ y $x+1$'], ['el triple de un número, disminuido en 4', '$3x-4$']] }],
    rules: [
      { tex: '\\text{es, da, resulta}\\ \\to\\ =', say: '"Es", "da" o "resulta" se convierten en el signo igual.' },
      { tex: '\\text{menos que}:\\ 5\\ \\text{menos que}\\ x=x-5', say: '"Menos que" se escribe al revés del orden en que se lee.' },
    ],
    example: {
      title: '"El triple de un número, disminuido en 4, es igual a 11"',
      steps: [
        { tex: '3x', say: 'El triple de un número.' },
        { tex: '3x-4', say: 'Disminuido en 4: se resta 4.' },
        { tex: '3x-4=11', say: '"Es igual a 11".' },
        { tex: '3x=15\\Rightarrow x=5', say: 'Se resuelve. Comprobación: $3\\cdot5-4=11$. ✔' },
      ],
    },
    mistakes: [
      { wrong: '5\\ \\text{menos que}\\ x=5-x', right: 'x-5', why: '"Cinco menos que $x$" es lo que queda al quitarle 5 a $x$.' },
      { wrong: '\\text{el doble de}\\ x+1=2x+1', right: '\\text{el doble de}\\ (x+1)=2(x+1)', why: 'Si la frase dice "el doble de la suma", la suma va en paréntesis.' },
    ],
    memory: 'Lee despacio y subraya: cada palabra de operación es un símbolo. "Es" es el igual.',
    bridge: 'Un problema de optimización: "un rectángulo de perímetro 20 con área máxima" se traduce a $2x+2y=20$ y $A=xy$.',
    glossary: ['variable'],
    gen: (r) => modes(r, [
      (r) => { const a = r.int(2, 4), b = r.int(2, 9), x = r.int(2, 9); return num(`El ${['', '', 'doble', 'triple', 'cuádruple'][a]} de un número, aumentado en $${b}$, es $${a * x + b}$. ¿Cuál es el número?`, x, `Escribe $${a}x+${b}=${a * x + b}$.`, `$${a}x=${a * x}\\Rightarrow x=${x}$`) },
      (r) => { const x = r.int(3, 30); return num(`La suma de dos números consecutivos es $${2 * x + 1}$. ¿Cuál es el menor?`, x, 'Consecutivos: $x$ y $x+1$.', `$2x+1=${2 * x + 1}\\Rightarrow x=${x}$`) },
      (r) => choice(r, '¿Cómo se escribe "cinco menos que el cuadrado de un número"?', '$x^{2}-5$', ['$5-x^{2}$', '$(x-5)^{2}$', '$5x^{2}$'], '"Menos que" se lee al revés.', 'Al cuadrado de $x$ se le quitan 5: $x^{2}-5$.'),
    ]),
    challenge: (r) => { const w = r.int(3, 9); return num(`El largo de un rectángulo es el doble de su ancho y su perímetro es $${6 * w}$. ¿Cuál es el ancho?`, w, 'Ancho $x$, largo $2x$, perímetro $2x+2(2x)$.', `$6x=${6 * w}\\Rightarrow x=${w}$`) },
  },
  // ------------------------------------------------------------ conjuntos
  {
    unit: 'conjuntos',
    section: 'conceptos',
    id: 'conjuntos',
    title: 'Conjuntos y su notación',
    idea: 'Un conjunto es una colección de cosas bien definida. Se escribe entre llaves y se combina con unión ($\\cup$) e intersección ($\\cap$).',
    why: 'Dominios, rangos y soluciones de desigualdades se escriben como conjuntos. Es el idioma en que se dan las respuestas.',
    visual: [{ kind: 'sets', caption: 'Unión: todo lo que está en alguno. Intersección: solo lo que está en los dos. Toca cada zona.', mode: 'venn' }],
    rules: [
      { tex: 'A=\\{1,2,3\\}\\qquad 2\\in A\\qquad 5\\notin A', say: '$\\in$ se lee "pertenece a". $\\notin$, "no pertenece".' },
      { tex: '\\{1,2\\}\\subseteq\\{1,2,3\\}', say: '$\\subseteq$: "es subconjunto de", todos sus elementos están en el otro.' },
      { tex: 'A\\cup B', say: '**Unión**: los elementos de $A$ **o** de $B$ (se juntan, sin repetir).' },
      { tex: 'A\\cap B', say: '**Intersección**: los elementos de $A$ **y** de $B$ (los que se repiten).' },
      { tex: '\\emptyset=\\{\\}', say: 'El conjunto vacío: no tiene elementos.' },
    ],
    example: {
      title: '$A=\\{1,2,3,4\\}$ y $B=\\{3,4,5\\}$',
      steps: [
        { tex: 'A\\cup B=\\{1,2,3,4,5\\}', say: 'Unión: todos, sin repetir el 3 ni el 4.' },
        { tex: 'A\\cap B=\\{3,4\\}', say: 'Intersección: solo los que están en los dos.' },
        { tex: 'A\\setminus B=\\{1,2\\}', say: 'Diferencia: los de $A$ que no están en $B$.' },
      ],
    },
    mistakes: [
      { wrong: '\\{1,2\\}\\cup\\{2,3\\}=\\{1,2,2,3\\}', right: '\\{1,2,3\\}', why: 'En un conjunto no se repiten elementos.' },
      { wrong: 'A\\cap B\\ \\text{= todos}', right: 'A\\cap B\\ \\text{= los comunes}', why: 'La $\\cap$ parece una "n" de **ni uno menos**: solo los que comparten.' },
    ],
    memory: '$\\cup$ es una **U** de "Unión" (un vaso que recibe todo). $\\cap$ es un puente: solo lo que está en las dos orillas.',
    bridge: 'Una función crece en $(-\\infty,-1)\\cup(2,\\infty)$: la respuesta de Cálculo es una unión de intervalos.',
    glossary: ['conjunto', 'pertenece', 'union', 'interseccion', 'subconjunto', 'vacio'],
    gen: (r) => modes(r, [
      (r) => { const a = r.int(1, 4), b = a + r.int(2, 4), c = r.int(a + 1, b), d = c + r.int(1, 4); return num(`Si $A=\\{${a},\\dots,${b}\\}$ (los enteros de $${a}$ a $${b}$) y $B=\\{${c},\\dots,${d}\\}$, ¿cuántos elementos tiene $A\\cap B$ ?`, b - c + 1, 'Cuenta los que están en los dos.', `$A\\cap B=\\{${c},\\dots,${b}\\}$: $${b - c + 1}$ elementos.`) },
      (r) => { const a = r.int(1, 4), b = a + r.int(2, 4), c = r.int(a + 1, b), d = c + r.int(1, 4); return num(`Si $A=\\{${a},\\dots,${b}\\}$ y $B=\\{${c},\\dots,${d}\\}$ (enteros consecutivos), ¿cuántos elementos tiene $A\\cup B$ ?`, d - a + 1, 'Junta todos sin repetir.', `$A\\cup B=\\{${a},\\dots,${d}\\}$: $${d - a + 1}$ elementos.`) },
      (r) => choice(r, 'Si $A=\\{2,4,6\\}$, ¿cuál es verdadera?', '$4\\in A$', ['$3\\in A$', '$\\{2,4\\}\\notin A$', '$6\\notin A$'], '$\\in$ pregunta si el número está en la lista.', '$4$ está en la lista: $4\\in A$.'),
      (r) => choice(r, '¿Cuánto es $\\{1,3,5\\}\\cap\\{2,4,6\\}$ ?', '$\\emptyset$', ['$\\{1,2,3,4,5,6\\}$', '$\\{0\\}$', '$\\{1,6\\}$'], '¿Hay algún número que esté en los dos?', 'No comparten ninguno: la intersección es vacía.'),
    ]),
    challenge: (r) => choice(r, 'Si $A=[0,5]$ y $B=(3,8)$, ¿cuánto es $A\\cap B$ ?', '$(3,5]$', ['$[0,8)$', '$[3,5]$', '$(3,5)$'], 'Dibuja los dos intervalos en la recta y mira dónde se encimen.', 'Se enciman de 3 (sin incluir) a 5 (incluido): $(3,5]$.'),
  },
  {
    unit: 'conjuntos',
    section: 'conceptos',
    id: 'numeros-reales',
    title: 'Naturales, enteros, racionales, irracionales y reales',
    idea: 'Los números son familias dentro de familias: $\\mathbb{N}\\subset\\mathbb{Z}\\subset\\mathbb{Q}\\subset\\mathbb{R}$, y los irracionales llenan los huecos.',
    why: 'Cálculo trabaja con los **reales**: sin huecos. Por eso existen los límites, que necesitan acercarse tanto como se quiera.',
    visual: [{ kind: 'sets', caption: 'Cada círculo está dentro del siguiente. Toca un número para ver a qué familias pertenece.', mode: 'numbers' }],
    rules: [
      { tex: '\\mathbb{N}=\\{1,2,3,\\dots\\}', say: '**Naturales**: los de contar.' },
      { tex: '\\mathbb{Z}=\\{\\dots,-2,-1,0,1,2,\\dots\\}', say: '**Enteros**: los naturales, el cero y los negativos.' },
      { tex: '\\mathbb{Q}=\\left\\{\\tfrac{p}{q}: p,q\\in\\mathbb{Z},\\ q\\neq0\\right\\}', say: '**Racionales**: los que se escriben como fracción. Su decimal se acaba ($0.25$) o se repite ($0.333\\ldots$).' },
      { tex: '\\sqrt2,\\ \\pi,\\ e\\in\\mathbb{I}', say: '**Irracionales**: decimales infinitos que nunca se repiten. No son fracciones.' },
      { tex: '\\mathbb{R}=\\mathbb{Q}\\cup\\mathbb{I}', say: '**Reales**: todos juntos, la recta completa.' },
    ],
    example: {
      title: '¿A qué familias pertenece $-\\frac{6}{3}$ ?',
      steps: [
        { tex: '-\\frac63=-2', say: 'Primero se simplifica: es $-2$.' },
        { tex: '-2\\notin\\mathbb{N}', say: 'No es natural: es negativo.' },
        { tex: '-2\\in\\mathbb{Z}\\subset\\mathbb{Q}\\subset\\mathbb{R}', say: 'Es entero, y por eso también racional y real.' },
      ],
    },
    mistakes: [
      { wrong: '0.333\\ldots\\notin\\mathbb{Q}', right: '0.333\\ldots=\\tfrac13\\in\\mathbb{Q}', why: 'Si el decimal se repite, es racional.' },
      { wrong: '\\pi=3.14', right: '\\pi\\approx3.14159\\ldots', why: '$3.14$ es una aproximación: $\\pi$ es irracional y su decimal no termina.' },
    ],
    memory: '**N**o **Z**apatos **Q**uiero **R**egalar: $\\mathbb{N}\\subset\\mathbb{Z}\\subset\\mathbb{Q}\\subset\\mathbb{R}$.',
    bridge: 'Que $\\mathbb{R}$ no tenga huecos garantiza teoremas como el del valor intermedio: si $f$ es continua y cambia de signo, tiene un cero.',
    glossary: ['naturales', 'enteros', 'racionales', 'irracionales', 'reales'],
    gen: (r) => modes(r, [
      (r) => { const t = r.pick([['$\\sqrt{2}$', 'Irracional'], ['$\\sqrt{9}$', 'Natural'], ['$-7$', 'Entero (no natural)'], ['$\\frac{3}{4}$', 'Racional (no entero)'], ['$\\pi$', 'Irracional'], ['$0.5$', 'Racional (no entero)'], ['$-\\frac{8}{2}$', 'Entero (no natural)']]); return choice(r, `¿Cuál es la familia **más pequeña** a la que pertenece ${t[0]} ?`, t[1], ['Natural', 'Entero (no natural)', 'Racional (no entero)', 'Irracional'], 'Simplifica primero y mira si es fracción, entero o natural.', `${t[0]}: ${t[1].toLowerCase()}.`) },
      (r) => choice(r, '¿Cuál de estos números es irracional?', '$\\sqrt{5}$', ['$\\sqrt{16}$', '$0.\\overline{3}$', '$-\\frac{1}{7}$'], 'Una raíz exacta no es irracional.', '$\\sqrt5\\approx2.2360679\\ldots$ no se repite ni termina.'),
      (r) => { const a = r.int(-5, -1), b = r.int(2, 6); return num(`¿Cuántos **enteros** hay entre $${a}$ y $${b}$, incluidos los dos?`, b - a + 1, 'Cuenta también el cero.', `De $${a}$ a $${b}$ hay $${b - a + 1}$.`) },
    ]),
    challenge: (r) => choice(r, '¿Cuál es verdadera?', '$\\mathbb{Z}\\subset\\mathbb{Q}$', ['$\\mathbb{Q}\\subset\\mathbb{Z}$', '$\\sqrt2\\in\\mathbb{Q}$', '$0\\in\\mathbb{N}$'], 'Todo entero se puede escribir como fracción sobre 1.', '$n=\\frac n1$: todo entero es racional.'),
  },
  {
    unit: 'conjuntos',
    section: 'conceptos',
    id: 'valor-absoluto',
    title: 'La recta numérica y el valor absoluto',
    idea: 'El valor absoluto $|x|$ es la **distancia** de $x$ al cero: nunca es negativo.',
    why: 'El valor absoluto aparece en $\\int\\frac1x dx=\\ln|x|$ y en la definición de límite: "$|x-a|$ pequeño" significa "$x$ cerca de $a$".',
    visual: [{ kind: 'numberLine', caption: '$|-4|=4$ y $|4|=4$: los dos están a 4 pasos del cero. Mueve el punto.', from: -6, to: 6, marks: [{ at: -4, label: '-4' }, { at: 4, label: '4' }], slider: true }],
    rules: [
      { tex: '|x|=\\begin{cases}x & x\\geq0\\\\-x & x<0\\end{cases}', say: 'Si es positivo se queda igual; si es negativo, se le quita el menos.' },
      { tex: '|a-b|=\\text{distancia entre }a\\text{ y }b', say: 'La distancia entre dos números es el valor absoluto de su resta.' },
      { tex: '|x|=3\\iff x=3\\ \\text{o}\\ x=-3', say: 'Dos números están a distancia 3 del cero.' },
    ],
    example: {
      title: 'Resolver $|x-2|=5$',
      steps: [
        { tex: 'x-2=5\\quad\\text{o}\\quad x-2=-5', say: 'Lo de adentro vale 5 o vale $-5$.' },
        { tex: 'x=7\\quad\\text{o}\\quad x=-3', say: 'Dos soluciones: los números a distancia 5 del 2.' },
      ],
    },
    mistakes: [
      { wrong: '|-3+1|=3+1=4', right: '|-3+1|=|-2|=2', why: 'Primero se opera adentro; luego se quita el signo.' },
      { wrong: '|x|=-2\\Rightarrow x=-2', right: '|x|=-2\\ \\text{no tiene solución}', why: 'Una distancia no puede ser negativa.' },
    ],
    memory: 'El valor absoluto es una **cinta métrica**: mide cuánto hay, no hacia dónde.',
    bridge: 'La definición formal de límite dice: si $0<|x-a|<\\delta$ entonces $|f(x)-L|<\\varepsilon$. Son distancias.',
    glossary: ['valor-absoluto', 'recta-numerica'],
    gen: (r) => modes(r, [
      (r) => { const a = r.int(-9, -1), b = r.int(1, 9); return num(`Calcula $|${a}|+|${b}|-|${a}+${b}|$ .`, -a + b - Math.abs(a + b), 'Opera adentro de cada barra primero.', `$${-a}+${b}-${Math.abs(a + b)}=${-a + b - Math.abs(a + b)}$`) },
      (r) => { const a = r.int(-8, 0), b = r.int(1, 9); return num(`¿Cuál es la distancia entre $${a}$ y $${b}$ en la recta?`, b - a, 'Distancia $=|b-a|$.', `$|${b}-(${a})|=${b - a}$`) },
      (r) => { const a = r.int(1, 6), c = r.int(2, 7); return num(`Resuelve $|x-${a}|=${c}$ y escribe la solución **mayor**.`, a + c, 'Lo de adentro vale $' + c + '$ o $-' + c + '$.', `$x=${a + c}$ o $x=${a - c}$.`) },
    ]),
    challenge: (r) => { const a = r.int(1, 5), c = r.int(2, 6); return num(`Suma las dos soluciones de $|2x-${2 * a}|=${2 * c}$ .`, 2 * a, 'Divide todo entre 2 primero: $|x-' + a + '|=' + c + '$.', `$x=${a + c}$ y $x=${a - c}$: suman $${2 * a}$.`) },
  },
  // ------------------------------------------------------------ operaciones
  {
    unit: 'operaciones',
    section: 'alg',
    id: 'fraccion-producto',
    title: 'Multiplicar y dividir fracciones',
    idea: 'Multiplicar: arriba por arriba y abajo por abajo. Dividir: se voltea la segunda y se multiplica.',
    why: 'En la regla de la cadena y al integrar potencias aparecen productos y divisiones de fracciones en cada línea.',
    visual: [{ kind: 'fractionBars', caption: '$\\frac23$ de $\\frac12$: se toma una barra partida en medios y de una mitad se toman dos tercios.', a: [2, 3], b: [1, 2], op: '+' }],
    rules: [
      { tex: '\\frac23\\cdot\\frac57=\\frac{10}{21}', say: 'Arriba con arriba, abajo con abajo. No hace falta común denominador.' },
      { tex: '\\frac23\\div\\frac45=\\frac23\\cdot\\frac54=\\frac{10}{12}=\\frac56', say: 'Dividir es multiplicar por la fracción **volteada** (su recíproco).' },
      { tex: '2\\tfrac13=\\frac{2\\cdot3+1}{3}=\\frac73', say: 'Un número mixto se pasa a fracción: entero por denominador, más el numerador.' },
    ],
    example: {
      title: 'Calcular $\\frac{4}{9}\\cdot\\frac{3}{8}$ simplificando antes',
      steps: [
        { tex: '\\frac{4\\cdot3}{9\\cdot8}', say: 'Se juntan en una sola fracción.' },
        { tex: '\\frac{\\cancel{4}^{1}\\cdot\\cancel{3}^{1}}{\\cancel{9}_{3}\\cdot\\cancel{8}_{2}}', say: 'Se tacha en cruz: 4 con 8 (queda 1 y 2), 3 con 9 (queda 1 y 3).' },
        { tex: '\\frac{1}{6}', say: 'Números más pequeños, menos errores.' },
      ],
    },
    mistakes: [
      { wrong: '\\frac23\\div\\frac45=\\frac{2\\div4}{3\\div5}', right: '\\frac23\\cdot\\frac54=\\frac56', why: 'Se puede, pero es más fácil y seguro voltear y multiplicar.' },
      { wrong: '\\frac{1}{1/2}=\\frac12', right: '\\frac{1}{1/2}=2', why: '¿Cuántas mitades caben en 1? Dos.' },
    ],
    memory: '"El que divide se da la vuelta y sube multiplicando".',
    bridge: '$\\int x^{1/2}dx=\\frac{x^{3/2}}{3/2}=\\frac23x^{3/2}$: dividir entre $\\frac32$ es multiplicar por $\\frac23$.',
    glossary: ['reciproco', 'fraccion'],
    gen: (r) => modes(r, [
      (r) => { const [a, b, c, d] = [r.int(1, 5), r.int(2, 7), r.int(1, 5), r.int(2, 7)]; return num(`Calcula $\\frac{${a}}{${b}}\\cdot\\frac{${c}}{${d}}$ .`, (a * c) / (b * d), 'Arriba por arriba, abajo por abajo.', `$${fracTex(a * c, b * d)}$`, fracText(a * c, b * d)) },
      (r) => { const [a, b, c, d] = [r.int(1, 5), r.int(2, 7), r.int(1, 5), r.int(2, 7)]; return num(`Calcula $\\frac{${a}}{${b}}\\div\\frac{${c}}{${d}}$ .`, (a * d) / (b * c), 'Voltea la segunda y multiplica.', `$\\frac{${a}}{${b}}\\cdot\\frac{${d}}{${c}}=${fracTex(a * d, b * c)}$`, fracText(a * d, b * c)) },
      (r) => { const e = r.int(1, 4), n = r.int(1, 4), d = r.pick([3, 5, 7]); return num(`Escribe $${e}\\tfrac{${n % d || 1}}{${d}}$ como fracción impropia.`, e + (n % d || 1) / d, 'Entero por denominador, más el numerador.', `$\\frac{${e * d + (n % d || 1)}}{${d}}$`, `${e * d + (n % d || 1)}/${d}`) },
    ]),
    challenge: (r) => { const a = r.int(2, 5); return num(`Calcula $\\frac{\\frac{${a}}{3}}{\\frac{${a}}{6}}+\\frac{1}{\\frac12}$ .`, 4, 'Dos divisiones de fracciones: voltea y multiplica cada una.', '$\\frac{' + a + '}{3}\\cdot\\frac{6}{' + a + '}+2=2+2=4$') },
  },
  {
    unit: 'operaciones',
    section: 'alg',
    id: 'porcentajes',
    title: 'Decimales y porcentajes',
    idea: 'Un porcentaje es una fracción sobre 100: $15\\%=\\frac{15}{100}=0.15$.',
    why: 'Crecimiento, interés, error relativo y tasas de cambio se expresan en porcentajes; también el examen de "¿cuánto cambió?".',
    visual: [{ kind: 'table', caption: 'Equivalencias que conviene saber de memoria.', head: ['Fracción', 'Decimal', 'Porcentaje'], rows: [['$\\frac12$', '$0.5$', '$50\\%$'], ['$\\frac14$', '$0.25$', '$25\\%$'], ['$\\frac34$', '$0.75$', '$75\\%$'], ['$\\frac15$', '$0.2$', '$20\\%$'], ['$\\frac1{10}$', '$0.1$', '$10\\%$'], ['$\\frac13$', '$0.\\overline{3}$', '$33.\\overline{3}\\%$']] }],
    rules: [
      { tex: 'p\\%\\ \\text{de}\\ N=\\frac{p}{100}\\cdot N', say: '"De" significa multiplicar.' },
      { tex: '10\\%\\ \\text{de}\\ 80=8', say: 'El 10 % es correr la coma un lugar a la izquierda.' },
      { tex: 'N\\cdot(1+0.2)', say: 'Aumentar un 20 % es multiplicar por $1.2$; disminuir un 20 %, por $0.8$.' },
    ],
    example: {
      title: '¿Cuánto es el $15\\%$ de $80$?',
      steps: [
        { tex: '10\\%\\ \\text{de}\\ 80=8', say: 'Se corre la coma: 8.' },
        { tex: '5\\%\\ \\text{de}\\ 80=4', say: 'El 5 % es la mitad del 10 %.' },
        { tex: '15\\%=8+4=12', say: 'Se suman los dos pedazos.' },
      ],
    },
    mistakes: [
      { wrong: '\\text{subir 10\\% y bajar 10\\% deja igual}', right: '100\\cdot1.1\\cdot0.9=99', why: 'El segundo porcentaje se calcula sobre un número distinto.' },
      { wrong: '0.5\\%=0.5', right: '0.5\\%=0.005', why: 'Siempre se divide entre 100.' },
    ],
    memory: '"Por ciento" = "por cada cien". El 10 % es correr la coma; lo demás se arma con pedazos.',
    bridge: 'El crecimiento exponencial $P(t)=P_{0}(1.05)^{t}$ es crecer un 5 % cada periodo.',
    glossary: ['porcentaje', 'decimal'],
    gen: (r) => modes(r, [
      (r) => { const p = r.pick([5, 10, 15, 20, 25, 30, 40, 75]), n = r.pick([40, 60, 80, 120, 200, 360]); return num(`¿Cuánto es el $${p}\\%$ de $${n}$ ?`, (p * n) / 100, 'Arma el porcentaje con 10 % y 5 %, o multiplica por la fracción.', `$\\frac{${p}}{100}\\cdot${n}=${(p * n) / 100}$`) },
      (r) => { const p = r.pick([10, 20, 25, 50]), n = r.pick([40, 80, 120, 200]); return num(`Un precio de $${n}$ sube un $${p}\\%$. ¿Cuál es el nuevo precio?`, n * (1 + p / 100), `Multiplica por $1+\\frac{${p}}{100}$.`, `$${n}\\cdot${1 + p / 100}=${n * (1 + p / 100)}$`) },
      (r) => { const [f, d] = r.pick([[1, 4], [3, 4], [1, 5], [2, 5], [1, 8], [3, 8]]); return num(`Escribe $\\frac{${f}}{${d}}$ como porcentaje (solo el número).`, (100 * f) / d, 'Multiplica por 100.', `$\\frac{${f}}{${d}}=${f / d}=${(100 * f) / d}\\%$`) },
    ]),
    challenge: (r) => { const n = r.pick([100, 200, 500]); return num(`Un precio de $${n}$ sube un $20\\%$ y luego baja un $20\\%$. ¿En cuánto queda?`, n * 1.2 * 0.8, 'Multiplica por $1.2$ y luego por $0.8$.', `$${n}\\cdot1.2\\cdot0.8=${n * 0.96}$`) },
  },
  {
    unit: 'operaciones',
    section: 'alg',
    id: 'potencias-basicas',
    title: 'Potencias, raíces y negativos con números',
    idea: 'Elevar es multiplicar varias veces; la raíz pregunta qué número se elevó. Con negativos, cuenta los signos menos.',
    why: 'Evaluar $F(b)-F(a)$ con potencias y raíces sin calculadora es parte de cada integral definida.',
    visual: [{ kind: 'table', caption: 'Cuadrados y cubos para tener a mano.', head: ['$n$', '$n^{2}$', '$n^{3}$'], rows: [['2', '4', '8'], ['3', '9', '27'], ['4', '16', '64'], ['5', '25', '125'], ['6', '36', '216'], ['10', '100', '1000']] }],
    rules: [
      { tex: '2^{5}=2\\cdot2\\cdot2\\cdot2\\cdot2=32', say: 'El exponente dice cuántas veces se multiplica la base.' },
      { tex: '\\sqrt{49}=7\\ \\text{porque}\\ 7^{2}=49', say: 'La raíz deshace el cuadrado.' },
      { tex: '(-2)^{3}=-8\\qquad(-2)^{4}=16', say: 'Negativo a potencia impar: negativo. A potencia par: positivo.' },
      { tex: '\\sqrt[3]{-8}=-2', say: 'La raíz cúbica de un negativo existe; la cuadrada no (en los reales).' },
    ],
    example: {
      title: 'Calcular $(-3)^{2}-2^{3}+\\sqrt{25}$',
      steps: [
        { tex: '9-2^{3}+\\sqrt{25}', say: '$(-3)(-3)=9$: potencia par, positivo.' },
        { tex: '9-8+5', say: '$2^{3}=8$ y $\\sqrt{25}=5$.' },
        { tex: '6', say: 'De izquierda a derecha.' },
      ],
    },
    mistakes: [
      { wrong: '2^{3}=6', right: '2^{3}=8', why: 'No es $2\\cdot3$: es $2\\cdot2\\cdot2$.' },
      { wrong: '\\sqrt{9+16}=3+4', right: '\\sqrt{9+16}=\\sqrt{25}=5', why: 'La raíz no se reparte en una suma.' },
    ],
    memory: 'Par borra el menos, impar lo conserva.',
    bridge: '$\\int_{-1}^{2}x^{3}dx=\\frac{2^{4}}{4}-\\frac{(-1)^{4}}{4}=\\frac{15}{4}$: potencias de negativos en cada evaluación.',
    glossary: ['potencia', 'raiz'],
    gen: (r) => modes(r, [
      (r) => { const b = r.int(2, 5), e = r.int(2, 4); return num(`Calcula $(-${b})^{${e}}$ .`, (-b) ** e, e % 2 ? 'Exponente impar: queda negativo.' : 'Exponente par: queda positivo.', `$${(-b) ** e}$`) },
      (r) => { const a = r.int(2, 12); return num(`Calcula $\\sqrt{${a * a}}$ .`, a, '¿Qué número al cuadrado da eso?', `$${a}^{2}=${a * a}$`) },
      (r) => { const a = r.int(2, 4); return num(`Calcula $\\sqrt[3]{-${a ** 3}}$ .`, -a, '¿Qué número al cubo da eso? Puede ser negativo.', `$(-${a})^{3}=-${a ** 3}$`) },
      (r) => { const a = r.int(2, 3), b = r.int(2, 5); return num(`Calcula $${a}^{3}-${b}^{2}$ .`, a ** 3 - b * b, 'Calcula cada potencia y luego resta.', `$${a ** 3}-${b * b}=${a ** 3 - b * b}$`) },
    ]),
    challenge: (r) => { const a = r.int(2, 4); return num(`Calcula $\\frac{(-${a})^{4}-(-${a})^{3}}{${a}^{3}}$ .`, (a ** 4 + a ** 3) / a ** 3, 'Cuidado con el menos de la potencia impar.', `$\\frac{${a ** 4}+${a ** 3}}{${a ** 3}}=${(a ** 4 + a ** 3) / a ** 3}$`) },
  },
  // ------------------------------------------------------------ números grandes
  {
    unit: 'numeros',
    section: 'alg',
    id: 'valor-posicional',
    title: 'Valor posicional: ver los números por dentro',
    idea: 'Cada cifra vale según su lugar: en $4325$ el 4 vale $4000$, el 3 vale $300$.',
    why: 'Descomponer números permite calcular de cabeza y entender la notación científica y los decimales.',
    visual: [{ kind: 'placeValue', caption: 'Cada columna vale diez veces la de su derecha.', n: 4325 }],
    rules: [
      { tex: '4325=4000+300+20+5', say: '**Descomposición aditiva**: la suma del valor de cada cifra.' },
      { tex: '4325=4\\cdot10^{3}+3\\cdot10^{2}+2\\cdot10+5', say: '**Descomposición multiplicativa**: cada cifra por su potencia de 10.' },
      { tex: '0.37=\\frac{3}{10}+\\frac{7}{100}', say: 'A la derecha de la coma: décimos, centésimos, milésimos.' },
    ],
    example: {
      title: 'Calcular $47\\cdot6$ de cabeza',
      steps: [
        { tex: '47=40+7', say: 'Se descompone el número difícil.' },
        { tex: '40\\cdot6+7\\cdot6', say: 'Distributiva.' },
        { tex: '240+42=282', say: 'Dos productos fáciles y una suma.' },
      ],
    },
    mistakes: [
      { wrong: '305=3\\cdot10^{2}+5\\cdot10', right: '305=3\\cdot10^{2}+0\\cdot10+5', why: 'El cero ocupa el lugar de las decenas: el 5 son unidades.' },
      { wrong: '0.5>0.45\\ \\text{es falso}', right: '0.50>0.45', why: 'Compara poniendo los mismos decimales: 50 centésimos contra 45.' },
    ],
    memory: 'Cada paso a la izquierda, $\\times10$. Cada paso a la derecha, $\\div10$.',
    bridge: 'Las sumas de Riemann con $\\Delta x=0.1$ obligan a manejar décimos y centésimos sin perderse.',
    glossary: ['valor-posicional'],
    gen: (r) => modes(r, [
      (r) => { const n = r.int(1000, 9999), k = r.int(0, 3), d = Math.floor(n / 10 ** k) % 10; return num(`En $${n}$, ¿cuánto **vale** la cifra $${d}$ que está en la posición de las ${['unidades', 'decenas', 'centenas', 'unidades de mil'][k]}?`, d * 10 ** k, 'Multiplica la cifra por el valor de su posición.', `$${d}\\cdot${10 ** k}=${d * 10 ** k}$`) },
      (r) => { const a = r.int(12, 49), b = r.int(3, 9); return num(`Calcula $${a}\\cdot${b}$ descomponiendo $${a}=${a - (a % 10)}+${a % 10}$.`, a * b, 'Multiplica cada parte y suma.', `$${(a - (a % 10)) * b}+${(a % 10) * b}=${a * b}$`) },
      (r) => { const [a, b, c] = [r.int(1, 9), r.int(0, 9), r.int(1, 9)]; return num(`¿Qué número es $${a}\\cdot10^{3}+${b}\\cdot10^{2}+${c}$ ?`, a * 1000 + b * 100 + c, 'Escribe cada cifra en su columna; las vacías llevan cero.', `$${a * 1000 + b * 100 + c}$`) },
    ]),
    challenge: (r) => { const a = r.int(21, 99); return num(`Calcula $${a}\\cdot 99$ de cabeza.`, a * 99, '$99=100-1$.', `$${a}00-${a}=${a * 99}$`) },
  },
  {
    unit: 'numeros',
    section: 'alg',
    id: 'primos',
    title: 'Primos y descomposición en factores',
    idea: 'Todo número mayor que 1 se escribe, de una sola forma, como producto de primos: $360=2^{3}\\cdot3^{2}\\cdot5$.',
    why: 'La descomposición en primos da el MCD y el MCM, simplifica fracciones y raíces como $\\sqrt{72}=6\\sqrt2$.',
    visual: [{ kind: 'factorTree', caption: 'El árbol de factores de 360: se parte hasta que solo quedan primos (en las hojas).', n: 360 }],
    rules: [
      { tex: '2,3,5,7,11,13,17,19,23,29,\\dots', say: 'Un **primo** solo se divide entre 1 y entre sí mismo. El 1 no es primo.' },
      { tex: '12=2^{2}\\cdot3', say: 'Un **compuesto** se parte en primos.' },
      { tex: '\\text{basta probar primos}\\ p\\leq\\sqrt{n}', say: 'Para saber si $n$ es primo, prueba dividir entre los primos hasta $\\sqrt n$.' },
    ],
    example: {
      title: 'Descomponer $360$',
      steps: [
        { tex: '360=2\\cdot180', say: 'Es par: se divide entre 2.' },
        { tex: '180=2\\cdot90,\\quad 90=2\\cdot45', say: 'Sigue siendo par dos veces más.' },
        { tex: '45=3\\cdot15=3\\cdot3\\cdot5', say: 'Ya no es par: se prueba con 3, y luego con 5.' },
        { tex: '360=2^{3}\\cdot3^{2}\\cdot5', say: 'Se agrupan los primos repetidos con potencias.' },
      ],
    },
    mistakes: [
      { wrong: '1\\ \\text{es primo}', right: '1\\ \\text{no es primo}', why: 'Un primo tiene exactamente dos divisores; el 1 tiene uno solo.' },
      { wrong: '51\\ \\text{es primo}', right: '51=3\\cdot17', why: 'Sus cifras suman $5+1=6$, múltiplo de 3: es divisible entre 3.' },
    ],
    memory: 'Árbol: divide entre el primo más pequeño que puedas, una y otra vez, hasta llegar a las hojas.',
    bridge: 'Simplificar $\\sqrt{72}=\\sqrt{2^{3}\\cdot3^{2}}=6\\sqrt2$ aparece al evaluar longitudes de arco e integrales con raíces.',
    glossary: ['primo', 'compuesto', 'factor'],
    gen: (r) => modes(r, [
      (r) => { const n = r.pick([84, 90, 120, 150, 180, 196, 225, 252, 300, 360, 420, 500]); const f = [...new Set(factorize(n))]; return num(`¿Cuál es el factor primo **más grande** de $${n}$ ?`, Math.max(...f), 'Divide entre 2, 3, 5, 7… hasta que no se pueda.', `$${n}=${primeTex(n)}$`) },
      (r) => { const n = r.pick([24, 36, 48, 72, 96, 108, 144, 200, 288]); const f = factorize(n); return num(`¿Cuántos factores primos (contando repetidos) tiene $${n}$ ?`, f.length, 'Haz el árbol y cuenta las hojas.', `$${n}=${primeTex(n)}$: son $${f.length}$.`) },
      (r) => { const t = r.pick([[51, 'No, es $3\\cdot17$'], [53, 'Sí, es primo'], [91, 'No, es $7\\cdot13$'], [97, 'Sí, es primo'], [57, 'No, es $3\\cdot19$'], [89, 'Sí, es primo']]) as [number, string]; return choice(r, `¿Es primo $${t[0]}$ ?`, t[1], ['Sí, es primo', 'No, es $3\\cdot17$', 'No, es $7\\cdot13$', 'No, es $3\\cdot19$'], 'Prueba dividir entre 2, 3, 5 y 7.', `${t[1]}.`) },
    ]),
    challenge: (r) => { const n = r.pick([1008, 1260, 1800, 2520]); const f = factorize(n); return num(`¿Cuántos factores primos (contando repetidos) tiene $${n}$ ?`, f.length, 'Empieza dividiendo entre 2 todas las veces que se pueda.', `$${n}=${primeTex(n)}$`) },
  },
  {
    unit: 'numeros',
    section: 'alg',
    id: 'mcd-mcm',
    title: 'Máximo común divisor y mínimo común múltiplo',
    idea: 'El **MCD** es el mayor número que divide a los dos; el **MCM** es el menor número que los dos dividen.',
    why: 'El MCD simplifica fracciones; el MCM es el denominador común para sumarlas. En fracciones algebraicas se hace lo mismo con polinomios.',
    visual: [{ kind: 'factorTree', caption: 'MCD: los primos comunes con su menor potencia. MCM: todos los primos con su mayor potencia.', n: 360, m: 84 }],
    rules: [
      { tex: '360=2^{3}\\cdot3^{2}\\cdot5\\qquad84=2^{2}\\cdot3\\cdot7', say: 'Primero se descomponen los dos.' },
      { tex: '\\text{MCD}=2^{2}\\cdot3=12', say: 'Solo los **comunes**, con el exponente **menor**.' },
      { tex: '\\text{MCM}=2^{3}\\cdot3^{2}\\cdot5\\cdot7=2520', say: '**Todos**, con el exponente **mayor**.' },
      { tex: '\\text{MCD}\\cdot\\text{MCM}=a\\cdot b', say: 'Para dos números siempre se cumple: sirve para comprobar.' },
    ],
    example: {
      title: 'Simplificar $\\frac{84}{360}$ con el MCD',
      steps: [
        { tex: '\\text{MCD}(84,360)=12', say: 'El mayor número que divide a los dos.' },
        { tex: '\\frac{84\\div12}{360\\div12}', say: 'Se divide arriba y abajo entre 12.' },
        { tex: '\\frac{7}{30}', say: 'Ya no se puede simplificar más.' },
      ],
    },
    mistakes: [
      { wrong: '\\text{MCM}(4,6)=24', right: '\\text{MCM}(4,6)=12', why: '$4\\cdot6$ es **un** múltiplo común, pero no el mínimo.' },
      { wrong: '\\text{MCD}(8,12)=2', right: '\\text{MCD}(8,12)=4', why: '2 divide a los dos, pero 4 también y es mayor.' },
    ],
    memory: 'MCD: lo que **comparten** (poco). MCM: lo que **cubre** a los dos (todo).',
    bridge: 'Sumar $\\frac{1}{x^{2}-1}+\\frac{1}{x+1}$ pide el MCM de polinomios: $(x-1)(x+1)$.',
    glossary: ['mcd', 'mcm'],
    gen: (r) => modes(r, [
      (r) => { const g = r.int(2, 9), a = g * r.int(2, 7), b = g * r.int(2, 7); return num(`Calcula $\\text{MCD}(${a},${b})$ .`, gcd(a, b), 'Descompón los dos y toma los primos comunes con el menor exponente.', `$\\text{MCD}=${gcd(a, b)}$`) },
      (r) => { const a = r.pick([4, 6, 8, 9, 10, 12, 14, 15]), b = r.pick([6, 8, 10, 12, 15, 18, 20]); return num(`Calcula $\\text{MCM}(${a},${b})$ .`, lcm(a, b), 'Todos los primos con el mayor exponente.', `$\\text{MCM}=${lcm(a, b)}$`) },
      (r) => { const g = r.int(2, 9), a = r.int(2, 9), b = r.int(2, 9), n = g * a, d = g * b; return num(`Simplifica $\\frac{${n}}{${d}}$ al máximo (puedes responder con la fracción).`, n / d, 'Divide arriba y abajo entre el MCD.', `$${fracTex(n, d)}$`, fracText(n, d)) },
    ]),
    challenge: (r) => { const [a, b, c] = r.pick([[4, 6, 10], [6, 8, 9], [10, 12, 15], [8, 12, 18]]); return num(`Tres luces parpadean cada $${a}$, $${b}$ y $${c}$ segundos. Si parpadean juntas ahora, ¿en cuántos segundos vuelven a coincidir?`, lcm(lcm(a, b), c), 'Es el MCM de los tres.', `$\\text{MCM}(${a},${b},${c})=${lcm(lcm(a, b), c)}$`) },
  },
  {
    unit: 'numeros',
    section: 'alg',
    id: 'notacion-cientifica',
    title: 'Notación científica y estimación',
    idea: 'Un número muy grande o muy pequeño se escribe como (algo entre 1 y 10) $\\times10^{n}$.',
    why: 'Permite comparar y estimar de un vistazo; sirve para saber si un resultado tiene sentido antes de confiar en él.',
    visual: [{ kind: 'table', caption: 'El exponente cuenta cuántos lugares se mueve la coma.', head: ['Número', 'Notación científica'], rows: [['$5\\,300\\,000$', '$5.3\\times10^{6}$'], ['$0.00042$', '$4.2\\times10^{-4}$'], ['$123$', '$1.23\\times10^{2}$']] }],
    rules: [
      { tex: '45\\,000=4.5\\times10^{4}', say: 'La coma se movió 4 lugares a la izquierda: exponente $+4$.' },
      { tex: '0.003=3\\times10^{-3}', say: 'La coma se movió 3 lugares a la derecha: exponente $-3$.' },
      { tex: '(2\\times10^{3})(4\\times10^{5})=8\\times10^{8}', say: 'Para multiplicar: números con números, potencias sumando exponentes.' },
    ],
    example: {
      title: 'Estimar $\\frac{48\\,000\\cdot0.0021}{0.6}$',
      steps: [
        { tex: '\\frac{(4.8\\times10^{4})(2.1\\times10^{-3})}{6\\times10^{-1}}', say: 'Todo a notación científica.' },
        { tex: '\\approx\\frac{5\\cdot2}{6}\\times10^{4-3+1}', say: 'Se redondea para estimar y se suman o restan exponentes.' },
        { tex: '\\approx1.7\\times10^{2}=170', say: 'El valor exacto es $168$: la estimación avisa del tamaño.' },
      ],
    },
    mistakes: [
      { wrong: '45\\,000=45\\times10^{3}', right: '4.5\\times10^{4}', why: 'La parte de adelante debe estar entre 1 y 10.' },
      { wrong: '0.002=2\\times10^{3}', right: '2\\times10^{-3}', why: 'Números menores que 1 llevan exponente negativo.' },
    ],
    memory: 'Coma a la izquierda: exponente sube. Coma a la derecha: exponente baja.',
    bridge: 'Las aproximaciones $\\Delta y\\approx f\'(x)\\Delta x$ y los errores de la regla del trapecio se miden en potencias de 10.',
    glossary: ['notacion-cientifica'],
    gen: (r) => modes(r, [
      (r) => { const a = r.int(11, 99), k = r.int(3, 6); const n = a * 10 ** k; return num(`Escribe $${n}$ en notación científica $a\\times10^{n}$. ¿Cuánto vale $n$ ?`, k + 1, 'Cuenta cuántos lugares se mueve la coma hasta dejar una sola cifra adelante.', `$${n}=${a / 10}\\times10^{${k + 1}}$`) },
      (r) => { const a = r.int(2, 9), k = r.int(2, 5); return num(`¿Qué exponente tiene $0.${'0'.repeat(k - 1)}${a}$ en notación científica?`, -k, 'La coma se mueve a la derecha: exponente negativo.', `$${a}\\times10^{-${k}}$`) },
      (r) => { const a = r.int(2, 4), b = r.int(2, 4), m = r.int(2, 6), n = r.int(1, 5); return num(`Calcula $(${a}\\times10^{${m}})(${b}\\times10^{${n}})$ y escribe el exponente de 10 del resultado (en notación científica).`, a * b >= 10 ? m + n + 1 : m + n, 'Multiplica los números y suma los exponentes; ajusta si queda 10 o más.', `$${a * b}\\times10^{${m + n}}${a * b >= 10 ? `=${(a * b) / 10}\\times10^{${m + n + 1}}` : ''}$`) },
    ]),
    challenge: (r) => { const k = r.int(3, 6); return num(`¿Cuántas veces cabe $2\\times10^{-${k}}$ en $8\\times10^{${k}}$ ? Escribe el exponente $n$ de $4\\times10^{n}$.`, 2 * k, 'Divide: $\\frac{8}{2}$ y resta exponentes.', `$4\\times10^{${k}-(-${k})}=4\\times10^{${2 * k}}$`) },
  },
  // ------------------------------------------------------------ atajos
  {
    unit: 'atajos',
    section: 'alg',
    id: 'multiplicar-rapido',
    title: 'Multiplicar rápido: por 5, 9, 11 y 25',
    idea: 'Cada truco es la propiedad distributiva disfrazada: $5=\\frac{10}{2}$, $9=10-1$, $25=\\frac{100}{4}$.',
    why: 'Calcular de cabeza ahorra tiempo en el examen y, sobre todo, te deja comprobar lo que da la calculadora.',
    visual: [{ kind: 'table', caption: 'Los trucos y su porqué.', head: ['Truco', 'Ejemplo', 'Por qué funciona'], rows: [['$\\times5$: $\\times10$ y mitad', '$48\\cdot5=480\\div2=240$', '$5=\\frac{10}{2}$'], ['$\\times9$: $\\times10$ y resta', '$37\\cdot9=370-37=333$', '$9=10-1$'], ['$\\times25$: $\\times100$ y cuarta', '$36\\cdot25=3600\\div4=900$', '$25=\\frac{100}{4}$'], ['$\\times11$: suma vecinos', '$43\\cdot11=473$', '$11=10+1$']] }],
    rules: [
      { tex: 'n\\cdot5=\\frac{n\\cdot10}{2}', say: 'Agrega un cero y saca la mitad.' },
      { tex: 'n\\cdot9=n\\cdot10-n', say: 'Agrega un cero y resta el número.' },
      { tex: 'ab\\cdot11=a\\,(a+b)\\,b', say: 'Para dos cifras: la suma de las cifras va en el medio (si pasa de 9, se lleva 1).' },
    ],
    example: {
      title: 'Calcular $68\\cdot11$',
      steps: [
        { tex: '6\\ \\_\\ 8', say: 'Se separan las cifras.' },
        { tex: '6+8=14', say: 'Se suman: 14. Va el 4 en el medio y se lleva 1.' },
        { tex: '(6+1)\\,4\\,8=748', say: 'Comprobación: $680+68=748$. ✔' },
      ],
    },
    mistakes: [
      { wrong: '48\\cdot5=48\\div2=24', right: '48\\cdot5=480\\div2=240', why: 'Falta multiplicar por 10.' },
      { wrong: '68\\cdot11=6148', right: '748', why: 'Si la suma del medio pasa de 9, se lleva 1 a la primera cifra.' },
    ],
    memory: 'Todo truco es "un número redondo más o menos algo".',
    bridge: 'Evaluar $F(5)$ o $F(9)$ de cabeza en una integral definida es más rápido con estos trucos.',
    gen: (r) => modes(r, [
      (r) => { const n = r.int(12, 98); return num(`Calcula $${n}\\cdot5$ con el truco.`, n * 5, '$\\times10$ y saca la mitad.', `$${n * 10}\\div2=${n * 5}$`) },
      (r) => { const n = r.int(12, 98); return num(`Calcula $${n}\\cdot9$ con el truco.`, n * 9, '$\\times10$ y resta el número.', `$${n * 10}-${n}=${n * 9}$`) },
      (r) => { const n = r.int(12, 98); return num(`Calcula $${n}\\cdot11$ con el truco.`, n * 11, 'La suma de las cifras va en el medio.', `$${n * 11}$`) },
      (r) => { const n = 4 * r.int(3, 24); return num(`Calcula $${n}\\cdot25$ con el truco.`, n * 25, '$\\times100$ y saca la cuarta parte.', `$${n * 100}\\div4=${n * 25}$`) },
    ]),
    challenge: (r) => { const n = r.int(12, 49); return num(`Calcula $${n}\\cdot99$ de cabeza.`, n * 99, '$99=100-1$.', `$${n * 100}-${n}=${n * 99}$`) },
  },
  {
    unit: 'atajos',
    section: 'alg',
    id: 'cuadrados-rapidos',
    title: 'Cuadrados y productos con diferencia de cuadrados',
    idea: 'Para $98\\cdot103$ se escribe $(100-2)(100+3)$; para $35^{2}$: $3\\cdot4$ y se pega $25$.',
    why: 'Son productos notables en acción: la misma idea que luego factoriza polinomios.',
    visual: [{ kind: 'areaModel', caption: '$(a+b)^{2}=a^{2}+2ab+b^{2}$: un cuadrado grande, otro pequeño y dos rectángulos iguales.', p: 3, q: 3 }],
    rules: [
      { tex: '(10a+5)^{2}=a(a+1)\\cdot100+25', say: 'Terminados en 5: multiplica la decena por la siguiente y pega 25.' },
      { tex: '(a-b)(a+b)=a^{2}-b^{2}', say: '$49\\cdot51=(50-1)(50+1)=2500-1=2499$.' },
      { tex: '(a+b)^{2}=a^{2}+2ab+b^{2}', say: '$31^{2}=900+60+1=961$.' },
    ],
    example: {
      title: 'Calcular $98\\cdot103$',
      steps: [
        { tex: '(100-2)(100+3)', say: 'Se escribe cerca de 100.' },
        { tex: '10000+300-200-6', say: 'Distributiva: cuatro productos.' },
        { tex: '10094', say: 'Sumando y restando.' },
      ],
    },
    mistakes: [
      { wrong: '31^{2}=900+1', right: '31^{2}=900+60+1=961', why: 'Falta el doble producto $2\\cdot30\\cdot1$.' },
      { wrong: '45^{2}=1625', right: '45^{2}=2025', why: '$4\\cdot5=20$ (la decena por la siguiente), luego se pega 25.' },
    ],
    memory: 'Terminado en 5: "el de adelante por su vecino, y un 25 de cola".',
    bridge: 'La diferencia de cuadrados racionaliza: $\\frac{1}{\\sqrt x-1}\\cdot\\frac{\\sqrt x+1}{\\sqrt x+1}=\\frac{\\sqrt x+1}{x-1}$, clave en límites.',
    gen: (r) => modes(r, [
      (r) => { const a = r.int(1, 9); const n = 10 * a + 5; return num(`Calcula $${n}^{2}$ con el truco.`, n * n, `$${a}\\cdot${a + 1}$ y pega 25.`, `$${a * (a + 1)}25=${n * n}$`) },
      (r) => { const m = r.pick([20, 30, 40, 50, 60, 70, 100]), d = r.int(1, 4); return num(`Calcula $${m - d}\\cdot${m + d}$ .`, m * m - d * d, `Es $(${m}-${d})(${m}+${d})$.`, `$${m * m}-${d * d}=${m * m - d * d}$`) },
      (r) => { const m = r.pick([20, 30, 40, 50]), d = r.int(1, 3); return num(`Calcula $${m + d}^{2}$ .`, (m + d) ** 2, '$(a+b)^{2}=a^{2}+2ab+b^{2}$.', `$${m * m}+${2 * m * d}+${d * d}=${(m + d) ** 2}$`) },
    ]),
    challenge: (r) => { const a = r.int(2, 5), b = r.int(1, 4); return num(`Calcula $${100 - a}\\cdot${100 + b}$ .`, (100 - a) * (100 + b), `$(100-${a})(100+${b})$`, `$10000+${100 * b}-${100 * a}-${a * b}=${(100 - a) * (100 + b)}$`) },
  },
  {
    unit: 'atajos',
    section: 'alg',
    id: 'divisibilidad',
    title: 'Reglas de divisibilidad',
    idea: 'Sin dividir, se sabe si un número se divide entre 2, 3, 4, 5, 6, 9 o 10 mirando sus cifras.',
    why: 'Factorizar y simplificar fracciones es mucho más rápido cuando ves de inmediato los divisores.',
    visual: [{ kind: 'table', caption: 'Las reglas más útiles.', head: ['Entre', 'Si…', 'Ejemplo'], rows: [['2', 'termina en par', '$346$'], ['3', 'sus cifras suman múltiplo de 3', '$471:\\ 4+7+1=12$'], ['4', 'sus dos últimas cifras son múltiplo de 4', '$1\\,316:\\ 16$'], ['5', 'termina en 0 o 5', '$835$'], ['6', 'es divisible entre 2 y entre 3', '$522$'], ['9', 'sus cifras suman múltiplo de 9', '$729:\\ 18$'], ['10', 'termina en 0', '$490$']] }],
    rules: [
      { tex: '3\\mid n\\iff 3\\mid\\text{suma de cifras}', say: 'El 3 y el 9 se miran sumando las cifras.' },
      { tex: '6\\mid n\\iff 2\\mid n\\ \\text{y}\\ 3\\mid n', say: 'El 6 pide las dos cosas.' },
    ],
    example: {
      title: '¿Entre qué se divide $2\\,340$?',
      steps: [
        { tex: '\\text{termina en }0', say: 'Entre 2, 5 y 10.' },
        { tex: '2+3+4+0=9', say: 'Suma 9: entre 3 y entre 9.' },
        { tex: '\\text{últimas dos: }40', say: '40 es múltiplo de 4: entre 4. Y entre 6 (2 y 3).' },
      ],
    },
    mistakes: [
      { wrong: '\\text{termina en 3}\\Rightarrow\\text{divisible entre 3}', right: '\\text{se mira la suma de cifras}', why: '$13$ termina en 3 y no es divisible entre 3.' },
      { wrong: '\\text{par}\\Rightarrow\\text{divisible entre 4}', right: '\\text{se miran las dos últimas cifras}', why: '$14$ es par y no es múltiplo de 4.' },
    ],
    memory: '2, 5 y 10 miran el final; 3 y 9 miran la suma; 4 mira las dos últimas.',
    bridge: 'Simplificar $\\frac{126}{198}$ al resolver una integral definida: los dos se dividen entre 9 y 2, así que $\\frac{7}{11}$.',
    gen: (r) => modes(r, [
      (r) => { const n = 3 * r.int(34, 333) + r.int(0, 1); return choice(r, `¿Es $${n}$ divisible entre 3?`, n % 3 === 0 ? 'Sí' : 'No', ['Sí', 'No'], 'Suma sus cifras.', `Sus cifras suman $${[...`${n}`].reduce((s, c) => s + +c, 0)}$.`) },
      (r) => { const n = 9 * r.int(12, 111); return num(`¿Cuánto suman las cifras de $${n}$ ? (Por eso es múltiplo de 9.)`, [...`${n}`].reduce((s, c) => s + +c, 0), 'Suma cifra por cifra.', `La suma es múltiplo de 9.`) },
      (r) => { const n = 4 * r.int(26, 249) + r.pick([0, 2]); return choice(r, `¿Es $${n}$ divisible entre 4?`, n % 4 === 0 ? 'Sí' : 'No', ['Sí', 'No'], 'Mira solo las dos últimas cifras.', `Las dos últimas cifras son $${n % 100}$.`) },
    ]),
    challenge: (r) => { const n = r.pick([1260, 2520, 3780, 1980]); return num(`¿Cuántos de estos dividen a $${n}$: 2, 3, 4, 5, 6, 9, 10?`, [2, 3, 4, 5, 6, 9, 10].filter((d) => n % d === 0).length, 'Aplica cada regla.', `Lo dividen: $${[2, 3, 4, 5, 6, 9, 10].filter((d) => n % d === 0).join(',\\ ')}$.`) },
  },
  {
    unit: 'atajos',
    section: 'alg',
    id: 'comprobar',
    title: 'Comprobar sin calculadora: sustituir y estimar',
    idea: 'Toda respuesta se puede comprobar: se sustituye en la pregunta o se estima su tamaño.',
    why: 'En el examen, comprobar tarda 30 segundos y salva puntos. Es la costumbre que más diferencia a quien aprueba.',
    rules: [
      { tex: '2x+3=11\\ \\xrightarrow{x=4}\\ 2(4)+3=11\\ \\checkmark', say: 'Para una ecuación: se reemplaza la solución y se mira si se cumple.' },
      { tex: '(x+2)(x+3)\\ \\xrightarrow{x=1}\\ 12\\qquad x^{2}+5x+6\\ \\xrightarrow{x=1}\\ 12', say: 'Para una simplificación: se evalúan las dos formas en un número fácil.' },
      { tex: '\\frac{d}{dx}F=f', say: 'Para una integral: se deriva el resultado.' },
    ],
    example: {
      title: '¿Está bien $(x-1)^{2}=x^{2}-1$ ?',
      steps: [
        { tex: 'x=3', say: 'Se elige un número fácil (que no sea 0 ni 1, que engañan).' },
        { tex: '(3-1)^{2}=4\\qquad3^{2}-1=8', say: 'Dan distinto.' },
        { tex: '(x-1)^{2}=x^{2}-2x+1', say: 'Entonces estaba mal. La forma correcta da 4 con $x=3$.' },
      ],
    },
    mistakes: [
      { wrong: '\\text{comprobar con}\\ x=0', right: '\\text{usar}\\ x=2\\ \\text{o}\\ x=3', why: 'Con 0 o 1 muchas expresiones distintas coinciden por casualidad.' },
      { wrong: '\\text{la calculadora dijo }10\\text{, listo}', right: '\\text{estima: ¿es razonable?}', why: 'Un paréntesis mal puesto en la calculadora da un número muy distinto.' },
    ],
    memory: '"Si no lo compruebo, no lo entrego".',
    bridge: 'Cada integral indefinida se comprueba derivando: si $\\int2x\\cos x^{2}dx=\\sin x^{2}$, entonces $(\\sin x^{2})\'=2x\\cos x^{2}$. ✔',
    gen: (r) => modes(r, [
      (r) => { const a = r.int(2, 5), x = r.int(1, 6), b = r.int(1, 9), w = x + r.pick([-1, 1]); return choice(r, `Alguien resolvió $${a}x+${b}=${a * x + b}$ y obtuvo $x=${w}$. ¿Está bien?`, 'No', ['Sí', 'No'], 'Sustituye la respuesta.', `$${a}(${w})+${b}=${a * w + b}\\neq${a * x + b}$. La correcta es $x=${x}$.`) },
      (r) => choice(r, '¿Es cierto que $(x+3)^{2}=x^{2}+9$ ? Prueba con $x=2$.', 'No', ['Sí', 'No'], 'Evalúa los dos lados con $x=2$.', '$(2+3)^{2}=25$ y $4+9=13$: son distintos.'),
      (r) => { const a = r.int(21, 49), b = r.int(21, 49); return choice(r, `¿Cuál es la mejor estimación de $${a}\\cdot${b}$ ?`, `$${Math.round(a / 10) * Math.round(b / 10) * 100}$`, [`$${Math.round(a / 10) * Math.round(b / 10) * 10}$`, `$${Math.round(a / 10) * Math.round(b / 10) * 1000}$`, `$${a + b}$`], 'Redondea cada número a la decena.', `$${Math.round(a / 10) * 10}\\cdot${Math.round(b / 10) * 10}=${Math.round(a / 10) * Math.round(b / 10) * 100}$`) },
    ]),
    challenge: (r) => choice(r, 'Alguien dice que $\\frac{x^{2}-4}{x-2}=x-2$. Prueba con $x=3$. ¿Qué es lo correcto?', '$x+2$', ['$x-2$', '$x^{2}-2$', '$2$'], 'Evalúa $\\frac{9-4}{3-2}$.', '$\\frac{5}{1}=5=3+2$: lo correcto es $x+2$.'),
  },
]
