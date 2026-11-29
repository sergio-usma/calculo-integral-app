/** Explicación línea a línea de las integrales (familias 1–5): nivel → paso → línea. */
import type { Level } from '../types'

export type Notes = string[][]
const r = String.raw

// ---------------- familia 1
const f1Poly: Notes = [
  [r`**Definimos el cambio de variable.** Llamamos $u$ al contenido del paréntesis. A partir de aquí, cada vez que veas ese bloque podrás escribir simplemente $u$.`],
  [
    r`**Derivamos $u$ respecto a $x$.** La potencia $x^{2}$ da $2x$ (baja el exponente multiplicando y se le resta 1). El número que acompaña es constante y su derivada es $0$.`,
    r`**Multiplicamos ambos lados por $dx$** para dejar el diferencial $du$ solo. Esta es la "traducción" entre $dx$ y $du$.`,
    r`**Dividimos ambos lados entre 2.** Así queda despejado exactamente el grupo $x\,dx$, que es lo que podemos sacar de la integral original.`,
  ],
  [
    r`**Partimos la potencia:** $x^{3}=x^{2}\cdot x$. No cambia nada (los exponentes $2+1$ suman $3$); solo agrupamos $x\,dx$ para poder reemplazarlo por $\frac{du}{2}$.`,
    r`**Despejamos $x^{2}$ de la ecuación de $u$.** Como $u$ es $x^{2}$ más (o menos) un número, pasamos ese número al otro lado con el signo contrario.`,
  ],
  [
    r`**Reemplazo pieza por pieza:** el $x^{2}$ que sobraba se escribe con $u$, el paréntesis se vuelve una potencia de $u$ y $x\,dx$ se vuelve $\frac{du}{2}$. Ya no queda ninguna $x$.`,
    r`**Sacamos la constante $\frac12$ fuera de la integral.** Una constante que multiplica puede entrar o salir de $\int$ sin cambiar el resultado.`,
  ],
  [
    r`**Propiedad distributiva:** la potencia de $u$ multiplica a *cada* término del paréntesis. Al multiplicar $u$ por una potencia de $u$ se **suman** los exponentes.`,
    r`**Reescribimos la integral** ya sin paréntesis: ahora es una resta o suma de potencias de $u$, que se integran una por una.`,
  ],
  [r`**Regla de la potencia en cada término:** al exponente se le suma 1 y se divide entre ese nuevo exponente. El número que multiplicaba se conserva. La $C$ representa cualquier constante, porque su derivada es $0$.`],
  [
    r`**Repartimos el $\frac12$** multiplicándolo con cada fracción: los denominadores se multiplican (y se simplifica si se puede).`,
    r`**Deshacemos el cambio:** donde había $u$ volvemos a escribir la expresión en $x$, entre paréntesis y con su exponente. La respuesta debe estar en la variable original.`,
  ],
]
const f1Sin: Notes = [
  [r`**Definimos $u$ como el ángulo del seno** (todo lo que está dentro del paréntesis).`],
  [
    r`**Derivamos y multiplicamos por $dx$:** la potencia $x^{3}$ baja como $3x^{2}$ (por el coeficiente que tenga) y $\pi$ es un número, así que su derivada es $0$.`,
    r`**Despejamos $x^{2}\,dx$** dividiendo entre el coeficiente. Ese es justo el grupo que aparece en la integral.`,
  ],
  [
    r`**Reemplazamos:** el ángulo pasa a ser $u$ y $x^{2}\,dx$ pasa a ser $du$ dividido entre la constante.`,
    r`**Sacamos la constante** de la integral para quedarnos con la integral básica $\int\sin u\,du$.`,
  ],
  [
    r`**Integral básica:** $\int\sin u\,du=-\cos u$ (porque la derivada de $-\cos u$ es $\sin u$). El factor constante sigue multiplicando.`,
    r`**Ordenamos el signo:** el menos del coseno pasa delante de la fracción.`,
  ],
  [r`**Volvemos a $x$:** sustituimos $u$ por el ángulo original.`],
]
const f1SinCos: Notes = [
  [r`**Reordenamos:** $\sin^{3}x=\sin^{2}x\cdot\sin x$. Dejamos un $\sin x$ pegado al $dx$, reservado para formar $du$.`],
  [
    r`**Identidad pitagórica despejada:** de $\sin^{2}x+\cos^{2}x=1$ pasamos $\cos^{2}x$ restando.`,
    r`**La sustituimos** en la integral. Ahora todo está en cosenos, salvo el $\sin x$ reservado.`,
  ],
  [
    r`**Elegimos $u=\cos x$** porque es lo que se repite.`,
    r`**Derivamos:** la derivada del coseno es **menos** seno.`,
    r`**Pasamos el signo al otro lado** (multiplicando por $-1$) para despejar el grupo $\sin x\,dx$.`,
  ],
  [
    r`**Reemplazamos:** cada $\cos x$ es $u$ y $\sin x\,dx$ es $-du$.`,
    r`**Sacamos el signo menos** y distribuimos $u^{2}$: $u^{2}\cdot 1=u^{2}$ y $u^{2}\cdot u^{2}=u^{4}$.`,
  ],
  [
    r`**Regla de la potencia** en cada término: $u^{2}\to\frac{u^{3}}{3}$ y $u^{4}\to\frac{u^{5}}{5}$. El menos sigue afuera.`,
    r`**Distribuimos el menos:** cambia el signo de los dos términos.`,
  ],
  [r`**Volvemos a $x$** reemplazando $u$ por $\cos x$; $u^{3}$ se escribe $\cos^{3}x$.`],
]

// ---------------- familia 2
const f2Root: Notes = [
  [r`**Definimos $u$ como el contenido de la raíz.** Así la raíz completa será $\sqrt{u}$.`],
  [
    r`**Derivamos $u$:** la constante da $0$ y en la potencia de $x$ baja el exponente multiplicando (conservando su signo). Luego multiplicamos por $dx$.`,
    r`**Despejamos el grupo del numerador** dividiendo entre el número (y su signo) que lo acompaña.`,
  ],
  [r`**Preparamos la raíz para integrar:** $\sqrt{u}=u^{1/2}$, y al estar en el denominador el exponente cambia de signo.`],
  [
    r`**Sustituimos:** $\frac{1}{\sqrt{\;}}$ se vuelve $u^{-1/2}$ y el numerador con $dx$ se reemplaza por el $du$ despejado.`,
    r`**Sacamos la constante** fuera de la integral.`,
  ],
  [
    r`**Regla de la potencia:** $-\frac12+1=\frac12$; dividir entre $\frac12$ equivale a multiplicar por $2$.`,
    r`**Multiplicamos las constantes:** la que estaba afuera por el $2$ recién obtenido.`,
  ],
  [r`**Volvemos a $x$:** $u^{1/2}$ es la raíz cuadrada de la expresión original.`],
]
const f2Trig: Notes = [
  [r`**$u$ es todo lo que está dentro de la raíz**, incluida la constante.`],
  [
    r`**Derivamos con regla de la cadena:** la derivada de $\sin(\pi x)$ es $\cos(\pi x)$ por la derivada del ángulo, que es $\pi$.`,
    r`**Dividimos entre $\pi$** para despejar $\cos(\pi x)\,dx$, que es lo que aparece arriba.`,
  ],
  [
    r`**Sustituimos:** la raíz del denominador es $u^{-1/2}$ y el numerador es $\frac{du}{\pi}$.`,
    r`**$\frac1\pi$ es una constante**, así que sale de la integral.`,
  ],
  [r`**Integramos:** $\int u^{-1/2}du=2u^{1/2}$, y $u^{1/2}=\sqrt{u}$. El $2$ se multiplica con $\frac1\pi$.`],
  [r`**Volvemos a $x$** poniendo la expresión original dentro de la raíz.`],
]
const f2Cube: Notes = [
  [r`**$u$ es el contenido de la raíz cúbica.**`],
  [r`**Derivamos:** la constante da $0$ y $-x^{3}$ da $-3x^{2}$.`, r`**Despejamos $x^{2}\,dx$** dividiendo entre $-3$ (el signo viaja con el número).`],
  [r`**Raíz cúbica como exponente** $\frac13$; al estar abajo, queda $-\frac13$.`],
  [r`**Sustituimos** la raíz y el $x^{2}\,dx$.`, r`**La constante $-\frac13$ sale** de la integral.`],
  [
    r`**Regla de la potencia:** $-\frac13+1=\frac23$; dividir entre $\frac23$ es multiplicar por $\frac32$.`,
    r`**Multiplicamos constantes:** $-\frac13\cdot\frac32=-\frac12$ (el $3$ se cancela).`,
  ],
  [r`**Volvemos a $x$:** reemplazamos $u$ dentro de la potencia $\frac23$.`],
]

// ---------------- familia 3
const f3Pow: Notes = [
  [r`**En una exponencial, $u$ es el exponente completo** (con su signo y coeficiente).`],
  [
    r`**Derivamos el exponente** con la regla de la potencia (el exponente baja a multiplicar) y escribimos $dx$.`,
    r`**Despejamos el factor que sí está en la integral** dividiendo entre el número (con su signo).`,
  ],
  [r`**Reemplazamos:** $e^{(\text{exponente})}$ pasa a $e^{u}$ y el resto pasa a ser $du$ sobre la constante.`, r`**Sacamos la constante** para dejar la integral básica $\int e^{u}du$.`],
  [r`**La exponencial es su propia integral.** Solo se copia $e^{u}$, multiplicada por la constante, y se agrega $C$.`],
  [r`**Volvemos a $x$** escribiendo el exponente original.`],
]
const f3Frac: Notes = [
  [r`**$u$ es el denominador completo.**`],
  [r`**Derivamos:** la constante da $0$ y $e^{x}$ da $e^{x}$. Resulta exactamente el numerador por $dx$.`],
  [r`**Sustituimos:** arriba queda $du$ y abajo $u$.`],
  [r`**Integral básica:** $\int\frac{du}{u}=\ln|u|$ (la regla de potencias no sirve para $u^{-1}$).`],
  [r`**Volvemos a $x$.** El denominador siempre es positivo, así que las barras de valor absoluto pueden ser paréntesis.`],
]
const f3Trig: Notes = [
  [r`**$u$ es el exponente**, que aquí es un coseno.`],
  [
    r`**Derivamos:** coseno da menos seno y, por la cadena, sale $\pi$ (derivada de $\pi x$).`,
    r`**Despejamos $\sin(\pi x)\,dx$** dividiendo entre $-\pi$.`,
  ],
  [r`**Sustituimos** y, en la misma línea, sacamos la constante $-\frac1\pi$ de la integral.`],
  [r`**$\int e^{u}du=e^{u}$**, multiplicado por la constante.`],
  [r`**Volvemos a $x$** con el exponente original.`],
]

// ---------------- familia 4
const f4Ln: Notes = [
  [r`**Elegimos $u=\ln x$:** sabemos derivarlo, pero no integrarlo directamente.`, r`**Todo lo demás es $dv$.** Aquí solo queda $1\cdot dx$.`],
  [r`**Derivamos $u$:** la derivada de $\ln x$ es $\frac1x$.`, r`**Integramos $dv$:** $\int dx=x$ (sin constante en este paso intermedio).`],
  [r`**Aplicamos $uv-\int v\,du$:** primero $u$ por $v$, menos la integral de $v$ por $du$.`],
  [r`**Cancelamos:** $x\cdot\frac1x=1$, así que la integral que queda es muy simple.`, r`**$\int 1\,dx=x$** y agregamos la constante $C$.`],
]
const f4XnLn: Notes = [
  [r`**$u$ es el logaritmo** (va primero en LIATE).`, r`**$dv$ es la potencia de $x$ junto con $dx$.**`],
  [r`**Derivamos el logaritmo:** da $\frac1x$.`, r`**Integramos la potencia:** exponente más 1, dividido entre ese nuevo exponente.`],
  [r`**Sustituimos en $uv-\int v\,du$:** $v$ por $\ln x$, menos la integral de $v$ por $\frac1x\,dx$.`],
  [
    r`**Simplificamos el producto:** dividir una potencia de $x$ entre $x$ **resta 1** al exponente.`,
    r`**Integramos lo que quedó:** el denominador constante se queda y la potencia sube otra vez; los dos denominadores se multiplican.`,
  ],
  [r`**Armamos el resultado:** el término $uv$ menos la integral que acabamos de calcular, más $C$.`],
]
const f4XExp: Notes = [
  [r`**$u=x$:** al derivarlo se convierte en $1$ y simplifica la integral.`, r`**$dv$ es la exponencial con $dx$.**`],
  [r`**Derivada de $x$:** $1\cdot dx$.`, r`**Integral de la exponencial:** se copia y se divide entre el coeficiente del exponente.`],
  [r`**Fórmula por partes:** $u\cdot v$ menos la integral de $v\,du$.`],
  [r`**Segunda división entre el coeficiente:** al integrar otra vez la exponencial, la constante queda al cuadrado en el denominador.`],
  [r`**Restamos** esa integral al término $uv$ y agregamos $C$.`],
]
const f4SinPi: Notes = [
  [r`**$u=x$** porque al derivarlo queda $1$.`, r`**$dv$ es el seno con $dx$.**`],
  [r`**Derivada de $u$.**`, r`**Integral del seno:** menos coseno, dividido entre $\pi$ por el ángulo $\pi x$.`],
  [
    r`**Fórmula $uv-\int v\,du$** con $v$ negativo: lo escribimos entre paréntesis para no perder signos.`,
    r`**Menos por menos es más**, y la constante $\frac1\pi$ sale de la integral.`,
  ],
  [r`**$\int\cos(\pi x)dx=\frac{\sin(\pi x)}{\pi}$**; al multiplicar por el $\frac1\pi$ que estaba afuera queda $\pi^{2}$ abajo.`],
  [r`**Juntamos** los dos términos y agregamos $C$.`],
]
const f4X2Exp: Notes = [
  [r`**Primera ronda:** $u=x^{2}$, porque derivar le baja el grado.`, r`**El resto es $dv$:** la exponencial con $dx$.`],
  [r`**Derivamos $x^{2}$:** queda $2x$.`, r`**Integramos la exponencial** dividiendo entre el coeficiente del exponente.`],
  [r`**Fórmula:** $uv$ menos $\int v\,du$. En la nueva integral se juntan las constantes ($2$ y la división de $v$) y queda un $x$ de grado menor.`],
  [
    r`**Segunda ronda** sobre $\int x\,e^{(\ldots)}dx$: ahora $u=x$.`,
    r`**Derivamos e integramos** igual que antes.`,
    r`**Aplicamos la fórmula** a esta integral pequeña: $uv$ menos la integral de la exponencial (que vuelve a dividir entre el coeficiente).`,
  ],
  [r`**Reemplazamos** la integral pequeña dentro del primer resultado, multiplicándola por la constante que tenía delante **con su signo**, y agregamos $C$.`],
]

// ---------------- familia 5
const f5Sqrt: Notes = [
  [r`**Sustitución trigonométrica:** $x$ es el radio $a$ (la raíz del número) por $\sin\theta$.`, r`**Derivamos respecto a $\theta$:** la derivada de seno es coseno; $dx$ también debe reemplazarse.`],
  [
    r`**Sustituimos $x$ dentro de la raíz**, elevamos al cuadrado, sacamos factor común y usamos $1-\sin^{2}\theta=\cos^{2}\theta$.`,
    r`**Sacamos la raíz de un cuadrado:** queda $a\cos\theta$, positivo porque $\theta\in[-\frac\pi2,\frac\pi2]$.`,
  ],
  [r`**Reemplazamos raíz y $dx$:** aparecen dos factores $a\cos\theta$; al multiplicarlos queda $a^{2}\cos^{2}\theta$, y la constante sale.`],
  [r`**Identidad del ángulo doble:** $\cos^{2}\theta=\frac{1+\cos2\theta}{2}$. El $2$ del denominador divide a la constante de afuera.`],
  [
    r`**Integramos término a término:** $\int 1\,d\theta=\theta$ y $\int\cos2\theta\,d\theta=\frac{\sin2\theta}{2}$.`,
    r`**Deshacemos el ángulo doble:** $\sin2\theta=2\sin\theta\cos\theta$, y el $2$ se cancela con el del denominador.`,
  ],
  [
    r`**Despejamos el ángulo:** si $x=a\sin\theta$, entonces $\sin\theta=\frac{x}{a}$ y $\theta=\arcsin\frac{x}{a}$.`,
    r`**Del triángulo rectángulo** sacamos el coseno (cateto adyacente sobre hipotenusa) y multiplicamos por el seno.`,
  ],
  [r`**Reunimos todo en $x$:** la constante multiplica al arcoseno y al producto; en el segundo término se simplifica a $\frac{x}{2}$ por la raíz.`],
]
const f5B: Notes = [
  [
    r`**Cambio previo:** llamamos $w$ a lo que está al cuadrado dentro de la raíz.`,
    r`**Derivamos $w$:** queda una constante por $dx$.`,
    r`**Despejamos $dx$** dividiendo entre esa constante.`,
    r`**Reescribimos la integral** en $w$; la constante $\frac1b$ queda afuera.`,
  ],
  [r`**Ahora la forma es la clásica:** $w=a\sin\theta$.`, r`**Diferencial:** derivada del seno por $d\theta$.`, r`**La raíz se simplifica** por la identidad pitagórica: queda $a\cos\theta$.`],
  [r`**Sustituimos** raíz y $dw$ (se forma $a^{2}\cos^{2}\theta$) e integramos usando el ángulo doble; el resultado clásico es $\frac{a^{2}}{2}(\theta+\sin\theta\cos\theta)$.`],
  [r`**Regresamos de $\theta$ a $w$** (arcoseno y triángulo) y de $w$ a $x$ en el mismo paso.`],
  [r`**Simplificamos fracciones:** el coeficiente de $x$ se cancela con parte del denominador y queda $\frac{x}{2}$.`],
]
const f5X2: Notes = [
  [r`**Sustitución:** $x=a\sin\theta$.`, r`**Diferencial** derivando respecto a $\theta$.`, r`**La raíz** se reduce a $a\cos\theta$ con la identidad pitagórica.`],
  [r`**Reemplazamos todo:** $x^{2}=a^{2}\sin^{2}\theta$; el $a\cos\theta$ de arriba (del $dx$) se cancela con el de abajo (la raíz).`],
  [r`**$\sin^{2}\theta=\frac{1-\cos2\theta}{2}$** y luego integramos: el $1$ da $\theta$ y el coseno da $\frac{\sin2\theta}{2}$.`],
  [r`**Ángulo doble:** $\sin2\theta=2\sin\theta\cos\theta$; el $2$ se cancela.`],
  [r`**Volvemos a $x$** con $\theta=\arcsin\frac{x}{a}$ y el coseno que da el triángulo.`],
  [r`**Simplificamos la constante** del segundo término: queda $\frac{x}{2}$ por la raíz.`],
]

const all = (n: Notes): Record<Level, Notes> => ({ T: n, G1: n, G2: n, H1: n, H2: n })

export const INTEGRAL_NOTES: Record<number, Record<Level, Notes>> = {
  1: { T: f1Poly, G1: f1Poly, G2: f1Poly, H1: f1Sin, H2: f1SinCos },
  2: { T: f2Root, G1: f2Root, G2: f2Root, H1: f2Trig, H2: f2Cube },
  3: { T: f3Pow, G1: f3Pow, G2: f3Pow, H1: f3Frac, H2: f3Trig },
  4: { T: f4Ln, G1: f4XnLn, G2: f4XExp, H1: f4SinPi, H2: f4X2Exp },
  5: { ...all(f5Sqrt), H1: f5B, H2: f5X2 },
}
