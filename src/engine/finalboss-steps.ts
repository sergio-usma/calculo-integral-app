/* Final Boss, el procedimiento sin saltos: cada línea con su explicación, como en los ejercicios resueltos. */
import type { Step } from './types'
import type { Axis, Method, Stage } from './finalboss'

const r = String.raw

export interface BossStep extends Step {
  notes: string[]
  /** Qué muestra el dibujo mientras se lee este paso. */
  stage: Stage
}

/** Un paso: cada fila es [línea de LaTeX, su explicación]. */
const S = (title: string, stage: Stage, why: string, rows: [string, string][], extra: Partial<Pick<Step, 'tip' | 'warn' | 'vars'>> = {}): BossStep => ({
  title,
  stage,
  why,
  lines: rows.map(([line]) => line),
  notes: rows.map(([, note]) => note),
  ...extra,
})

export const STATEMENT =
  'La región $R$ está limitada por la parábola $y=4-x^{2}$, la recta $y=4$ y la recta $x=2$. Halla el volumen del sólido que se genera al girar $R$ primero alrededor del eje $X$ y después alrededor del eje $Y$. Describe el procedimiento paso a paso, indica y dibuja el elemento de integración, muestra cada sólido en 3D, compara los resultados y saca conclusiones.'

export const REGION_STEPS: BossStep[] = [
  S('Entender el enunciado', 'region', 'Antes de calcular nada, separa en tu hoja tres cosas: qué curvas encierran la región, alrededor de qué ejes gira y qué te piden.', [
    [r`y=4-x^{2},\qquad y=4,\qquad x=2`, r`**Las tres fronteras** de la región: una curva y dos rectas.`],
    [r`\text{Ejes de giro: primero }X\ (y=0),\ \text{después }Y\ (x=0)`, r`**Dos giros distintos** de la misma región. El eje $X$ es la recta $y=0$ y el eje $Y$ es la recta $x=0$.`],
    [r`\text{Se pide: }V_{x}\ \text{y}\ V_{y}\quad(\text{unidades}^{3})`, r`**Lo que hay que entregar:** dos volúmenes, cada uno en unidades cúbicas.`],
  ], { tip: 'Escribir esto primero evita el error más común: girar alrededor del eje equivocado.' }),
  S('Reconocer la parábola', 'region', 'Una parábola se dibuja sabiendo hacia dónde abre, dónde está su vértice y dónde corta los ejes.', [
    [r`y=4-x^{2}=-x^{2}+4`, r`**La misma expresión reordenada:** primero el término con $x^{2}$ y luego el número.`],
    [r`a=-1<0\ \Rightarrow\ \text{abre hacia abajo}`, r`**El signo del número que multiplica a** $x^{2}$ decide la forma: negativo, abre hacia abajo.`],
    [r`x=0\ \Rightarrow\ y=4-0^{2}=4:\quad(0,\,4)`, r`**Vértice:** como no hay término con $x$ suelta, está sobre el eje $Y$. Se sustituye $x=0$.`],
    [r`0=4-x^{2}`, r`**Cortes con el eje** $X$: ahí la altura vale cero, así que se iguala $y$ a $0$.`],
    [r`x^{2}=4`, r`**Despeje:** se suma $x^{2}$ a los dos lados.`],
    [r`x=\pm 2`, r`**Raíz cuadrada:** hay dos números cuyo cuadrado es $4$. En esta región solo se usa el positivo.`],
  ]),
  S('Reconocer las dos rectas', 'region', 'Una ecuación con una sola letra es una recta paralela a un eje.', [
    [r`y=4\quad\text{(recta horizontal)}`, r`**Todos sus puntos tienen altura** $4$, sin importar la $x$.`],
    [r`x=2\quad\text{(recta vertical)}`, r`**Todos sus puntos están a distancia** $2$ del eje $Y$, sin importar la altura.`],
  ]),
  S('Tabla de valores', 'region', 'Para dibujar la parábola sin calculadora gráfica se calculan algunos puntos entre $x=0$ y $x=2$.', [
    [r`\begin{array}{c|ccccc}x&0&0.5&1&1.5&2\\\hline y&4&3.75&3&1.75&0\end{array}`, r`**La tabla:** arriba los valores de $x$ elegidos y debajo la altura de la parábola en cada uno.`],
    [r`x=0.5:\quad y=4-(0.5)^{2}=4-0.25=3.75`, r`**Cómo se llena una casilla:** primero el cuadrado y después la resta.`],
    [r`x=1:\quad y=4-(1)^{2}=4-1=3`, r`**El punto** $(1,\,3)$, que servirá también para probar qué curva va arriba.`],
    [r`x=\tfrac{3}{2}:\quad y=4-\left(\tfrac{3}{2}\right)^{2}=4-\tfrac{9}{4}=\tfrac{7}{4}`, r`**La curva baja cada vez más rápido** a medida que $x$ crece.`],
  ]),
  S('Trazar la gráfica', 'region', 'Con los puntos ya calculados el dibujo sale en cuatro trazos. Usa la misma escala en los dos ejes.', [
    [r`\text{Ejes }X,\,Y\text{ con la misma escala}`, r`**Escala igual:** si no, las distancias (que serán los radios) se deforman.`],
    [r`(0,4),\ (0.5,3.75),\ (1,3),\ (1.5,1.75),\ (2,0)`, r`**Marca los puntos** de la tabla y únelos con un trazo suave, sin zig-zag.`],
    [r`y=4:\ \text{de }(0,4)\text{ a }(2,4)`, r`**La tapa de arriba:** un segmento horizontal.`],
    [r`x=2:\ \text{de }(2,0)\text{ a }(2,4)`, r`**El borde derecho:** un segmento vertical. Con él queda cerrada la región.`],
  ]),
  S('Corte de la parábola con la recta de arriba', 'region', 'Dos curvas se cortan donde tienen la misma altura: se igualan y se despeja.', [
    [r`4-x^{2}=4`, r`**Igualamos** las dos alturas.`],
    [r`4-x^{2}-4=4-4`, r`**Restamos** $4$ a los dos lados para dejar solo el término con $x$.`],
    [r`-x^{2}=0`, r`**Simplificamos:** a la izquierda se anulan los cuatros.`],
    [r`x=0\ \Rightarrow\ (0,\,4)`, r`**Primera esquina.** Es también el límite izquierdo de la región.`],
  ], { vars: { 'a': '0' } }),
  S('Los otros dos cortes', 'region', 'La recta vertical ya dice la $x$ de sus cortes: solo falta la altura.', [
    [r`x=2\ \Rightarrow\ y=4-(2)^{2}`, r`**Sustituimos** $x=2$ en la parábola, con paréntesis.`],
    [r`y=4-4=0\ \Rightarrow\ (2,\,0)`, r`**Segunda esquina:** la parábola llega al eje $X$ justo en $x=2$.`],
    [r`x=2,\ y=4\ \Rightarrow\ (2,\,4)`, r`**Tercera esquina:** donde se cruzan las dos rectas.`],
  ], { vars: { 'b': '2' } }),
  S('Qué curva va arriba', 'region', 'Se prueba con un número cualquiera entre $0$ y $2$. El resultado vale para todo el tramo, porque las curvas no se cruzan en medio.', [
    [r`x=1\quad\text{(punto de prueba)}`, r`**Un valor cómodo** dentro del intervalo.`],
    [r`\text{recta: }y=4`, r`**Altura de la recta** en ese punto.`],
    [r`\text{parábola: }y=4-1^{2}=3`, r`**Altura de la parábola** en el mismo punto.`],
    [r`4>3`, r`**La recta está más alta:** es el techo y la parábola es el piso.`],
    [r`R:\quad 0\le x\le 2,\quad 4-x^{2}\le y\le 4`, r`**La región descrita en franjas verticales.** Con esto se trabaja cuando el elemento lleva $dx$.`],
  ], { warn: 'La región es la que queda ENTRE la parábola y la recta de arriba, no la que queda debajo de la parábola.' }),
  S('La misma región en franjas horizontales', 'region', 'Para cortar en franjas horizontales hace falta saber $x$ cuando se conoce $y$: se despeja.', [
    [r`y=4-x^{2}`, r`**Partimos** de la parábola.`],
    [r`y+x^{2}=4`, r`**Sumamos** $x^{2}$ a los dos lados.`],
    [r`x^{2}=4-y`, r`**Restamos** $y$ a los dos lados.`],
    [r`x=\pm\sqrt{4-y}`, r`**Raíz cuadrada** en los dos lados.`],
    [r`x=+\sqrt{4-y}`, r`**Signo positivo:** la región está a la derecha del eje $Y$.`],
    [r`y=3:\ \ x=\sqrt{4-3}=1\ \checkmark`, r`**Comprobación:** da el mismo punto $(1,\,3)$ de la tabla.`],
    [r`R:\quad 0\le y\le 4,\quad \sqrt{4-y}\le x\le 2`, r`**La región descrita en franjas horizontales.** Con esto se trabaja cuando el elemento lleva $dy$.`],
  ]),
  S('Área de la región', 'region', 'No la pide el enunciado, pero sirve al final para explicar por qué los volúmenes son distintos.', [
    [r`A=\int_{0}^{2}\left(y_{\text{arriba}}-y_{\text{abajo}}\right)dx`, r`**Área entre curvas:** se suman franjas de altura «techo menos piso».`],
    [r`A=\int_{0}^{2}\left[4-\left(4-x^{2}\right)\right]dx`, r`**Sustituimos** las dos funciones, la de abajo entre paréntesis.`],
    [r`4-\left(4-x^{2}\right)=4-4+x^{2}=x^{2}`, r`**El signo menos cambia los dos signos** del paréntesis y los cuatros se anulan.`],
    [r`A=\int_{0}^{2}x^{2}\,dx=\left[\dfrac{x^{3}}{3}\right]_{0}^{2}`, r`**Regla de la potencia:** sube el exponente en uno y divide entre el nuevo exponente.`],
    [r`A=\dfrac{2^{3}}{3}-\dfrac{0^{3}}{3}=\dfrac{8}{3}\ \text{unidades}^{2}`, r`**Valor arriba menos valor abajo.**`],
  ], { vars: { 'A': r`\dfrac{8}{3}` } }),
]

const X_WASHERS: BossStep[] = [
  S('Dibuja la región y marca el eje', 'region', 'Se gira alrededor del eje $X$. Mira si la región está pegada al eje: de eso depende que el sólido tenga hueco.', [
    [r`0\le x\le 2,\quad 4-x^{2}\le y\le 4`, r`**La región**, descrita en franjas verticales.`],
    [r`\text{Eje de giro: }y=0`, r`**El eje** $X$ es la recta de altura cero. Dibújalo grueso, con una flecha que lo rodee.`],
    [r`\text{Solo toca el eje en }(2,\,0)`, r`**El piso de la región es la parábola**, que está por encima del eje en casi todo el tramo.`],
    [r`\Rightarrow\ \text{hay hueco}`, r`**Entre el eje y la región queda un espacio vacío:** al girar, ese espacio es la cavidad del sólido.`],
  ]),
  S('Dibuja el elemento de integración', 'elemento', 'Se dibuja un rectángulo muy angosto, **perpendicular** al eje de giro. Como el eje es horizontal, el rectángulo va vertical.', [
    [r`x\in[0,\,2]`, r`**Posición:** elige cualquier $x$ de la región; el rectángulo representa a todos.`],
    [r`\text{ancho}=dx`, r`**Grosor muy pequeño:** por eso la variable de la integral será $x$.`],
    [r`\text{extremo de arriba: }(x,\,4)`, r`**Toca el techo**, la recta $y=4$.`],
    [r`\text{extremo de abajo: }(x,\,4-x^{2})`, r`**Toca el piso**, la parábola. No llega al eje.`],
    [r`\text{alto}=4-\left(4-x^{2}\right)=x^{2}`, r`**Largo del rectángulo:** techo menos piso.`],
  ]),
  S('Gira el elemento', 'rebanada', 'Al dar una vuelta completa, cada punto del rectángulo describe una circunferencia alrededor del eje.', [
    [r`(x,\,4)\ \longrightarrow\ \text{circunferencia grande}`, r`**El extremo lejano** dibuja el borde de afuera.`],
    [r`(x,\,4-x^{2})\ \longrightarrow\ \text{circunferencia pequeña}`, r`**El extremo cercano** dibuja el borde del agujero.`],
    [r`\text{Entre las dos: una arandela de grosor }dx`, r`**Una arandela** es un disco con un agujero redondo en el centro, como las de ferretería.`],
  ]),
  S('Los dos radios', 'rebanada', 'Un radio es una distancia desde el eje. En vertical: altura del punto menos altura del eje.', [
    [r`R(x)=y_{\text{arriba}}-y_{\text{eje}}`, r`**Radio exterior:** del eje al extremo lejano.`],
    [r`R(x)=4-0=4`, r`**Es constante:** el borde de afuera del sólido será un cilindro.`],
    [r`r(x)=y_{\text{abajo}}-y_{\text{eje}}`, r`**Radio interior:** del eje al extremo cercano.`],
    [r`r(x)=\left(4-x^{2}\right)-0=4-x^{2}`, r`**Cambia con** $x$: por eso la cavidad es curva.`],
    [r`x=1:\quad R=4,\ \ r=3`, r`**Ejemplo** para comprobar en el dibujo: el interior siempre es menor o igual que el exterior.`],
    [r`x=0:\ r=4=R\qquad x=2:\ r=0`, r`**En los extremos:** al inicio la arandela no tiene grosor radial y al final es un disco completo.`],
  ], { vars: { 'R': '4', 'r': '4-x^{2}' } }),
  S('Volumen de una arandela', 'rebanada', 'Un cilindro mide $\\pi\\,(\\text{radio})^{2}\\cdot(\\text{altura})$. La arandela es un cilindro grande al que se le quita uno pequeño.', [
    [r`V_{\text{cilindro}}=\pi\,(\text{radio})^{2}\,(\text{altura})`, r`**La fórmula de partida.** Aquí la altura del cilindro es el grosor $dx$.`],
    [r`\text{grande: }\pi R^{2}\,dx`, r`**Cilindro completo** de radio $R$.`],
    [r`\text{hueco: }\pi r^{2}\,dx`, r`**Cilindro que falta**, de radio $r$.`],
    [r`dV=\pi R^{2}\,dx-\pi r^{2}\,dx`, r`**Grande menos hueco.**`],
    [r`dV=\pi\left(R^{2}-r^{2}\right)dx`, r`**Factor común** $\pi\,dx$.`],
    [r`dV=\pi\left[4^{2}-\left(4-x^{2}\right)^{2}\right]dx`, r`**Sustituimos** los radios, cada uno completo y con su cuadrado.`],
  ], { warn: 'Es $\\pi\\left(R^{2}-r^{2}\\right)$ y no $\\pi\\left(R-r\\right)^{2}$: primero cada cuadrado, después la resta.' }),
  S('De sumar arandelas a integrar', 'suma', 'El sólido está hecho de muchísimas arandelas. Mueve el control de cantidad y mira cómo la suma se acerca al valor exacto.', [
    [r`V_{x}\approx\sum_{i=1}^{n}\pi\left[16-\left(4-x_{i}^{2}\right)^{2}\right]\Delta x`, r`**Con** $n$ **arandelas:** se calcula cada una y se suman.`],
    [r`\Delta x=\dfrac{2-0}{n}`, r`**Grosor de cada una:** el largo del intervalo repartido en $n$ partes.`],
    [r`n\to\infty:\quad\sum\ \to\ \int,\qquad\Delta x\to dx`, r`**Infinitas arandelas infinitamente delgadas:** la suma se convierte en integral.`],
    [r`V_{x}=\pi\int_{0}^{2}\left[16-\left(4-x^{2}\right)^{2}\right]dx`, r`**Integral planteada.** El $\pi$ es constante y sale fuera; los límites son los de $x$.`],
  ]),
  S('Desarrolla el binomio al cuadrado', 'suma', 'Antes de integrar hay que quitar el paréntesis, con la fórmula del binomio al cuadrado.', [
    [r`(a-b)^{2}=a^{2}-2ab+b^{2}`, r`**La fórmula:** cuadrado del primero, menos el doble producto, más el cuadrado del segundo.`],
    [r`a=4,\qquad b=x^{2}`, r`**Identificamos** las dos partes.`],
    [r`a^{2}=4^{2}=16`, r`**Primer término.**`],
    [r`2ab=2\cdot 4\cdot x^{2}=8x^{2}`, r`**Doble producto.** Es el que más se olvida.`],
    [r`b^{2}=\left(x^{2}\right)^{2}=x^{4}`, r`**Potencia de una potencia:** se multiplican los exponentes.`],
    [r`\left(4-x^{2}\right)^{2}=16-8x^{2}+x^{4}`, r`**Armamos** el resultado con los tres términos.`],
  ]),
  S('Resta y simplifica', 'suma', 'El signo menos que está delante del paréntesis afecta a los tres términos.', [
    [r`16-\left(16-8x^{2}+x^{4}\right)`, r`**Con paréntesis** para no perder signos.`],
    [r`=16-16+8x^{2}-x^{4}`, r`**Quitamos el paréntesis:** cambian los tres signos.`],
    [r`=8x^{2}-x^{4}`, r`**Los** $16$ **se anulan.**`],
    [r`V_{x}=\pi\int_{0}^{2}\left(8x^{2}-x^{4}\right)dx`, r`**La integral queda como un polinomio**, mucho más fácil.`],
  ]),
  S('Integra término a término', 'suma', 'Regla de la potencia: se sube el exponente en uno y se divide entre el nuevo exponente.', [
    [r`\int x^{n}\,dx=\dfrac{x^{n+1}}{n+1}`, r`**La regla** que se usa en los dos términos.`],
    [r`\int 8x^{2}\,dx=8\cdot\dfrac{x^{3}}{3}`, r`**Primer término:** el $8$ acompaña y el exponente pasa de $2$ a $3$.`],
    [r`\int x^{4}\,dx=\dfrac{x^{5}}{5}`, r`**Segundo término:** el exponente pasa de $4$ a $5$.`],
    [r`F(x)=\dfrac{8x^{3}}{3}-\dfrac{x^{5}}{5}`, r`**Antiderivada completa.** En una integral definida no hace falta $+C$.`],
    [r`F'(x)=8x^{2}-x^{4}\ \checkmark`, r`**Comprobación:** al derivar vuelve el integrando.`],
  ]),
  S('Evalúa en los límites', 'solido', 'Teorema fundamental del cálculo: valor de $F$ arriba menos valor de $F$ abajo.', [
    [r`F(2)=\dfrac{8\,(2)^{3}}{3}-\dfrac{(2)^{5}}{5}`, r`**Límite superior:** cada $x$ se cambia por $2$.`],
    [r`(2)^{3}=8,\qquad(2)^{5}=32`, r`**Las potencias** primero.`],
    [r`F(2)=\dfrac{8\cdot 8}{3}-\dfrac{32}{5}=\dfrac{64}{3}-\dfrac{32}{5}`, r`**Multiplicamos** en el primer término.`],
    [r`F(0)=\dfrac{8\,(0)^{3}}{3}-\dfrac{(0)^{5}}{5}=0`, r`**Límite inferior:** todo se anula.`],
  ]),
  S('Suma las fracciones', 'solido', 'Para restar fracciones con distinto denominador se pasan a un denominador común.', [
    [r`V_{x}=\pi\left[F(2)-F(0)\right]=\pi\left(\dfrac{64}{3}-\dfrac{32}{5}\right)`, r`**Planteamos** la resta con el $\pi$ fuera.`],
    [r`\text{mcm}(3,\,5)=15`, r`**Denominador común:** el menor número que dividen $3$ y $5$.`],
    [r`\dfrac{64}{3}=\dfrac{64\cdot 5}{3\cdot 5}=\dfrac{320}{15}`, r`**Primera fracción:** se multiplica arriba y abajo por $5$.`],
    [r`\dfrac{32}{5}=\dfrac{32\cdot 3}{5\cdot 3}=\dfrac{96}{15}`, r`**Segunda fracción:** se multiplica arriba y abajo por $3$.`],
    [r`\dfrac{320}{15}-\dfrac{96}{15}=\dfrac{224}{15}`, r`**Restamos los numeradores;** el denominador se mantiene.`],
  ]),
  S('Respuesta y comprobación', 'solido', 'Escribe el valor exacto, su decimal y las unidades. Después comprueba que tenga sentido.', [
    [r`V_{x}=\dfrac{224\pi}{15}\ \text{unidades}^{3}`, r`**Valor exacto.** Un volumen va en unidades cúbicas.`],
    [r`V_{x}\approx\dfrac{224\cdot 3.14159}{15}\approx 46.91`, r`**Decimal**, para hacerse una idea del tamaño.`],
    [r`\text{cilindro que lo envuelve: }\pi\cdot 4^{2}\cdot 2=32\pi\approx 100.53`, r`**Cota:** el sólido cabe en un cilindro de radio $4$ y largo $2$.`],
    [r`0<46.91<100.53\ \checkmark`, r`**Es positivo y menor que el cilindro:** el resultado es razonable.`],
    [r`\text{hueco: }32\pi-\dfrac{224\pi}{15}=\dfrac{256\pi}{15}\approx 53.62`, r`**Lo que falta** del cilindro es la cavidad: algo más de la mitad.`],
  ], { vars: { 'V_x': r`\dfrac{224\pi}{15}` } }),
]

const X_SHELLS: BossStep[] = [
  S('Otro elemento: franja horizontal', 'elemento', 'Para comprobar, ahora el rectángulo se dibuja **paralelo** al eje de giro.', [
    [r`y\in[0,\,4]`, r`**Posición:** una altura cualquiera de la región.`],
    [r`\text{grosor}=dy`, r`**La variable será** $y$.`],
    [r`\text{extremo izquierdo: }x=\sqrt{4-y}`, r`**Empieza en la parábola** despejada.`],
    [r`\text{extremo derecho: }x=2`, r`**Termina en la recta vertical.**`],
    [r`\text{largo}=2-\sqrt{4-y}`, r`**Derecha menos izquierda.**`],
  ]),
  S('Gira el elemento: una capa cilíndrica', 'rebanada', 'Un rectángulo paralelo al eje, al girar, forma un tubo delgado.', [
    [r`\text{radio}=y-0=y`, r`**Distancia de la franja al eje** $X$: es su altura.`],
    [r`h(y)=2-\sqrt{4-y}`, r`**Largo del tubo:** el de la franja.`],
    [r`\text{espesor de la pared}=dy`, r`**La pared del tubo** es tan delgada como la franja.`],
  ], { vars: { 'h': r`2-\sqrt{4-y}` } }),
  S('Volumen de una capa', 'rebanada', 'Imagina que cortas el tubo a lo largo y lo extiendes: queda casi una lámina rectangular.', [
    [r`\text{largo de la lámina}=2\pi\,(\text{radio})`, r`**Es el perímetro** de la circunferencia.`],
    [r`dV=2\pi\,(\text{radio})\,(h)\,(\text{espesor})`, r`**Volumen de la lámina:** largo por ancho por grosor.`],
    [r`dV=2\pi\,y\left(2-\sqrt{4-y}\right)dy`, r`**Sustituimos** radio, largo y espesor.`],
  ]),
  S('Plantea y separa la integral', 'suma', 'Se suman todas las capas, de $y=0$ a $y=4$.', [
    [r`V_{x}=2\pi\int_{0}^{4}y\left(2-\sqrt{4-y}\right)dy`, r`**Integral planteada**, con $2\pi$ fuera.`],
    [r`y\left(2-\sqrt{4-y}\right)=2y-y\sqrt{4-y}`, r`**Distribuimos** la $y$.`],
    [r`V_{x}=2\pi\left(\int_{0}^{4}2y\,dy-\int_{0}^{4}y\sqrt{4-y}\,dy\right)`, r`**La integral de una resta** es la resta de las integrales.`],
  ]),
  S('La integral fácil', 'suma', 'Regla de la potencia.', [
    [r`\int 2y\,dy=y^{2}`, r`**El** $2$ **se cancela** con el $2$ del nuevo exponente.`],
    [r`\left[y^{2}\right]_{0}^{4}=4^{2}-0^{2}=16`, r`**Arriba menos abajo.**`],
  ]),
  S('La integral con raíz: sustitución', 'suma', 'La raíz estorba. Se llama $u$ a lo que está dentro, y todo, incluidos los límites, se pasa a $u$.', [
    [r`u=4-y`, r`**Cambio de variable:** lo de dentro de la raíz.`],
    [r`y=4-u`, r`**Despejamos** $y$ para reemplazar la que está fuera de la raíz.`],
    [r`du=-dy\ \Rightarrow\ dy=-du`, r`**Diferencial:** al derivar $u$ aparece un signo menos.`],
    [r`y=0\to u=4,\qquad y=4\to u=0`, r`**Límites nuevos:** se calculan con $u=4-y$.`],
    [r`\int_{0}^{4}y\sqrt{4-y}\,dy=\int_{4}^{0}(4-u)\sqrt{u}\,(-du)`, r`**Todo en** $u$.`],
    [r`=\int_{0}^{4}(4-u)\,u^{1/2}\,du`, r`**El signo menos voltea los límites** y la raíz se escribe como potencia.`],
  ]),
  S('Integra en u', 'suma', 'Primero se distribuye y después se aplica la regla de la potencia con exponentes fraccionarios.', [
    [r`(4-u)\,u^{1/2}=4u^{1/2}-u^{3/2}`, r`**Distributiva:** al multiplicar potencias se suman los exponentes.`],
    [r`\int 4u^{1/2}\,du=4\cdot\dfrac{u^{3/2}}{3/2}=\dfrac{8}{3}u^{3/2}`, r`**Dividir entre** $\frac{3}{2}$ es multiplicar por $\frac{2}{3}$.`],
    [r`\int u^{3/2}\,du=\dfrac{u^{5/2}}{5/2}=\dfrac{2}{5}u^{5/2}`, r`**Igual con el otro término.**`],
    [r`G(u)=\dfrac{8}{3}u^{3/2}-\dfrac{2}{5}u^{5/2}`, r`**Antiderivada** en $u$.`],
  ]),
  S('Evalúa en u', 'suma', 'Una potencia con exponente fraccionario es una raíz elevada a un número.', [
    [r`4^{3/2}=\left(\sqrt{4}\right)^{3}=2^{3}=8`, r`**Primero la raíz**, luego la potencia.`],
    [r`4^{5/2}=\left(\sqrt{4}\right)^{5}=2^{5}=32`, r`**Lo mismo** con el exponente $\frac{5}{2}$.`],
    [r`G(4)=\dfrac{64}{3}-\dfrac{64}{5},\qquad G(0)=0`, r`**Sustituimos** las potencias.`],
    [r`\dfrac{64}{3}-\dfrac{64}{5}=\dfrac{320}{15}-\dfrac{192}{15}=\dfrac{128}{15}`, r`**Denominador común** $15$.`],
  ]),
  S('Junta las dos integrales', 'solido', 'Se reemplazan los dos resultados y se multiplica por $2\\pi$.', [
    [r`V_{x}=2\pi\left(16-\dfrac{128}{15}\right)`, r`**La primera integral menos la segunda.**`],
    [r`16=\dfrac{240}{15}`, r`**El entero** escrito con denominador $15$.`],
    [r`\dfrac{240}{15}-\dfrac{128}{15}=\dfrac{112}{15}`, r`**Restamos** numeradores.`],
    [r`V_{x}=2\pi\cdot\dfrac{112}{15}=\dfrac{224\pi}{15}\ \checkmark`, r`**El mismo volumen que con arandelas:** los dos métodos se comprueban entre sí.`],
  ], { vars: { 'V_x': r`\dfrac{224\pi}{15}` } }),
]

const Y_WASHERS: BossStep[] = [
  S('Dibuja la región y marca el eje', 'region', 'Ahora se gira alrededor del eje $Y$. La región no cambia; cambia la recta alrededor de la que da vueltas.', [
    [r`0\le y\le 4,\quad\sqrt{4-y}\le x\le 2`, r`**La región** en franjas horizontales.`],
    [r`\text{Eje de giro: }x=0`, r`**El eje** $Y$ es la recta donde $x$ vale cero.`],
    [r`\text{Solo toca el eje en }(0,\,4)`, r`**A cualquier otra altura** hay distancia entre el eje y la parábola.`],
    [r`\Rightarrow\ \text{hay hueco}`, r`**El sólido tendrá una cavidad**, abierta por debajo.`],
  ]),
  S('Dibuja el elemento de integración', 'elemento', 'Perpendicular al eje de giro. Como el eje es vertical, el rectángulo va horizontal.', [
    [r`y\in[0,\,4]`, r`**Posición:** una altura cualquiera.`],
    [r`\text{alto}=dy`, r`**La variable de la integral** será $y$.`],
    [r`\text{extremo izquierdo: }\left(\sqrt{4-y},\,y\right)`, r`**Empieza en la parábola.**`],
    [r`\text{extremo derecho: }(2,\,y)`, r`**Termina en la recta** $x=2$.`],
    [r`\text{largo}=2-\sqrt{4-y}`, r`**Derecha menos izquierda.**`],
  ]),
  S('Gira el elemento', 'rebanada', 'Cada extremo describe una circunferencia horizontal alrededor del eje $Y$.', [
    [r`(2,\,y)\ \longrightarrow\ \text{circunferencia grande}`, r`**El extremo lejano.**`],
    [r`\left(\sqrt{4-y},\,y\right)\ \longrightarrow\ \text{circunferencia pequeña}`, r`**El extremo cercano.**`],
    [r`\text{Entre las dos: una arandela de grosor }dy`, r`**Arandela acostada**, como un anillo sobre la mesa.`],
  ]),
  S('Los dos radios', 'rebanada', 'Los radios se miden ahora en horizontal: posición del punto menos posición del eje.', [
    [r`R(y)=x_{\text{derecha}}-x_{\text{eje}}`, r`**Radio exterior.**`],
    [r`R(y)=2-0=2`, r`**Constante:** por fuera el sólido es un cilindro.`],
    [r`r(y)=x_{\text{izquierda}}-x_{\text{eje}}`, r`**Radio interior.**`],
    [r`r(y)=\sqrt{4-y}-0=\sqrt{4-y}`, r`**Depende de la altura:** la cavidad es curva.`],
    [r`y=3:\quad R=2,\ \ r=1`, r`**Ejemplo** que puedes ver en el dibujo.`],
    [r`y=0:\ r=2=R\qquad y=4:\ r=0`, r`**Abajo** la pared no tiene grosor y **arriba** la arandela es un disco.`],
  ], { vars: { 'R': '2', 'r': r`\sqrt{4-y}` } }),
  S('Volumen de una arandela', 'rebanada', 'Cilindro grande menos cilindro del hueco, ahora con altura $dy$.', [
    [r`dV=\pi\left(R^{2}-r^{2}\right)dy`, r`**La misma fórmula** de antes, con $dy$.`],
    [r`dV=\pi\left[2^{2}-\left(\sqrt{4-y}\right)^{2}\right]dy`, r`**Sustituimos** los radios.`],
    [r`2^{2}=4`, r`**Cuadrado del radio exterior.**`],
    [r`\left(\sqrt{4-y}\right)^{2}=4-y`, r`**El cuadrado deshace la raíz**, porque lo de dentro no es negativo.`],
    [r`4-(4-y)=4-4+y=y`, r`**El signo menos cambia los dos signos** y los cuatros se anulan.`],
    [r`dV=\pi\,y\,dy`, r`**Queda cortísimo.**`],
  ]),
  S('De sumar arandelas a integrar', 'suma', 'Se apilan las arandelas desde abajo hasta arriba.', [
    [r`V_{y}\approx\sum_{i=1}^{n}\pi\,y_{i}\,\Delta y`, r`**Con** $n$ **arandelas.**`],
    [r`\Delta y=\dfrac{4-0}{n}`, r`**Grosor de cada una.**`],
    [r`V_{y}=\pi\int_{0}^{4}y\,dy`, r`**Con infinitas arandelas**, la integral. Los límites son valores de $y$.`],
  ], { warn: 'Si la variable es $y$, los límites son de $y$: van de $0$ a $4$, no de $0$ a $2$.' }),
  S('Integra', 'suma', 'Regla de la potencia con exponente uno.', [
    [r`\int y\,dy=\dfrac{y^{2}}{2}`, r`**El exponente pasa** de $1$ a $2$ y se divide entre $2$.`],
    [r`F(y)=\dfrac{y^{2}}{2}`, r`**Antiderivada.**`],
    [r`F'(y)=\dfrac{2y}{2}=y\ \checkmark`, r`**Comprobación** derivando.`],
  ]),
  S('Evalúa en los límites', 'solido', 'Valor arriba menos valor abajo, por $\\pi$.', [
    [r`F(4)=\dfrac{4^{2}}{2}=\dfrac{16}{2}=8`, r`**Límite superior.**`],
    [r`F(0)=\dfrac{0^{2}}{2}=0`, r`**Límite inferior.**`],
    [r`V_{y}=\pi\,(8-0)`, r`**Restamos** y multiplicamos por $\pi$.`],
  ]),
  S('Respuesta y comprobación', 'solido', 'Valor exacto, decimal y una revisión de sentido.', [
    [r`V_{y}=8\pi\ \text{unidades}^{3}`, r`**Valor exacto.**`],
    [r`V_{y}\approx 8\cdot 3.14159\approx 25.13`, r`**En decimales**, para comparar con el otro giro.`],
    [r`\text{cilindro que lo envuelve: }\pi\cdot 2^{2}\cdot 4=16\pi\approx 50.27`, r`**Cota:** radio $2$ y alto $4$.`],
    [r`\dfrac{8\pi}{16\pi}=\dfrac{1}{2}`, r`**Ocupa exactamente la mitad** del cilindro; la otra mitad es la cavidad.`],
  ], { vars: { 'V_y': r`8\pi` } }),
]

const Y_SHELLS: BossStep[] = [
  S('Otro elemento: franja vertical', 'elemento', 'Para comprobar, el rectángulo se dibuja **paralelo** al eje $Y$.', [
    [r`x\in[0,\,2]`, r`**Posición** de la franja.`],
    [r`\text{ancho}=dx`, r`**La variable será** $x$.`],
    [r`\text{de }y=4-x^{2}\ \text{a}\ y=4`, r`**Del piso al techo** de la región.`],
  ]),
  S('Gira el elemento: una capa cilíndrica', 'rebanada', 'La franja vertical, al girar alrededor del eje $Y$, forma un tubo de pie.', [
    [r`\text{radio}=x-0=x`, r`**Distancia de la franja al eje** $Y$.`],
    [r`h(x)=4-\left(4-x^{2}\right)`, r`**Alto del tubo:** techo menos piso.`],
    [r`h(x)=4-4+x^{2}=x^{2}`, r`**Simplificamos** quitando el paréntesis.`],
  ], { vars: { 'h': 'x^{2}' } }),
  S('Volumen de una capa', 'rebanada', 'Al desenrollar el tubo queda una lámina: perímetro por alto por grosor.', [
    [r`dV=2\pi\,(\text{radio})\,(h)\,dx`, r`**Fórmula de la capa cilíndrica.**`],
    [r`dV=2\pi\cdot x\cdot x^{2}\,dx`, r`**Sustituimos** radio y alto.`],
    [r`dV=2\pi\,x^{3}\,dx`, r`**Se suman los exponentes:** $x\cdot x^{2}=x^{3}$.`],
  ]),
  S('Plantea e integra', 'suma', 'Se suman los tubos, del eje hacia afuera.', [
    [r`V_{y}=2\pi\int_{0}^{2}x^{3}\,dx`, r`**Integral planteada.**`],
    [r`\int x^{3}\,dx=\dfrac{x^{4}}{4}`, r`**Regla de la potencia.**`],
    [r`F'(x)=\dfrac{4x^{3}}{4}=x^{3}\ \checkmark`, r`**Comprobación** derivando.`],
  ]),
  S('Evalúa y concluye', 'solido', 'Valor arriba menos valor abajo, por $2\\pi$.', [
    [r`F(2)=\dfrac{2^{4}}{4}=\dfrac{16}{4}=4`, r`**Límite superior.**`],
    [r`F(0)=0`, r`**Límite inferior.**`],
    [r`V_{y}=2\pi\,(4-0)=8\pi\ \checkmark`, r`**Coincide** con las arandelas horizontales.`],
  ], { vars: { 'V_y': r`8\pi` } }),
]

export const STEPS: Record<Axis, Record<Method, BossStep[]>> = {
  x: { arandelas: X_WASHERS, capas: X_SHELLS },
  y: { arandelas: Y_WASHERS, capas: Y_SHELLS },
}

export const COMPARE_STEPS: BossStep[] = [
  S('Los dos resultados', 'solido', 'La misma región, dos ejes, dos volúmenes.', [
    [r`V_{x}=\dfrac{224\pi}{15}\approx 46.91`, r`**Giro sobre el eje** $X$.`],
    [r`V_{y}=8\pi\approx 25.13`, r`**Giro sobre el eje** $Y$.`],
  ]),
  S('Cuánto difieren', 'solido', 'Para restar y dividir conviene escribir los dos con el mismo denominador.', [
    [r`8\pi=\dfrac{120\pi}{15}`, r`**El segundo volumen** con denominador $15$.`],
    [r`V_{x}-V_{y}=\dfrac{224\pi-120\pi}{15}=\dfrac{104\pi}{15}\approx 21.78`, r`**Diferencia** en unidades cúbicas.`],
    [r`\dfrac{V_{x}}{V_{y}}=\dfrac{224}{120}`, r`**Cociente:** se cancelan $\pi$ y el $15$.`],
    [r`\dfrac{224}{120}=\dfrac{28}{15}\approx 1.87`, r`**Simplificamos entre** $8$. El primero es cerca de un $87\%$ más grande.`],
  ]),
  S('El centro de la región, en horizontal', 'region', 'El **centroide** es el punto de equilibrio de la región. Su $x$ es el promedio de las posiciones, pesado por la altura de cada franja.', [
    [r`\bar{x}=\dfrac{1}{A}\int_{0}^{2}x\,\left[4-\left(4-x^{2}\right)\right]dx`, r`**Fórmula:** posición por alto de la franja, dividido entre el área.`],
    [r`\bar{x}=\dfrac{1}{A}\int_{0}^{2}x^{3}\,dx`, r`**El alto es** $x^{2}$, y $x\cdot x^{2}=x^{3}$.`],
    [r`\int_{0}^{2}x^{3}\,dx=\left[\dfrac{x^{4}}{4}\right]_{0}^{2}=4`, r`**Integramos y evaluamos.**`],
    [r`\bar{x}=4\div\dfrac{8}{3}=4\cdot\dfrac{3}{8}=\dfrac{3}{2}`, r`**Dividir entre una fracción** es multiplicar por su inversa.`],
  ]),
  S('El centro de la región, en vertical', 'region', 'Cada franja vertical tiene su centro a media altura; por eso aparecen los cuadrados.', [
    [r`\bar{y}=\dfrac{1}{A}\int_{0}^{2}\dfrac{4^{2}-\left(4-x^{2}\right)^{2}}{2}\,dx`, r`**Fórmula:** la mitad de «techo al cuadrado menos piso al cuadrado».`],
    [r`4^{2}-\left(4-x^{2}\right)^{2}=8x^{2}-x^{4}`, r`**Ya se calculó** en el giro sobre el eje $X$.`],
    [r`\int_{0}^{2}\left(8x^{2}-x^{4}\right)dx=\dfrac{224}{15}`, r`**También conocida.**`],
    [r`\bar{y}=\dfrac{1}{2}\cdot\dfrac{224}{15}\cdot\dfrac{3}{8}=\dfrac{14}{5}`, r`**La mitad, dividida entre el área** $\frac{8}{3}$.`],
  ], { vars: { 'A': r`\dfrac{8}{3}` } }),
  S('Teorema de Pappus', 'solido', 'El volumen es el área de la región por el camino que recorre su centroide en una vuelta. El área no cambia: solo cambia la distancia al eje.', [
    [r`V=2\pi\,d\,A`, r`**La distancia** $d$ va del centroide al eje; $2\pi d$ es el recorrido.`],
    [r`V_{x}=2\pi\cdot\dfrac{14}{5}\cdot\dfrac{8}{3}=\dfrac{224\pi}{15}\ \checkmark`, r`**Al eje** $X$ la distancia es $\bar{y}=\frac{14}{5}$.`],
    [r`V_{y}=2\pi\cdot\dfrac{3}{2}\cdot\dfrac{8}{3}=8\pi\ \checkmark`, r`**Al eje** $Y$ la distancia es $\bar{x}=\frac{3}{2}$.`],
    [r`\dfrac{\bar{y}}{\bar{x}}=\dfrac{14}{5}\cdot\dfrac{2}{3}=\dfrac{28}{15}\ \checkmark`, r`**La razón de las distancias** es la razón de los volúmenes.`],
  ]),
]

export const COMPARE_ROWS: { label: string; x: string; y: string }[] = [
  { label: 'Elemento', x: r`\text{arandela vertical, }dx`, y: r`\text{arandela horizontal, }dy` },
  { label: 'Radios', x: r`R=4,\;r=4-x^{2}`, y: r`R=2,\;r=\sqrt{4-y}` },
  { label: 'Integral', x: r`\pi\int_{0}^{2}\left(8x^{2}-x^{4}\right)dx`, y: r`\pi\int_{0}^{4}y\,dy` },
  { label: 'Volumen', x: r`\dfrac{224\pi}{15}\approx 46.91`, y: r`8\pi\approx 25.13` },
  { label: 'Cilindro que lo envuelve', x: r`R=4,\;L=2:\;32\pi`, y: r`R=2,\;L=4:\;16\pi` },
  { label: 'Parte del cilindro que ocupa', x: r`\dfrac{7}{15}\approx 47\%`, y: r`\dfrac{1}{2}=50\%` },
]

export const CONCLUSIONS: string[] = [
  '**La misma región da dos sólidos distintos.** Al girar sobre el eje $X$ el volumen es $\\dfrac{224\\pi}{15}$ y sobre el eje $Y$ es $8\\pi$: el primero es cerca de un $87\\%$ más grande.',
  '**Manda la distancia al eje.** El centro de la región está a $\\frac{14}{5}$ unidades del eje $X$ y a $\\frac{3}{2}$ del eje $Y$. Cuanto más lejos está, más largo es el recorrido y mayor el volumen.',
  '**Las formas son diferentes.** Sobre el eje $X$ sale un tambor corto y ancho, de radio $4$, con un hueco en forma de campana. Sobre el eje $Y$ sale un cuerpo alto y angosto, de radio $2$, con un cuenco tallado por la parábola.',
  '**El elemento se elige según el eje.** Perpendicular al eje forma arandelas; paralelo al eje forma capas cilíndricas. Los dos caminos dan el mismo número, y eso comprueba el resultado.',
  '**Un camino puede ser más corto.** Sobre el eje $X$ las arandelas llevan a un polinomio, mientras que las capas obligan a integrar una raíz. Conviene mirar el integrando antes de escoger.',
]

/** Intento antes de mirar: pistas de menos a más, y los errores que se reconocen por su resultado. */
export const ATTEMPT: Record<Axis, { hints: string[]; slips: [value: number, message: string][] }> = {
  x: {
    hints: [
      'Dibuja la región y el eje $X$. ¿La región está pegada al eje o queda un espacio entre los dos? Dibuja un rectángulo **perpendicular** al eje.',
      'Al girar sale una arandela. Mide desde el eje: el radio exterior llega a la recta $y=4$ y el interior a la parábola.',
      'Plantea $\\pi\\int_{0}^{2}\\left[4^{2}-\\left(4-x^{2}\\right)^{2}\\right]dx$.',
      'Desarrolla el binomio: el integrando queda $8x^{2}-x^{4}$. Integra con la regla de la potencia y evalúa de $0$ a $2$.',
    ],
    slips: [
      [32 * Math.PI, 'Ese es el cilindro completo: falta restar el hueco, $r(x)=4-x^{2}$.'],
      [(32 * Math.PI) / 5, 'Parece que restaste los radios antes de elevar. Es $R^{2}-r^{2}$, no $\\left(R-r\\right)^{2}$.'],
      [(256 * Math.PI) / 15, 'Ese es el volumen del hueco. Se pide el cilindro grande menos el hueco.'],
      [8 * Math.PI, 'Ese es el volumen del otro giro. Aquí el eje es el $X$.'],
    ],
  },
  y: {
    hints: [
      'El eje ahora es vertical. ¿Cómo tiene que ir un rectángulo **perpendicular** a él?',
      'Despeja $x$ de la parábola. Los radios se miden en horizontal desde el eje $Y$.',
      'Los radios son $R=2$ y $r=\\sqrt{4-y}$, y la variable va de $0$ a $4$.',
      'Plantea $\\pi\\int_{0}^{4}\\left[4-(4-y)\\right]dy$ y simplifica antes de integrar.',
    ],
    slips: [
      [16 * Math.PI, 'Ese es el cilindro completo: falta restar el hueco, $r(y)=\\sqrt{4-y}$.'],
      [(8 * Math.PI) / 3, 'Parece que restaste los radios antes de elevar. Es $R^{2}-r^{2}$, no $\\left(R-r\\right)^{2}$.'],
      [(224 * Math.PI) / 15, 'Ese es el volumen del otro giro. Aquí el eje es el $Y$.'],
    ],
  },
}
