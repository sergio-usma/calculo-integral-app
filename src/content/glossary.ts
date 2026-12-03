/* Glosario de Pre-cálculo: cada término con una definición corta, un ejemplo y la lección donde se explica. */
import { LESSONS } from '../engine/algebra'

export interface Term {
  id: string
  term: string
  /** Símbolo o notación, en LaTeX. */
  sym?: string
  /** Definición corta (markdown con $LaTeX$). */
  def: string
  /** Ejemplo en LaTeX. */
  ex?: string
}

const t = (id: string, term: string, def: string, ex?: string, sym?: string): Term => ({ id, term, def, ex, sym })

export const GLOSSARY: Term[] = [
  t('a-trozos', 'Función a trozos', 'Usa una regla distinta en cada pedazo del dominio.', 'f(x)=\\begin{cases}x^{2}&x<1\\\\3-x&x\\geq1\\end{cases}'),
  t('agrupacion', 'Factorizar por agrupación', 'Sacar factor común por parejas de términos y luego otra vez.', 'x^{3}+x^{2}+x+1=(x+1)(x^{2}+1)'),
  t('amplitud', 'Amplitud', 'La mitad de la altura total de una onda: en $A\\sin x$ es $|A|$.', 'y=3\\sin x\\to A=3'),
  t('angulo', 'Ángulo', 'La abertura entre dos semirrectas; se mide en grados o radianes.', '90^{\\circ}=\\frac{\\pi}{2}'),
  t('angulo-doble', 'Ángulo doble', 'Fórmulas para $\\sin2x$ y $\\cos2x$.', '\\sin2x=2\\sin x\\cos x'),
  t('arcoseno', 'Arcoseno', 'La inversa del seno: el ángulo cuyo seno es el número dado.', '\\arcsin\\tfrac12=\\tfrac{\\pi}{6}', '\\arcsin x'),
  t('asintota', 'Asíntota', 'Una recta a la que la gráfica se acerca cada vez más sin alcanzarla.', 'y=\\frac1x:\\ x=0,\\ y=0'),
  t('base', 'Base', 'El número que se multiplica en una potencia (o el de un logaritmo).', '2^{5}:\\ \\text{base}\\ 2'),
  t('binomio', 'Binomio', 'Expresión de dos términos.', 'x+3'),
  t('cambio-de-base', 'Cambio de base', 'Escribir un logaritmo con otra base, por ejemplo con $\\ln$.', '\\log_{2}5=\\frac{\\ln5}{\\ln2}'),
  t('cateto', 'Cateto', 'Cada uno de los dos lados que forman el ángulo recto de un triángulo rectángulo.', 'a^{2}+b^{2}=c^{2}'),
  t('cero', 'Cero (o raíz) de una función', 'Un valor de $x$ donde $f(x)=0$: donde la gráfica corta el eje $x$.', 'x^{2}-4=0\\Rightarrow x=\\pm2'),
  t('circulo-unitario', 'Círculo unitario', 'El círculo de radio 1 centrado en el origen; cada ángulo marca el punto $(\\cos\\theta,\\sin\\theta)$.', 'x^{2}+y^{2}=1'),
  t('cociente', 'Cociente', 'El resultado de una división.', '\\frac{x^{2}-1}{x-1}=x+1'),
  t('coeficiente', 'Coeficiente', 'El número que multiplica a la letra.', '7x^{2}:\\ \\text{coeficiente}\\ 7'),
  t('composicion', 'Composición', 'Meter una función dentro de otra: primero actúa la de adentro.', '(f\\circ g)(x)=f(g(x))', 'f\\circ g'),
  t('compuesto', 'Número compuesto', 'Un entero mayor que 1 que no es primo: tiene más de dos divisores.', '12=2^{2}\\cdot3'),
  t('conjugado', 'Conjugado', 'La misma expresión de dos términos con el signo del medio cambiado.', '\\sqrt x-2\\to\\sqrt x+2'),
  t('conjunto', 'Conjunto', 'Una colección bien definida de elementos.', 'A=\\{1,2,3\\}', '\\{\\ \\}'),
  t('constante', 'Constante', 'Un valor que no cambia.', '3x+5:\\ \\text{constante}\\ 5'),
  t('continuidad', 'Continuidad', 'Una función es continua en $a$ si $\\lim_{x\\to a}f(x)=f(a)$: se dibuja sin levantar el lápiz.', '\\lim_{x\\to a}f(x)=f(a)'),
  t('cosecante', 'Cosecante', 'El recíproco del seno.', '\\csc x=\\frac{1}{\\sin x}', '\\csc'),
  t('coseno', 'Coseno', 'En el triángulo: adyacente sobre hipotenusa. En el círculo unitario: la coordenada $x$.', '\\cos60^{\\circ}=\\frac12', '\\cos'),
  t('creciente', 'Creciente / decreciente', 'Una función crece donde su gráfica sube de izquierda a derecha y decrece donde baja.', 'x^{2}\\ \\text{crece en}\\ (0,\\infty)'),
  t('cuadrante', 'Cuadrante', 'Cada una de las cuatro regiones en que los ejes dividen el plano (I, II, III, IV).', '(-2,3)\\in\\text{II}'),
  t('cuadratica', 'Ecuación cuadrática', 'Ecuación de grado 2: $ax^{2}+bx+c=0$.', 'x=\\frac{-b\\pm\\sqrt{b^{2}-4ac}}{2a}'),
  t('cubos', 'Suma y diferencia de cubos', 'Factorizaciones de $a^{3}\\pm b^{3}$.', 'a^{3}-b^{3}=(a-b)(a^{2}+ab+b^{2})'),
  t('decimal', 'Número decimal', 'Un número escrito con coma (o punto) decimal.', '0.25=\\frac14'),
  t('denominador', 'Denominador', 'El número de abajo de una fracción: en cuántas partes iguales se divide.', '\\frac{3}{4}:\\ \\text{denominador}\\ 4'),
  t('derivada', 'Derivada', 'La pendiente de la recta tangente; la rapidez de cambio instantánea.', "f'(a)=\\lim_{h\\to0}\\frac{f(a+h)-f(a)}{h}", "f'"),
  t('desigualdad', 'Desigualdad', 'Una comparación con $<$, $>$, $\\leq$ o $\\geq$.', '2x-3<7'),
  t('despejar', 'Despejar', 'Dejar sola una letra haciendo la misma operación en los dos lados.', '3x=12\\Rightarrow x=4'),
  t('diferencia-cuadrados', 'Diferencia de cuadrados', 'Un cuadrado menos otro: se factoriza en suma por diferencia.', 'a^{2}-b^{2}=(a-b)(a+b)'),
  t('discriminante', 'Discriminante', 'El número $b^{2}-4ac$: dice cuántas soluciones reales tiene una cuadrática.', '\\Delta=b^{2}-4ac', '\\Delta'),
  t('distancia', 'Distancia entre puntos', 'Longitud del segmento que los une, por Pitágoras.', 'd=\\sqrt{(x_{2}-x_{1})^{2}+(y_{2}-y_{1})^{2}}'),
  t('distributiva', 'Propiedad distributiva', 'Lo de afuera multiplica a cada término de adentro.', 'a(b+c)=ab+ac'),
  t('dominio', 'Dominio', 'Los valores de $x$ que se pueden meter en la función.', '\\sqrt{x-3}:\\ [3,\\infty)', '\\text{Dom}'),
  t('e', 'Número e', 'La base natural de las exponenciales, aproximadamente $2.71828$.', 'e\\approx2.71828', 'e'),
  t('ecuacion', 'Ecuación', 'Una igualdad que solo se cumple para algunos valores de la incógnita.', '3x+5=11'),
  t('enteros', 'Números enteros', 'Los naturales, el cero y los negativos.', '\\mathbb{Z}=\\{\\dots,-1,0,1,\\dots\\}', '\\mathbb{Z}'),
  t('exponencial', 'Función exponencial', 'Una función con la variable en el exponente: crece (o decrece) multiplicando.', 'f(x)=2^{x}'),
  t('exponente', 'Exponente', 'El número pequeño de arriba: cuántas veces se multiplica la base.', '2^{5}:\\ \\text{exponente}\\ 5'),
  t('expresion', 'Expresión', 'Una combinación de números y letras sin signo igual.', '3x^{2}-5x+1'),
  t('factor', 'Factor', 'Cada una de las cosas que se multiplican.', '(x+2)(x+3):\\ \\text{dos factores}'),
  t('factor-comun', 'Factor común', 'Lo que se repite en todos los términos y se puede sacar.', '6x^{2}+9x=3x(2x+3)'),
  t('factorizar', 'Factorizar', 'Escribir una suma como una multiplicación.', 'x^{2}+5x+6=(x+2)(x+3)'),
  t('fraccion', 'Fracción', 'Partes de un entero: numerador sobre denominador.', '\\frac34'),
  t('fraccion-algebraica', 'Fracción algebraica', 'Una fracción con polinomios arriba y abajo.', '\\frac{x^{2}-9}{x+3}'),
  t('funcion', 'Función', 'Regla que a cada entrada le da una sola salida.', 'f(x)=x^{2}', 'f(x)'),
  t('hipotenusa', 'Hipotenusa', 'El lado más largo del triángulo rectángulo, opuesto al ángulo recto.', 'c=\\sqrt{a^{2}+b^{2}}'),
  t('identidad', 'Identidad', 'Una igualdad que se cumple para todos los valores.', '\\sin^{2}x+\\cos^{2}x=1'),
  t('imagen', 'Imagen', 'La salida que da una función para una entrada: $f(a)$.', 'f(x)=x^{2}:\\ f(3)=9'),
  t('impar', 'Función impar', 'Cumple $f(-x)=-f(x)$: simétrica respecto al origen.', 'x^{3},\\ \\sin x'),
  t('incognita', 'Incógnita', 'La letra cuyo valor se busca en una ecuación.', '2x+1=7:\\ x'),
  t('indeterminado', 'Forma indeterminada', 'Un resultado como $\\frac00$ que no da la respuesta: avisa que hay que simplificar.', '\\frac00,\\ \\frac{\\infty}{\\infty}'),
  t('infinito', 'Infinito', 'No es un número: indica que algo crece sin límite.', '[3,\\infty)', '\\infty'),
  t('integral', 'Integral', 'El área bajo una curva: límite de sumas de rectángulos.', '\\int_{a}^{b}f(x)\\,dx', '\\int'),
  t('intercepto', 'Intercepto (punto de corte)', 'Donde la gráfica corta un eje.', 'y=2x-4:\\ (0,-4),\\ (2,0)'),
  t('interseccion', 'Intersección', 'Los elementos que están en los dos conjuntos.', '\\{1,2,3\\}\\cap\\{2,3,4\\}=\\{2,3\\}', '\\cap'),
  t('intervalo', 'Intervalo', 'Un pedazo de la recta real entre dos extremos.', '[a,b),\\ (a,\\infty)'),
  t('inversa', 'Función inversa', 'La que deshace lo que hace $f$.', 'f(x)=2x+1\\Rightarrow f^{-1}(x)=\\frac{x-1}{2}', 'f^{-1}'),
  t('irracionales', 'Números irracionales', 'Decimales infinitos que no se repiten: no son fracciones.', '\\sqrt2,\\ \\pi,\\ e', '\\mathbb{I}'),
  t('jerarquia', 'Jerarquía de operaciones', 'El orden: paréntesis, potencias, multiplicación y división, suma y resta.', '2+3\\cdot4=14'),
  t('ley-cosenos', 'Ley de cosenos', 'Relaciona los tres lados con un ángulo en cualquier triángulo.', 'c^{2}=a^{2}+b^{2}-2ab\\cos C'),
  t('ley-senos', 'Ley de senos', 'Cada lado sobre el seno de su ángulo opuesto da lo mismo.', '\\frac{a}{\\sin A}=\\frac{b}{\\sin B}'),
  t('limite', 'Límite', 'El valor al que se acerca $f(x)$ cuando $x$ se acerca a un número.', '\\lim_{x\\to2}x^{2}=4', '\\lim'),
  t('ln', 'Logaritmo natural', 'El logaritmo de base $e$.', '\\ln e=1', '\\ln'),
  t('logaritmo', 'Logaritmo', 'El exponente al que hay que elevar la base para obtener el número.', '\\log_{2}8=3', '\\log_{b}'),
  t('maximo', 'Máximo', 'Un punto más alto que los de su alrededor (local) o que todos (absoluto).', 'y=4-x^{2}:\\ (0,4)'),
  t('mcd', 'Máximo común divisor', 'El mayor número que divide a los dos.', '\\text{MCD}(12,18)=6', '\\text{MCD}'),
  t('mcm', 'Mínimo común múltiplo', 'El menor número que es múltiplo de los dos.', '\\text{MCM}(4,6)=12', '\\text{MCM}'),
  t('minimo', 'Mínimo', 'Un punto más bajo que los de su alrededor (local) o que todos (absoluto).', 'y=x^{2}:\\ (0,0)'),
  t('naturales', 'Números naturales', 'Los de contar.', '\\mathbb{N}=\\{1,2,3,\\dots\\}', '\\mathbb{N}'),
  t('notacion-cientifica', 'Notación científica', 'Un número entre 1 y 10 por una potencia de 10.', '45\\,000=4.5\\times10^{4}'),
  t('par', 'Función par', 'Cumple $f(-x)=f(x)$: simétrica respecto al eje $y$.', 'x^{2},\\ \\cos x'),
  t('parabola', 'Parábola', 'La gráfica de una función cuadrática.', 'y=x^{2}'),
  t('paralelas', 'Rectas paralelas', 'Rectas con la misma pendiente: nunca se cortan.', 'y=2x\\ \\parallel\\ y=2x-3', '\\parallel'),
  t('parentesis', 'Paréntesis', 'Agrupan lo que se opera primero; un menos delante cambia todos los signos de adentro.', '-(a-b)=-a+b'),
  t('pareja-ordenada', 'Pareja ordenada', 'Dos números en un orden fijo: $(x,y)$.', '(2,5)\\neq(5,2)'),
  t('pendiente', 'Pendiente', 'Cuánto sube una recta por cada unidad que avanza.', 'm=\\frac{\\Delta y}{\\Delta x}', 'm'),
  t('periodo', 'Periodo', 'Cada cuánto se repite una función periódica.', '\\sin x:\\ T=2\\pi'),
  t('perpendiculares', 'Rectas perpendiculares', 'Se cortan en ángulo recto; sus pendientes cumplen $m_{1}m_{2}=-1$.', 'm=2\\perp m=-\\tfrac12', '\\perp'),
  t('pertenece', 'Pertenece', 'Indica que un elemento está en un conjunto.', '2\\in\\{1,2,3\\}', '\\in'),
  t('pitagoras', 'Teorema de Pitágoras', 'En un triángulo rectángulo, la suma de los cuadrados de los catetos es el cuadrado de la hipotenusa.', 'a^{2}+b^{2}=c^{2}'),
  t('plano-cartesiano', 'Plano cartesiano', 'Dos rectas numéricas perpendiculares (ejes) que ubican cada punto con dos números.', '(x,y)'),
  t('porcentaje', 'Porcentaje', 'Una fracción sobre 100.', '15\\%=0.15', '\\%'),
  t('potencia', 'Potencia', 'Multiplicar un número por sí mismo varias veces.', '2^{3}=8'),
  t('primo', 'Número primo', 'Un entero mayor que 1 que solo se divide entre 1 y entre sí mismo.', '2,3,5,7,11,\\dots'),
  t('producto-cartesiano', 'Producto cartesiano', 'Todas las parejas ordenadas con el primero de $A$ y el segundo de $B$.', '\\{1,2\\}\\times\\{3\\}=\\{(1,3),(2,3)\\}', '\\times'),
  t('productos-notables', 'Productos notables', 'Multiplicaciones que se repiten y conviene saber de memoria.', '(a+b)^{2}=a^{2}+2ab+b^{2}'),
  t('punto-medio', 'Punto medio', 'El punto a mitad de camino: el promedio de las coordenadas.', 'M=\\left(\\frac{x_{1}+x_{2}}{2},\\frac{y_{1}+y_{2}}{2}\\right)'),
  t('racional', 'Función racional', 'Un polinomio dividido entre otro.', 'f(x)=\\frac{2x+1}{x-3}'),
  t('racionales', 'Números racionales', 'Los que se escriben como fracción de enteros.', '\\mathbb{Q}:\\ \\tfrac34,\\ -2,\\ 0.5', '\\mathbb{Q}'),
  t('racionalizar', 'Racionalizar', 'Quitar las raíces del denominador multiplicando por algo que vale 1.', '\\frac1{\\sqrt3}=\\frac{\\sqrt3}{3}'),
  t('radian', 'Radián', 'Ángulo cuyo arco mide lo mismo que el radio; $\\pi$ radianes son $180^{\\circ}$.', '180^{\\circ}=\\pi\\ \\text{rad}', '\\text{rad}'),
  t('radical', 'Radical', 'Una expresión con raíz.', '\\sqrt[3]{x^{2}}'),
  t('raiz', 'Raíz', 'La operación inversa de la potencia.', '\\sqrt{49}=7', '\\sqrt{\\ }'),
  t('rango', 'Rango (recorrido)', 'Los valores que salen de una función.', 'x^{2}:\\ [0,\\infty)'),
  t('reales', 'Números reales', 'Todos los racionales e irracionales: la recta completa, sin huecos.', '\\mathbb{R}', '\\mathbb{R}'),
  t('reciproco', 'Recíproco', 'Lo que multiplicado por el número da 1: se voltea la fracción.', '\\frac23\\to\\frac32'),
  t('recta', 'Recta', 'Una función de la forma $y=mx+b$.', 'y=2x+1'),
  t('recta-numerica', 'Recta numérica', 'Una recta donde cada punto es un número real, ordenados de menor a mayor.', '-2<0<3'),
  t('residuo', 'Residuo', 'Lo que sobra en una división.', '7\\div2=3\\ \\text{residuo}\\ 1'),
  t('riemann', 'Suma de Riemann', 'Suma de áreas de rectángulos que aproxima una integral.', '\\sum f(x_{i})\\Delta x', '\\sum'),
  t('secante', 'Secante (función)', 'El recíproco del coseno.', '\\sec x=\\frac{1}{\\cos x}', '\\sec'),
  t('secante-recta', 'Recta secante', 'Recta que corta una curva en dos puntos.', 'm=\\frac{f(b)-f(a)}{b-a}'),
  t('semejantes', 'Términos semejantes', 'Tienen la misma letra con el mismo exponente: se pueden sumar.', '3x^{2}+5x^{2}=8x^{2}'),
  t('seno', 'Seno', 'En el triángulo: opuesto sobre hipotenusa. En el círculo unitario: la coordenada $y$.', '\\sin30^{\\circ}=\\frac12', '\\sin'),
  t('signo', 'Ley de los signos', 'Al multiplicar: signos iguales dan más, distintos dan menos.', '(-)(-)=+'),
  t('simetria', 'Simetría', 'Una gráfica es simétrica si al reflejarla o girarla queda igual.', 'y=x^{2}'),
  t('sistema', 'Sistema de ecuaciones', 'Varias ecuaciones que deben cumplirse a la vez.', '\\begin{cases}x+y=5\\\\x-y=1\\end{cases}'),
  t('subconjunto', 'Subconjunto', 'Todos sus elementos están en el otro conjunto.', '\\mathbb{N}\\subseteq\\mathbb{Z}', '\\subseteq'),
  t('tangente', 'Tangente (función)', 'Opuesto sobre adyacente; también seno entre coseno.', '\\tan x=\\frac{\\sin x}{\\cos x}', '\\tan'),
  t('tangente-recta', 'Recta tangente', 'Recta que toca la curva en un punto siguiendo su dirección.', "y-f(a)=f'(a)(x-a)"),
  t('transformacion', 'Transformación', 'Mover, estirar o reflejar una gráfica.', 'y=a\\,f(x-h)+k'),
  t('trinomio', 'Trinomio', 'Expresión de tres términos.', 'x^{2}+5x+6'),
  t('union', 'Unión', 'Todos los elementos que están en alguno de los conjuntos.', '\\{1,2\\}\\cup\\{2,3\\}=\\{1,2,3\\}', '\\cup'),
  t('vacio', 'Conjunto vacío', 'El conjunto sin elementos.', '\\emptyset=\\{\\}', '\\emptyset'),
  t('valor-absoluto', 'Valor absoluto', 'La distancia de un número al cero: nunca es negativo.', '|-5|=5', '|x|'),
  t('valor-posicional', 'Valor posicional', 'Lo que vale una cifra según el lugar que ocupa.', '4325=4000+300+20+5'),
  t('divisibilidad', 'Divisibilidad', 'Un número es divisible entre otro si la división es exacta (residuo $0$).', '84\\div3=28'),
  t('estimacion', 'Estimación', 'Un resultado aproximado, hecho con números redondos, para saber si la respuesta exacta es razonable.', '49\\cdot21\\approx1000'),
  t('grado', 'Grado de un polinomio', 'El exponente más grande de la variable. Decide la forma de la gráfica lejos del origen.', '3x^{5}-x+2\\to\\text{grado }5'),
  t('interes-compuesto', 'Interés compuesto', 'Los intereses se suman al capital y también ganan intereses: crece como una exponencial.', 'A=A_{0}(1+r)^{t}'),
  t('variable', 'Variable', 'Una letra que representa un número que puede cambiar.', 'x,\\ y,\\ t'),
  t('vertice', 'Vértice', 'El punto más alto o más bajo de una parábola.', 'x_{v}=-\\frac{b}{2a}'),
]

/** La primera lección que explica cada término. */
export const TERM_LESSON: Record<string, string> = {}
for (const l of LESSONS) for (const id of l.glossary ?? []) TERM_LESSON[id] ??= l.id

const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/** Busca por nombre o definición, sin importar tildes ni mayúsculas. */
export function searchGlossary(q: string): Term[] {
  const k = fold(q.trim())
  if (!k) return GLOSSARY
  return GLOSSARY.filter((g) => fold(g.term).includes(k) || fold(g.def).includes(k))
}
