/* Las lecciones con que nació la sección traen lo esencial; lo que el formato de Pre-cálculo añade se les completa en `legacy.ts`. */
import type { Lesson } from './types'

export type Extra = 'unit' | 'idea' | 'mistakes' | 'bridge' | 'challenge' | 'section' | 'visual' | 'more' | 'glossary'
export type BaseLesson = Omit<Lesson, Extra>
export type LessonExtra = Pick<Lesson, Extra>
