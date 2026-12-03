/* Lecciones del libro de Pre-cálculo, por familia de ejercicios. */
import type { TopicLesson } from './types'

const TABLE = '**MODE 7 (TABLE)**: escribe $f(X)$, inicio, fin y paso. Ves muchos puntos de la gráfica a la vez.'

export const PRECALCULO: Record<number, TopicLesson> = {
  201: {
    title: 'La recta',
    goals: ['Calcular la pendiente entre dos puntos.', 'Escribir la ecuación de una recta.', 'Hallar los cortes con los ejes.'],
    idea: [
      'Una recta crece al **mismo ritmo** siempre. Ese ritmo es la pendiente $m$: cuánto sube $y$ cuando $x$ avanza una unidad. El corte con el eje $y$ es $b$.',
    ],
    keys: [
      { tex: 'm = \\dfrac{y_2 - y_1}{x_2 - x_1}', say: 'Cambio en $y$ sobre cambio en $x$.' },
      { tex: 'y = mx + b', say: 'Pendiente y corte con el eje $y$.' },
      { tex: 'y - y_1 = m(x - x_1)', say: 'Con un punto y la pendiente.' },
    ],
    route: ['Calcula $m$.', 'Usa un punto para hallar $b$ o la forma punto-pendiente.', 'Corte con $y$: $x=0$. Corte con $x$: $y=0$.', 'Comprueba con el otro punto.'],
    boxes: [
      { tone: 'remember', md: '$m>0$ sube, $m<0$ baja, $m=0$ es horizontal. Una vertical $x=c$ no tiene pendiente.' },
      { tone: 'warn', md: 'Resta en el mismo orden arriba y abajo: $y_2-y_1$ con $x_2-x_1$.' },
      { tone: 'idea', label: 'Puente a Cálculo', md: 'La derivada es la pendiente de una recta que toca la curva en un punto.' },
    ],
    sources: ['osp-2.1', 'paulAlg'],
  },
  207: {
    title: 'La circunferencia: relación, no función',
    goals: ['Reconocer centro y radio.', 'Explicar por qué una circunferencia no es función.'],
    idea: [
      'Una **función** asigna a cada $x$ **un solo** $y$. La circunferencia falla: para casi cada $x$ hay dos puntos, uno arriba y otro abajo. Es una **relación**.',
    ],
    keys: [
      { tex: '(x-h)^2 + (y-k)^2 = r^2', say: 'Centro $(h,k)$ y radio $r$.' },
      { tex: 'y = k \\pm \\sqrt{r^2 - (x-h)^2}', say: 'Dos valores de $y$: dos semicircunferencias.' },
    ],
    route: ['Lee el centro (signos cambiados) y el radio (raíz del lado derecho).', 'Aplica la prueba de la recta vertical.', 'Si hace falta una función, quédate con la mitad de arriba o la de abajo.'],
    boxes: [
      { tone: 'tip', label: 'Prueba de la recta vertical', md: 'Si una recta vertical corta la gráfica dos veces, no es función.' },
      { tone: 'warn', md: 'En $(x+3)^2$ el centro tiene $h = -3$. El signo se invierte.' },
      { tone: 'idea', label: 'Puente a Cálculo', md: 'Las semicircunferencias $y=\\sqrt{r^2-x^2}$ aparecen en los volúmenes del parcial de Cálculo II.' },
    ],
    sources: ['osp-1.1', 'paulAlg'],
  },
  208: {
    title: 'Producto cartesiano y función',
    goals: ['Construir el producto cartesiano $A\\times B$.', 'Decidir si una relación es función.'],
    idea: [
      'El **producto cartesiano** $A\\times B$ es la lista de todas las parejas $(a,b)$. Una relación es un subconjunto de esas parejas; es **función** si cada elemento de $A$ aparece exactamente una vez como primera componente.',
    ],
    keys: [
      { tex: 'A\\times B = \\{(a,b) : a\\in A,\\ b\\in B\\}', say: 'Todas las parejas, en orden.' },
      { tex: '|A\\times B| = |A|\\cdot|B|', say: 'El número de parejas.' },
    ],
    route: ['Escribe las parejas en orden: fija $a$ y recorre $B$.', 'Para la relación, marca las parejas que cumplen la regla.', 'Revisa: ¿cada $a$ aparece una sola vez?'],
    boxes: [
      { tone: 'warn', md: '$(2,3)\\neq(3,2)$. El orden importa.' },
      { tone: 'remember', md: 'Dominio: las primeras componentes. Rango: las segundas que efectivamente aparecen.' },
    ],
    sources: ['osp-1.1', 'osp-1.2'],
  },
  202: {
    title: 'Analizar una parábola',
    goals: ['Hallar vértice, eje y cortes.', 'Decidir si abre arriba o abajo.', 'Dar dominio y rango.'],
    idea: [
      'Toda $f(x) = ax^2+bx+c$ es una parábola. El signo de $a$ dice hacia dónde abre; el **vértice** es su punto más bajo o más alto y todo es simétrico respecto a él.',
    ],
    keys: [
      { tex: 'x_v = -\\dfrac{b}{2a},\\quad y_v = f(x_v)', say: 'El vértice.' },
      { tex: 'x = \\dfrac{-b \\pm \\sqrt{b^2-4ac}}{2a}', say: 'Cortes con el eje $x$.' },
      { tex: '\\Delta = b^2 - 4ac', say: 'Dos cortes, uno o ninguno.' },
    ],
    route: ['Mira el signo de $a$.', 'Calcula el vértice.', 'Corte con $y$: $c$. Cortes con $x$: fórmula general.', 'Rango: desde $y_v$ hacia donde abre.'],
    boxes: [
      { tone: 'tip', label: 'Truco', md: 'Los cortes con $x$ están a la misma distancia del vértice. Si hallas uno, el otro es su reflejo.' },
      { tone: 'warn', md: 'En $-\\frac{b}{2a}$ con $b$ negativo, el resultado es positivo. Usa paréntesis.' },
      { tone: 'casio', md: 'Cortes: **MODE 5 (EQN) 3** con $a$, $b$, $c$. Vértice: **CALC** sobre $f(X)$ en $x_v$.' },
    ],
    sources: ['osp-5.1', 'paulAlg'],
  },
  203: {
    title: 'Construir la función cuadrática',
    goals: ['Usar la forma canónica con el vértice.', 'Usar la forma factorizada con los cortes.'],
    idea: [
      'Según los datos, conviene una forma u otra. Con el **vértice**, la forma canónica. Con los **cortes**, la factorizada. En ambos casos, un punto adicional da el valor de $a$.',
    ],
    keys: [
      { tex: 'f(x) = a(x-h)^2 + k', say: 'Vértice $(h,k)$.' },
      { tex: 'f(x) = a(x-r_1)(x-r_2)', say: 'Cortes $r_1$ y $r_2$.' },
    ],
    route: ['Elige la forma según los datos.', 'Sustituye el punto extra para hallar $a$.', 'Desarrolla si piden $ax^2+bx+c$.', 'Comprueba con todos los datos.'],
    boxes: [
      { tone: 'warn', md: 'Si el vértice es $(-2, 5)$, escribe $(x+2)^2$, no $(x-2)^2$.' },
      { tone: 'tip', label: 'Truco', md: 'Antes de desarrollar, verifica el punto extra en la forma corta: menos cuentas.' },
      { tone: 'casio', md: TABLE },
    ],
    sources: ['osp-5.1'],
  },
  204: {
    title: 'Problemas con parábolas',
    goals: ['Modelar una situación con una cuadrática.', 'Usar el vértice para responder máximos y mínimos.'],
    idea: [
      'Muchos problemas (altura de un objeto, ganancia, área de un corral) son cuadráticos. La pregunta «¿cuál es el máximo?» se responde con el **vértice**, sin derivar.',
    ],
    keys: [
      { tex: 'x_v = -\\dfrac{b}{2a}', say: 'Dónde ocurre el máximo o mínimo.' },
      { tex: 'f(x_v)', say: 'Cuánto vale.' },
    ],
    route: ['Identifica la variable y la cantidad.', 'Escribe la función.', 'Halla el vértice.', 'Responde con unidades y en el contexto.'],
    boxes: [
      { tone: 'remember', md: '$a<0$ → hay máximo. $a>0$ → hay mínimo.' },
      { tone: 'warn', md: 'Distingue *cuándo* ($x_v$) de *cuánto* ($y_v$). La pregunta pide una de las dos, o ambas.' },
      { tone: 'idea', label: 'Puente a Cálculo', md: 'En Cálculo I la misma pregunta se resuelve con $f\'(x)=0$. Para parábolas, coincide con el vértice.' },
    ],
    sources: ['osp-5.1'],
  },
  205: {
    title: 'Funciones con raíz',
    goals: ['Hallar el dominio de una raíz cuadrada.', 'Bosquejar la gráfica desde su punto inicial.'],
    idea: [
      'Una raíz cuadrada solo acepta números **no negativos**. El dominio sale de pedir que lo de adentro sea $\\ge 0$. La gráfica arranca en el punto donde lo de adentro es cero.',
    ],
    keys: [
      { tex: 'f(x) = \\sqrt{g(x)} \\Rightarrow g(x) \\ge 0', say: 'Condición del dominio.' },
      { tex: 'y = a\\sqrt{x-h} + k', say: 'Arranca en $(h,k)$.' },
    ],
    route: ['Plantea $g(x) \\ge 0$ y resuelve.', 'Halla el punto inicial.', 'Evalúa dos o tres puntos fáciles (cuadrados perfectos).', 'Da el rango.'],
    boxes: [
      { tone: 'tip', label: 'Truco', md: 'Elige $x$ que hagan lo de adentro igual a 0, 1, 4, 9: la raíz sale exacta.' },
      { tone: 'warn', md: 'Si la raíz está en un denominador, la desigualdad es estricta: $g(x) > 0$.' },
      { tone: 'casio', md: TABLE + ' Fuera del dominio aparece **ERROR**.' },
    ],
    sources: ['osp-5.7', 'osp-1.2'],
  },
  206: {
    title: 'Funciones racionales',
    goals: ['Hallar el dominio y las asíntotas verticales.', 'Hallar la asíntota horizontal.'],
    idea: [
      'Una función racional es una fracción de polinomios. Donde el denominador es cero hay una **asíntota vertical** (o un hueco, si el factor se cancela). Lejos del origen manda el término de mayor grado: eso da la **asíntota horizontal**.',
    ],
    keys: [
      { tex: 'q(x) = 0 \\Rightarrow x \\notin \\text{Dom}', say: 'El denominador no puede ser cero.' },
      { tex: 'y = \\dfrac{a_n}{b_n}\\ \\text{si los grados son iguales}', say: 'Asíntota horizontal.' },
    ],
    route: ['Factoriza arriba y abajo.', 'Ceros del denominador: fuera del dominio.', 'Factor que se cancela: hueco. Que no: asíntota vertical.', 'Compara grados para la horizontal.'],
    boxes: [
      { tone: 'remember', md: 'Grado arriba menor → $y=0$. Iguales → cociente de coeficientes. Mayor → no hay horizontal.' },
      { tone: 'warn', md: 'No canceles antes de hallar el dominio: los huecos también se excluyen.' },
      { tone: 'idea', label: 'Puente a Cálculo', md: 'Las asíntotas son límites: verticales con $x\\to a$, horizontales con $x\\to\\infty$.' },
    ],
    sources: ['osp-5.6', 'paulAlg'],
  },
}
