/* Contraste WCAG 2.2 AA de la paleta «Fichas plastificadas», en claro y en oscuro: el texto de cada
   módulo sobre el escritorio, la ficha y su lavado; y el texto sobre su color sólido (botones, pestañas). */
import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync('src/styles/tokens.css', 'utf8')
const darkStart = css.indexOf(":root[data-theme='dark']")
const legacy = css.indexOf('Legado:')
const light = css.slice(0, darkStart)
const dark = css.slice(darkStart, legacy)

const read = (block: string, name: string) => {
  const m = new RegExp(`${name}:\\s*(#[0-9a-f]{6})`, 'i').exec(block)
  if (!m) throw new Error(`Falta ${name}`)
  return m[1]
}
const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const ratio = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

const MODS = ['pre', 'c1', 'c2', 'con', 'ink']

describe.each([
  ['claro', light],
  ['oscuro', dark],
])('contraste en modo %s', (_, block) => {
  const desk = read(block, '--desk')
  const card = read(block, '--card')

  it('texto y texto tenue sobre el escritorio y la ficha', () => {
    for (const bg of [desk, card]) {
      expect(ratio(read(block, '--text'), bg)).toBeGreaterThanOrEqual(7)
      expect(ratio(read(block, '--text-muted'), bg)).toBeGreaterThanOrEqual(4.5)
    }
  })

  it.each(MODS)('módulo %s: su texto sobre escritorio, ficha y lavado; y sobre su sólido', (m) => {
    const text = read(block, `--mod-${m}-text`)
    for (const bg of [desk, card, read(block, `--mod-${m}-tint`)]) expect(ratio(text, bg)).toBeGreaterThanOrEqual(4.5)
    expect(ratio(read(block, `--mod-${m}-on`), read(block, `--mod-${m}-solid`))).toBeGreaterThanOrEqual(4.5)
    // El texto normal sobre el lavado (las fichas de atrás, la franja del módulo).
    expect(ratio(read(block, '--text'), read(block, `--mod-${m}-tint`))).toBeGreaterThanOrEqual(4.5)
  })

  it('el contorno de las fichas se distingue del escritorio (3:1)', () => {
    expect(ratio(read(block, '--outline'), desk)).toBeGreaterThanOrEqual(3)
  })

  it('los estados se leen sobre su fondo', () => {
    for (const s of ['ok', 'warn', 'tip']) expect(ratio(read(block, `--${s}-line`), read(block, `--${s}`))).toBeGreaterThanOrEqual(4.5)
  })
})

it('los colores que lee el 3D están en hexadecimal', () => {
  for (const n of ['--fb-curva', '--fb-arriba', '--fb-lado', '--fb-cara', '--fb-uno', '--fb-element', '--fb-radius']) expect(css).toMatch(new RegExp(`${n}:\\s*#[0-9a-f]{6}`, 'i'))
})

it('el tema lo elige la persona, no el sistema: ninguna hoja usa prefers-color-scheme', () => {
  for (const f of readdirSync('src/styles')) expect(readFileSync(`src/styles/${f}`, 'utf8'), f).not.toContain('prefers-color-scheme')
  expect(darkStart).toBeGreaterThan(0)
})

it('el modo claro tiene el fondo blanco', () => {
  expect(read(light, '--desk')).toBe('#ffffff')
})
