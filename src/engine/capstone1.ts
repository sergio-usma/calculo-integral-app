/* Proyecto final de Cálculo I: el estudio completo de f(x) = x²/(x − 1).
   Junta todo el módulo: dominio, límites y asíntotas, derivada por definición y con reglas,
   recta tangente, crecimiento, extremos y concavidad. Todo lo que muestra la sección sale de aquí. */
import type { Step } from './types'

const r = String.raw

/** Un paso: cada fila es [línea de LaTeX, su explicación]. */
const S = (title: string, why: string, rows: [string, string][], extra: Partial<Pick<Step, 'tip' | 'warn'>> = {}): Step => ({
  title,
  why,
  lines: rows.map(([line]) => line),
  notes: rows.map(([, note]) => note),
  ...extra,
})

export const F_EXPR = 'x^2/(x-1)'
export const f = (x: number) => (x * x) / (x - 1)
export const df = (x: number) => (x * (x - 2)) / (x - 1) ** 2
export const d2f = (x: number) => 2 / (x - 1) ** 3
/** Asíntota oblicua y recta tangente en x = 3. */
export const OBLIQUE = (x: number) => x + 1
export const TANGENT_AT = 3
export const tangent = (x: number) => 0.75 * x + 2.25
export const MAX = { x: 0, y: 0 }
export const MIN = { x: 2, y: 4 }

export const STATEMENT_1 =
  'Sea $f(x)=\\dfrac{x^{2}}{x-1}$. Estudia la función completa: dominio, cortes con los ejes, límites y asíntotas; halla su derivada por definición y con la regla del cociente; encuentra la recta tangente en $x=3$, los intervalos de crecimiento, los extremos locales y la concavidad. Traza la gráfica con todo lo anterior, compara lo que aporta cada herramienta y saca conclusiones.'

export const STATEMENT_1_TEX = r`f(x)=\dfrac{x^{2}}{x-1}`

export const FUNCTION_STEPS: Step[] = [
  S('Entender el enunciado', 'Antes de calcular, separa en tu hoja qué función es y qué hay que entregar.', [
    [r`f(x)=\dfrac{x^{2}}{x-1}`, r`**Una función racional:** un polinomio dividido entre otro.`],
    [r`\text{Se pide: dominio, asíntotas, }f',\ \text{extremos, concavidad y tangente en }x=3`, r`**La lista de lo que hay que entregar.** Cada parte del proyecto resuelve una.`],
  ], { tip: 'Con una función racional, lo primero siempre es mirar dónde se anula el denominador.' }),
  S('Dominio', 'Una fracción no existe cuando su denominador vale cero.', [
    [r`x-1=0\ \Rightarrow\ x=1`, r`**El valor prohibido:** se iguala el denominador a cero.`],
    [r`\operatorname{Dom} f=\mathbb{R}\setminus\{1\}=(-\infty,\,1)\cup(1,\,\infty)`, r`**Todos los reales menos el** $1$.`],
  ]),
  S('Cortes con los ejes', 'El corte con el eje $Y$ sale de sustituir $x=0$; los cortes con el eje $X$, de igualar $f(x)$ a cero.', [
    [r`f(0)=\dfrac{0^{2}}{0-1}=0\ \Rightarrow\ (0,\,0)`, r`**Corte con el eje** $Y$.`],
    [r`\dfrac{x^{2}}{x-1}=0\ \Rightarrow\ x^{2}=0\ \Rightarrow\ x=0`, r`**Una fracción vale cero** solo cuando su numerador vale cero.`],
    [r`\text{Único corte: el origen }(0,\,0)`, r`**Los dos cortes coinciden** en el mismo punto.`],
  ]),
  S('Asíntota vertical', 'Cerca del valor prohibido se estudian los dos límites laterales.', [
    [r`\lim_{x\to1^{+}}\dfrac{x^{2}}{x-1}=\dfrac{1}{0^{+}}=+\infty`, r`**Por la derecha** el numerador se acerca a $1$ y el denominador es positivo y muy pequeño.`],
    [r`\lim_{x\to1^{-}}\dfrac{x^{2}}{x-1}=\dfrac{1}{0^{-}}=-\infty`, r`**Por la izquierda** el denominador es negativo y muy pequeño: el cociente se va a menos infinito.`],
    [r`x=1\ \text{es asíntota vertical}`, r`**Los límites laterales son infinitos:** la gráfica sube y baja sin tocar la recta.`],
  ], { tip: 'Compruébalo con números: $f(1.01)=102.01$ y $f(0.99)=-98.01$.' }),
  S('Comportamiento al infinito', 'El grado de arriba es uno más que el de abajo: la división de polinomios dice a qué recta se acerca la gráfica.', [
    [r`x^{2}=(x-1)(x+1)+1`, r`**División de polinomios:** cociente $x+1$ y residuo $1$, porque $(x-1)(x+1)=x^{2}-1$.`],
    [r`f(x)=x+1+\dfrac{1}{x-1}`, r`**La misma función, separada** en una recta más una fracción.`],
    [r`\lim_{x\to\pm\infty}\dfrac{1}{x-1}=0`, r`**La fracción se apaga:** $1$ entre un número enorme es casi $0$.`],
    [r`y=x+1\ \text{es asíntota oblicua}`, r`**Lejos del origen** la gráfica se pega a la recta $y=x+1$.`],
    [r`\lim_{x\to+\infty}f(x)=+\infty,\qquad\lim_{x\to-\infty}f(x)=-\infty`, r`**No hay asíntota horizontal:** la función crece sin tope hacia los dos lados.`],
  ]),
]

export const DERIVATIVE_STEPS: Step[] = [
  S('Derivada por definición', 'La derivada es el límite de la pendiente de la secante. Con la forma separada $f(x)=x+1+\\dfrac{1}{x-1}$ el álgebra es más corta.', [
    [r`f'(x)=\lim_{h\to0}\dfrac{f(x+h)-f(x)}{h}`, r`**La definición:** la pendiente de la secante cuando el segundo punto se acerca al primero.`],
    [r`f(x+h)-f(x)=h+\dfrac{1}{x+h-1}-\dfrac{1}{x-1}`, r`**Restamos:** el $+1$ se cancela y de las $x$ queda solo $h$.`],
    [r`\dfrac{1}{x+h-1}-\dfrac{1}{x-1}=\dfrac{(x-1)-(x+h-1)}{(x+h-1)(x-1)}=\dfrac{-h}{(x+h-1)(x-1)}`, r`**Resta de fracciones** con denominador común.`],
    [r`\dfrac{f(x+h)-f(x)}{h}=1-\dfrac{1}{(x+h-1)(x-1)}`, r`**Dividimos entre** $h$: se cancela en los dos términos.`],
    [r`f'(x)=1-\dfrac{1}{(x-1)^{2}}`, r`**Hacemos** $h\to0$: ya no hay división entre cero y se puede sustituir.`],
  ]),
  S('Con la regla del cociente', 'La regla da el mismo resultado sin límites. Sirve para comprobar el camino largo.', [
    [r`\left(\dfrac{u}{v}\right)'=\dfrac{u'v-uv'}{v^{2}}`, r`**La regla**, con $u=x^{2}$ y $v=x-1$.`],
    [r`f'(x)=\dfrac{2x(x-1)-x^{2}\cdot 1}{(x-1)^{2}}`, r`**Sustituimos** $u'=2x$ y $v'=1$.`],
    [r`f'(x)=\dfrac{2x^{2}-2x-x^{2}}{(x-1)^{2}}=\dfrac{x^{2}-2x}{(x-1)^{2}}`, r`**Desarrollamos y juntamos** términos semejantes.`],
    [r`f'(x)=\dfrac{x(x-2)}{(x-1)^{2}}`, r`**Factorizamos:** así se ven de inmediato dónde se anula.`],
    [r`1-\dfrac{1}{(x-1)^{2}}=\dfrac{(x-1)^{2}-1}{(x-1)^{2}}=\dfrac{x^{2}-2x}{(x-1)^{2}}\ \checkmark`, r`**Los dos caminos coinciden.**`],
  ], { warn: 'En el numerador va una resta y el orden importa: primero $u\'v$, después $uv\'$.' }),
  S('Recta tangente en x = 3', 'La tangente pasa por el punto de la curva y tiene por pendiente la derivada en ese punto.', [
    [r`f(3)=\dfrac{9}{3-1}=\dfrac{9}{2}`, r`**El punto de tangencia:** $\left(3,\,\frac{9}{2}\right)$.`],
    [r`m=f'(3)=\dfrac{3\,(3-2)}{(3-1)^{2}}=\dfrac{3}{4}`, r`**La pendiente** es la derivada evaluada en $x=3$.`],
    [r`y-\dfrac{9}{2}=\dfrac{3}{4}\,(x-3)`, r`**Forma punto-pendiente.**`],
    [r`y=\dfrac{3}{4}x+\dfrac{9}{4}`, r`**Despejamos:** $\frac{9}{2}-\frac{9}{4}=\frac{9}{4}$.`],
    [r`\text{Normal: }y=-\dfrac{4}{3}x+\dfrac{17}{2}`, r`**La normal** es perpendicular: su pendiente es $-\frac{1}{m}=-\frac{4}{3}$, y pasa por el mismo punto.`],
  ]),
]

export const SHAPE_STEPS: Step[] = [
  S('Puntos críticos', 'Los extremos locales solo pueden estar donde la derivada vale cero o no existe dentro del dominio.', [
    [r`f'(x)=0\ \Rightarrow\ x(x-2)=0`, r`**Una fracción vale cero** cuando su numerador vale cero.`],
    [r`x=0\quad\text{o}\quad x=2`, r`**Producto igual a cero:** alguno de los factores vale cero.`],
    [r`x=1\ \text{no es crítico: no está en el dominio}`, r`**Ahí no hay punto**, aunque la derivada no exista.`],
  ]),
  S('Signo de la derivada', 'Con los críticos y la asíntota se parte la recta en intervalos; en cada uno se prueba el signo de cada factor.', [
    [r`\begin{array}{c|cccc}&(-\infty,0)&(0,1)&(1,2)&(2,\infty)\\\hline x&-&+&+&+\\x-2&-&-&-&+\\(x-1)^{2}&+&+&+&+\\\hline f'(x)&+&-&-&+\end{array}`, r`**Tabla de signos:** el cuadrado nunca es negativo, así que mandan $x$ y $x-2$.`],
    [r`f\ \text{crece en }(-\infty,\,0)\ \text{y en }(2,\,\infty)`, r`**Derivada positiva:** la gráfica sube.`],
    [r`f\ \text{decrece en }(0,\,1)\ \text{y en }(1,\,2)`, r`**Derivada negativa:** la gráfica baja.`],
  ]),
  S('Extremos locales', 'Un extremo local está donde la derivada cambia de signo.', [
    [r`x=0:\ f'\ \text{pasa de }+\text{ a }-\ \Rightarrow\ \text{máximo local}`, r`**Sube y luego baja:** una cima.`],
    [r`f(0)=0:\quad\text{máximo local en }(0,\,0)`, r`**La altura de la cima.**`],
    [r`x=2:\ f'\ \text{pasa de }-\text{ a }+\ \Rightarrow\ \text{mínimo local}`, r`**Baja y luego sube:** un valle.`],
    [r`f(2)=\dfrac{2^{2}}{2-1}=4:\quad\text{mínimo local en }(2,\,4)`, r`**La altura del valle.**`],
  ], { tip: 'El máximo local ($0$) queda por debajo del mínimo local ($4$): están en ramas distintas, separadas por la asíntota.' }),
  S('Segunda derivada', 'Para derivar otra vez conviene la forma $f\'(x)=1-(x-1)^{-2}$.', [
    [r`f'(x)=1-(x-1)^{-2}`, r`**Exponente negativo** en vez de fracción.`],
    [r`f''(x)=2\,(x-1)^{-3}=\dfrac{2}{(x-1)^{3}}`, r`**Potencia y cadena:** el $-2$ baja multiplicando y el exponente pasa a $-3$.`],
    [r`f''(2)=2>0\ \Rightarrow\ \text{mínimo}\ \checkmark,\qquad f''(0)=-2<0\ \Rightarrow\ \text{máximo}\ \checkmark`, r`**Criterio de la segunda derivada:** confirma la tabla de signos.`],
  ]),
  S('Concavidad', 'El signo de $f\'\'$ dice hacia dónde se curva la gráfica.', [
    [r`x<1:\ (x-1)^{3}<0\ \Rightarrow\ f''(x)<0`, r`**Cóncava hacia abajo** a la izquierda de la asíntota.`],
    [r`x>1:\ (x-1)^{3}>0\ \Rightarrow\ f''(x)>0`, r`**Cóncava hacia arriba** a la derecha.`],
    [r`\text{Sin inflexión: }f''\ \text{cambia de signo solo en }x=1\notin\operatorname{Dom} f`, r`**La concavidad cambia, pero no hay un punto** de la gráfica donde ocurra.`],
  ]),
]

export const SUMMARY_STEPS: Step[] = [
  S('Arriba o abajo de la asíntota oblicua', 'La diferencia entre la curva y la asíntota dice de qué lado va cada rama.', [
    [r`f(x)-(x+1)=\dfrac{1}{x-1}`, r`**La distancia vertical** entre la curva y la recta.`],
    [r`x>1:\ \dfrac{1}{x-1}>0\ \Rightarrow\ \text{la curva va encima}`, r`**Rama derecha:** por encima de $y=x+1$.`],
    [r`x<1:\ \dfrac{1}{x-1}<0\ \Rightarrow\ \text{la curva va debajo}`, r`**Rama izquierda:** por debajo.`],
    [r`f(5)=\dfrac{25}{4}=6.25>6,\qquad f(-3)=-\dfrac{9}{4}=-2.25<-2`, r`**Comprobación con números:** la recta da $6$ y $-2$.`],
  ]),
  S('Puntos para trazar', 'Con unos pocos valores la gráfica sale en dos trazos, uno por rama.', [
    [r`\begin{array}{c|cccccc}x&-3&-1&0&\tfrac{3}{2}&2&3\\\hline f(x)&-\tfrac{9}{4}&-\tfrac{1}{2}&0&\tfrac{9}{2}&4&\tfrac{9}{2}\end{array}`, r`**La tabla:** se sustituye cada $x$ en $\frac{x^{2}}{x-1}$.`],
    [r`f\!\left(\tfrac{3}{2}\right)=\dfrac{9/4}{1/2}=\dfrac{9}{2}`, r`**Dividir entre una fracción** es multiplicar por su inversa.`],
  ]),
  S('Lo que aporta cada herramienta', 'Cada idea del módulo responde una pregunta distinta sobre la misma gráfica.', [
    [r`\text{Límites}\ \to\ \text{asíntotas }x=1\ \text{y}\ y=x+1`, r`**El esqueleto** de la gráfica.`],
    [r`f'\ \to\ \text{crecimiento, extremos y tangente}`, r`**Hacia dónde va** y con qué inclinación.`],
    [r`f''\ \to\ \text{concavidad}`, r`**Cómo se curva.**`],
  ]),
]

export const SUMMARY_ROWS: { label: string; tex: string }[] = [
  { label: 'Dominio', tex: r`\mathbb{R}\setminus\{1\}` },
  { label: 'Cortes', tex: r`(0,\,0)` },
  { label: 'Asíntotas', tex: r`x=1,\quad y=x+1` },
  { label: 'Derivada', tex: r`f'(x)=\dfrac{x(x-2)}{(x-1)^{2}}` },
  { label: 'Máximo local', tex: r`(0,\,0)` },
  { label: 'Mínimo local', tex: r`(2,\,4)` },
  { label: 'Concavidad', tex: r`\text{abajo en }(-\infty,1),\ \text{arriba en }(1,\infty)` },
  { label: 'Tangente en x = 3', tex: r`y=\tfrac{3}{4}x+\tfrac{9}{4}` },
]

export const CONCLUSIONS_1: string[] = [
  '**Los límites dibujan el esqueleto.** Antes de derivar ya se sabe que hay una asíntota vertical en $x=1$ y una oblicua $y=x+1$: la gráfica tiene dos ramas que se pegan a esas rectas.',
  '**La definición y la regla del cociente dan lo mismo.** $1-\\dfrac{1}{(x-1)^{2}}$ y $\\dfrac{x(x-2)}{(x-1)^{2}}$ son la misma derivada escrita de dos maneras: la regla es más corta y la definición explica de dónde sale.',
  '**Un máximo local puede quedar por debajo de un mínimo local.** El máximo $(0,0)$ está más abajo que el mínimo $(2,4)$ porque viven en ramas distintas: «local» quiere decir comparado con los vecinos.',
  '**La concavidad cambia sin punto de inflexión.** $f\'\'$ cambia de signo en $x=1$, pero ese valor no está en el dominio.',
  '**La tangente es la mejor recta cerca del punto.** En $x=3$, la recta $y=\\dfrac{3}{4}x+\\dfrac{9}{4}$ da $4.575$ en $x=3.1$, y la función da $f(3.1)\\approx 4.576$.',
]

/** Intento antes de mirar, para la derivada y para los extremos. */
export const ATTEMPT_1 = {
  slope: {
    value: 0.75,
    hints: [
      'La pendiente de la tangente es $f\'(3)$. Primero deriva $f$.',
      'Usa la regla del cociente con $u=x^{2}$ y $v=x-1$.',
      '$f\'(x)=\\dfrac{2x(x-1)-x^{2}}{(x-1)^{2}}$. Simplifica el numerador antes de sustituir.',
      'Sustituye $x=3$ en $f\'(x)=\\dfrac{x(x-2)}{(x-1)^{2}}$.',
    ],
    slips: [
      [4.5, 'Ese es $f(3)$, la altura del punto. Se pide la pendiente: la derivada en $x=3$.'],
      [1.5, 'Parece que no elevaste al cuadrado el denominador: en la regla del cociente va $v^{2}=(x-1)^{2}$.'],
      [5.25, 'En el numerador de la regla del cociente va una resta, $u\'v-uv\'$, no una suma.'],
      [-0.75, 'El orden importa: es $u\'v-uv\'$. Con el orden al revés sale el signo contrario.'],
      [2.25, 'Ese es el corte de la tangente con el eje $Y$. Se pide la pendiente.'],
    ] as [number, string][],
  },
  min: {
    value: 4,
    hints: [
      'Los extremos están donde $f\'(x)=0$. Usa $f\'(x)=\\dfrac{x(x-2)}{(x-1)^{2}}$.',
      'Los candidatos son $x=0$ y $x=2$. Mira el signo de $f\'$ a cada lado de cada uno.',
      'En $x=2$ la derivada pasa de negativa a positiva: es un mínimo. Calcula $f(2)$.',
    ],
    slips: [
      [2, 'Ese es el $x$ donde está el mínimo. Se pide el valor: $f(2)$.'],
      [0, 'En $x=0$ hay un máximo local, no un mínimo: allí $f\'$ pasa de positiva a negativa.'],
      [-4, 'Revisa el signo: $f(2)=\\dfrac{2^{2}}{2-1}$.'],
    ] as [number, string][],
  },
}

/** Órdenes de GeoGebra (en inglés, como pide su API). */
export const GGB_1 = [
  'f(x) = x^2 / (x - 1)',
  'av: x = 1',
  'ao: y = x + 1',
  't: y = 3/4 x + 9/4',
  'Máx = (0, 0)',
  'Mín = (2, 4)',
  'T = (3, 9/2)',
  'SetColor(f, "#2f6bd8")',
  'SetLineThickness(f, 7)',
  'SetColor(av, "#6b7686")',
  'SetLineStyle(av, 1)',
  'SetColor(ao, "#1f9d8b")',
  'SetLineStyle(ao, 1)',
  'SetColor(t, "#d6453d")',
]
