/* Textos de los preliminares que comparten el PDF (BookApp) y el DOCX (scripts/book/build-docx.py). */
import { BOOK, BOOK_APP_URL, TODO } from './config'

/** Página de créditos: cada elemento es un párrafo en markdown de la app. */
export const CREDITS: string[] = [
  `**${BOOK.title}**. ${BOOK.subtitle}.`,
  `© ${BOOK.year} ${BOOK.authors.map((a) => a.name).join(' y ')}. Todos los derechos reservados. Ninguna parte de este libro puede reproducirse sin permiso escrito de los autores, salvo citas breves con fines de reseña o de estudio.`,
  `${BOOK.edition}, ${BOOK.year}. Publicado de forma independiente (${BOOK.imprint}).`,
  `ISBN: ${TODO} número asignado por Amazon KDP`,
  'Algunas lecciones se basan en libros de texto de OpenStax (Rice University), publicados con licencia Creative Commons Atribución 4.0 Internacional (CC BY 4.0); cada lección cita al pie la sección de donde sale y la bibliografía recoge las obras completas.',
  'Tipografías: Atkinson Hyperlegible (Braille Institute) y Barlow Condensed, con licencia SIL Open Font License 1.1; las fórmulas se componen con KaTeX (licencia MIT) y CMU Serif (SIL Open Font License).',
  `La aplicación que acompaña al libro, con todos los ejercicios paso a paso y sus variantes: ${BOOK_APP_URL}`,
  'Los autores revisaron cada procedimiento y cada resultado; aun así, si encuentras un error, la app permite reportarlo.',
]

/** «Cómo usar este libro»: secciones con subtítulo opcional y markdown. */
export const HOWTO: { h?: string; md: string }[] = [
  { md: 'Este libro parte de cero: no da por sabido ningún paso. Está organizado en tres partes que se estudian en orden: **Pre-cálculo** (el álgebra, las funciones y la trigonometría que se necesitan antes de empezar), **Cálculo I** (límites, derivadas y sus aplicaciones) y **Cálculo II** (la integral, sus técnicas y sus aplicaciones). Cada parte tiene su color, que también ves en la pestaña del canto del libro.' },
  { h: 'Cómo es una lección', md: '- **La apertura** dice el número de la lección, su título y lo que podrás hacer al terminar.\n- **La idea** cuenta en pocas líneas de qué se trata y por qué importa.\n- **Las reglas y las fórmulas clave** van en líneas numeradas. La columna de la izquierda explica cada línea con palabras.\n- **Los ejemplos** se resuelven paso a paso, sin saltarse nada. Cada línea lleva su número para que puedas citarla.\n- **Los recuadros** marcan lo que conviene *recordar*, una *idea* para entender, un *consejo* y un *cuidado* con el error más común.\n- **Practica** cierra la lección con ejercicios para resolver sin mirar. Las respuestas están al final de cada capítulo.' },
  { h: 'El libro y la app', md: `Cada lección y cada ejercicio llevan un código QR. Escanéalo con el celular y la app lo abre: ahí está el mismo ejercicio paso a paso, con pistas graduadas, su gráfica, una versión en Python y las teclas para comprobarlo en la calculadora Casio fx-570ES PLUS. Con **Otra variante** la app genera un ejercicio nuevo del mismo tipo, ya verificado, para practicar cuantas veces quieras. Si una línea no te queda clara, el agente de la app la explica: cítala como @L y su número.\n\nLa app es gratuita y está en ${BOOK_APP_URL}` },
  { h: 'Cómo estudiar', md: 'Estudia en bloques cortos: unos 15 minutos de trabajo y 3 de pausa. Lee la idea, sigue el ejemplo con lápiz y papel, y solo después resuelve la práctica sin mirar la solución. Si te equivocas, vuelve a la línea donde cambió el resultado: ahí está el error.' },
]
