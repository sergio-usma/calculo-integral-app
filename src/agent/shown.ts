/* Lo que se ve de tus mensajes. Al modelo le llega el texto completo; en pantalla, solo lo que pediste. */
import type { Msg } from './AgentContext'

/** Se añade a los mensajes de los botones para que el modelo responda siempre con fórmulas en LaTeX. */
export const LATEX_HINT = ' Escribe TODAS las expresiones y fórmulas en LaTeX ($...$ en línea, $$...$$ en bloque).'

/** Resumen de un mensaje escrito por un botón. */
export interface Shown {
  /** Qué se pidió, en pocas palabras. */
  action: string
  /** Detalle útil (markdown con $LaTeX$). */
  note?: string
}

/** «Tu intento: …» con las respuestas escritas en el campo de fórmulas. */
export function attemptNote(latex: string[]): string {
  const written = latex.filter(Boolean).map((t) => `$${t.replace(/\\placeholder\{\}/g, '\\square ')}$`)
  return written.length ? `Tu intento: ${written.join('; ')}` : 'Todavía sin intento.'
}

export function userView(m: Pick<Msg, 'content' | 'shown'>): { action?: string; note?: string; text?: string } {
  // Las conversaciones guardadas antes no tienen resumen: al menos no muestran la frase técnica.
  return m.shown ? { action: m.shown.action, note: m.shown.note } : { text: m.content.split(LATEX_HINT).join('').trim() }
}

/** Nombre de la conversación en el historial. */
export function titleOf(m: Pick<Msg, 'content' | 'shown'>): string {
  const { action, note, text } = userView(m)
  const detail = note?.split('\n')[0].replace(/\$[^$]*\$/g, '…')
  return (text ?? (detail ? `${action}: ${detail}` : action!)).replace(/\s+/g, ' ').slice(0, 60)
}
