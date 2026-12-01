import { describe, expect, it } from 'vitest'
import { LATEX_HINT, attemptNote, titleOf, userView } from './shown'

describe('lo que se ve de tus mensajes', () => {
  const sent = 'Estoy practicando. Mi intento es: $x^2$. Dame UNA pista corta.' + LATEX_HINT

  it('un botón muestra la acción y el detalle, no las instrucciones', () => {
    const view = userView({ content: sent, shown: { action: 'Pista, por favor', note: attemptNote(['x^2']) } })
    expect(view).toEqual({ action: 'Pista, por favor', note: 'Tu intento: $x^2$' })
    expect(JSON.stringify(view)).not.toContain('Dame UNA')
  })

  it('lo escrito a mano se ve tal cual, y las conversaciones viejas sin la frase técnica', () => {
    expect(userView({ content: '¿Por qué es negativo?' })).toEqual({ text: '¿Por qué es negativo?' })
    expect(userView({ content: 'Explica la línea.' + LATEX_HINT })).toEqual({ text: 'Explica la línea.' })
  })

  it('el intento vacío o con huecos se lee bien', () => {
    expect(attemptNote([''])).toBe('Todavía sin intento.')
    expect(attemptNote(['\\frac{1}{\\placeholder{}}'])).toBe('Tu intento: $\\frac{1}{\\square }$')
  })

  it('el historial se titula con el resumen', () => {
    expect(titleOf({ content: sent, shown: { action: 'Explícame más', note: 'Fracciones' } })).toBe('Explícame más: Fracciones')
    expect(titleOf({ content: sent, shown: { action: 'Explica esta línea' } })).toBe('Explica esta línea')
    expect(titleOf({ content: 'a'.repeat(90) })).toHaveLength(60)
  })
})
