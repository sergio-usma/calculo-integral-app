/**
 * Explicación línea a línea de los volúmenes (familias 10 y 11). Como el número de líneas cambia con los
 * coeficientes, cada paso se explica con reglas según el contenido de la línea (o su posición si es fija).
 * Una línea sin explicación queda como '' y la prueba `notes.test.ts` falla.
 */
const r = String.raw

type Rule = [RegExp, string]
export type Explainer = string[] | ((line: string, i: number, lines: string[]) => string)

/** Primera regla cuyo patrón coincide con la línea. */
const match = (rules: Rule[]) => (line: string) => rules.find(([re]) => re.test(line))?.[1] ?? ''

const TABLE = r`**La tabla:** la fila de arriba son los valores de $x$ elegidos y debajo está la altura de cada curva en ese $x$. Cada columna es un punto $(x,y)$ para marcar en el dibujo.`

const table = (line: string) =>
  match([
    [/\\begin\{array\}/, TABLE],
    [/Ejemplo/, r`**Muestra de cómo se llena una casilla:** elegimos un $x$ de la tabla y lo vamos a sustituir en la función.`],
    [/\\text\{Con \}r=3/, r`**Cálculo de una casilla:** con $r=3$ y $x=1.5$ se hace primero el cuadrado, luego la resta y al final la raíz.`],
    [/f\\left\(|^y\\left\(|^f\(/, r`**Sustitución en $f$:** cada $x$ se reemplaza por el número **entre paréntesis** y se opera. El resultado es la altura del punto.`],
    [/g\\left\(|^g\(/, r`**Sustitución en $g$:** el mismo $x$ en la segunda función da la altura de la otra curva en esa columna.`],
  ])(line)

const evaluate = (line: string, i: number, lines: string[]) => {
  if (i === 0) return r`**Sustituimos el límite en la antiderivada:** cada $x$ se cambia por el número, **entre paréntesis** para respetar su signo en las potencias.`
  if (/denominador común/.test(line)) return r`**Denominador común:** convertimos cada término a fracciones con el mismo denominador (multiplicando arriba y abajo) para poder sumarlas.`
  if (i === lines.length - 1) return r`**Sumamos los numeradores** (o los enteros) y simplificamos: este es el valor de $F$ en ese límite.`
  return r`**Calculamos cada término:** primero la potencia (impar conserva el signo negativo, par lo vuelve positivo) y luego se multiplica por su coeficiente.`
}

const square = match([
  [/^\\frac\{x\^\{2\}\}\{\d+\}=\\frac/, r`**Reescribimos la fracción** como un número por $x^2$, lista para restar e integrar.`],
  [/a\^\{2\}\+2ab\+b\^\{2\}/, r`**Identificamos las dos partes del binomio** ($a$ y $b$) y escribimos la fórmula $(a+b)^2=a^2+2ab+b^2$.`],
  [/^a\^\{2\}=/, r`**Primer término al cuadrado:** se elevan el coeficiente y la letra (los exponentes se multiplican).`],
  [/^2ab=/, r`**Doble producto:** $2$ por el primero por el segundo. Es el término que más se olvida; ojo con su signo.`],
  [/^b\^\{2\}=/, r`**Segundo término al cuadrado:** siempre queda positivo.`],
  [/la raíz desaparece/, r`**Raíz y cuadrado se anulan** entre sí, porque lo de adentro no es negativo en el intervalo.`],
  [/\\sqrt\{.*\}\\right\)\^\{2\}=\\left\(\\frac/, r`**El cuadrado afecta a los dos factores:** a la fracción y a la raíz.`],
  [/^=\\frac\{\d+\}\{\d+\}\\left/, r`**Elevamos la fracción** (numerador y denominador) y la raíz desaparece.`],
  [/^=\\frac\{\d+\}\{\d+\}\\cdot/, r`**Propiedad distributiva:** la fracción multiplica a cada término del paréntesis.`],
  [/\\cdot x\^\{2\}$/, r`**El cuadrado de un producto** se aplica al número y a la letra por separado: $(ax)^2=a^2x^2$.`],
  [/^\\left\(-?\d+\\right\)\^\{2\}=/, r`**Cuadrado del número:** el resultado es positivo aunque el número sea negativo.`],
  [/\\sqrt\{.*\}\\right\)\^\{2\}=/, r`**La raíz se cancela con el cuadrado:** queda solo lo que estaba dentro.`],
  [/\\right\)\^\{2\}=x\^\{2\\cdot 2\}/, r`**Potencia de una potencia:** se multiplican los exponentes.`],
  [/^=/, r`**Ordenamos el polinomio** resultante, del grado mayor al menor.`],
  [/\\right\)\^\{2\}=/, r`**Resultado del cuadrado completo:** juntando los términos anteriores (este es el radio al cuadrado que entra en la integral).`],
])

const subtract = (line: string, i: number, lines: string[]) => {
  if (/^V=/.test(line)) return r`**Reemplazamos el integrando** ya simplificado dentro de la integral, con $\pi$ afuera y los límites hallados.`
  if (/coef\. de/.test(line)) return r`**Agrupamos términos semejantes:** restamos los coeficientes que acompañan a esta potencia (coeficiente de $R^2$ menos el de $r^2$).`
  if (i === 0) return r`**Planteamos la resta** $R^2-r^2$ con cada cuadrado **entre paréntesis**.`
  if (i === lines.length - 2 || i === lines.length - 1) return r`**Polinomio final:** escribimos cada coeficiente con su potencia, de mayor a menor grado.`
  return r`**Quitamos paréntesis:** el signo menos cambia el signo de **todos** los términos del segundo.`
}

const antideriv = match([
  [/^F\^\{\\prime\}/, r`**Comprobación:** derivamos $F$ y debe salir exactamente el integrando. El ✓ confirma que no hay error.`],
  [/^F\(x\)=/, r`**Reunimos** las antiderivadas de todos los términos en una sola función $F(x)$ (en una integral definida no hace falta $+C$).`],
  [/\\cos 2x/, r`**Integral del coseno de ángulo doble:** se integra a seno y se divide entre el $2$ del ángulo.`],
  [/^\\int r\^\{2\}/, r`**$r^2$ es una constante:** su integral es la constante por $x$.`],
  [/^\\int/, r`**Regla de la potencia para un término:** el coeficiente se conserva, al exponente se le suma $1$ y se divide entre el nuevo exponente (un número solo gana una $x$).`],
])

const finish = match([
  [/V\\approx/, r`**Valor decimal** (usando $\pi\approx3.14159$), útil para comparar con la calculadora.`],
  [/\\left\[F\([^)]*\)-F\([^)]*\)\\right\]/, r`**Teorema fundamental del cálculo:** valor de $F$ arriba menos valor de $F$ abajo, todo multiplicado por la constante de afuera.`],
  [/denominador común/, r`**Igualamos denominadores** de los dos valores para poder restarlos.`],
  [/\\left\[\\frac\{[^}]*\}\{[^}]*\}\+/, r`**Menos por menos:** restar un negativo se convierte en sumar.`],
  [/\\left\[.*\\right\]/, r`**Reemplazamos los dos valores** ya calculados; el segundo va entre paréntesis para no perder su signo.`],
  [/\\cdot\s*\\frac\{\\pi\}|\\frac\{\\pi\}\{2\}\\cdot/, r`**Multiplicamos** la constante por el resultado del corchete.`],
  [/V=\\pi\\cdot/, r`**Resultado de la resta** del corchete: solo falta escribirlo junto a $\pi$.`],
  [/^V=/, r`**Forma exacta:** escribimos el número junto a $\pi$. Esta es la respuesta que se entrega.`],
])

const sanity = match([
  [/>0\\ \\checkmark$/, r`**Primera prueba:** el volumen salió positivo (si fuera negativo habría un error).`],
  [/R_\{\\max\}\\approx/, r`**Datos para la cota:** el radio más grande del sólido y su largo $b-a$.`],
  [/\\pi R_\{\\max\}|\\pi\\cdot 1\^\{2\}/, r`**Volumen del cilindro que envuelve al sólido:** $\pi\cdot\text{radio}^2\cdot\text{largo}$.`],
  [/Cilindro que la contiene/, r`**El sólido cabe dentro de un cilindro,** así que su volumen debe ser menor que el de ese cilindro.`],
  [/<.*\\checkmark/, r`**Comparación:** nuestro volumen es menor que el del cilindro envolvente, como debe ser.`],
  [/R\^\{2\}-r\^\{2\}>0/, r`**Coherencia:** si el radio exterior es siempre mayor que el interior, la integral es positiva.`],
  [/Casio/, r`**Verificación numérica:** escribe esta integral en la calculadora (en radianes si hay senos) y compara el decimal.`],
  [/Con \}r=3/, r`**Caso concreto:** reemplazamos $r=3$ en la fórmula para tener un número que comprobar.`],
  [/media esfera/, r`**Cota geométrica:** el casquete es solo una parte de la media esfera, por lo que debe ser menor.`],
  [/checkmark|Fórmula|Dato|anillo/, r`**Contraste con una fórmula de geometría** conocida: da el mismo resultado que la integral.`],
])

const recon = match([
  [/recta horizontal a la altura/, r`**Es una recta horizontal:** tiene la misma altura para todo $x$.`],
  [/dominio \}x\\ge 0/, r`**Raíz cuadrada:** solo existe para $x\ge0$; anotamos dos puntos para dibujarla.`],
  [/se cruzan/, r`**Idea del dibujo:** en el primer cuadrante el coseno desciende mientras el seno asciende, así que en algún punto se cruzan.`],
  [/^y=\d+\\ \\Rightarrow|^y=.*recta horizontal/, r`**La otra frontera es constante:** una recta horizontal a esa altura.`],
  [/pendiente/, r`**La primera es una recta:** leemos su pendiente (inclinación) y su corte con el eje $y$.`],
  [/parábola/, r`**La segunda es una parábola:** identificamos su vértice y hacia dónde abre.`],
  [/\\sin 0=0/, r`**Valores clave del seno:** empieza en $0$, sube hasta $1$ en la mitad y vuelve a $0$.`],
  [/0\\le\\sin x/, r`**Signo:** en ese intervalo el seno nunca es negativo, así que la curva está sobre el eje.`],
  [/y\\ge 0|SUPERIOR/, r`**Una raíz nunca es negativa**, así que solo se toma la mitad de arriba.`],
  [/\(dominio\)/, r`**Dominio:** lo de dentro de la raíz no puede ser negativo; eso limita los valores de $x$.`],
  [/\(circunferencia\)/, r`**Pasamos $x^2$ sumando:** queda la ecuación de una circunferencia.`],
  [/\(elipse\)/, r`**Dividimos para igualar a 1:** esa es la ecuación de una elipse.`],
  [/centro/, r`**Leemos el centro y el radio** de la ecuación.`],
  [/semieje/, r`**Semiejes:** las raíces de los denominadores dicen cuánto se extiende en cada dirección.`],
  [/Región:/, r`**Delimitamos la región** que se va a girar según las fronteras del enunciado.`],
  [/\\frac\{\d+\}\{\d+\}\\,y\^\{2\}=/, r`**Despejamos el paréntesis** multiplicando ambos lados por el recíproco de la fracción.`],
  [/^y\^\{2\}=/, r`**Elevamos ambos lados al cuadrado** para quitar la raíz.`],
  [/^y=/, r`**Partimos de la función** dada en el enunciado.`],
])

const cuts = (line: string) =>
  match([
    [/\(factor común/, r`**Factor común $x$:** está en todos los términos, así que se saca fuera del paréntesis.`],
    [/\\text\{ó\}/, r`**Producto cero:** o bien el factor $x$ vale cero, o bien lo vale el paréntesis; de ahí salen los dos cortes.`],
    [/^0=x\^\{4\}/, r`**Todo a un lado:** restamos para igualar a cero y poder factorizar.`],
    [/^0=x\^\{2\} - \d*x$/, r`**Ecuación sin término independiente:** se resolverá sacando factor común $x$.`],
    [/^0=x\\left/, r`**Factor común $x$:** queda $x$ por un paréntesis.`],
    [/^\d+-x\^\{2\}=0$/, r`**Una raíz vale cero** solo si lo de dentro vale cero.`],
    [/^x=0/, r`**Producto cero:** este factor igualado a cero da un punto de corte.`],
    [/Comprobación en/,r`**Verificamos el corte:** sustituimos ese $x$ en las dos funciones y deben dar la misma altura (✓).`],
    [/Comprobación: /, r`**Verificamos:** en ese ángulo seno y coseno valen exactamente lo mismo.`],
    [/divido entre/, r`**Dividimos ambos lados entre $\cos x$** (no es cero en ese intervalo).`],
    [/\\tan x=1/, r`**Seno entre coseno es la tangente:** buscamos el ángulo cuya tangente vale $1$.`],
    [/^\\sin x=\\cos x$/, r`**Condición de corte:** igualamos las dos curvas.`],
    [/^\\sqrt\{x\}=\\frac/, r`**Igualamos las dos fronteras:** la raíz y la recta.`],
    [/a=.*b=/,r`**Límites de integración:** el valor menor es $a$ (izquierda) y el mayor es $b$ (derecha).`],
    [/^f\(x\)=g\(x\)/, r`**Condición de corte:** donde las curvas se cruzan tienen la misma altura.`],
    [/paso todo a un lado/, r`**Restamos el lado izquierdo en ambos lados** para dejar la ecuación igualada a cero.`],
    [/busco/, r`**Factorización:** buscamos dos números cuyo producto sea el término independiente y cuya suma sea el coeficiente de $x$.`],
    [/^p=/, r`**Los números encontrados** cumplen las dos condiciones.`],
    [/^0=\\left/, r`**Escribimos los dos factores** con esos números.`],
    [/\+\d+=0\\ \\Rightarrow|-\d+=0\\ \\Rightarrow/, r`**Producto cero:** igualamos este factor a cero y despejamos: es un punto de corte.`],
    [/^0=/, r`**Ecuación cuadrática** ya ordenada ($x^2$, $x$ y número).`],
    [/solo sirve/, r`**La raíz tiene dos signos**, pero solo sirve el que cae dentro de la región.`],
    [/\\pm\\sqrt|x=\\pm/, r`**Raíz cuadrada en ambos lados:** hay una solución positiva y otra negativa.`],
    [/elevo al cuadrado/, r`**Elevamos al cuadrado** para eliminar la raíz.`],
    [/\\sin x=0/, r`**El seno se anula** en los múltiplos de $\pi$; tomamos los dos que encierran el arco.`],
    [/=0$/, r`**La curva toca el eje $x$** donde su altura es cero: igualamos la función a $0$.`],
    [/\\sqrt.*=\d+$/, r`**Igualamos las dos fronteras** para saber dónde se cruzan.`],
    [/x\^\{2\}=/, r`**Despejamos $x^2$** pasando el número al otro lado.`],
    [/-x\^\{2\}=0/, r`**Una raíz vale cero** solo si lo de dentro vale cero.`],
    [/\d+-x\^\{2\}=\d+/, r`**Elevamos al cuadrado** ambos lados para quitar la raíz.`],
    [/^-?[\d]*x|=x\^\{2\}|x\^\{2\}.*=/, r`**Reemplazamos** cada función por su expresión.`],
  ])(line)

const radii = match([
  [/^f\(.*g\(/, r`**Comprobamos un extremo:** las dos funciones dan la misma altura, confirmando que ahí se cortan.`],
  [/puntos de corte/, r`**Anotamos las coordenadas** de los cruces para marcarlas en el dibujo.`],
  [/^x=0:/, r`**Prueba en el extremo izquierdo:** el coseno vale más que el seno.`],
  [/^x=\\tfrac/, r`**Prueba en un punto intermedio:** se mantiene el mismo orden.`],
  [/R\(x\)=\\cos x/, r`**Decisión:** el coseno (arriba) es el radio exterior y el seno el interior.`],
  [/prueba en/,r`**Punto de prueba** entre los cortes: vemos cuál curva queda más lejos del eje de giro.`],
  [/Rightarrow/, r`**Decisión:** la curva más alta es el radio exterior $R$ y la más baja el interior $r$ (ambas sobre el eje).`],
])

const understandNotes = [
  r`**Qué curvas hay:** copiamos las funciones y fronteras del enunciado.`,
  r`**Alrededor de qué se gira:** el eje $x$. Los radios se medirán verticalmente desde él.`,
  r`**Qué se pide:** un volumen, que se expresa en unidades cúbicas.`,
]

/** Elige el explicador según el título del paso. */
export const VOLUME_RULES: [RegExp, Explainer][] = [
  [/Entender el enunciado/, understandNotes],
  [/Reconocer/, recon],
  [/Límites de integración|\(límites|Puntos de corte/, cuts],
  [/Tabla de valores/, table],
  [/trazar la gráfica/, match([
    [/^f\(x\):/, r`**Puntos de la primera curva:** márcalos uno a uno en el plano y únelos con un trazo suave.`],
    [/\\text\{cos: \}/, r`**Trazo del coseno:** empieza en altura $1$ y baja hasta el punto de cruce.`],
    [/\\text\{sen: \}/, r`**Trazo del seno:** empieza en $0$ y sube hasta el mismo punto de cruce.`],
    [/^g\(x\):/,r`**Puntos de la segunda curva:** márcalos con otro color y únelos.`],
    [/^y:/, r`**Puntos de la frontera:** márcalos para trazarla.`],
    [/puntos clave/, r`**Puntos mínimos para el dibujo:** los extremos y el punto más alto.`],
    [/Cortes/, r`**Marca los cortes** en el dibujo: de ahí salen los límites $a$ y $b$.`],
    [/región/, r`**Identifica la figura** que vas a sombrear.`],
  ])],
  [/La región toca el eje de giro|¿Hay hueco\?/, match([
    [/no hay espacio/, r`**Conclusión:** sin separación respecto al eje no hay hueco, la rebanada es un disco macizo.`],
    [/DISCO/, r`**El borde inferior es el propio eje de giro**, así que al girar no queda hueco: es un disco.`],
    [/borde inferior/, r`**Miramos el borde de abajo** de la región y vemos que coincide con el eje.`],
  ])],
  [/cuál es el radio exterior/, radii],
  [/Dibujar el elemento/, match([
    [/x\\in/, r`**Dónde puede estar el rectángulo:** en cualquier $x$ entre los límites. Es un representante de todos.`],
    [/ancho/, r`**Su ancho es $dx$**, infinitamente pequeño.`],
    [/borde de arriba/, r`**Su extremo superior** toca la curva exterior: esa distancia al eje es $R(x)$.`],
    [/borde de abajo/, r`**Su extremo inferior** toca la curva interior: esa distancia al eje es $r(x)$.`],
    [/altura/, r`**Su altura** va del eje hasta la curva: es el valor de la función en ese $x$.`],
  ])],
  [/Girar el rectángulo/, match([
    [/radio exterior/, r`**El extremo lejano describe un círculo grande:** su radio es $R(x)$.`],
    [/radio interior/, r`**El extremo cercano describe el círculo del hueco:** su radio es $r(x)$.`],
    [/radio del disco/, r`**Al girar, la altura del rectángulo se vuelve el radio** del disco.`],
    [/espesor/, r`**El ancho $dx$ se convierte en el grosor** de la rebanada.`],
  ])],
  [/Volumen de (una arandela|un disco)/, match([
    [/V_\{\\text\{cilindro/, r`**Fórmula de partida:** volumen de un cilindro = área del círculo por la altura.`],
    [/underbrace/, r`**Arandela = cilindro grande menos cilindro del hueco**, ambos con altura $dx$.`],
    [/R\(x\)\^\{2\}-r\(x\)\^\{2\}/, r`**Factorizamos $\pi$ y $dx$**, comunes a los dos cilindros.`],
    [/\\cos\^\{2\}x-/, r`**Sustituimos los dos radios:** el cuadrado del coseno menos el cuadrado del seno.`],
    [/\\sin/, r`**Sustituimos el radio** por la función; $(\sin x)^2$ se escribe $\sin^2x$.`],
    [/dV=\\pi R\(x\)/, r`**Aplicado a la rebanada:** el radio es $R(x)$ y la altura del cilindro es $dx$.`],
    [/dV=/, r`**Sustituimos los radios** por las funciones del problema.`],
  ])],
  [/sumar (rebanadas|discos) a integrar|Plantear la integral/, match([
    [/sum/, r`**Aproximación:** sumamos el volumen de $n$ rebanadas delgadas.`],
    [/n\\to\\infty|V=\\int dV/, r`**Límite:** con infinitas rebanadas infinitamente delgadas, la suma se convierte en una integral.`],
    [/V=\\pi\\int/, r`**Integral planteada:** $\pi$ sale por ser constante; los límites son los cortes y dentro van los radios al cuadrado.`],
  ])],
  [/Elevar al cuadrado|4a\. Simplificar el integrando/, (line, i) => (/^V=/.test(line) ? r`**Reescribimos la integral** con el integrando ya sin raíz.` : square(line) || (i === 0 ? r`**Elevamos el radio al cuadrado.**` : ''))],
  [/Restar \$R\^\{2\}/, subtract],
  [/Integrando listo/, [r`**Integral lista para resolver:** el integrando es un polinomio, se integra término a término.`]],
  [/Identidad del ángulo doble/, [
    r`**Coseno de una suma:** $\cos(a+b)=\cos a\cos b-\sin a\sin b$, aplicado con $a=b=x$.`,
    r`**Simplificamos:** queda $\cos^2x-\sin^2x$, que es justo $R^2-r^2$.`,
    r`**Reemplazamos** esa resta por $\cos2x$ en la integral: ahora es directa.`,
  ]],
  [/Bajar la potencia/, [
    r`**Identidad del ángulo doble** que relaciona $\cos 2x$ con $\sin^2x$.`,
    r`**Despejamos el término con seno** pasándolo de lado.`,
    r`**Dividimos entre 2:** ahora el cuadrado del seno es una expresión sin potencias, fácil de integrar.`,
  ]],
  [/Sustituir y sacar/, [r`**Reemplazamos $\sin^2x$** por su equivalente dentro de la integral.`, r`**Sacamos $\frac12$** (constante) junto a $\pi$.`]],
  [/Antiderivada/, antideriv],
  [/4e\. Restar|Restar .*multiplicar/, finish],
  [/Evaluar \$?F/, (line, i, lines) => (/F\(\\pi\)=\\pi-\\frac\{\\sin/.test(line) ? r`**Sustituimos $x=\pi$** en la antiderivada.` : /F\(0\)=0-/.test(line) ? r`**Sustituimos $x=0$:** como $\sin0=0$, todo se anula.` : /\\frac\{0\}\{2\}/.test(line) ? r`**$\sin 2\pi=0$**, así que solo queda $\pi$.` : evaluate(line, i, lines))],
  [/Atajo por simetría/, [
    r`**Integrando par:** el sólido es simétrico, así que integramos solo la mitad derecha y duplicamos.`,
    r`**Antiderivada y evaluación:** en $0$ todo se anula, solo cuenta $r$.`,
    r`**Mismo resultado** que por el camino largo.`,
  ]],
  [/¿Tiene sentido/, sanity],
  [/Respuesta final/, match([
    [/V\\approx [\d.]+\\ \\text/, r`**Respuesta en decimal**, con unidades cúbicas.`],
    [/V=/, r`**Respuesta exacta** con sus unidades cúbicas: es lo que se escribe en el examen.`],
  ])],
]
