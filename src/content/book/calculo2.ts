/* Lecciones del libro de Cálculo II, por familia de ejercicios. */
import type { TopicLesson } from './types'

const RAD = 'Antes de integrar seno o coseno: **SHIFT MODE 4 (Rad)**. En grados, el resultado sale mal y no avisa.'

export const CALCULO_2: Record<number, TopicLesson> = {
  301: {
    title: 'Antiderivadas y regla de la potencia',
    goals: ['Reconocer una antiderivada como «la derivada al revés».', 'Integrar potencias, sumas y múltiplos.', 'Escribir siempre la constante $+C$.'],
    idea: [
      'Una **antiderivada** de $f$ es una función $F$ cuya derivada es $f$. Integrar es preguntar: *¿qué derivé para obtener esto?*',
      'Como la derivada de una constante es cero, hay infinitas respuestas: todas difieren en una constante. Por eso se escribe $+C$.',
    ],
    keys: [
      { tex: '\\int x^n\\,dx = \\dfrac{x^{n+1}}{n+1} + C,\\quad n\\neq -1', say: 'Sube el exponente en uno y divide por el nuevo exponente.' },
      { tex: '\\int \\dfrac{1}{x}\\,dx = \\ln|x| + C', say: 'El único caso que la regla de la potencia no cubre.' },
      { tex: '\\int [a f(x) \\pm b g(x)]\\,dx = a\\!\\int f\\,dx \\pm b\\!\\int g\\,dx', say: 'Las constantes salen y la suma se integra término a término.' },
    ],
    route: ['Reescribe raíces y fracciones como potencias: $\\sqrt{x}=x^{1/2}$, $\\frac{1}{x^2}=x^{-2}$.', 'Separa la suma en términos.', 'Aplica la regla de la potencia a cada término.', 'Suma $+C$ y vuelve a la forma de raíz si quieres.'],
    boxes: [
      { tone: 'remember', md: 'La integral de un producto **no** es el producto de las integrales. Primero multiplica (expande) y después integra.' },
      { tone: 'tip', label: 'Truco', md: 'Comprueba siempre derivando tu respuesta: si sale el integrando, está bien. Tarda diez segundos.' },
      { tone: 'warn', md: 'Olvidar $+C$ en una integral indefinida es el error más común en el parcial. Escríbela antes de simplificar.' },
      { tone: 'casio', md: 'Para verificar $F$: **SHIFT ∫ (d/dx)**, escribe $F(x)$ y evalúa en $x=2$. Compara con $f(2)$ usando **CALC**.' },
    ],
    sources: ['os1-4.10', 'paul1'],
  },
  304: {
    title: 'Sumas de Riemann: aproximar un área',
    goals: ['Partir un intervalo en $n$ rectángulos de igual ancho.', 'Calcular sumas con extremo izquierdo, derecho y punto medio.', 'Explicar por qué el límite de la suma es la integral.'],
    idea: [
      'El área bajo una curva se **aproxima con rectángulos**: base $\\Delta x$ y altura $f$ en un punto de cada subintervalo. Sumando todos se obtiene una estimación.',
      'Con más rectángulos el error baja. En el límite $n\\to\\infty$ la suma da el área exacta: eso **es** la integral definida.',
    ],
    keys: [
      { tex: '\\Delta x = \\dfrac{b-a}{n}', say: 'Ancho de cada rectángulo.' },
      { tex: 'x_i = a + i\\,\\Delta x', say: 'Extremo derecho del rectángulo $i$.' },
      { tex: 'R_n = \\sum_{i=1}^{n} f(x_i)\\,\\Delta x', say: 'Suma con extremos derechos.' },
    ],
    route: ['Calcula $\\Delta x$.', 'Lista los puntos $x_i$ según la regla pedida (izquierda, derecha o medio).', 'Evalúa $f$ en cada punto.', 'Suma las alturas y multiplica por $\\Delta x$ una sola vez al final.'],
    boxes: [
      { tone: 'idea', md: 'Si $f$ crece, la suma izquierda se queda **corta** y la derecha se **pasa**. Si decrece, al revés.' },
      { tone: 'tip', label: 'Truco', md: 'Multiplica por $\\Delta x$ al final: $\\Delta x\\,(f_1+f_2+\\dots)$. Menos cuentas, menos errores.' },
      { tone: 'warn', md: 'Izquierda usa $i=0,\\dots,n-1$; derecha usa $i=1,\\dots,n$. Mezclarlos suma un rectángulo de más.' },
      { tone: 'casio', md: 'La suma va con **Σ** (**SHIFT** y la tecla $\\log_{\\square}\\square$): escribe $f(a+X\\Delta x)$, luego el inicio y el final de $X$, y multiplica por $\\Delta x$.' },
    ],
    sources: ['os1-5.1', 'paul1'],
  },
  302: {
    title: 'Integral definida y Teorema Fundamental',
    goals: ['Evaluar $\\int_a^b f\\,dx$ con una antiderivada.', 'Leer la integral como área con signo.', 'Usar propiedades de los límites de integración.'],
    idea: [
      'El **Teorema Fundamental** une derivadas e integrales: para el área no hace falta sumar rectángulos; basta una antiderivada $F$ evaluada en los extremos.',
      'La integral cuenta el área **con signo**: lo que está bajo el eje $x$ resta.',
    ],
    keys: [
      { tex: '\\int_a^b f(x)\\,dx = F(b) - F(a)', say: 'Arriba menos abajo, con cualquier antiderivada.' },
      { tex: '\\int_a^a f\\,dx = 0,\\qquad \\int_b^a f\\,dx = -\\int_a^b f\\,dx', say: 'Sin ancho no hay área; invertir los límites cambia el signo.' },
    ],
    route: ['Halla una antiderivada $F$ (sin $+C$: se cancela).', 'Escribe $\\big[F(x)\\big]_a^b$.', 'Evalúa $F(b)$ y $F(a)$ por separado, entre paréntesis.', 'Resta y simplifica.'],
    boxes: [
      { tone: 'remember', md: 'Una integral definida es un **número**, no una función. No lleva $+C$.' },
      { tone: 'warn', md: 'Al restar $F(a)$, el signo menos afecta a **todo** $F(a)$. Usa paréntesis siempre.' },
      { tone: 'idea', md: 'Si el resultado es negativo, la región está sobre todo bajo el eje $x$. No es un error.' },
      { tone: 'casio', md: 'Tecla **∫**: escribe $f(x)$, **▶** límite inferior, **▶** límite superior, **=**. Debe coincidir con tu $F(b)-F(a)$.' },
    ],
    sources: ['os1-5.2', 'os1-5.3', 'casio'],
  },
  303: {
    title: 'Derivar una integral con límite variable',
    goals: ['Aplicar la primera parte del Teorema Fundamental.', 'Usar la regla de la cadena cuando el límite es una función.'],
    idea: [
      'Si el límite superior es variable, la integral define una **función** de ese límite. Derivarla devuelve el integrando evaluado en el límite: integrar y derivar se deshacen.',
      'Si el límite es $g(x)$ en vez de $x$, aparece la regla de la cadena: se multiplica por $g\'(x)$.',
    ],
    keys: [
      { tex: '\\dfrac{d}{dx}\\int_a^{x} f(t)\\,dt = f(x)', say: 'Cambia $t$ por el límite superior.' },
      { tex: '\\dfrac{d}{dx}\\int_a^{g(x)} f(t)\\,dt = f\\big(g(x)\\big)\\,g\'(x)', say: 'Con un límite compuesto, multiplica por su derivada.' },
    ],
    route: ['Comprueba que el límite inferior es una constante (si no, parte la integral).', 'Sustituye $t$ por el límite superior en el integrando.', 'Multiplica por la derivada del límite superior.'],
    boxes: [
      { tone: 'idea', md: 'No hace falta calcular la integral. El teorema evita integrar funciones que no tienen antiderivada simple, como $e^{-t^2}$.' },
      { tone: 'warn', md: 'Si la variable está en el límite **inferior**, invierte los límites y pon un signo menos.' },
      { tone: 'tip', label: 'Truco', md: 'Con variable en ambos límites: $\\int_{h(x)}^{g(x)} = \\int_{c}^{g(x)} - \\int_{c}^{h(x)}$ y derivas cada parte.' },
    ],
    sources: ['os1-5.3', 'paul1'],
  },
  1: {
    title: 'Sustitución (cambio de variable) con una potencia',
    goals: ['Detectar una función y su derivada dentro del integrando.', 'Hacer el cambio $u=g(x)$ y volver a $x$.'],
    idea: [
      'La sustitución es la **regla de la cadena al revés**. Si dentro del integrando aparece una función $g(x)$ y también su derivada $g\'(x)$ (salvo una constante), se nombra $u=g(x)$ y la integral se vuelve simple.',
    ],
    keys: [
      { tex: '\\int f\\big(g(x)\\big)\\,g\'(x)\\,dx = \\int f(u)\\,du', say: 'Con $u=g(x)$ y $du=g\'(x)\\,dx$.' },
      { tex: '\\int u^n\\,du = \\dfrac{u^{n+1}}{n+1} + C', say: 'Después del cambio, casi siempre es una potencia.' },
    ],
    route: ['Elige $u$: lo que está «dentro» (base de la potencia).', 'Deriva: $du = u\'\\,dx$ y despeja $dx$.', 'Reemplaza todo: no puede quedar ninguna $x$.', 'Integra en $u$ y vuelve a $x$.'],
    boxes: [
      { tone: 'tip', label: 'Truco', md: 'Si sobra una constante (por ejemplo $du = 3x^2dx$ y solo tienes $x^2dx$), divide por ella: $x^2dx = \\tfrac13 du$.' },
      { tone: 'warn', md: 'Si después del cambio queda alguna $x$, la $u$ elegida no sirve. Prueba con otra.' },
      { tone: 'remember', md: 'En una integral definida, cambia también los límites: $u(a)$ y $u(b)$. Así no hace falta volver a $x$.' },
      { tone: 'casio', md: 'Comprueba con **SHIFT ∫ (d/dx)** de tu respuesta en $x=1$ y compara con el integrando en $x=1$ (**CALC**).' },
    ],
    sources: ['os1-5.5', 'paul1'],
  },
  2: {
    title: 'Sustitución con raíz',
    goals: ['Elegir $u$ como el radicando.', 'Integrar potencias fraccionarias.'],
    idea: [
      'Cuando una raíz contiene una expresión cuya derivada aparece fuera, se toma $u$ = **lo de adentro de la raíz**. La raíz se vuelve la potencia $u^{1/2}$ y se integra con la regla de la potencia.',
    ],
    keys: [
      { tex: '\\sqrt{u} = u^{1/2},\\qquad \\dfrac{1}{\\sqrt{u}} = u^{-1/2}', say: 'Primero, raíz a potencia.' },
      { tex: '\\int u^{1/2}\\,du = \\tfrac{2}{3}u^{3/2} + C', say: 'Dividir por $\\tfrac32$ es multiplicar por $\\tfrac23$.' },
      { tex: '\\int u^{-1/2}\\,du = 2u^{1/2} + C', say: 'Dividir por $\\tfrac12$ es multiplicar por 2.' },
    ],
    route: ['$u$ = radicando; calcula $du$.', 'Ajusta la constante que falte.', 'Escribe la raíz como potencia e integra.', 'Vuelve a $x$ y reescribe como raíz.'],
    boxes: [
      { tone: 'tip', label: 'Truco', md: 'Dividir por una fracción es multiplicar por su inversa: $\\frac{u^{3/2}}{3/2} = \\frac23 u^{3/2}$.' },
      { tone: 'warn', md: 'Si sobra una $x$ que no es parte de $du$, despéjala de $u$: por ejemplo $u = x+1 \\Rightarrow x = u-1$.' },
      { tone: 'casio', md: 'Integra en un intervalo pequeño con **∫** y compara con $F(b)-F(a)$ de tu respuesta.' },
    ],
    sources: ['os1-5.5', 'paul1'],
  },
  3: {
    title: 'Sustitución con exponencial',
    goals: ['Integrar $e^{u}$ con su derivada.', 'Reconocer integrales que dan logaritmo.'],
    idea: [
      'La exponencial es su propia antiderivada. Si el exponente es una función $g(x)$, se toma $u = g(x)$ y se necesita $g\'(x)$ afuera.',
      'Si el numerador es (casi) la derivada del denominador, la respuesta es un **logaritmo**.',
    ],
    keys: [
      { tex: '\\int e^{u}\\,du = e^{u} + C', say: 'La exponencial no cambia al integrar.' },
      { tex: '\\int \\dfrac{u\'}{u}\\,dx = \\ln|u| + C', say: 'Derivada de abajo arriba: logaritmo.' },
    ],
    route: ['$u$ = el exponente (o el denominador).', 'Calcula $du$ y ajusta la constante.', 'Integra: $e^u$ o $\\ln|u|$.', 'Vuelve a $x$.'],
    boxes: [
      { tone: 'remember', md: '$\\int e^{kx}dx = \\frac1k e^{kx} + C$. Atajo útil: no hace falta escribir la sustitución completa.' },
      { tone: 'warn', md: 'Usa valor absoluto en $\\ln|u|$: el logaritmo solo acepta positivos.' },
      { tone: 'casio', md: '$e^x$ está en **SHIFT ln**. Verifica con **∫** entre 0 y 1.' },
    ],
    sources: ['os1-5.6', 'paul1'],
  },
  4: {
    title: 'Integración por partes',
    goals: ['Reconocer un producto de funciones de distinto tipo.', 'Elegir $u$ con la regla LIATE.', 'Aplicar la fórmula una o dos veces.'],
    idea: [
      'Integrar por partes es la **regla del producto al revés**. Cambia una integral difícil por otra más fácil: se deriva una parte ($u$) y se integra la otra ($dv$).',
      'La clave es elegir bien: $u$ debe simplificarse al derivar y $dv$ debe poder integrarse.',
    ],
    keys: [
      { tex: '\\int u\\,dv = uv - \\int v\\,du', say: 'Producto de las dos, menos la integral cruzada.' },
      { tex: '\\text{LIATE: Log, Inversa trig, Algebraica, Trig, Exponencial}', say: 'Orden para elegir $u$: la primera que aparezca.' },
    ],
    route: ['Elige $u$ con LIATE; el resto es $dv$.', 'Calcula $du$ (derivar) y $v$ (integrar, sin $+C$).', 'Escribe $uv - \\int v\\,du$.', 'Resuelve la nueva integral; si vuelve a ser producto, repite.'],
    boxes: [
      { tone: 'tip', label: 'Truco: tabla', md: 'Con $x^n$ por $e^x$ o seno: deriva $x^n$ hasta 0 en una columna, integra la otra y cruza con signos $+,-,+,\\dots$' },
      { tone: 'idea', md: 'Con $e^x\\sin x$ la integral reaparece tras dos pasos. Pásala al otro lado y despeja.' },
      { tone: 'warn', md: 'El menos de $-\\int v\\,du$ afecta a **toda** la integral. Usa paréntesis.' },
      { tone: 'casio', md: RAD + ' Luego **∫** de 0 a 1 y compara con tu $F(1)-F(0)$.' },
    ],
    sources: ['os2-3.1', 'paul2'],
  },
  5: {
    title: 'Sustitución trigonométrica',
    goals: ['Reconocer las tres formas con raíz de suma o resta de cuadrados.', 'Dibujar el triángulo para volver a $x$.'],
    idea: [
      'Las raíces $\\sqrt{a^2-x^2}$, $\\sqrt{a^2+x^2}$ y $\\sqrt{x^2-a^2}$ se eliminan con una identidad pitagórica. Se cambia $x$ por una función trigonométrica de $\\theta$ y la raíz desaparece.',
    ],
    keys: [
      { tex: '\\sqrt{a^2-x^2}:\\ x = a\\sin\\theta', say: 'Usa $1-\\sin^2\\theta=\\cos^2\\theta$.' },
      { tex: '\\sqrt{a^2+x^2}:\\ x = a\\tan\\theta', say: 'Usa $1+\\tan^2\\theta=\\sec^2\\theta$.' },
      { tex: '\\sqrt{x^2-a^2}:\\ x = a\\sec\\theta', say: 'Usa $\\sec^2\\theta-1=\\tan^2\\theta$.' },
    ],
    route: ['Identifica la forma y el valor de $a$.', 'Sustituye $x$ y $dx$; simplifica la raíz.', 'Integra en $\\theta$.', 'Dibuja el triángulo rectángulo y vuelve a $x$.'],
    boxes: [
      { tone: 'tip', label: 'Truco', md: 'El triángulo sale de la sustitución: si $\\sin\\theta = \\frac{x}{a}$, el cateto opuesto es $x$ y la hipotenusa $a$.' },
      { tone: 'remember', md: '$\\cos^2\\theta = \\frac{1+\\cos 2\\theta}{2}$ y $\\sin^2\\theta = \\frac{1-\\cos2\\theta}{2}$. Casi siempre hacen falta.' },
      { tone: 'warn', md: 'Antes de sustituir, busca una sustitución simple: $\\int x\\sqrt{a^2-x^2}\\,dx$ sale con $u=a^2-x^2$.' },
      { tone: 'casio', md: RAD },
    ],
    sources: ['os2-3.3', 'paul2'],
  },
  6: {
    title: 'Fracciones parciales',
    goals: ['Factorizar el denominador.', 'Plantear y hallar los coeficientes $A$, $B$, ….', 'Integrar cada fracción simple.'],
    idea: [
      'Una fracción de polinomios se **parte en fracciones simples** que se integran con logaritmos o potencias. Es la suma de fracciones, pero al revés.',
      'Funciona si el grado de arriba es menor que el de abajo; si no, primero se divide.',
    ],
    keys: [
      { tex: '\\dfrac{P(x)}{(x-a)(x-b)} = \\dfrac{A}{x-a} + \\dfrac{B}{x-b}', say: 'Un término por cada factor lineal distinto.' },
      { tex: '\\dfrac{P(x)}{(x-a)^2} = \\dfrac{A}{x-a} + \\dfrac{B}{(x-a)^2}', say: 'Factor repetido: una fracción por cada potencia.' },
      { tex: '\\int \\dfrac{A}{x-a}\\,dx = A\\ln|x-a| + C', say: 'Cada fracción lineal da un logaritmo.' },
    ],
    route: ['Si grado(arriba) ≥ grado(abajo), divide.', 'Factoriza el denominador.', 'Plantea las fracciones y multiplica por el denominador común.', 'Halla $A, B$ dando valores a $x$ (las raíces).', 'Integra cada término.'],
    boxes: [
      { tone: 'tip', label: 'Truco: tapar', md: 'Para $\\frac{A}{x-a}$: tapa $(x-a)$ en la fracción original y evalúa lo que queda en $x=a$. Eso es $A$.' },
      { tone: 'warn', md: '$\\int \\frac{1}{(x-a)^2}dx = -\\frac{1}{x-a}$, **no** un logaritmo.' },
      { tone: 'casio', md: 'Para comprobar $A$ y $B$: **MODE 5 (EQN) 1** resuelve el sistema de 2 ecuaciones que obtuviste.' },
    ],
    sources: ['os2-3.4', 'paul2'],
  },
  305: {
    title: 'Potencias de seno y coseno',
    goals: ['Separar un factor cuando una potencia es impar.', 'Bajar potencias pares con ángulo doble.'],
    idea: [
      'La estrategia depende de si los exponentes son **pares o impares**. Con uno impar se guarda un factor para $du$ y el resto se cambia con $\\sin^2+\\cos^2=1$. Si todos son pares, se reducen con las fórmulas de ángulo doble.',
    ],
    keys: [
      { tex: '\\sin^2 x + \\cos^2 x = 1', say: 'Cambia senos por cosenos o al revés.' },
      { tex: '\\sin^2 x = \\tfrac{1-\\cos 2x}{2},\\quad \\cos^2 x = \\tfrac{1+\\cos 2x}{2}', say: 'Bajan la potencia a la mitad.' },
    ],
    route: ['¿Hay potencia impar? Separa un factor: $\\sin^3x = \\sin^2x\\,\\sin x$.', 'Cambia la potencia par restante con la identidad pitagórica.', 'Sustituye $u = \\cos x$ (o $\\sin x$).', 'Si todo es par, usa ángulo doble e integra.'],
    boxes: [
      { tone: 'remember', md: '$\\int \\sin x\\,dx = -\\cos x + C$ y $\\int\\cos x\\,dx = \\sin x + C$. El signo menos va con el coseno.' },
      { tone: 'tip', label: 'Truco', md: 'Impar en seno → $u=\\cos x$. Impar en coseno → $u=\\sin x$. La potencia impar «regala» el $du$.' },
      { tone: 'warn', md: '$\\int \\cos 2x\\,dx = \\tfrac12\\sin 2x$. No olvides el $\\tfrac12$.' },
      { tone: 'casio', md: RAD },
    ],
    sources: ['os2-3.2', 'paul2'],
  },
  306: {
    title: 'Integrales impropias',
    goals: ['Reconocer un límite infinito o una discontinuidad en el intervalo.', 'Escribir la integral como un límite.', 'Decidir si converge o diverge.'],
    idea: [
      'Una integral es **impropia** si el intervalo es infinito o si la función se va al infinito dentro de él. No se evalúa de una vez: se cambia el problema por un **límite**.',
      'Si el límite es un número, la integral **converge**; si no existe o es infinito, **diverge**.',
    ],
    keys: [
      { tex: '\\int_a^{\\infty} f\\,dx = \\lim_{t\\to\\infty}\\int_a^{t} f\\,dx', say: 'Cambia $\\infty$ por $t$ y toma el límite.' },
      { tex: '\\int_1^{\\infty}\\dfrac{dx}{x^p}\\ \\text{converge} \\iff p>1', say: 'La prueba $p$, para comparar.' },
    ],
    route: ['Localiza el problema: $\\pm\\infty$ o un punto donde $f$ explota.', 'Cambia ese extremo por $t$.', 'Integra con $t$ como límite.', 'Calcula el límite y concluye.'],
    boxes: [
      { tone: 'warn', md: 'Revisa el interior del intervalo: $\\int_{-1}^{1}\\frac{dx}{x^2}$ parece normal, pero $x=0$ está adentro. Es impropia y diverge.' },
      { tone: 'remember', md: '$e^{-t}\\to 0$ y $\\frac{1}{t}\\to0$ cuando $t\\to\\infty$; $\\ln t\\to\\infty$.' },
      { tone: 'casio', md: 'La Casio no integra hasta $\\infty$. Prueba $t=10$, $t=50$, $t=100$: si el valor se estabiliza, converge. No es demostración.' },
    ],
    sources: ['os2-3.7', 'paul2'],
  },
  7: {
    title: 'Área entre rectas y parábolas',
    goals: ['Hallar los puntos de corte.', 'Decidir qué curva está arriba.', 'Integrar arriba menos abajo.'],
    idea: [
      'El área entre dos curvas se calcula con rectángulos verticales de altura **arriba menos abajo**. Los límites de integración son los puntos donde las curvas se cortan.',
    ],
    keys: [
      { tex: 'A = \\int_a^b \\big[f(x) - g(x)\\big]\\,dx,\\quad f\\ge g', say: 'Arriba menos abajo, entre los cortes.' },
      { tex: 'f(x) = g(x)', say: 'Iguala las curvas para hallar $a$ y $b$.' },
    ],
    route: ['Iguala las curvas y resuelve: cortes $a$ y $b$.', 'Prueba un punto entre ellos para ver cuál está arriba.', 'Integra arriba menos abajo.', 'El área debe ser positiva.'],
    boxes: [
      { tone: 'tip', label: 'Truco', md: 'Toma $x$ en el medio del intervalo y evalúa ambas curvas. La de mayor valor va arriba.' },
      { tone: 'warn', md: 'Un área negativa significa que invertiste arriba y abajo. Revísalo, no le quites el signo sin pensar.' },
      { tone: 'casio', md: 'Cortes de una parábola y una recta: **MODE 5 (EQN) 3** con la ecuación $ax^2+bx+c=0$ que resulta al igualar.' },
    ],
    sources: ['os1-6.1', 'paul2'],
  },
  8: {
    title: 'Área entre curvas: polinomios y exponenciales',
    goals: ['Partir la región cuando las curvas se cruzan.', 'Integrar polinomios y exponenciales.'],
    idea: [
      'Si las curvas se cruzan dentro del intervalo, **cambian de posición**: la de arriba pasa a estar abajo. Se parte la integral en cada corte y en cada tramo se usa arriba menos abajo.',
    ],
    keys: [
      { tex: 'A = \\int_a^b |f(x)-g(x)|\\,dx', say: 'Con valor absoluto, cada tramo suma positivo.' },
      { tex: 'A = \\int_a^c (f-g)\\,dx + \\int_c^b (g-f)\\,dx', say: 'Si se cruzan en $c$, dos integrales.' },
    ],
    route: ['Encuentra todos los cortes en el intervalo.', 'En cada tramo, decide cuál está arriba.', 'Integra cada tramo por separado.', 'Suma las áreas (todas positivas).'],
    boxes: [
      { tone: 'idea', md: 'Haz un bosquejo rápido. Diez segundos de dibujo evitan el error de signo más común.' },
      { tone: 'warn', md: 'Con exponenciales los cortes pueden no ser exactos. Usa el valor aproximado y dilo.' },
      { tone: 'casio', md: '**SHIFT CALC (SOLVE)** sobre $f(x)-g(x)$ halla un corte desde un valor inicial cercano. Para el área total: **∫** de **SHIFT hyp (Abs)** de $f-g$.' },
    ],
    sources: ['os1-6.1', 'paul2'],
  },
  9: {
    title: 'Área entre curvas trigonométricas',
    goals: ['Hallar cortes de seno y coseno en un intervalo.', 'Integrar funciones trigonométricas con límites en radianes.'],
    idea: [
      'Es el mismo método de área entre curvas, con un cuidado extra: los cortes de seno y coseno se repiten cada período, así que solo se toman los que están **dentro del intervalo** pedido.',
    ],
    keys: [
      { tex: '\\sin x = \\cos x \\iff \\tan x = 1 \\iff x = \\tfrac{\\pi}{4} + k\\pi', say: 'Corte típico, se repite cada $\\pi$.' },
      { tex: '\\int \\sin x\\,dx = -\\cos x + C', say: 'Ojo con el signo.' },
    ],
    route: ['Resuelve $f(x)=g(x)$ y guarda los cortes en el intervalo.', 'Decide arriba y abajo en cada tramo.', 'Integra con límites en radianes.', 'Usa valores exactos: $\\sin\\frac{\\pi}{4} = \\frac{\\sqrt2}{2}$.'],
    boxes: [
      { tone: 'remember', md: '$\\sin 0=0$, $\\sin\\frac{\\pi}{2}=1$, $\\sin\\pi=0$; $\\cos 0=1$, $\\cos\\frac{\\pi}{2}=0$, $\\cos\\pi=-1$.' },
      { tone: 'warn', md: 'Los límites $\\pi/4$ o $\\pi$ son radianes. Nunca escribas 45 o 180 dentro de la integral.' },
      { tone: 'casio', md: RAD + ' $\\pi$ está en **SHIFT ×10ˣ**.' },
    ],
    sources: ['os1-6.1', 'casio'],
  },
  10: {
    title: 'Volumen por discos',
    goals: ['Imaginar el sólido como una pila de discos.', 'Plantear el radio como función de $x$.'],
    idea: [
      'Al girar una región alrededor del eje $x$, cada corte vertical se vuelve un **disco** de radio $R(x)$ y grosor $dx$. Su volumen es $\\pi R^2\\,dx$; sumando todos se obtiene el sólido.',
    ],
    keys: [
      { tex: 'V = \\pi\\int_a^b [R(x)]^2\\,dx', say: 'Área del círculo por grosor, sumado.' },
      { tex: 'R(x) = f(x) - \\text{eje}', say: 'Radio: distancia de la curva al eje de giro.' },
    ],
    route: ['Dibuja la región y el eje de giro.', 'Escribe el radio $R(x)$.', 'Eleva al cuadrado **antes** de integrar.', 'Integra y multiplica por $\\pi$.'],
    boxes: [
      { tone: 'warn', md: '$\\pi\\int R^2$, no $\\pi\\left(\\int R\\right)^2$. El cuadrado va dentro de la integral.' },
      { tone: 'tip', label: 'Truco', md: 'Deja $\\pi$ fuera de la integral hasta el final. Las cuentas quedan más limpias.' },
      { tone: 'casio', md: '**∫** de $\\pi\\,(f(x))^2$ entre $a$ y $b$. Compara con tu resultado exacto en decimal (**S⇔D**).' },
    ],
    sources: ['os1-6.2', 'paul2'],
  },
  11: {
    title: 'Volumen por arandelas',
    goals: ['Reconocer un sólido con hueco.', 'Distinguir radio exterior y radio interior.'],
    idea: [
      'Si la región no toca el eje de giro, cada corte es una **arandela**: un disco grande con un agujero. Su área es la del círculo exterior menos la del interior.',
    ],
    keys: [
      { tex: 'V = \\pi\\int_a^b \\big([R(x)]^2 - [r(x)]^2\\big)\\,dx', say: 'Exterior al cuadrado menos interior al cuadrado.' },
    ],
    route: ['Halla los cortes de las curvas: $a$ y $b$.', 'Radio exterior $R$: la curva más lejana al eje.', 'Radio interior $r$: la más cercana.', 'Integra $R^2 - r^2$ y multiplica por $\\pi$.'],
    boxes: [
      { tone: 'warn', md: '$R^2 - r^2 \\neq (R-r)^2$. Eleva cada radio por separado.' },
      { tone: 'idea', md: 'Si el eje de giro no es $y=0$, mide los radios desde ese eje: por ejemplo $R = f(x) - k$ para el eje $y=k$.' },
      { tone: 'casio', md: '**∫** de $\\pi(R^2 - r^2)$. Si el resultado sale negativo, intercambiaste los radios.' },
    ],
    sources: ['os1-6.2', 'paul2'],
  },
  307: {
    title: 'Longitud de una curva',
    goals: ['Plantear la integral de longitud de arco.', 'Simplificar $1+(f\')^2$ cuando forma un cuadrado perfecto.'],
    idea: [
      'Una curva se aproxima con **segmentos rectos**. Por Pitágoras, cada segmento mide $\\sqrt{dx^2 + dy^2}$. Sumando y tomando el límite se obtiene la longitud exacta.',
    ],
    keys: [
      { tex: 'L = \\int_a^b \\sqrt{1 + [f\'(x)]^2}\\,dx', say: 'Pitágoras con $dy = f\'(x)\\,dx$.' },
    ],
    route: ['Deriva $f$.', 'Calcula $1 + (f\')^2$ y simplifica.', 'Busca un cuadrado perfecto para sacar la raíz.', 'Integra entre $a$ y $b$.'],
    boxes: [
      { tone: 'tip', label: 'Truco', md: 'Los ejercicios de clase suelen estar armados para que $1+(f\')^2 = (\\text{algo})^2$. Si no ves el cuadrado, revisa la derivada.' },
      { tone: 'warn', md: '$\\sqrt{a^2+b^2} \\neq a+b$. La raíz de una suma no se separa.' },
      { tone: 'casio', md: 'Escribe la derivada a mano dentro de **∫**: $\\sqrt{1+(f\'(x))^2}$. La longitud debe ser mayor que la distancia recta entre los extremos.' },
    ],
    sources: ['os1-6.4', 'paul2'],
  },
  308: {
    title: 'Trabajo de una fuerza variable',
    goals: ['Plantear el trabajo como integral de la fuerza.', 'Usar la ley de Hooke en resortes.'],
    idea: [
      'Con fuerza constante, trabajo = fuerza × distancia. Si la fuerza **cambia** con la posición, se parte el recorrido en tramos cortos donde casi no cambia y se suman: eso es una integral.',
    ],
    keys: [
      { tex: 'W = \\int_a^b F(x)\\,dx', say: 'Fuerza a lo largo del camino.' },
      { tex: 'F(x) = kx', say: 'Ley de Hooke: $x$ es lo que se estira desde el reposo.' },
    ],
    route: ['Escribe la fuerza como función de la posición.', 'Con resortes, halla $k$ con el dato dado: $k = F/x$.', 'Fija los límites: posiciones inicial y final, medidas desde el reposo.', 'Integra y pon unidades (J = N·m).'],
    boxes: [
      { tone: 'warn', md: 'Mide $x$ desde la longitud natural del resorte, no desde el suelo ni desde cero centímetros.' },
      { tone: 'remember', md: 'Unidades: centímetros a metros **antes** de integrar. 1 J = 1 N·m.' },
      { tone: 'casio', md: '**∫** de $F(x)$ entre los límites. Útil para comprobar las unidades al final.' },
    ],
    sources: ['os1-6.5', 'paul2'],
  },
  12: {
    title: 'Volumen por tramos con semicircunferencias',
    goals: ['Leer una región formada por varias curvas.', 'Partir el volumen donde cambia la curva.'],
    idea: [
      'Cuando la frontera cambia de fórmula, el radio también cambia. Se divide el intervalo en **tramos** y en cada uno se usa el radio correcto; el volumen total es la suma.',
      'Una semicircunferencia $y = \\sqrt{r^2 - (x-h)^2}$ tiene un radio al cuadrado sin raíz: la integral queda polinómica.',
    ],
    keys: [
      { tex: 'V = \\pi\\int_a^c R_1^2\\,dx + \\pi\\int_c^b R_2^2\\,dx', say: 'Un tramo por cada fórmula.' },
      { tex: '\\Big(\\sqrt{r^2-(x-h)^2}\\Big)^2 = r^2 - (x-h)^2', say: 'Al cuadrado, la raíz desaparece.' },
    ],
    route: ['Dibuja la región y marca dónde cambia la curva.', 'Escribe el radio de cada tramo.', 'Integra cada tramo.', 'Suma y verifica con una forma geométrica conocida (esfera, cilindro).'],
    boxes: [
      { tone: 'idea', md: 'Girar un semicírculo completo da una esfera: $V = \\frac43\\pi r^3$. Sirve para comprobar.' },
      { tone: 'warn', md: 'Desarrolla $(x-h)^2$ con cuidado: $x^2 - 2hx + h^2$.' },
      { tone: 'casio', md: 'Calcula cada tramo con **∫** y súmalos. **S⇔D** convierte tu respuesta exacta para comparar.' },
    ],
    sources: ['os1-6.2', 'paul2'],
  },
  13: {
    title: 'Área y volumen entre parábolas',
    goals: ['Hallar los cortes de dos parábolas.', 'Calcular el área y el volumen de la misma región.'],
    idea: [
      'Una sola región, dos preguntas. Los cortes y la curva de arriba sirven para ambas: el **área** usa $f-g$; el **volumen** por arandelas usa $f^2 - g^2$ (si ambas están del mismo lado del eje).',
    ],
    keys: [
      { tex: 'A = \\int_a^b (f-g)\\,dx', say: 'Área: arriba menos abajo.' },
      { tex: 'V = \\pi\\int_a^b (f^2 - g^2)\\,dx', say: 'Volumen: radios al cuadrado.' },
    ],
    route: ['Iguala las parábolas: cortes $a$ y $b$.', 'Decide cuál está arriba (y cuál más lejos del eje).', 'Calcula el área.', 'Calcula el volumen con arandelas.'],
    boxes: [
      { tone: 'tip', label: 'Truco', md: 'Si la región es simétrica respecto a $x=0$, integra de 0 a $b$ y multiplica por 2.' },
      { tone: 'warn', md: 'Si la región cruza el eje de giro, las arandelas no sirven tal cual. Dibuja antes de plantear.' },
      { tone: 'casio', md: 'Cortes con **MODE 5 (EQN) 3** sobre $f(x)-g(x)=0$. Área y volumen con **∫**.' },
    ],
    sources: ['os1-6.1', 'os1-6.2'],
  },
}
