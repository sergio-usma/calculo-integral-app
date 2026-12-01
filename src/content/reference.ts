/* Lo que se consulta de Fundamentos y de Cálculo I, y lo que completa las tablas. */
import type { Entry, Section } from './cheatsheet'

type Extra = Pick<Entry, 'chk' | 'plot' | 'see'>

const e = (id: string, name: string, tex: string, why: string, example: string[], mnemonic: string, extra: Extra = {}): Entry => ({ id, name, tex, why, example, mnemonic, ...extra })

const der = (f: string, d: string): Extra => ({ chk: { kind: 'der', f, d } })
const int = (f: string, F: string): Extra => ({ chk: { kind: 'int', f, F } })
const see = (to: string, label: string) => ({ see: { to, label } })

export const CONCEPTS: Section = {
  id: 'conceptos',
  module: 'fundamentos',
  title: 'Conceptos clave',
  intro: 'Las palabras que aparecen en todos los enunciados, en una frase cada una.',
  entries: [
    e('c-funcion', 'Función', 'f:A\\to B,\\quad x\\mapsto f(x)', 'Una regla que a cada entrada le da **una sola** salida.', ['f(x)=x^{2}:\\ f(-2)=4,\\ f(2)=4'], 'Dos entradas pueden dar lo mismo; una entrada no puede dar dos cosas.', see('/fundamentos/leccion/funciones', 'Lección de funciones')),
    e('c-dominio', 'Dominio y rango', '\\text{Dom}f=\\{x\\},\\quad\\text{Ran}f=\\{f(x)\\}', 'Dominio: lo que **puede entrar**. Rango: lo que **puede salir**.', ['f(x)=\\sqrt{x}:\\ \\text{Dom}=[0,\\infty),\\ \\text{Ran}=[0,\\infty)'], 'Dominio se lee en el eje $X$; rango, en el eje $Y$.'),
    e('c-pendiente', 'Pendiente', 'm=\\frac{\\Delta y}{\\Delta x}=\\tan\\theta', 'Cuánto cambia $y$ por cada unidad que avanza $x$.', ['m=\\frac{7-3}{4-2}=2'], 'Positiva sube, negativa baja, cero es horizontal.', see('/fundamentos/leccion/rectas', 'Lección de la recta')),
    e('c-limite', 'Límite', '\\lim_{x\\to a}f(x)=L', 'El valor al que **se acerca** la función cuando $x$ se acerca a $a$, exista o no en $a$.', ['\\lim_{x\\to 2}\\frac{x^{2}-4}{x-2}=4'], 'El límite pregunta hacia dónde vas, no dónde estás.', see('/calculo-1/resueltos/101', 'Ejercicio resuelto de límites')),
    e('c-derivada', 'Derivada', "f'(x)=\\lim_{h\\to 0}\\frac{f(x+h)-f(x)}{h}", 'La razón de cambio instantánea; en la gráfica, la pendiente de la recta tangente.', ["f(x)=x^{2}\\Rightarrow f'(x)=2x"], 'Secante que se vuelve tangente.', see('/calculo-1/resueltos/105?tab=graph', 'Ver la secante moverse')),
    e('c-antiderivada', 'Antiderivada', "F'(x)=f(x)\\Rightarrow\\int f(x)\\,dx=F(x)+C", 'Integrar es preguntar qué función se derivó. La constante $C$ recuerda que hay infinitas.', ['\\int 2x\\,dx=x^{2}+C'], 'Derivar es de ida; integrar es de vuelta.'),
    e('c-definida', 'Integral definida', '\\int_{a}^{b}f(x)\\,dx', 'La **acumulación** entre $a$ y $b$: área con signo bajo la curva.', ['\\int_{0}^{2}x\\,dx=2'], 'Suma de infinitos rectángulos de ancho casi cero.'),
  ],
}

export const GEOMETRY: Section = {
  id: 'geo',
  module: 'fundamentos',
  title: 'Geometría que se usa en los problemas',
  intro: 'Optimización y razones relacionadas empiezan casi siempre con una de estas fórmulas.',
  entries: [
    e('g-rect', 'Rectángulo', 'A=xy,\\quad P=2x+2y', 'Área y borde. Con el borde fijo se despeja un lado.', ['P=40\\Rightarrow y=20-x'], 'Perímetro: la cerca. Área: el piso.'),
    e('g-circ', 'Círculo', 'A=\\pi r^{2},\\quad C=2\\pi r', 'La derivada del área respecto al radio es la circunferencia.', ['r=3:\\ A=9\\pi'], 'Área lleva cuadrado; el borde no.'),
    e('g-tri', 'Triángulo y Pitágoras', 'A=\\frac{bh}{2},\\quad a^{2}+b^{2}=c^{2}', 'Pitágoras relaciona lados de un triángulo rectángulo.', ['3^{2}+4^{2}=5^{2}'], 'La hipotenusa es el lado frente al ángulo recto.'),
    e('g-esfera', 'Esfera', 'V=\\frac{4}{3}\\pi r^{3},\\quad S=4\\pi r^{2}', 'La derivada del volumen es el área de la superficie.', ['r=3:\\ V=36\\pi'], 'Volumen al cubo, superficie al cuadrado.'),
    e('g-cil', 'Cilindro y cono', 'V_{cil}=\\pi r^{2}h,\\quad V_{cono}=\\frac{1}{3}\\pi r^{2}h', 'El cono es la tercera parte del cilindro con la misma base y altura.', ['r=2,\\,h=3:\\ V_{cono}=4\\pi'], 'Tres conos llenan un cilindro.'),
  ],
}

const graph = (expr: string, view: [number, number, number, number]): Extra => ({ plot: { expr, view } })

export const CATALOG: Section = {
  id: 'cat',
  module: 'fundamentos',
  title: 'Catálogo de funciones',
  intro: 'La forma de cada familia. Abre una para ver su gráfica.',
  entries: [
    e('f-lineal', 'Lineal', 'y=mx+b', 'Una recta: $m$ es la inclinación y $b$ el corte con el eje $Y$. Dominio y rango: todos los reales.', ['y=2x+1'], 'Una sola potencia de $x$: línea recta.', graph('2*x+1', [-5, 5, -6, 8])),
    e('f-cuad', 'Cuadrática', 'y=ax^{2}+bx+c', 'Parábola con vértice en $x=-\\frac{b}{2a}$.', ['y=x^{2}-4'], 'Positiva sonríe, negativa está triste.', graph('x^2-4', [-5, 5, -6, 8])),
    e('f-cub', 'Cúbica', 'y=x^{3}', 'Pasa por el origen y es impar: lo de la izquierda es el reflejo doble de la derecha.', ['(-2)^{3}=-8'], 'Sube, se aplana y vuelve a subir.', graph('x^3', [-3, 3, -10, 10])),
    e('f-raiz', 'Raíz cuadrada', 'y=\\sqrt{x}', 'Dominio $[0,\\infty)$; crece cada vez más despacio.', ['\\sqrt{9}=3'], 'Media parábola acostada.', graph('sqrt(x)', [-1, 9, -1, 4])),
    e('f-abs', 'Valor absoluto', 'y=|x|', 'La distancia al cero. En $x=0$ tiene una punta: ahí no es derivable.', ['|-3|=3'], 'Forma de V.', graph('abs(x)', [-5, 5, -1, 6])),
    e('f-rac', 'Racional', 'y=\\frac{1}{x}', 'No existe en $x=0$; tiene dos asíntotas, los ejes.', ['\\frac{1}{0{,}1}=10'], 'Nunca toca los ejes.', graph('1/x', [-5, 5, -6, 6])),
    e('f-exp', 'Exponencial', 'y=e^{x}', 'Siempre positiva; pasa por $(0,1)$ y crece cada vez más rápido.', ['e^{0}=1'], 'Despega del eje $X$.', graph('exp(x)', [-4, 3, -1, 12])),
    e('f-ln', 'Logaritmo natural', 'y=\\ln x', 'Inversa de la exponencial; solo para $x>0$ y pasa por $(1,0)$.', ['\\ln e=1'], 'La exponencial vista en el espejo.', graph('log(x)', [-1, 8, -4, 3])),
    e('f-sin', 'Seno', 'y=\\sin x', 'Oscila entre $-1$ y $1$ y se repite cada $2\\pi$.', ['\\sin\\frac{\\pi}{2}=1'], 'Empieza en cero y sube.', graph('sin(x)', [-7, 7, -2, 2])),
    e('f-cos', 'Coseno', 'y=\\cos x', 'Como el seno, pero empieza arriba.', ['\\cos 0=1'], 'Co-seno: comienza en la cima.', graph('cos(x)', [-7, 7, -2, 2])),
    e('f-circ', 'Circunferencia (no es función)', 'x^{2}+y^{2}=r^{2}', 'A casi cada $x$ le tocan dos valores de $y$: es una relación. Cada mitad sí es función.', ['y=\\pm\\sqrt{r^{2}-x^{2}}'], 'Si una vertical la corta dos veces, no es función.'),
  ],
}

export const LIMITS: Section = {
  id: 'lim',
  module: 'calculo-1',
  title: 'Límites y continuidad',
  intro: 'Primero se sustituye. Solo si sale una forma indeterminada hay que transformar.',
  entries: [
    e('l-props', 'Propiedades', '\\lim(f+g)=\\lim f+\\lim g,\\quad\\lim(fg)=\\lim f\\cdot\\lim g', 'Si cada límite existe, se pueden calcular por separado. En el cociente, el de abajo no puede ser $0$.', ['\\lim_{x\\to 2}(x^{2}+3x)=4+6=10'], 'El límite se reparte en sumas y productos.', see('/calculo-1/resueltos/101', 'Ejercicio resuelto')),
    e('l-formas', 'Formas indeterminadas', '\\frac{0}{0},\\ \\frac{\\infty}{\\infty},\\ \\infty-\\infty,\\ 0\\cdot\\infty', 'No son resultados: dicen que falta factorizar, racionalizar, dividir o derivar.', ['\\frac{x^{2}-1}{x-1}\\to x+1\\to 2'], 'Indeterminado no es imposible: es «sigue trabajando».'),
    e('l-lados', 'Límites laterales', '\\lim_{x\\to a}f=L\\iff\\lim_{x\\to a^{-}}f=\\lim_{x\\to a^{+}}f=L', 'El límite existe solo si por los dos lados se llega al mismo valor.', ['\\frac{|x|}{x}:\\ -1\\text{ por la izquierda},\\ 1\\text{ por la derecha}'], 'Dos caminos, un mismo destino.'),
    e('l-inf', 'Cocientes al infinito', '\\lim_{x\\to\\infty}\\frac{a_{n}x^{n}+\\dots}{b_{m}x^{m}+\\dots}', 'Si $n<m$ da $0$; si $n=m$ da $\\frac{a_{n}}{b_{m}}$; si $n>m$ crece sin límite.', ['\\frac{3x^{2}}{5x^{2}}\\to\\frac{3}{5}'], 'Manda el de mayor grado.', see('/calculo-1/resueltos/103', 'Ejercicio resuelto')),
    e('l-notables', 'Límites notables', '\\lim_{x\\to 0}\\frac{\\sin x}{x}=1,\\ \\lim_{x\\to 0}\\frac{e^{x}-1}{x}=1', 'Aparecen al derivar el seno y la exponencial. En radianes.', ['\\lim_{x\\to 0}\\frac{\\sin 3x}{x}=3'], 'Cerca de cero, el seno se parece a su ángulo.'),
    e('l-cont', 'Continuidad en un punto', '\\lim_{x\\to a}f(x)=f(a)', 'Tres condiciones: $f(a)$ existe, el límite existe y son iguales.', ['f(x)=x^{2}\\ \\text{es continua en todo}\\ \\mathbb{R}'], 'Se dibuja sin levantar el lápiz.', see('/calculo-1/resueltos/104', 'Ejercicio resuelto')),
    e('l-hopital', 'Regla de L’Hôpital', "\\lim\\frac{f}{g}=\\lim\\frac{f'}{g'}", 'Solo con $\\frac{0}{0}$ o $\\frac{\\infty}{\\infty}$. Se derivan arriba y abajo por separado.', ['\\lim_{x\\to 0}\\frac{\\sin x}{x}=\\lim_{x\\to 0}\\frac{\\cos x}{1}=1'], 'Primero comprueba la forma; después deriva.', see('/calculo-1/resueltos/116', 'Ejercicio resuelto')),
  ],
}

/** Completa la tabla de derivadas. */
export const MORE_DERIVATIVES: Entry[] = [
  e('d-cte', 'Constante y múltiplo', "(c)'=0,\\quad(cf)'=cf'", 'Un número solo no cambia; un número que multiplica se conserva.', ['\\frac{d}{dx}7=0', '\\frac{d}{dx}5x^{2}=10x'], 'La constante sola muere; la que multiplica acompaña.', der('7*x^2', '14*x')),
  e('d-suma', 'Suma y resta', "(f\\pm g)'=f'\\pm g'", 'Cada término se deriva por separado.', ['\\frac{d}{dx}(x^{3}-4x)=3x^{2}-4'], 'Término por término, con su signo.', der('x^3-4*x', '3*x^2-4')),
  e('d-prod', 'Producto', "(uv)'=u'v+uv'", 'Se deriva uno a la vez, dejando el otro igual.', ['\\frac{d}{dx}x\\,e^{x}=e^{x}+x\\,e^{x}'], 'La derivada del primero por el segundo, más al revés.', der('x*exp(x)', 'exp(x)+x*exp(x)')),
  e('d-coc', 'Cociente', "\\left(\\frac{u}{v}\\right)'=\\frac{u'v-uv'}{v^{2}}", 'El orden importa porque hay una resta.', ["\\frac{d}{dx}\\frac{x}{x+1}=\\frac{1}{(x+1)^{2}}"], 'Empieza por derivar el de arriba; el de abajo, al cuadrado.', der('x/(x+1)', '1/(x+1)^2')),
  e('d-raiz', 'Raíz y recíproco', "(\\sqrt{x})'=\\frac{1}{2\\sqrt{x}},\\quad\\left(\\frac1x\\right)'=-\\frac{1}{x^{2}}", 'Salen de la regla de la potencia con exponentes $\\frac12$ y $-1$.', ['\\frac{d}{dx}\\sqrt{x^{2}+1}=\\frac{x}{\\sqrt{x^{2}+1}}'], 'Raíz: uno sobre dos raíces.', der('sqrt(x)', '1/(2*sqrt(x))')),
  e('d-ax', 'Exponencial de otra base', "(a^{x})'=a^{x}\\ln a", 'Con base distinta de $e$ aparece el logaritmo de la base.', ['\\frac{d}{dx}2^{x}=2^{x}\\ln 2'], 'La misma función por el logaritmo de su base.', der('2^x', '2^x*log(2)')),
  e('d-loga', 'Logaritmo de otra base', "(\\log_{a}x)'=\\frac{1}{x\\ln a}", 'El cambio de base deja un factor constante.', ['\\frac{d}{dx}\\log_{10}x=\\frac{1}{x\\ln 10}'], 'Como el natural, dividido entre el logaritmo de la base.', der('log(x)/log(10)', '1/(x*log(10))')),
  e('d-cot', 'Cotangente y cosecante', "(\\cot x)'=-\\csc^{2}x,\\quad(\\csc x)'=-\\csc x\\cot x", 'Las «co» llevan signo menos.', ['\\frac{d}{dx}\\cot 2x=-2\\csc^{2}2x'], 'Las que empiezan por «co» derivan en negativo.', der('cot(x)', '-csc(x)^2')),
  e('d-acos', 'Arcocoseno', "(\\arccos x)'=-\\frac{1}{\\sqrt{1-x^{2}}}", 'Es la del arcoseno con signo cambiado.', ['\\frac{d}{dx}\\arccos 2x=-\\frac{2}{\\sqrt{1-4x^{2}}}'], 'Otra «co»: negativa.', der('acos(x)', '-1/sqrt(1-x^2)')),
]

export const APPLICATIONS_1: Section = {
  id: 'app1',
  module: 'calculo-1',
  title: 'Aplicaciones de la derivada',
  intro: 'Qué se puede saber de una función mirando sus derivadas.',
  entries: [
    e('a-tan', 'Recta tangente y normal', "y-f(a)=f'(a)(x-a)", 'La tangente usa $f\'(a)$; la normal, $-\\frac{1}{f\'(a)}$.', ['f=x^{2},\\ a=1:\\ y=2x-1'], 'Punto de la función, pendiente de la derivada.', see('/calculo-1/resueltos/107', 'Ejercicio resuelto')),
    e('a-crece', 'Crece o decrece', "f'>0\\ \\text{crece},\\quad f'<0\\ \\text{decrece}", 'El signo de la derivada dice hacia dónde va la función.', ["f'(x)=2x:\\ \\text{decrece si}\\ x<0"], 'Derivada positiva, cuesta arriba.'),
    e('a-extremos', 'Máximos y mínimos', "f'(c)=0", 'En un extremo suave la tangente es horizontal. Después se mira el cambio de signo.', ["f=x^{2}-4x:\\ f'=0\\Rightarrow x=2"], 'De sube a baja: cima. De baja a sube: valle.', see('/calculo-1/resueltos/112', 'Ejercicio resuelto')),
    e('a-segunda', 'Concavidad e inflexión', "f''>0\\ \\cup,\\quad f''<0\\ \\cap", 'La segunda derivada dice hacia dónde se curva. Inflexión: donde cambia.', ["f=x^{3}:\\ f''=6x,\\ \\text{inflexión en}\\ 0"], 'Positiva sostiene agua; negativa la derrama.'),
    e('a-optim', 'Receta de optimización', "\\text{dibuja}\\to f(x)\\to f'=0\\to\\text{comprueba}", 'La parte difícil es escribir la función con una sola variable.', ['A=x(20-x),\\ x=10'], 'Modelar, derivar, igualar a cero, responder la pregunta.', see('/calculo-1/resueltos/113', 'Ejercicio resuelto')),
    e('a-impl', 'Derivación implícita', "\\frac{d}{dx}y^{2}=2y\\,y'", 'Cada vez que se deriva una $y$ aparece $y\'$.', ["x^{2}+y^{2}=25\\Rightarrow y'=-\\frac{x}{y}"], 'La $y$ deja huella: su prima.', see('/calculo-1/resueltos/114', 'Ejercicio resuelto')),
    e('a-razones', 'Razones relacionadas', "A=\\pi r^{2}\\Rightarrow\\frac{dA}{dt}=2\\pi r\\frac{dr}{dt}", 'Se relaciona, se deriva respecto al tiempo y al final se reemplazan los números.', ['r=5,\\ r\'=2:\\ A\'=20\\pi'], 'Primero deriva, después reemplaza.', see('/calculo-1/resueltos/115', 'Ejercicio resuelto')),
  ],
}

/** Completa la tabla de integrales. */
export const MORE_INTEGRALS: Entry[] = [
  e('i-cte', 'Constante y suma', '\\int(a f+b g)=a\\int f+b\\int g', 'La integral se reparte en sumas y saca las constantes.', ['\\int(6x^{2}+1)dx=2x^{3}+x+C'], 'Igual que al derivar: término por término.', int('6*x^2+1', '2*x^3+x')),
  e('i-ax', 'Exponencial de otra base', '\\int a^{u}du=\\frac{a^{u}}{\\ln a}+C', 'Lo inverso de derivar $a^{x}$.', ['\\int 2^{x}dx=\\frac{2^{x}}{\\ln 2}'], 'Al derivar se multiplica por el logaritmo; al integrar se divide.', int('2^x', '2^x/log(2)')),
  e('i-tan', 'Tangente y cotangente', '\\int\\tan u\\,du=-\\ln|\\cos u|+C,\\quad\\int\\cot u\\,du=\\ln|\\sin u|+C', 'Salen por sustitución escribiéndolas como cociente.', ['\\int\\tan 2x\\,dx=-\\frac12\\ln|\\cos 2x|'], 'Tangente: menos logaritmo del coseno.', int('tan(x)', '-log(abs(cos(x)))')),
  e('i-sectan', 'Secante por tangente', '\\int\\sec u\\tan u\\,du=\\sec u+C', 'Es la derivada de la secante leída al revés.', ['\\int\\sec 3x\\tan 3x\\,dx=\\frac{\\sec 3x}{3}'], 'Secante y tangente juntas devuelven la secante.', int('sec(x)*tan(x)', 'sec(x)')),
  e('i-sec1', 'Secante', '\\int\\sec u\\,du=\\ln|\\sec u+\\tan u|+C', 'Un truco clásico: multiplicar y dividir por $\\sec u+\\tan u$.', ['\\int\\sec x\\,dx=\\ln|\\sec x+\\tan x|'], 'Logaritmo de la suma de las dos.', int('sec(x)', 'log(abs(sec(x)+tan(x)))')),
]
