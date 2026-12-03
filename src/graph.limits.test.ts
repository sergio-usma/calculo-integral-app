/// <reference types="node" />
// Los controles del área en el plano: imán a los cortes, tramos entre cortes, pasos de − / + y qué límite mueve un toque.
import { describe, expect, it } from 'vitest'
import { cutPairs, limitFor, limitText, snapTo, stepped } from './graph/plane'

describe('límites del área a mano', () => {
  it('el imán lleva al corte más cercano dentro de la tolerancia', () => {
    expect(snapTo(0.97, [0, 1], 0.05)).toBe(1)
    expect(snapTo(0.9, [0, 1], 0.05)).toBe(0.9)
    expect(snapTo(0.015, [0, 0.04], 0.05)).toBe(0)
  })

  it('los tramos son entre cortes consecutivos, en orden', () => {
    expect(cutPairs([2, 0, 1])).toEqual([[0, 1], [1, 2]])
    expect(cutPairs([1])).toEqual([])
  })

  it('− y + van al múltiplo vecino del paso', () => {
    expect(stepped(1, 0.5, 1)).toBe(1.5)
    expect(stepped(1, 0.5, -1)).toBe(0.5)
    expect(stepped(0.3, 0.5, 1)).toBe(0.5)
    expect(stepped(0.3, 0.5, -1)).toBe(0)
    expect(stepped(0.1 + 0.2, 0.1, 1)).toBe(0.4)
  })

  it('un toque mueve el límite que le corresponde', () => {
    expect(limitFor(3, null, null)).toBe('a')
    expect(limitFor(-1, 0, 2)).toBe('a')
    expect(limitFor(5, 0, 2)).toBe('b')
    expect(limitFor(0.4, 0, 2)).toBe('a')
    expect(limitFor(1.6, 0, 2)).toBe('b')
    expect(limitText(1 / 3)).toBe('0.333333')
  })
})

describe('auditoría móvil: reglas que no deben volver atrás', async () => {
  const { readFileSync } = await import('node:fs')
  const css = (f: string) => readFileSync(`src/styles/${f}`, 'utf8')

  it('el riel de herramientas crece con su segunda columna y la paleta del celular va bajo el dibujo', () => {
    expect(css('features.css')).toMatch(/\.ws-rail \{[^}]*writing-mode: vertical-lr/)
    expect(css('features.css')).toContain('.tool-pop.is-tray {')
  })

  it('las funciones plegadas van de a parejas y ninguna tecla baja de 66 px', () => {
    expect(css('keypad.css')).toContain('repeat(auto-fill, minmax(66px, 1fr))')
    expect(css('keypad.css')).not.toContain('--fn-cols')
  })

  it('la hoja del teclado llega al borde de lo visible y no deja franja blanca', () => {
    expect(css('keypad.css')).toContain('bottom: var(--vv-bottom, 0px)')
    expect(css('keypad.css')).toContain('.keypad-dock.is-sheet::after')
    expect(readFileSync('index.html', 'utf8')).toContain('viewport-fit=cover')
  })

  it('la pestaña de cada módulo no se monta sobre la tarjeta de arriba', () => {
    expect(css('home.css')).toMatch(/\.mod-grid \{[^}]*gap: calc\(var\(--mod-tab\) \+ 16px\)/)
  })
})
