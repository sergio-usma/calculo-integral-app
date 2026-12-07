/* Numeración consecutiva de figuras y tablas por capítulo («Figura 3.1», «Tabla 3.2»), en el orden
   en que aparecen. Devuelve los bloques numerados y el registro para las listas de figuras y tablas. */
import type { Block } from '../print/schema'

export interface Caption {
  kind: 'figura' | 'tabla'
  /** «Figura 3.2». */
  label: string
  /** La leyenda (markdown con $LaTeX$). */
  caption: string
  chapter: number
  /** Identificador estable de la figura, para exportarla como imagen (DOCX). */
  id?: string
}

export function numberChapter(chapter: number, blocks: Block[]): { blocks: Block[]; captions: Caption[] } {
  const captions: Caption[] = []
  let fig = 0
  let tab = 0
  const walk = (list: Block[]): Block[] =>
    list.map((b): Block => {
      switch (b.t) {
        case 'figure': {
          fig++
          const label = `Figura ${chapter}.${fig}`
          const id = `fig-${chapter}-${fig}`
          captions.push({ kind: 'figura', label, caption: b.caption, chapter, id })
          return { ...b, number: label, id }
        }
        case 'figures':
          return { ...b, items: walk(b.items) as Extract<Block, { t: 'figure' }>[] }
        case 'table': {
          tab++
          const label = `Tabla ${chapter}.${tab}`
          const caption = b.caption ?? (b.math ? 'Respuestas.' : b.head.join(', ') + '.')
          captions.push({ kind: 'tabla', label, caption, chapter })
          return { ...b, number: label, caption }
        }
        case 'section':
        case 'example':
        case 'exercise':
          return { ...b, blocks: walk(b.blocks) }
        default:
          return b
      }
    })
  return { blocks: walk(blocks), captions }
}
