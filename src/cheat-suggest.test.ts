import { describe, expect, it } from 'vitest'
import { CHEATSHEET } from './content/cheatsheet'
import { SUGGEST } from './pages/Cheat'

describe('sugerencias de una búsqueda vacía en Consultar', () => {
  it.each(SUGGEST)('«%s» encuentra algo', (w) => {
    const hits = CHEATSHEET.flatMap((s) => s.entries.filter((e) => `${s.title} ${e.name} ${e.mnemonic} ${e.why} ${e.tex}`.toLowerCase().includes(w)))
    expect(hits.length).toBeGreaterThan(0)
  })
})
