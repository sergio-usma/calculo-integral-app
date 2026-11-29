/** Reglas línea a línea de fracciones parciales (familia 6) y del parcial final (12 y 13). */
import type { Explainer } from './volumes'

const r = String.raw

export const PF_RULES: [RegExp, Explainer][] = [
  [/fracción propia\?|Revisar que sea/, [r`**Comparamos grados:** el numerador tiene menor grado que el denominador, así que se puede descomponer sin dividir antes.`]],
  [/impropia/, [r`**División de polinomios:** como el numerador no tiene menor grado, sacamos la parte entera y dejamos un residuo que sí es una fracción propia.`]],
  [/Factorizar/, [r`**Factorizamos el denominador:** cada factor lineal será el denominador de una fracción simple. Compruébalo multiplicando los factores.`]],
  [/Plantear la descomposición/, [r`**Proponemos la descomposición:** una fracción por cada factor, con un número desconocido ($A$, $B$, …) arriba.`]],
  [/Quitar denominadores/, [r`**Multiplicamos ambos lados por el denominador completo.** En cada fracción se cancela su propio factor y quedan los demás. Si el denominador tenía un signo menos, pasa al numerador.`]],
  [/Hallar/, (line) => {
    const x = /x=(-?\d+)/.exec(line)?.[1]
    return x === undefined ? '' : r`**Elegimos $x=${x}$** porque anula todos los factores menos uno: solo sobrevive una letra y la despejamos dividiendo.`
  }],
  [/Comprobar con un sistema/, [
    r`**Comparamos los coeficientes de $x$** a ambos lados: primera ecuación.`,
    r`**Comparamos los términos independientes:** segunda ecuación.`,
    r`**Sumamos las ecuaciones** para eliminar $B$, hallamos $A$ y luego $B$. Coinciden con el método anterior.`,
  ]],
  [/Reescribir e integrar/, [
    r`**Dos integrales básicas:** en $\frac{1}{1-x}$ el signo menos de $-x$ obliga a poner un menos delante del logaritmo; en $\frac{1}{1+x}$ no.`,
    r`**Reemplazamos $A$ y $B$** multiplicando cada logaritmo, y agregamos $C$.`,
  ]],
  [/Reescribir la integral/, [r`**Sustituimos los valores hallados:** la fracción difícil se convierte en una suma de fracciones sencillas (más la parte entera, si la había).`]],
  [/Integrar con logaritmos/, [r`**Cada $\frac{1}{x-a}$ se integra como $\ln|x-a|$** y conserva su coeficiente; una constante se integra como constante por $x$. Al final, $+C$.`]],
]

/** Líneas "F(b)=…", "F(a)=…" y "V_i = π[…]" de los tramos del ejercicio de semicircunferencias. */
const piece: Explainer = [
  r`**Integral de este tramo,** con sus límites y su integrando ya sin raíces.`,
  r`**Antiderivada término a término:** una constante gana una $x$, y una potencia sube 1 grado y se divide entre el nuevo exponente.`,
  r`**Evaluamos en el límite superior:** reemplazamos $x$ (entre paréntesis si es negativo) y simplificamos la fracción.`,
  r`**Evaluamos en el límite inferior** de la misma forma, cuidando los signos de las potencias impares.`,
  r`**Restamos $F(b)-F(a)$** y multiplicamos por $\pi$: es el volumen de este tramo.`,
]

export const SEMI_RULES: [RegExp, Explainer][] = [
  [/Entender/, [
    r`**Primera frontera:** la semicircunferencia grande.`,
    r`**Segunda frontera:** la semicircunferencia pequeña.`,
    r`**Tercera frontera:** el eje $x$, que además es el eje de giro.`,
  ]],
  [/Reconocer las curvas/, (_l, i) => [
    r`**Elevamos al cuadrado** la función $f$ para quitar la raíz.`,
    r`**Reunimos los términos:** es una circunferencia; leemos su centro y radio (solo la mitad superior, porque la raíz no es negativa).`,
    r`**Repetimos con $g$:** elevamos al cuadrado.`,
    r`**Circunferencia de $g$:** su centro y su radio, menor que el de $f$.`,
  ][i] ?? ''],
  [/corte con el eje X/, (line) =>
    /^f/.test(line) ? r`**¿Dónde toca $f$ al eje?** Altura cero; al sacar raíz salen dos puntos: centro menos radio y centro más radio.`
      : /^g/.test(line) ? r`**¿Dónde toca $g$ al eje?** Igual procedimiento: son los extremos del hueco.`
        : r`**Frontera extra:** la recta vertical del enunciado recorta la región.`],
  [/Tabla de valores/, [r`**Cada columna es un punto.** Calculamos $f$ y $g$ en enteros; la raya indica que la raíz sería de un negativo y la curva no existe ahí.`]],
  [/Construir la gráfica/, [
    r`**Zona con hueco:** en este intervalo la región está entre las dos curvas.`,
    r`**Zonas sin hueco:** en el resto la región baja hasta el eje $x$.`,
  ]],
  [/disco o arandela/, (line) =>
    /ARANDELA/.test(line) ? r`**Tramo central:** el rectángulo va de $g$ a $f$ sin llegar al eje; al girar forma una **arandela**.`
      : r`**Tramo lateral:** el rectángulo va desde el eje hasta $f$; al girar forma un **disco** macizo.`],
  [/Volumen del elemento/, [
    r`**Disco:** área del círculo ($\pi$ por radio al cuadrado) por el grosor $dx$.`,
    r`**Arandela:** círculo grande menos círculo del hueco, por el grosor $dx$.`,
  ]],
  [/Plantear la integral/, [r`**Sumamos todos los tramos:** una integral por cada uno, con sus límites y su integrando.`]],
  [/Integrando de los discos/, [r`**La raíz y el cuadrado se cancelan:** queda el radicando, un polinomio.`]],
  [/Radios al cuadrado/, (line) =>
    /^R\(x\)/.test(line) ? r`**Radio exterior al cuadrado:** desaparece la raíz de $f$.`
      : /^r\(x\)/.test(line) ? r`**Radio interior al cuadrado:** desaparece la raíz de $g$.`
        : /^R\^\{2\}-r\^\{2\}=\\left/.test(line) ? r`**Restamos exterior menos interior,** cada uno entre paréntesis.`
          : /^R\^\{2\}-r\^\{2\}=/.test(line) ? r`**Simplificamos:** el menos cambia los signos del segundo paréntesis y se cancelan los términos iguales.`
            : r`**Desarrollamos el binomio** del centro desplazado: $(a+b)^2=a^2+2ab+b^2$.`],
  [/Resolver la integral/, piece],
  [/Sumar los tramos/, [
    r`**El total es la suma** de los volúmenes de los tramos.`,
    r`**Reemplazamos** cada volumen por su valor.`,
    r`**Sumamos las fracciones** (mismo denominador) y conservamos $\pi$.`,
    r`**Aproximación decimal** para comprobar con la calculadora.`,
  ]],
  [/geometría/, [r`**Contraste:** esfera grande menos esfera pequeña (o sus mitades) da exactamente lo mismo que la integral.`]],
  [/Respuesta final/, [r`**Respuesta:** valor exacto, unidades cúbicas y decimal.`]],
]

export const PARAB_RULES: [RegExp, Explainer][] = [
  [/Entender/, [r`**Primera curva** del enunciado.`, r`**Segunda curva** del enunciado.`, r`**Se piden dos cosas:** área (unidades cuadradas) y volumen (unidades cúbicas).`]],
  [/Reconocer las curvas/, [
    r`**$f$:** el coeficiente de $x^2$ es positivo, abre hacia arriba; el número suelto da la altura de su vértice.`,
    r`**$G$:** el coeficiente de $x^2$ es negativo, abre hacia abajo; ese es su punto más alto.`,
  ]],
  [/Puntos de corte/, (line, i) => {
    if (i === 0) return r`**Condición de corte:** en un cruce las dos curvas tienen la misma altura.`
    if (/\\pm/.test(line)) return r`**Raíz cuadrada en ambos lados:** una solución negativa y otra positiva. Son los límites $a$ y $b$.`
    if (/\\qquad/.test(line)) return r`**Cada factor igual a cero** da un límite.`
    if (/^x\^\{2\}=/.test(line)) return r`**Dividimos entre el coeficiente** para dejar $x^2$ solo.`
    if (/left\(x/.test(line)) return r`**Factorizamos** la cuadrática.`
    return r`**Reunimos los términos:** las $x$ a un lado y los números al otro, cambiando de signo al pasar.`
  }],
  [/Tabla de valores/, [r`**Alturas de $f$ y $G$** en enteros que cubren la región: puntos para el dibujo.`]],
  [/Construir la gráfica/, [r`**Los cortes** (exactos y en decimal) marcan dónde empieza y termina la zona a sombrear.`]],
  [/Quién está arriba/, [r`**Evaluamos $f$** en un punto intermedio.`, r`**Evaluamos $G$** en el mismo punto.`, r`**Conclusión:** $G$ da mayor, así que es el borde superior en todo el intervalo.`]],
  [/elemento y planteamiento/, [
    r`**Rectángulo representativo:** altura (arriba $-$ abajo) por ancho $dx$.`,
    r`**Sumamos los rectángulos** entre los cortes.`,
    r`**Simplificamos:** el menos cambia el signo de todo $f$ y agrupamos términos semejantes.`,
  ]],
  [/Área: resolver|Volumen: resolver/, (line, i, lines) => {
    if (i === 0) return r`**Antiderivada:** regla de la potencia en cada término del integrando.`
    if (/par:/.test(line)) return r`**Simetría:** como solo hay potencias pares, integramos de $0$ a $\alpha$ (el corte positivo) y duplicamos.`
    if (/alpha\^\{2\}=/.test(line)) return r`**Potencias del límite:** como $\alpha^2$ es un entero, las potencias impares se reducen a ese entero por $\alpha$.`
    if (/^2\\,/.test(line)) return r`**Multiplicamos por 2** (la otra mitad simétrica).`
    if (/\(\\alpha\)=/.test(line)) return r`**Evaluamos en $\alpha$** (en $0$ vale cero) y sumamos las fracciones.`
    if (/\^\{3\}\}=|^V=/.test(line) && i === lines.length - 1) return r`**Volumen:** el resultado de la integral multiplicado por $\pi$, exacto y en decimal.`
    if (/^A=/.test(line)) return r`**Área:** valor exacto en unidades cuadradas y su decimal.`
    if (/-[HW]\\left/.test(line)) return r`**Teorema fundamental:** valor arriba menos valor abajo.`
    return r`**Evaluamos la antiderivada en este límite** y sumamos las fracciones.`
  }],
  [/qué elemento/, [r`**Radio exterior:** la curva de arriba.`, r`**Radio interior:** la curva de abajo, que deja el hueco.`, r`**Volumen de una arandela:** círculo grande menos hueco, por $dx$.`]],
  [/Volumen: plantear/, [r`**Sumamos las arandelas** entre los cortes, con $\pi$ afuera y cada radio al cuadrado por separado.`]],
  [/desarrollar/, [
    r`**Cuadrado del radio exterior:** cada término al cuadrado más todos los dobles productos.`,
    r`**Cuadrado del radio interior** del mismo modo.`,
    r`**Restamos** y agrupamos por potencias: este es el integrando.`,
  ]],
  [/sentido/, [r`**El área** es menor que el rectángulo que la encierra (ancho por altura máxima).`, r`**El volumen** es menor que el del cilindro envolvente.`]],
  [/Respuesta final/, [r`**Área** con unidades cuadradas.`, r`**Volumen** con unidades cúbicas.`]],
]
