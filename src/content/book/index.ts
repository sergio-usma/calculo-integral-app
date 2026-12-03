/* El libro: cada módulo es un libro con capítulos, y cada familia de ejercicios es una lección.
   El PDF de un ejercicio antepone su lección, como la página de un texto escolar. */
import type { ModuleId } from '../../courses'
import { CALCULO_1 } from './calculo1'
import { CALCULO_2 } from './calculo2'
import { PRECALCULO } from './precalculo'
import { SOURCES } from './sources'
import type { TopicLesson } from './types'

export type { TopicLesson } from './types'
export { SOURCES } from './sources'

const BOOK_NAME: Record<ModuleId, string> = { precalculo: 'Pre-cálculo', 'calculo-1': 'Cálculo I', 'calculo-2': 'Cálculo II' }

/** Capítulos de cada libro, con sus lecciones (familias) en el orden de estudio. */
export const CHAPTERS: Record<ModuleId, { title: string; families: number[] }[]> = {
  precalculo: [
    { title: 'Rectas y relaciones', families: [201, 207, 208] },
    { title: 'Funciones cuadráticas', families: [202, 203, 204] },
    { title: 'Otras funciones', families: [205, 206] },
  ],
  'calculo-1': [
    { title: 'Límites y continuidad', families: [101, 102, 103, 104] },
    { title: 'La derivada', families: [105, 106, 107] },
    { title: 'Reglas de derivación', families: [108, 109, 110, 111] },
    { title: 'Aplicaciones de la derivada', families: [112, 113, 114, 115, 116] },
  ],
  'calculo-2': [
    { title: 'La integral', families: [301, 304, 302, 303] },
    { title: 'Técnicas de integración', families: [1, 2, 3, 4, 5, 6, 305, 306] },
    { title: 'Aplicaciones de la integral', families: [7, 8, 9, 10, 11, 307, 308] },
    { title: 'Preparación del parcial', families: [12, 13] },
  ],
}

const LESSONS: Record<number, TopicLesson> = { ...PRECALCULO, ...CALCULO_1, ...CALCULO_2 }

export const lessonFor = (family: number): TopicLesson | undefined => LESSONS[family]

export interface BookPlace {
  book: string
  chapter: number
  chapterTitle: string
  /** «2.4»: capítulo y lección. */
  lesson: string
}

/** Dónde va la lección de una familia dentro de su libro. */
export function bookPlace(family: number): BookPlace | undefined {
  for (const [module, chapters] of Object.entries(CHAPTERS) as [ModuleId, (typeof CHAPTERS)[ModuleId]][]) {
    for (const [i, ch] of chapters.entries()) {
      const j = ch.families.indexOf(family)
      if (j >= 0) return { book: BOOK_NAME[module], chapter: i + 1, chapterTitle: ch.title, lesson: `${i + 1}.${j + 1}` }
    }
  }
  return undefined
}

export const sourceOf = (id: keyof typeof SOURCES) => SOURCES[id]
