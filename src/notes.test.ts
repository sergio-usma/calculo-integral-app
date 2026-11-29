import katex from 'katex'
import { describe, expect, it } from 'vitest'
import { ALL_FAMILIES, LEVELS, generate } from './engine'

const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1)

describe('explicación línea a línea', () => {
  for (const fam of ALL_FAMILIES)
    it(`familia ${fam}: cada línea de cada variante tiene su explicación`, () => {
      const missing = new Set<string>()
      const math = new Set<string>()
      for (const lv of LEVELS)
        for (const seed of SEEDS)
          for (const s of generate(fam, lv, seed).steps) {
            if (s.notes?.length !== s.lines.length) missing.add(`${lv} «${s.title}»: ${s.notes?.length} notas, ${s.lines.length} líneas`)
            s.lines.forEach((line, i) => {
              const note = s.notes?.[i] ?? ''
              if (note.length < 15) missing.add(`${lv} «${s.title}» L${i}: ${line.slice(0, 70)}`)
              for (const m of note.matchAll(/\$([^$]+)\$/g)) math.add(m[1])
            })
          }
      expect([...missing].slice(0, 25)).toEqual([])
      for (const tex of math) expect(() => katex.renderToString(tex, { throwOnError: true, strict: false }), tex).not.toThrow()
    }, 120000)
})
