import { describe, expect, it } from 'vitest'
import { book } from './book/manifest'
import { BOOK, BOOK_APP_URL } from './book/config'
import { BIBLIOGRAPHY, apa } from './content/book/bibliography'
import { FAMILY_LIST } from './courses'
import { LESSONS } from './engine/algebra'
import { appUrl, setAppBase } from './print/qr'
import { validateDoc } from './print/schema'
import type { Block } from './print/schema'

const units = book()
const chapters = units.flatMap((u) => (u.kind === 'chapter' ? [u] : []))

function walk(blocks: Block[], fn: (b: Block) => void): void {
  for (const b of blocks) {
    fn(b)
    if (b.t === 'section' || b.t === 'example' || b.t === 'exercise') walk(b.blocks, fn)
    if (b.t === 'figures') walk(b.items, fn)
    if (b.t === 'boxes') walk(b.items, fn)
  }
}

describe('el manuscrito del libro', () => {
  it('tres partes y 28 capítulos numerados en orden, entre preliminares y finales', () => {
    expect(units.filter((u) => u.kind === 'part').map((u) => u.id)).toEqual(['p1', 'p2', 'p3'])
    expect(chapters.map((c) => c.n)).toEqual(Array.from({ length: chapters.length }, (_, i) => i + 1))
    expect(chapters.length).toBe(28)
    expect(units[0].id).toBe('portadilla')
    expect(units.at(-1)?.id).toBe('indice')
    expect(units.findIndex((u) => u.id === 'bibliografia')).toBeGreaterThan(units.findIndex((u) => u.id === 'c28'))
  })

  it('cada lección de Pre-cálculo y cada familia de ejercicios aparece una sola vez', () => {
    const openers: string[] = []
    const families: string[] = []
    for (const c of chapters)
      walk(c.doc.blocks, (b) => {
        if (b.t === 'opener') openers.push(b.lesson)
        if (b.t === 'opener' && /\/resueltos\//.test(b.href ?? '')) families.push(b.href ?? '')
      })
    expect(new Set(openers).size).toBe(openers.length)
    expect(openers.length).toBe(LESSONS.length + FAMILY_LIST.length)
    expect(new Set(families).size).toBe(families.length)
    expect(families.length).toBe(FAMILY_LIST.length)
    // El número de lección sigue al capítulo: «c.k», con k desde 1.
    for (const c of chapters) expect(c.lessons.map((l) => l.n)).toEqual(c.lessons.map((_, k) => `${c.n}.${k + 1}`))
  })

  it('figuras y tablas numeradas de forma consecutiva dentro de cada capítulo', () => {
    for (const c of chapters) {
      for (const kind of ['figura', 'tabla'] as const) {
        const labels = c.captions.filter((x) => x.kind === kind).map((x) => x.label)
        const word = kind === 'figura' ? 'Figura' : 'Tabla'
        expect(labels, `${c.id} ${kind}`).toEqual(labels.map((_, i) => `${word} ${c.n}.${i + 1}`))
      }
      for (const x of c.captions) expect(x.caption.trim().length, x.label).toBeGreaterThan(0)
    }
  })

  it('los capítulos pasan la validación del motor de impresión sin perder bloques', () => {
    for (const c of chapters) {
      const { doc, issues } = validateDoc(c.doc)
      expect(doc.blocks.length, c.id).toBeGreaterThan(0)
      expect(issues.map((i) => i.problem), c.id).toEqual([])
    }
  })

  it('la bibliografía está en APA 7 y en orden alfabético', () => {
    const refs = BIBLIOGRAPHY.map(apa)
    expect(refs.length).toBeGreaterThan(0)
    for (const r of refs) {
      expect(r).toMatch(/^[^()]+ \((\d{4}[a-z]?|s\. f\.(-[a-z])?)\)\. \*[^*]+\*\./)
      expect(r).toMatch(/https:\/\/\S+$/)
    }
    const keys = BIBLIOGRAPHY.map((b) => b.sort)
    expect(keys).toEqual([...keys].sort((a, b) => a.localeCompare(b, 'es')))
  })

  it('los QR del libro apuntan a la app publicada', () => {
    setAppBase(BOOK_APP_URL)
    expect(appUrl('/leccion/x')).toBe('https://sergio-usma.github.io/calculo-integral-app/#/leccion/x')
    setAppBase(null)
    expect(BOOK.metaAuthor).toBe('Sergio Usma')
  })
})
