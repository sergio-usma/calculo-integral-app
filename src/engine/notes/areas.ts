/** Explicación línea a línea de las áreas (familias 7–9): nivel → paso → línea. */
import type { Level } from '../types'
import type { Notes } from './integrals'

const r = String.raw

const setUp = r`**Planteamos el área:** integral entre los cortes de (curva de arriba) menos (curva de abajo), cada una entre paréntesis.`

// ---------------- familia 7
const lines7: Notes = [
  [
    r`**Condición de corte:** donde las gráficas se cruzan, las dos funciones tienen la misma altura.`,
    r`**Reemplazamos** cada función por su expresión.`,
    r`**Despejamos:** juntamos las $x$ en un lado y los números en el otro (al cambiar de lado, cambian de signo).`,
    r`**Dividimos** para hallar $x$ y lo sustituimos en $g$ para obtener la altura $y$ del punto de corte.`,
  ],
  [r`**Límites:** el izquierdo es $x=0$ (frontera de la región) y el derecho es el corte que acabamos de hallar.`],
  [r`**Punto de prueba:** evaluamos las dos funciones en un $x$ interior.`, r`**Comparamos:** la de mayor valor es la de arriba en todo el tramo (no se cruzan dentro).`],
  [setUp, r`**Simplificamos el integrando:** el signo menos cambia todos los términos de $g$; luego sumamos términos semejantes.`],
  [
    r`**Antiderivada:** regla de la potencia en cada término ($x\to\frac{x^{2}}{2}$, una constante $k\to kx$).`,
    r`**Teorema fundamental:** evaluar en el límite superior menos evaluar en $0$ (que da cero).`,
    r`**Resultado:** es positivo, como debe ser un área.`,
  ],
]
const piLines: Notes = [
  [r`**Igualamos las dos funciones.**`, r`**Pasamos $x$ sumando** al otro lado: $\pi=2x$.`, r`**Dividimos entre 2** y calculamos la altura sustituyendo en la recta.`],
  [r`**Límites:** de $x=0$ hasta el corte; $\pi/2$ es un número ($\approx 1.571$).`],
  [r`**Prueba en $x=0$:** $f$ vale $\pi$ y $g$ vale $0$, así que $f$ está arriba.`],
  [r`**Planteamos** arriba menos abajo y combinamos $-x-x=-2x$.`],
  [
    r`**Antiderivada:** la constante $\pi$ se integra como $\pi x$ y $2x$ como $x^{2}$.`,
    r`**Evaluamos en $\pi/2$ y restamos el valor en $0$.** Ojo: $\left(\frac{\pi}{2}\right)^{2}=\frac{\pi^{2}}{4}$.`,
    r`**Restamos fracciones:** $\frac{\pi^{2}}{2}-\frac{\pi^{2}}{4}=\frac{\pi^{2}}{4}$.`,
  ],
]
const parabLine: Notes = [
  [r`**Igualamos parábola y recta.**`, r`**Pasamos todo a un lado** para tener una ecuación igualada a cero.`, r`**Factor común $x$:** está en los dos términos.`, r`**Producto cero:** o $x=0$ o el paréntesis es $0$. Esos son los límites.`],
  [r`**Prueba en un punto intermedio:** calculamos parábola y recta.`, r`**La recta da el valor mayor**, así que va arriba.`],
  [r`**Área:** recta menos parábola, entre los dos cortes.`],
  [
    r`**Antiderivada** término a término con la regla de la potencia.`,
    r`**Evaluamos en los dos límites:** en $0$ todo se anula.`,
    r`**Restamos** $F(b)-F(a)$: ese es el área.`,
  ],
]
const piParab: Notes = [
  [r`**Igualamos** las dos funciones.`, r`**Todo a un lado**, igualado a cero.`, r`**Factor común $x$.** Aquí $\pi$ es un número cualquiera más.`, r`**Soluciones:** $x=0$ y $x=\pi$, los límites.`],
  [r`**En el intervalo, la recta $\pi x$ queda sobre la parábola** (prueba con $x=1$: $\pi>1$).`],
  [r`**Área:** arriba menos abajo, de $0$ a $\pi$.`],
  [
    r`**Antiderivada:** $\pi$ es constante y se conserva.`,
    r`**Evaluamos en $\pi$** ($\pi\cdot\pi^{2}=\pi^{3}$); en $0$ vale cero.`,
    r`**Restamos fracciones** con denominador común $6$: $\frac{3\pi^{3}}{6}-\frac{2\pi^{3}}{6}$.`,
  ],
]
const symParab: Notes = [
  [r`**Igualamos** las dos parábolas.`, r`**Sumamos $x^{2}$** a ambos lados para reunirlas.`, r`**Dividimos** entre el coeficiente de $x^{2}$.`, r`**Raíz cuadrada:** hay dos soluciones, una positiva y una negativa. Son los límites.`],
  [r`**Prueba en $x=0$**, el centro: la función mayor es la de arriba.`],
  [setUp + r` Aquí además agrupamos las $x^{2}$.`],
  [r`**Simetría:** la región es igual a la izquierda y derecha del eje $y$, así que basta integrar de $0$ al corte y duplicar.`],
  [r`**Antiderivada** por la regla de la potencia.`, r`**Sustituimos el límite superior** dentro del corchete; en $0$ no queda nada. No olvides el $2$ de la simetría.`, r`**Operamos las fracciones** y multiplicamos por $2$.`],
]

// ---------------- familia 8
const cubic: Notes = [
  [
    r`**Igualamos** la cúbica y la recta.`,
    r`**Pasamos todo a un lado**; las constantes iguales se cancelan.`,
    r`**Factor común $x$.**`,
    r`**Diferencia de cuadrados:** $x^{2}-k^{2}=(x-k)(x+k)$.`,
    r`**Cada factor igual a cero** da un corte. Hay tres, o sea **dos regiones**.`,
  ],
  [r`**Prueba en el primer tramo:** el signo de $f-g$ es positivo, así que $f$ está arriba.`, r`**Prueba en el segundo tramo:** el signo es negativo, así que ahora $g$ está arriba.`],
  [r`**Primera región:** $f-g$.`, r`**Segunda región:** se invierte la resta, $g-f$, para que el área sea positiva.`],
  [r`**Antiderivada y evaluación en el primer tramo:** el valor en $0$ es cero y se resta el valor en el extremo negativo (al restar un negativo queda positivo).`],
  [r`**Segundo tramo:** evaluamos en el extremo derecho; en $0$ vale cero.`, r`**Área total:** se suman las dos áreas, ambas positivas.`],
]
const parabLine8: Notes = parabLine
const piArea: Notes = piParab
const expArea: Notes = [
  [r`**Igualamos** las dos exponenciales.`, r`**Misma base $e$:** los exponentes deben ser iguales.`, r`**$x=-x$ solo se cumple en $0$**, y $e^{0}=1$.`],
  [r`**Límites:** del corte $x=0$ a la recta $x=1$ que da el enunciado.`],
  [r`**Para $x>0$, $e^{x}$ es mayor que $e^{-x}$**, así que $f$ va arriba.`],
  [r`**Área:** $f-g$ entre $0$ y $1$.`],
  [r`**Antiderivada:** $\int e^{x}=e^{x}$ y $\int e^{-x}=-e^{-x}$; al restar este último queda **más** $e^{-x}$.`],
  [r`**Evaluamos en 1 menos en 0**, usando $e^{0}=1$.`, r`**Simplificamos:** $e^{-1}=\frac1e$ y $1+1=2$.`],
]

// ---------------- familia 9
const shiftPi: Notes = [
  [r`**Fórmula del seno de una resta:** $\sin(\alpha-\beta)=\sin\alpha\cos\beta-\cos\alpha\sin\beta$.`, r`**Valores en $\pi$:** $\cos\pi=-1$ y $\sin\pi=0$, así que queda $-\sin x$.`],
  [r`**Igualamos** y pasamos $g$ al otro lado (al ser negativa, pasa sumando).`, r`**Sumamos los senos semejantes.**`, r`**El seno vale cero** en los múltiplos de $\pi$; usamos dos consecutivos como límites.`],
  [r`**En $(0,\pi)$ el seno es positivo**, mientras $g$ es negativa: $f$ está arriba.`],
  [r`**Arriba menos abajo:** restar un negativo es sumar.`],
  [r`**Antiderivada $-\cos x$** multiplicada por la constante, y evaluación en los límites.`, r`**$\cos\pi=-1$ y $\cos0=1$**: los dos términos resultan positivos.`],
]
const sinCos: Notes = [
  [r`**Igualamos** seno y coseno.`, r`**Dividimos entre $\cos x$:** $\frac{\sin x}{\cos x}=\tan x$.`, r`**La tangente vale 1** en $45^\circ$ y $180^\circ$ después (en radianes).`],
  [r`**Entre esos cortes el seno es mayor que el coseno** (prueba en $x=\pi$: $0>-1$).`],
  [r`**Área:** $f-g$ entre los dos cortes.`],
  [r`**Antiderivada:** $\int\sin=-\cos$ y $\int\cos=\sin$ (restado).`],
  [r`**Evaluamos en el límite superior** (tercer cuadrante: seno y coseno negativos).`, r`**Evaluamos en el límite inferior** (primer cuadrante).`, r`**Restamos:** menos un negativo suma.`],
]
const double: Notes = [
  [
    r`**Igualamos** usando $\sin2x=2\sin x\cos x$.`,
    r`**Todo a un lado.** No dividas entre $\sin x$: perderías soluciones.`,
    r`**Factor común $\sin x$.**`,
    r`**Cada factor igual a cero:** salen los tres cortes del intervalo.`,
  ],
  [r`**Prueba en el primer tramo:** $g$ da mayor.`, r`**Prueba en el segundo tramo:** $f$ da mayor.`],
  [r`**Primera integral:** arriba menos abajo en el primer tramo.`, r`**Segunda integral:** se invierte el orden.`],
  [r`**Antiderivada del primer tramo:** $\int\sin2x=-\frac{\cos2x}{2}$.`, r`**Antiderivada del segundo tramo:** signos opuestos.`],
  [r`**Evaluamos $F_1$ en los dos extremos** con los valores exactos de coseno.`, r`**$A_1=F_1(b)-F_1(a)$.**`],
  [r`**Evaluamos $F_2$ en los dos extremos.**`, r`**$A_2=F_2(b)-F_2(a)$.**`, r`**Sumamos las dos áreas.**`],
]
const shift3: Notes = [
  [
    r`**Igualamos** los dos senos.`,
    r`**Dos ángulos con el mismo seno** pueden ser suplementarios: $\alpha=\pi-\beta$.`,
    r`**Despejamos $x$** y dividimos entre 2.`,
    r`**Los cortes se repiten cada $\pi$**, así que sumamos $\pi$ para el siguiente.`,
  ],
  [r`**Prueba un punto intermedio:** $g$ resulta mayor.`],
  [r`**Área:** $g-f$ entre los dos cortes.`],
  [r`**Antiderivada:** el seno se integra como menos coseno; restar $\sin x$ aporta $+\cos x$.`],
  [r`**Valor en el límite superior** con ángulos notables.`, r`**Valor en el límite inferior.**`, r`**Restamos:** $1-(-1)=2$.`],
]

export const AREA_NOTES: Record<number, Record<Level, Notes>> = {
  7: { T: lines7, G1: lines7, G2: lines7, H1: piLines, H2: symParab },
  8: { T: cubic, G1: cubic, G2: parabLine8, H1: piArea, H2: expArea },
  9: { T: shiftPi, G1: shiftPi, G2: sinCos, H1: double, H2: shift3 },
}

