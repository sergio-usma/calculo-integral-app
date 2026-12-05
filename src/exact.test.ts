import { describe, expect, it } from 'vitest'
import { coordTex, exactOf, exactTex, fmtRead, readTex, withApprox } from './engine/util'

describe('fmtRead: 2 decimales fijos, mitad hacia arriba', () => {
  it('deja los enteros tal cual', () => {
    expect(fmtRead(3)).toBe('3')
    expect(fmtRead(-0)).toBe('0')
    expect(fmtRead(2.0000000000001)).toBe('2')
  })
  it('siempre 2 cifras', () => {
    expect(fmtRead(0.1)).toBe('0.10')
    expect(fmtRead(2.5)).toBe('2.50')
    expect(fmtRead(1 / 3)).toBe('0.33')
  })
  it('redondea la mitad hacia arriba, sin el error binario', () => {
    expect(fmtRead(1.005)).toBe('1.01')
    expect(fmtRead(2.675)).toBe('2.68')
    expect(fmtRead(-1.005)).toBe('-1.01')
    expect(fmtRead(0.125)).toBe('0.13')
    expect(fmtRead(1.994)).toBe('1.99')
    expect(fmtRead(1.996)).toBe('2.00')
  })
  it('sin «-0.00» y sin NaN con números muy chicos o muy grandes', () => {
    expect(fmtRead(-0.001)).toBe('0.00')
    expect(fmtRead(1.0000000000287557e-7)).toBe('0.00')
    expect(fmtRead(-3e-8)).toBe('0.00')
    expect(fmtRead(123456.785)).toBe('123456.79')
  })
})

describe('exactOf: la forma exacta de un número calculado', () => {
  it('fracciones', () => {
    expect(exactTex(4 / 3)).toBe('\\frac{4}{3}')
    expect(exactTex(-0.5)).toBe('-\\frac{1}{2}')
    expect(exactOf(4 / 3)?.plain).toBe('4/3')
  })
  it('múltiplos de π', () => {
    expect(exactTex(Math.PI / 2)).toBe('\\frac{\\pi}{2}')
    expect(exactTex((3 * Math.PI) / 4)).toBe('\\frac{3\\pi}{4}')
    expect(exactTex(-Math.PI)).toBe('-\\pi')
    expect(exactOf(Math.PI / 3)?.plain).toBe('pi/3')
  })
  it('raíces', () => {
    expect(exactTex(Math.SQRT2)).toBe('\\sqrt{2}')
    expect(exactTex(-Math.SQRT2)).toBe('-\\sqrt{2}')
    expect(exactTex(Math.SQRT1_2)).toBe('\\frac{\\sqrt{2}}{2}')
    expect(exactTex(2 * Math.sqrt(3))).toBe('2\\sqrt{3}')
    expect(exactTex((3 * Math.sqrt(3)) / 2)).toBe('\\frac{3\\sqrt{3}}{2}')
  })
  it('raíces de cuadráticas', () => {
    expect(exactTex((1 + Math.sqrt(5)) / 2)).toBe('\\frac{1+\\sqrt{5}}{2}')
    expect(exactTex(1 - Math.sqrt(2))).toBe('1-\\sqrt{2}')
  })
  it('e y ln', () => {
    expect(exactTex(Math.E)).toBe('e')
    expect(exactTex(Math.exp(2))).toBe('e^{2}')
    expect(exactTex(Math.LN2)).toBe('\\ln 2')
  })
  it('no inventa: cos x = x no tiene forma sencilla', () => {
    expect(exactTex(0.7390851332151607)).toBeNull()
    expect(coordTex(0.7390851332151607)).toBe('\\approx 0.74')
  })
})

describe('withApprox / readTex', () => {
  it('el decimal va en el mismo renglón', () => {
    expect(withApprox('\\frac{4}{3}', 4 / 3)).toBe('\\frac{4}{3}\\approx 1.33')
    expect(readTex(Math.SQRT2)).toBe('\\sqrt{2}\\approx 1.41')
  })
  it('un entero no lleva decimal', () => {
    expect(withApprox('4', 4)).toBe('4')
    expect(readTex(2)).toBe('2')
  })
})
