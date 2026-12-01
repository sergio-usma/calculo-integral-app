import { describe, expect, it } from 'vitest'
import { speak, speakText } from './speak'
import { pageTitle } from './titles'

describe('fórmulas dichas en palabras', () => {
  it('nombra operaciones y funciones', () => {
    expect(speak('f(x)=-2x+9')).toBe('f(x) igual a menos 2x más 9')
    expect(speak('x^{2}')).toBe('x al cuadrado')
    expect(speak('\\frac{1}{2}')).toBe('1 sobre 2')
    expect(speak('\\sqrt{x}')).toBe('raíz de x')
    expect(speak('\\sin x')).toBe('seno x')
    expect(speak('2*x/3')).toBe('2 por x entre 3')
    expect(speak('\\pi R^{2}\\,dx')).toBe('pi R al cuadrado dx')
  })
  it('no deja comandos, llaves ni signos de dólar', () => {
    const said = speakText('**Disco:** $dV=\\pi\\left(R^{2}-r^{2}\\right)dx$')
    expect(said).not.toMatch(/[\\{}$*]/)
    expect(said).toContain('al cuadrado')
  })
})

describe('título de la pestaña', () => {
  it('cambia con la pantalla', () => {
    expect(pageTitle('/')).toBe('Cálculo desde cero')
    expect(pageTitle('/calculo-2/examen')).toMatch(/^Examen · /)
    expect(pageTitle('/consultar/tarjetas')).toMatch(/^Tarjetas · /)
    expect(pageTitle('/calculo-2/resueltos/4')).toMatch(/^Ejercicio resuelto · /)
    expect(pageTitle('/fundamentos/leccion/signos')).toMatch(/^Lección · /)
    expect(pageTitle('/calculo-1')).toMatch(/^Cálculo I · /)
    expect(pageTitle('/nada')).toMatch(/^Página no encontrada/)
  })
})
