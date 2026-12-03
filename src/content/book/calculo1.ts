/* Lecciones del libro de Cálculo I, por familia de ejercicios. */
import type { TopicLesson } from './types'

const CALC_NEAR = 'Sin función de límite: escribe $f(X)$, **CALC** y prueba $a+0.001$ y $a-0.001$. Si ambos se acercan al mismo número, ese es el límite probable.'

export const CALCULO_1: Record<number, TopicLesson> = {
  101: {
    title: 'Límites por factorización',
    goals: ['Reconocer la forma indeterminada $\\frac{0}{0}$.', 'Factorizar y cancelar el factor común.', 'Evaluar el límite simplificado.'],
    idea: [
      'Un **límite** pregunta a qué valor se acerca $f(x)$ cuando $x$ se acerca a $a$, sin importar qué pasa justo en $a$.',
      'Si al sustituir sale $\\frac00$, hay un factor $(x-a)$ escondido arriba y abajo. Se factoriza, se cancela y se vuelve a sustituir.',
    ],
    keys: [
      { tex: '\\lim_{x\\to a}\\dfrac{(x-a)\\,g(x)}{(x-a)\\,h(x)} = \\dfrac{g(a)}{h(a)}', say: 'Cancela el factor que provoca $0/0$.' },
      { tex: 'x^2 - a^2 = (x-a)(x+a)', say: 'Diferencia de cuadrados, la más frecuente.' },
    ],
    route: ['Sustituye $x=a$. Si da un número, ese es el límite.', 'Si da $\\frac00$, factoriza numerador y denominador.', 'Cancela $(x-a)$.', 'Sustituye de nuevo.'],
    boxes: [
      { tone: 'remember', md: '$\\frac00$ **no** es una respuesta: es una señal de que falta simplificar.' },
      { tone: 'tip', label: 'Truco', md: 'Si $x=a$ anula un polinomio, $(x-a)$ es factor. Divide con Ruffini usando $a$.' },
      { tone: 'warn', md: 'Solo se cancelan **factores**, nunca términos sumados: $\\frac{x+2}{x}\\neq 2$.' },
      { tone: 'casio', md: CALC_NEAR },
    ],
    sources: ['os1-2.3', 'paul1'],
  },
  102: {
    title: 'Límites con raíz: el conjugado',
    goals: ['Multiplicar por el conjugado para quitar la raíz.', 'Simplificar y evaluar.'],
    idea: [
      'Cuando una raíz provoca $\\frac00$, se multiplica arriba y abajo por el **conjugado**. La diferencia de cuadrados elimina la raíz y deja visible el factor que se cancela.',
    ],
    keys: [
      { tex: '(\\sqrt{A}-B)(\\sqrt{A}+B) = A - B^2', say: 'Conjugado: mismo par, signo opuesto.' },
    ],
    route: ['Comprueba que sale $\\frac00$.', 'Multiplica arriba y abajo por el conjugado.', 'Desarrolla **solo** el lado con la raíz.', 'Cancela el factor común y evalúa.'],
    boxes: [
      { tone: 'tip', label: 'Truco', md: 'No desarrolles el lado donde no estaba la raíz: déjalo factorizado. Ahí está el factor que se cancela.' },
      { tone: 'warn', md: '$\\sqrt{x+4}\\neq\\sqrt x + 2$. La raíz no se reparte en una suma.' },
      { tone: 'casio', md: CALC_NEAR },
    ],
    sources: ['os1-2.3', 'paul1'],
  },
  103: {
    title: 'Límites al infinito',
    goals: ['Comparar grados en una fracción de polinomios.', 'Hallar asíntotas horizontales.'],
    idea: [
      'Cuando $x\\to\\infty$, en cada polinomio **manda el término de mayor grado**. Se divide todo por la mayor potencia del denominador y los términos $\\frac{c}{x^n}$ se van a cero.',
    ],
    keys: [
      { tex: '\\lim_{x\\to\\infty}\\dfrac{c}{x^n} = 0,\\quad n>0', say: 'Un número sobre algo enorme es casi cero.' },
      { tex: '\\text{grado igual}\\Rightarrow \\dfrac{\\text{coef. principal arriba}}{\\text{coef. principal abajo}}', say: 'Con grados iguales, cociente de coeficientes.' },
    ],
    route: ['Identifica el grado de arriba y de abajo.', 'Divide todo por $x^n$ (la mayor potencia de abajo).', 'Elimina los términos que van a 0.', 'Concluye: número, 0 o $\\pm\\infty$.'],
    boxes: [
      { tone: 'remember', md: 'Arriba menor → 0. Iguales → cociente de coeficientes. Arriba mayor → $\\pm\\infty$ (no hay asíntota horizontal).' },
      { tone: 'warn', md: 'Con raíces, $\\sqrt{x^2} = |x|$. Si $x\\to-\\infty$, eso es $-x$: el signo cambia.' },
      { tone: 'casio', md: 'Con **CALC** prueba $x = 10^6$. El valor debe parecerse al límite.' },
    ],
    sources: ['os1-4.6', 'paul1'],
  },
  104: {
    title: 'Continuidad de funciones a trozos',
    goals: ['Revisar las tres condiciones de continuidad.', 'Comparar límites laterales en el punto de cambio.'],
    idea: [
      'Una función es **continua** en $a$ si se puede dibujar sin levantar el lápiz. En una función a trozos, el único lugar dudoso es donde cambia la fórmula: allí se comparan los dos lados.',
    ],
    keys: [
      { tex: '\\lim_{x\\to a^-} f = \\lim_{x\\to a^+} f = f(a)', say: 'Izquierda, derecha y el valor: los tres iguales.' },
    ],
    route: ['Calcula $f(a)$ con la fórmula que incluye el punto (≤ o ≥).', 'Límite por la izquierda con la fórmula de la izquierda.', 'Límite por la derecha con la de la derecha.', 'Si los tres coinciden, es continua.'],
    boxes: [
      { tone: 'idea', md: 'Si te piden hallar una constante $k$ para que sea continua: iguala los dos límites laterales y despeja $k$.' },
      { tone: 'warn', md: 'Fíjate en el signo ≤ o <: indica qué fórmula define $f(a)$.' },
      { tone: 'casio', md: 'Evalúa cada fórmula en $x=a$ con **CALC**. Si dan distinto, hay un salto.' },
    ],
    sources: ['os1-2.4', 'paul1'],
  },
  105: {
    title: 'Derivada por definición: polinomios',
    goals: ['Escribir el cociente de diferencias.', 'Desarrollar, simplificar $h$ y tomar el límite.'],
    idea: [
      'La **derivada** es la pendiente de la recta tangente: la pendiente entre dos puntos muy cercanos, $x$ y $x+h$, cuando $h\\to0$.',
      'Al principio siempre sale $\\frac00$. Tras desarrollar, todos los términos sin $h$ se cancelan y la $h$ se simplifica.',
    ],
    keys: [
      { tex: 'f\'(x) = \\lim_{h\\to0}\\dfrac{f(x+h)-f(x)}{h}', say: 'Pendiente entre $x$ y $x+h$, con $h$ diminuto.' },
      { tex: '(x+h)^2 = x^2 + 2xh + h^2', say: 'El desarrollo que más se usa.' },
    ],
    route: ['Calcula $f(x+h)$ reemplazando **cada** $x$ por $(x+h)$.', 'Resta $f(x)$: los términos sin $h$ se cancelan.', 'Saca $h$ factor común y simplifica con el denominador.', 'Haz $h=0$.'],
    boxes: [
      { tone: 'tip', label: 'Truco', md: 'Si después de restar quedan términos sin $h$, hay un error en el desarrollo. Revísalo antes de seguir.' },
      { tone: 'warn', md: '$f(x+h) \\neq f(x) + h$. Reemplaza dentro de la fórmula, con paréntesis.' },
      { tone: 'casio', md: 'Comprueba con **SHIFT ∫ (d/dx)** en $x=2$ y compara con tu $f\'(2)$.' },
    ],
    sources: ['os1-3.1', 'paul1'],
  },
  106: {
    title: 'Derivada por definición: raíces y fracciones',
    goals: ['Usar el conjugado con raíces.', 'Usar común denominador con fracciones.'],
    idea: [
      'La definición es la misma; cambia el álgebra. Con **raíces** se multiplica por el conjugado; con **fracciones** se hace común denominador. En ambos casos el objetivo es sacar la $h$ del denominador.',
    ],
    keys: [
      { tex: '\\dfrac{\\sqrt{x+h}-\\sqrt x}{h}\\cdot\\dfrac{\\sqrt{x+h}+\\sqrt x}{\\sqrt{x+h}+\\sqrt x}', say: 'Conjugado: arriba queda solo $h$.' },
      { tex: '\\dfrac{1}{x+h}-\\dfrac1x = \\dfrac{-h}{x(x+h)}', say: 'Común denominador: arriba queda $-h$.' },
    ],
    route: ['Escribe el cociente de diferencias.', 'Raíz: conjugado. Fracción: común denominador.', 'Cancela $h$.', 'Haz $h=0$.'],
    boxes: [
      { tone: 'remember', md: '$(\\sqrt x)\' = \\frac{1}{2\\sqrt x}$ y $\\left(\\frac1x\\right)\' = -\\frac1{x^2}$. Sirven para comprobar.' },
      { tone: 'warn', md: 'Cuidado con los signos al restar fracciones: $\\frac{1}{x+h}-\\frac{1}{x} = \\frac{x-(x+h)}{x(x+h)}$.' },
      { tone: 'casio', md: '**SHIFT ∫ (d/dx)** en un punto concreto confirma la fórmula.' },
    ],
    sources: ['os1-3.1', 'paul1'],
  },
  107: {
    title: 'Rectas tangente, normal y paralela',
    goals: ['Hallar la pendiente con la derivada.', 'Escribir la recta con punto y pendiente.', 'Usar pendientes perpendiculares y paralelas.'],
    idea: [
      'La derivada en $x_0$ es la **pendiente de la tangente**. Con esa pendiente y el punto $(x_0, f(x_0))$ se escribe la recta. La normal es perpendicular: su pendiente es el inverso con signo cambiado.',
    ],
    keys: [
      { tex: 'y - y_0 = m\\,(x - x_0)', say: 'Recta por un punto con pendiente $m$.' },
      { tex: 'm_t = f\'(x_0),\\qquad m_n = -\\dfrac{1}{m_t}', say: 'Tangente y normal.' },
    ],
    route: ['Calcula $y_0 = f(x_0)$.', 'Deriva y evalúa: $m = f\'(x_0)$.', 'Escribe $y - y_0 = m(x-x_0)$.', 'Para la normal usa $-1/m$; para una paralela, la misma $m$.'],
    boxes: [
      { tone: 'tip', label: 'Truco', md: '«Tangente paralela a $y = 3x+1$» significa $f\'(x) = 3$. Resuelve esa ecuación para hallar el punto.' },
      { tone: 'warn', md: 'Evalúa $y_0$ en $f$, no en $f\'$. Es el error más frecuente.' },
      { tone: 'casio', md: '**SHIFT ∫ (d/dx)** da $m$ en $x_0$. **CALC** sobre $f(X)$ da $y_0$.' },
    ],
    sources: ['os1-3.1', 'paul1'],
  },
  108: {
    title: 'Regla de la potencia',
    goals: ['Derivar potencias, raíces y fracciones de $x$.', 'Derivar sumas término a término.'],
    idea: [
      'Para derivar una potencia: **baja el exponente** como coeficiente y **réstale uno**. Funciona con cualquier exponente real, así que primero se escribe todo como potencia.',
    ],
    keys: [
      { tex: '\\dfrac{d}{dx}x^n = n\\,x^{n-1}', say: 'Baja el exponente, réstale uno.' },
      { tex: '\\dfrac{d}{dx}c = 0,\\qquad \\dfrac{d}{dx}[c\\,f] = c\\,f\'', say: 'Constantes: desaparecen solas o se quedan multiplicando.' },
    ],
    route: ['Reescribe: $\\sqrt[3]{x} = x^{1/3}$, $\\frac{2}{x^3} = 2x^{-3}$.', 'Deriva cada término.', 'Vuelve a raíces y fracciones si te lo piden.'],
    boxes: [
      { tone: 'remember', md: '$x^{-1/2} = \\frac{1}{\\sqrt x}$. Exponente negativo: abajo. Exponente fraccionario: raíz.' },
      { tone: 'warn', md: 'Con exponente negativo, restar uno lo hace **más** negativo: $x^{-3} \\to -3x^{-4}$.' },
      { tone: 'casio', md: '**SHIFT ∫ (d/dx)** en $x = 2$ comprueba tu fórmula evaluada en 2.' },
    ],
    sources: ['os1-3.3', 'paul1'],
  },
  109: {
    title: 'Regla del producto y del cociente',
    goals: ['Derivar un producto de dos funciones.', 'Derivar un cociente sin errores de signo.'],
    idea: [
      'La derivada de un producto **no** es el producto de las derivadas. Cada factor toma su turno para ser derivado mientras el otro se queda quieto.',
    ],
    keys: [
      { tex: '(fg)\' = f\'g + fg\'', say: 'Deriva uno, deja el otro; luego al revés.' },
      { tex: '\\left(\\dfrac fg\\right)\' = \\dfrac{f\'g - fg\'}{g^2}', say: '«Baja por alta derivada menos alta por baja derivada, sobre baja al cuadrado».' },
    ],
    route: ['Nombra $f$ y $g$ y deriva cada una aparte.', 'Arma la fórmula con paréntesis.', 'Simplifica el numerador; el denominador puede quedar factorizado.'],
    boxes: [
      { tone: 'tip', label: 'Truco', md: 'Si el denominador es una constante, no uses la regla del cociente: $\\frac{x^2}{5} = \\frac15 x^2$.' },
      { tone: 'warn', md: 'En el cociente el orden importa: primero $f\'g$, después $-fg\'$.' },
      { tone: 'casio', md: '**SHIFT ∫ (d/dx)** de la función original en $x=1$ debe igualar tu derivada en $x=1$.' },
    ],
    sources: ['os1-3.3', 'paul1'],
  },
  110: {
    title: 'Regla de la cadena',
    goals: ['Reconocer una función compuesta.', 'Derivar de afuera hacia adentro.'],
    idea: [
      'Una función compuesta es una función **dentro de otra**. Se deriva la de afuera dejando intacta la de adentro, y se multiplica por la derivada de la de adentro.',
    ],
    keys: [
      { tex: '\\dfrac{d}{dx}f\\big(g(x)\\big) = f\'\\big(g(x)\\big)\\cdot g\'(x)', say: 'Afuera (con lo de adentro igual) por la derivada de adentro.' },
      { tex: '\\dfrac{d}{dx}[g(x)]^n = n[g(x)]^{n-1}\\,g\'(x)', say: 'Potencia de una función: el caso más común.' },
    ],
    route: ['Identifica capa externa e interna.', 'Deriva la externa sin tocar la interna.', 'Multiplica por la derivada de la interna.', 'Si hay más capas, repite hacia adentro.'],
    boxes: [
      { tone: 'tip', label: 'Truco: las capas', md: 'Lee la función como la calculadora la evaluaría: lo último que harías es la capa externa.' },
      { tone: 'warn', md: 'El error típico es olvidar multiplicar por $g\'(x)$. Pregúntate siempre: ¿qué hay adentro?' },
      { tone: 'casio', md: '**SHIFT ∫ (d/dx)** en un punto. Con seno o coseno, primero ' + '**SHIFT MODE 4 (Rad)**.' },
    ],
    sources: ['os1-3.6', 'paul1'],
  },
  111: {
    title: 'Derivadas trigonométricas, exponenciales y logarítmicas',
    goals: ['Usar la tabla de derivadas básicas.', 'Combinarla con la regla de la cadena.'],
    idea: [
      'Estas derivadas se memorizan como una tabla. Casi siempre aparecen **compuestas**, así que van acompañadas de la regla de la cadena.',
    ],
    keys: [
      { tex: '(\\sin x)\' = \\cos x,\\quad (\\cos x)\' = -\\sin x,\\quad (\\tan x)\' = \\sec^2 x', say: 'Trigonométricas.' },
      { tex: '(e^x)\' = e^x,\\qquad (\\ln x)\' = \\dfrac1x', say: 'Exponencial y logaritmo natural.' },
      { tex: '(a^x)\' = a^x\\ln a,\\qquad (\\log_a x)\' = \\dfrac{1}{x\\ln a}', say: 'Otras bases.' },
    ],
    route: ['Identifica la función básica (seno, $e$, $\\ln$…).', 'Aplica su derivada de la tabla.', 'Multiplica por la derivada de lo de adentro.'],
    boxes: [
      { tone: 'remember', md: 'Las que empiezan con **c** (coseno, cotangente, cosecante) llevan signo **menos** al derivar.' },
      { tone: 'tip', label: 'Truco', md: 'Antes de derivar un $\\ln$, usa sus propiedades: $\\ln\\frac{x^2}{x+1} = 2\\ln x - \\ln(x+1)$.' },
      { tone: 'casio', md: '**SHIFT MODE 4 (Rad)** antes de **d/dx** con funciones trigonométricas.' },
    ],
    sources: ['os1-3.5', 'os1-3.9', 'paul1'],
  },
  112: {
    title: 'Extremos, concavidad e inflexión',
    goals: ['Hallar puntos críticos con $f\'=0$.', 'Clasificar máximos y mínimos.', 'Estudiar la concavidad con $f\'\'$.'],
    idea: [
      'La primera derivada dice si la función **sube o baja**; la segunda dice si se **curva hacia arriba o hacia abajo**. Con las dos se describe la forma de la gráfica sin dibujarla punto por punto.',
    ],
    keys: [
      { tex: 'f\'(c) = 0 \\ \\text{o no existe} \\Rightarrow c \\text{ es crítico}', say: 'Candidatos a máximo o mínimo.' },
      { tex: 'f\'\'(c) > 0 \\Rightarrow \\text{mínimo},\\quad f\'\'(c) < 0 \\Rightarrow \\text{máximo}', say: 'Criterio de la segunda derivada.' },
    ],
    route: ['Deriva y resuelve $f\'(x)=0$.', 'Haz la tabla de signos de $f\'$: crece (+) o decrece (−).', 'Clasifica cada crítico.', 'Resuelve $f\'\'=0$ y mira dónde cambia de signo: inflexión.'],
    boxes: [
      { tone: 'idea', md: 'Concavidad hacia arriba ($f\'\'>0$) es una taza que retiene agua. Hacia abajo, una taza volteada.' },
      { tone: 'warn', md: '$f\'\'(c)=0$ no garantiza inflexión: tiene que **cambiar de signo**.' },
      { tone: 'casio', md: '**MODE 7 (TABLE)** con $f\'(X)$ muestra los signos en un intervalo. **SHIFT CALC (SOLVE)** halla los ceros.' },
    ],
    sources: ['os1-4.3', 'os1-4.5', 'paul1'],
  },
  113: {
    title: 'Optimización',
    goals: ['Traducir un problema a una función de una variable.', 'Hallar el máximo o mínimo y responder con unidades.'],
    idea: [
      'Optimizar es encontrar el **mejor valor**: el área más grande, el costo más bajo. Se escribe la cantidad a optimizar, se deja en una sola variable con la restricción y se busca donde la derivada es cero.',
    ],
    keys: [
      { tex: 'Q(x) \\to Q\'(x) = 0 \\to x^*', say: 'Cantidad, derivada, candidato.' },
    ],
    route: ['Dibuja y nombra las variables.', 'Escribe la cantidad a optimizar y la restricción.', 'Usa la restricción para dejar una sola variable.', 'Deriva, iguala a 0 y resuelve.', 'Comprueba que es máximo o mínimo y responde la pregunta con unidades.'],
    boxes: [
      { tone: 'tip', label: 'Truco', md: 'Revisa también los extremos del dominio: a veces el óptimo está en el borde.' },
      { tone: 'warn', md: 'Responde lo que se pregunta. Si piden el área máxima, no basta con dar $x$.' },
      { tone: 'casio', md: '**MODE 7 (TABLE)** con $Q(X)$ muestra dónde crece y decrece: confirma tu $x^*$.' },
    ],
    sources: ['os1-4.7', 'paul1'],
  },
  114: {
    title: 'Derivación implícita',
    goals: ['Derivar ecuaciones donde $y$ no está despejada.', 'Despejar $\\frac{dy}{dx}$.'],
    idea: [
      'Cuando $y$ no se puede despejar, se deriva **toda la ecuación** respecto a $x$, tratando $y$ como una función de $x$. Cada vez que se deriva algo con $y$, aparece $y\'$ por la regla de la cadena.',
    ],
    keys: [
      { tex: '\\dfrac{d}{dx}y^n = n\\,y^{n-1}\\,y\'', say: 'La cadena con $y$.' },
      { tex: '\\dfrac{d}{dx}(xy) = y + x\\,y\'', say: 'Producto con $x$ e $y$.' },
    ],
    route: ['Deriva ambos lados respecto a $x$.', 'Pon $y\'$ cada vez que derives algo con $y$.', 'Pasa los términos con $y\'$ a un lado.', 'Factoriza $y\'$ y despeja.'],
    boxes: [
      { tone: 'remember', md: 'La derivada de una constante sigue siendo 0, aunque esté al otro lado del igual.' },
      { tone: 'warn', md: '$xy$ es un producto: necesita regla del producto. No es $y\'$ solo.' },
      { tone: 'tip', label: 'Truco', md: 'Para la pendiente en un punto, sustituye $x$ e $y$ **antes** de despejar: menos álgebra.' },
    ],
    sources: ['os1-3.8', 'paul1'],
  },
  115: {
    title: 'Razones relacionadas',
    goals: ['Relacionar variables que cambian con el tiempo.', 'Derivar respecto a $t$ y sustituir datos.'],
    idea: [
      'Varias cantidades cambian a la vez y están ligadas por una fórmula (Pitágoras, volumen, área). Se deriva esa fórmula **respecto al tiempo** y se obtiene una relación entre sus velocidades.',
    ],
    keys: [
      { tex: '\\dfrac{d}{dt}x^2 = 2x\\,\\dfrac{dx}{dt}', say: 'Cada variable lleva su $\\frac{d}{dt}$.' },
    ],
    route: ['Dibuja y nombra lo que cambia.', 'Escribe la fórmula que las relaciona.', 'Deriva respecto a $t$.', 'Sustituye los datos **del instante** pedido y despeja.'],
    boxes: [
      { tone: 'warn', md: 'Sustituye los números **después** de derivar. Si los pones antes, la derivada de una constante da 0 y pierdes información.' },
      { tone: 'remember', md: 'Si algo disminuye, su razón es negativa: $\\frac{dV}{dt} = -2$.' },
      { tone: 'tip', label: 'Truco', md: 'Con conos, usa triángulos semejantes para dejar el volumen en una sola variable.' },
    ],
    sources: ['os1-4.1', 'paul1'],
  },
  116: {
    title: 'Regla de L’Hôpital',
    goals: ['Reconocer $\\frac00$ y $\\frac{\\infty}{\\infty}$.', 'Derivar numerador y denominador por separado.'],
    idea: [
      'Si un límite da $\\frac00$ o $\\frac{\\infty}{\\infty}$, se puede reemplazar la fracción por el cociente de las **derivadas** de arriba y de abajo, cada una por separado.',
    ],
    keys: [
      { tex: '\\lim_{x\\to a}\\dfrac{f(x)}{g(x)} = \\lim_{x\\to a}\\dfrac{f\'(x)}{g\'(x)}', say: 'Solo si la forma es $0/0$ o $\\infty/\\infty$.' },
    ],
    route: ['Sustituye y confirma la forma indeterminada.', 'Deriva arriba y abajo por separado.', 'Vuelve a sustituir.', 'Si sigue indeterminado, repite.'],
    boxes: [
      { tone: 'warn', md: '**No** es la regla del cociente. Se deriva $f$ y $g$ por separado.' },
      { tone: 'warn', label: 'Antes de usarla', md: 'Si no hay forma indeterminada, L’Hôpital da una respuesta equivocada.' },
      { tone: 'tip', label: 'Truco', md: '$0\\cdot\\infty$: reescribe como $\\frac{f}{1/g}$ para obtener $\\frac00$ o $\\frac\\infty\\infty$.' },
      { tone: 'casio', md: CALC_NEAR },
    ],
    sources: ['os1-4.8', 'paul1'],
  },
}
