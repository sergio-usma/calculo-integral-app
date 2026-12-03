/* Lo que completa las lecciones ya escritas: ilustraciones que faltaban, un segundo ejemplo resuelto en los temas
   que más cuestan y las palabras del glosario de los atajos. Se suma a cada lección en engine/algebra.ts. */
import type { Lesson, Step, Visual } from './types'

type Extra = { visual?: Visual[]; more?: { title: string; steps: Step[] }[]; glossary?: string[] }
const s = (tex: string, say: string): Step => ({ tex, say })

export const EXTRAS: Record<string, Extra> = {
  // ------------------------------------------------------------ ilustraciones que faltaban
  comprobar: {
    visual: [
      {
        kind: 'table',
        head: ['Ecuación', 'Prueba con $x=3$', '¿Cumple?'],
        rows: [
          ['$2x+1=7$', '$2(3)+1=7$', '$\\checkmark$'],
          ['$x^{2}-9=0$', '$3^{2}-9=0$', '$\\checkmark$'],
          ['$\\frac{x+1}{2}=3$', '$\\frac{4}{2}=2\\neq3$', '$\\times$'],
        ],
        caption: 'Sustituir la respuesta en la ecuación **original** es la forma más segura de saber si está bien.',
      },
    ],
    glossary: ['ecuacion', 'incognita'],
  },
  literales: {
    visual: [
      {
        kind: 'table',
        head: ['Paso', 'Fórmula del área del triángulo'],
        rows: [
          ['Original', '$A=\\frac{bh}{2}$'],
          ['Multiplicar por $2$', '$2A=bh$'],
          ['Dividir entre $b$', '$h=\\frac{2A}{b}$'],
        ],
        caption: 'Se despeja igual que con números: lo que estorba pasa al otro lado con la operación contraria.',
      },
    ],
  },
  cubos: {
    visual: [
      {
        kind: 'graph',
        curves: [
          { expr: 'x^3-8', label: 'y = x³ - 8' },
          { expr: 'x^2+2*x+4', label: 'y = x² + 2x + 4' },
        ],
        view: [-4, 4, -12, 14],
        points: [{ x: 2, y: 0, label: '(2, 0)' }],
        caption: '$x^{3}-8=(x-2)(x^{2}+2x+4)$: solo corta el eje en $x=2$, porque el segundo factor nunca vale $0$ (siempre está arriba del eje).',
      },
    ],
    more: [
      {
        title: 'Factorizar $27x^{3}+8$',
        steps: [
          s('(3x)^{3}+2^{3}', 'Se reconocen los dos cubos: $27x^{3}=(3x)^{3}$ y $8=2^{3}$.'),
          s('(3x+2)\\left((3x)^{2}-(3x)(2)+2^{2}\\right)', 'Fórmula: $a^{3}+b^{3}=(a+b)(a^{2}-ab+b^{2})$.'),
          s('=(3x+2)(9x^{2}-6x+4)', 'Se simplifica el segundo factor.'),
        ],
      },
    ],
  },
  'sumar-racionales': {
    visual: [{ kind: 'fractionBars', a: [1, 2], b: [1, 3], op: '+', caption: 'Con polinomios se hace lo mismo que con $\\frac12+\\frac13$: llevar todo al mismo denominador antes de sumar.' }],
    more: [
      {
        title: 'Calcular $\\frac{x}{x+2}+\\frac{3}{x-1}$',
        steps: [
          s('\\frac{x(x-1)+3(x+2)}{(x+2)(x-1)}', 'Común denominador: el producto, porque no comparten factores.'),
          s('\\frac{x^{2}-x+3x+6}{(x+2)(x-1)}', 'Distributiva arriba.'),
          s('=\\frac{x^{2}+2x+6}{(x+2)(x-1)}', 'Se juntan los términos semejantes.'),
        ],
      },
    ],
  },
  'fracciones-complejas': {
    visual: [
      {
        kind: 'table',
        head: ['Fracción de fracciones', 'Multiplica por el inverso', 'Resultado'],
        rows: [
          ['$\\dfrac{\\frac34}{\\frac12}$', '$\\frac34\\cdot\\frac21$', '$\\frac32$'],
          ['$\\dfrac{1+\\frac1x}{x}$', '$\\frac{x+1}{x}\\cdot\\frac1x$', '$\\frac{x+1}{x^{2}}$'],
        ],
        caption: 'Primero se deja una sola fracción arriba y una abajo; luego, dividir es multiplicar por el inverso.',
      },
    ],
  },
  racionalizar: {
    visual: [
      {
        kind: 'table',
        head: ['Denominador', 'Multiplica por', 'Queda abajo'],
        rows: [
          ['$\\sqrt5$', '$\\frac{\\sqrt5}{\\sqrt5}$', '$5$'],
          ['$\\sqrt3+1$', '$\\frac{\\sqrt3-1}{\\sqrt3-1}$', '$3-1=2$'],
          ['$2-\\sqrt2$', '$\\frac{2+\\sqrt2}{2+\\sqrt2}$', '$4-2=2$'],
        ],
        caption: 'El conjugado cambia el signo del medio: $(a+b)(a-b)=a^{2}-b^{2}$ y la raíz desaparece.',
      },
    ],
    more: [
      {
        title: 'Racionalizar $\\frac{4}{\\sqrt5-1}$',
        steps: [
          s('\\frac{4}{\\sqrt5-1}\\cdot\\frac{\\sqrt5+1}{\\sqrt5+1}', 'Se multiplica arriba y abajo por el conjugado.'),
          s('=\\frac{4(\\sqrt5+1)}{5-1}', 'Abajo: diferencia de cuadrados.'),
          s('=\\sqrt5+1', 'Se cancela el $4$.'),
        ],
      },
    ],
  },
  composicion: {
    visual: [{ kind: 'machine', caption: 'Una función es una máquina: lo que sale de la primera entra a la segunda. Cambia el orden y mira que el resultado cambia.' }],
    more: [
      {
        title: 'Si $f(x)=\\sqrt{x}$ y $g(x)=x+4$, hallar $(f\\circ g)(5)$',
        steps: [s('g(5)=9', 'Primero la de adentro.'), s('f(9)=\\sqrt9=3', 'Luego la de afuera.')],
      },
    ],
  },
  'ecuaciones-exp': {
    visual: [
      {
        kind: 'graph',
        curves: [
          { expr: '2^x', label: 'y = 2^x' },
          { expr: '8', label: 'y = 8' },
        ],
        view: [-2, 5, -1, 12],
        points: [{ x: 3, y: 8, label: 'x = 3' }],
        caption: 'Resolver $2^{x}=8$ es buscar dónde la curva alcanza la altura $8$: en $x=3$.',
      },
    ],
    more: [
      {
        title: 'Resolver $5^{x}=12$',
        steps: [
          s('\\ln5^{x}=\\ln12', 'Se aplica $\\ln$ a los dos lados.'),
          s('x\\ln5=\\ln12', 'El exponente baja.'),
          s('x=\\frac{\\ln12}{\\ln5}\\approx1.544', 'Se despeja dividiendo.'),
        ],
      },
    ],
  },
  'ley-senos-cosenos': {
    visual: [{ kind: 'oblique', caption: 'Mueve los dos lados y el ángulo entre ellos: el tercer lado sale de la ley de cosenos, y las tres razones de la ley de senos siempre coinciden.' }],
    more: [
      {
        title: 'Hallar el lado $c$ si $a=5$, $b=7$ y $C=60^{\\circ}$',
        steps: [
          s('c^{2}=25+49-2(5)(7)\\cos60^{\\circ}', 'Ley de cosenos.'),
          s('=74-35=39', 'Porque $\\cos60^{\\circ}=\\frac12$.'),
          s('c=\\sqrt{39}\\approx6.24', 'Se saca raíz.'),
        ],
      },
    ],
  },
  'suma-angulos': {
    visual: [
      {
        kind: 'graph',
        curves: [
          { expr: 'sin(x+pi/3)', label: 'sen(x + π/3)' },
          { expr: 'sin(x)+sin(pi/3)', label: 'sen x + sen(π/3)' },
        ],
        view: [-4, 4, -2.5, 2.5],
        caption: 'Son curvas distintas: $\\sin(A+B)\\neq\\sin A+\\sin B$. Por eso existe la fórmula de suma de ángulos.',
      },
    ],
  },
  'angulo-doble': {
    visual: [
      {
        kind: 'graph',
        curves: [
          { expr: 'sin(2*x)', label: 'sen 2x' },
          { expr: '2*sin(x)', label: '2 sen x' },
        ],
        view: [-4, 4, -2.5, 2.5],
        caption: 'Duplicar el ángulo no duplica el seno: $\\sin2x=2\\sin x\\cos x$, que nunca pasa de $1$.',
      },
    ],
  },

  // ------------------------------------------------------------ glosario de los atajos y del cierre
  'multiplicar-rapido': { glossary: ['distributiva', 'productos-notables'] },
  'cuadrados-rapidos': { glossary: ['potencia', 'productos-notables'] },
  divisibilidad: { glossary: ['divisibilidad', 'primo', 'residuo'] },
  'errores-fatales': { glossary: ['signo', 'distributiva', 'fraccion'] },

  // ------------------------------------------------------------ un segundo ejemplo en los temas que más cuestan
  fracciones: {
    more: [
      {
        title: 'Restar $\\frac{5}{6}-\\frac{3}{8}$',
        steps: [
          s('\\text{MCM}(6,8)=24', 'El denominador común más pequeño.'),
          s('\\frac{20}{24}-\\frac{9}{24}', '$6\\cdot4=24$ y $8\\cdot3=24$: arriba se multiplica por lo mismo.'),
          s('=\\frac{11}{24}', 'Se restan los numeradores; $11$ y $24$ no comparten factores.'),
        ],
      },
    ],
  },
  'mcd-mcm': {
    more: [
      {
        title: 'MCD y MCM de $18$ y $24$',
        steps: [
          s('18=2\\cdot3^{2},\\quad24=2^{3}\\cdot3', 'Se descomponen en primos.'),
          s('\\text{MCD}=2\\cdot3=6', 'Los comunes, con el exponente menor.'),
          s('\\text{MCM}=2^{3}\\cdot3^{2}=72', 'Todos, con el exponente mayor.'),
        ],
      },
    ],
  },
  desigualdades: {
    more: [
      {
        title: 'Resolver $-2x+5>11$',
        steps: [s('-2x>6', 'Se resta $5$ a los dos lados.'), s('x<-3', 'Al dividir entre $-2$ el signo **se voltea**.'), s('x\\in(-\\infty,-3)', 'En intervalo, con paréntesis porque $-3$ no entra.')],
      },
    ],
  },
  despejar: {
    more: [
      {
        title: 'Resolver $3(x-2)=2x+5$',
        steps: [s('3x-6=2x+5', 'Distributiva.'), s('3x-2x=5+6', 'Las $x$ a un lado, los números al otro.'), s('x=11', 'Comprobación: $3(9)=27$ y $2(11)+5=27$.')],
      },
    ],
  },
  'ecuaciones-fracciones': {
    more: [
      {
        title: 'Resolver $\\frac{x}{3}+\\frac{x}{4}=7$',
        steps: [s('12\\cdot\\frac{x}{3}+12\\cdot\\frac{x}{4}=12\\cdot7', 'Se multiplica todo por el MCM, $12$.'), s('4x+3x=84', 'Las fracciones desaparecen.'), s('7x=84\\Rightarrow x=12', 'Se despeja.')],
      },
    ],
  },
  sistemas: {
    more: [
      {
        title: 'Resolver el sistema $x+y=10$ y $x-y=4$',
        steps: [s('2x=14', 'Se suman las ecuaciones: la $y$ se cancela.'), s('x=7', 'Se despeja.'), s('y=10-7=3', 'Se sustituye en la primera.')],
      },
    ],
  },
  'ecuacion-cuadratica': {
    more: [
      {
        title: 'Resolver $2x^{2}-3x-2=0$ con la fórmula',
        steps: [
          s('\\Delta=(-3)^{2}-4(2)(-2)=25', 'Discriminante positivo: dos soluciones.'),
          s('x=\\frac{3\\pm5}{4}', '$-b=3$ y $\\sqrt{25}=5$.'),
          s('x=2\\quad\\text{o}\\quad x=-\\frac12', '$\\frac{8}{4}=2$ y $\\frac{-2}{4}=-\\frac12$.'),
        ],
      },
    ],
  },
  factorizar: {
    more: [
      {
        title: 'Factorizar $x^{2}-x-12$',
        steps: [
          s('p\\cdot q=-12,\\quad p+q=-1', 'Se buscan dos números.'),
          s('p=-4,\\quad q=3', 'Porque $-4\\cdot3=-12$ y $-4+3=-1$.'),
          s('(x-4)(x+3)', 'Comprobación: $x^{2}+3x-4x-12$.'),
        ],
      },
    ],
  },
  'trinomio-general': {
    more: [
      {
        title: 'Factorizar $2x^{2}+7x+3$',
        steps: [
          s('a\\cdot c=6:\\ \\text{dos números que multipliquen }6\\text{ y sumen }7', 'Método $ac$.'),
          s('6\\cdot1=6,\\quad6+1=7', 'Son $6$ y $1$.'),
          s('2x^{2}+6x+x+3', 'Se parte el término del medio.'),
          s('2x(x+3)+1(x+3)=(2x+1)(x+3)', 'Factor común por parejas.'),
        ],
      },
    ],
  },
  'simplificar-racionales': {
    more: [
      {
        title: 'Simplificar $\\frac{x^{2}-9}{x^{2}+5x+6}$',
        steps: [s('\\frac{(x-3)(x+3)}{(x+2)(x+3)}', 'Se factoriza arriba y abajo.'), s('=\\frac{x-3}{x+2},\\quad x\\neq-3', 'Se cancela el factor común y se anota la restricción.')],
      },
    ],
  },
  potencias: {
    more: [
      {
        title: 'Simplificar $\\frac{(2x^{3})^{2}}{4x^{2}}$',
        steps: [s('\\frac{4x^{6}}{4x^{2}}', 'Potencia de potencia: los exponentes se multiplican.'), s('=x^{4}', 'Cociente de la misma base: se restan.')],
      },
    ],
  },
  'exponentes-fraccionarios': {
    more: [
      {
        title: 'Calcular $27^{2/3}$',
        steps: [s('27^{2/3}=\\left(\\sqrt[3]{27}\\right)^{2}', 'Abajo la raíz, arriba la potencia.'), s('=3^{2}=9', 'Conviene sacar primero la raíz: los números quedan pequeños.')],
      },
    ],
  },
  'simplificar-raices': {
    more: [
      {
        title: 'Simplificar $\\sqrt{50}+\\sqrt{18}$',
        steps: [s('\\sqrt{25\\cdot2}+\\sqrt{9\\cdot2}', 'Se busca el cuadrado perfecto dentro de cada raíz.'), s('=5\\sqrt2+3\\sqrt2=8\\sqrt2', 'Raíces semejantes se suman como términos semejantes.')],
      },
    ],
  },
  rectas: {
    more: [
      {
        title: 'Recta que pasa por $(1,2)$ y $(3,8)$',
        steps: [s('m=\\frac{8-2}{3-1}=3', 'Pendiente.'), s('y-2=3(x-1)', 'Forma punto-pendiente.'), s('y=3x-1', 'Comprobación: $3(3)-1=8$.')],
      },
    ],
  },
  cortes: {
    more: [
      {
        title: 'Cortes de $y=x^{2}-4x+3$',
        steps: [
          s('x=0\\Rightarrow y=3', 'Corte con el eje $y$: $(0,3)$.'),
          s('x^{2}-4x+3=0\\Rightarrow(x-1)(x-3)=0', 'Corte con el eje $x$: se iguala $y$ a $0$.'),
          s('x=1,\\quad x=3', 'Puntos $(1,0)$ y $(3,0)$.'),
        ],
      },
    ],
  },
  inversa: {
    more: [
      {
        title: 'Inversa de $f(x)=\\frac{x-1}{3}$',
        steps: [s('y=\\frac{x-1}{3}', 'Se escribe con $y$.'), s('x=\\frac{y-1}{3}', 'Se intercambian $x$ y $y$.'), s('3x=y-1\\Rightarrow y=3x+1', 'Se despeja: $f^{-1}(x)=3x+1$.')],
      },
    ],
  },
  transformaciones: {
    more: [
      {
        title: 'Describir $y=-(x+1)^{2}+3$ a partir de $y=x^{2}$',
        steps: [s('(x+1)^{2}', '$1$ a la **izquierda** (lo de adentro engaña: el signo va al revés).'), s('-(x+1)^{2}', 'Reflejada: abre hacia abajo.'), s('-(x+1)^{2}+3', '$3$ hacia arriba. El vértice queda en $(-1,3)$.')],
      },
    ],
  },
  asintotas: {
    more: [
      {
        title: 'Asíntotas de $f(x)=\\frac{2x+1}{x-3}$',
        steps: [s('x=3', 'Vertical: donde el denominador es $0$ y el numerador no.'), s('y=\\frac{2}{1}=2', 'Horizontal: mismo grado arriba y abajo, se dividen los coeficientes principales.')],
      },
    ],
  },
  'propiedades-log': {
    more: [
      {
        title: 'Separar $\\log_{2}\\frac{8x^{3}}{y}$',
        steps: [s('\\log_{2}8+\\log_{2}x^{3}-\\log_{2}y', 'El producto suma, el cociente resta.'), s('=3+3\\log_{2}x-\\log_{2}y', '$\\log_{2}8=3$ y el exponente baja.')],
      },
    ],
  },
  trig: {
    more: [
      {
        title: 'Si $\\sin\\theta=\\frac{5}{13}$ con $\\theta$ agudo, hallar $\\cos\\theta$',
        steps: [s('\\text{opuesto}=5,\\quad\\text{hipotenusa}=13', 'Se dibuja el triángulo.'), s('\\text{adyacente}=\\sqrt{13^{2}-5^{2}}=12', 'Pitágoras.'), s('\\cos\\theta=\\frac{12}{13}', 'Adyacente sobre hipotenusa.')],
      },
    ],
  },
  pitagoricas: {
    more: [
      {
        title: 'Simplificar $\\frac{1-\\cos^{2}x}{\\sin x}$',
        steps: [s('1-\\cos^{2}x=\\sin^{2}x', 'Identidad pitagórica.'), s('\\frac{\\sin^{2}x}{\\sin x}=\\sin x', 'Se cancela un seno.')],
      },
    ],
  },
  'ecuaciones-trig': {
    more: [
      {
        title: 'Resolver $2\\cos x+1=0$ en $[0,2\\pi)$',
        steps: [s('\\cos x=-\\frac12', 'Se despeja el coseno.'), s('\\text{referencia: }\\frac{\\pi}{3}', 'Porque $\\cos\\frac{\\pi}{3}=\\frac12$.'), s('x=\\frac{2\\pi}{3},\\quad x=\\frac{4\\pi}{3}', 'Coseno negativo: cuadrantes II y III.')],
      },
    ],
  },
}

/** Suma lo de arriba a una lección: la ilustración solo si no tenía, los ejemplos al final, el glosario si faltaba. */
export function withExtras(l: Lesson): Lesson {
  const e = EXTRAS[l.id]
  if (!e) return l
  return {
    ...l,
    visual: l.visual?.length ? l.visual : e.visual,
    more: [...(l.more ?? []), ...(e.more ?? [])],
    glossary: l.glossary?.length ? l.glossary : e.glossary,
  }
}
