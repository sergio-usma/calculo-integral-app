/* La lección del tema que el PDF pone antes de un ejercicio, como la página de un libro de texto:
   objetivos, la idea en un párrafo, las fórmulas clave, una ruta corta y recuadros de pistas, trucos,
   errores comunes y la Casio. Texto breve y directo, pensado para leer sin perderse (TDAH). */
import type { Tone } from '../../print/schema'
import type { SourceId } from './sources'

export interface TopicLesson {
  /** Título de la lección (puede diferir del título del ejercicio). */
  title: string
  /** Lo que el estudiante podrá hacer: 2 o 3 frases que empiezan con verbo. */
  goals: string[]
  /** La idea central: 1 o 2 párrafos cortos (markdown con $LaTeX$), se imprimen justificados. */
  idea: string[]
  /** Fórmulas clave, cada una con su lectura en palabras. */
  keys: { tex: string; say: string }[]
  /** La receta: de 3 a 5 pasos cortos. */
  route: string[]
  /** Recuadros: recuerda, idea, truco (tip), cuidado (warn) y Casio. */
  boxes: { tone: Tone; label?: string; md: string }[]
  sources: SourceId[]
}
