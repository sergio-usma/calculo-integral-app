/* Mínimos de la matemática: 18 px en pantalla y 7 pt en el PDF, aun en subíndices y exponentes; el
   enunciado, 1,2 veces el procedimiento. */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const katexCss = readFileSync('node_modules/katex/dist/katex.css', 'utf8')
const floor = readFileSync('src/styles/math-floor.css', 'utf8')
const tokens = readFileSync('src/styles/tokens.css', 'utf8')
const px = (name: string) => Number(new RegExp(`${name}:\\s*([\\d.]+)px`).exec(tokens)?.[1])

describe('piso de la matemática', () => {
  it('cada regla de KaTeX que achica la letra tiene su piso', () => {
    const shrinking = [...katexCss.matchAll(/([^{}]+)\{([^}]*)\}/g)].filter((m) => /reset-size\d+\.size\d+/.test(m[1]) && Number(/font-size:\s*([\d.]+)em/.exec(m[2])?.[1] ?? 1) < 1)
    expect(shrinking.length).toBeGreaterThan(0)
    const rules = floor.split('\n').filter((l) => l.includes('{'))
    expect(rules).toHaveLength(shrinking.length)
    for (const r of rules) expect(r).toMatch(/font-size: max\(var\(--math-min, 0px\), [\d.]+em\)/)
  })

  it('con el procedimiento a su tamaño, un subíndice al 70 % no baja de 18 px', () => {
    expect(px('--math-min')).toBe(18)
    expect(px('--math-line') * 0.7).toBeGreaterThanOrEqual(18)
  })

  it('el enunciado mide 1,2 veces el procedimiento', () => {
    expect(px('--math-statement')).toBeCloseTo(px('--math-line') * 1.2, 5)
  })

  it('las teclas del teclado no bajan del mínimo', () => {
    expect(readFileSync('src/styles/keypad.css', 'utf8')).toMatch(/\.key-math \.katex \{ font-size: max\(var\(--math-min\)/)
  })

  it('los pasos de una operación van numerados en círculo, nunca con el marcador «1.»', () => {
    const css = readFileSync('src/styles/features.css', 'utf8')
    expect(css).toMatch(/\.pc-steps \{ list-style: none; counter-reset: pc-step;/)
    expect(css).toMatch(/\.pc-steps > li::before \{\s*content: counter\(pc-step\)[\s\S]*?border-radius: 999px/)
    const page = readFileSync('src/pages/Precalculo.tsx', 'utf8')
    expect(page.match(/<ol className="pc-steps"[^>]*>/g)?.every((t) => t.includes('role="list"'))).toBe(true)
  })
})
