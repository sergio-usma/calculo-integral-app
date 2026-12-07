/* El libro como datos para el DOCX (scripts/book/export-data.mjs -> scripts/book/build-docx.py).
   Los mismos bloques validados que compone el PDF, sin los nodos de React (las figuras van como PNG aparte,
   por su id), con cada fórmula traducida a MathML por KaTeX y cada QR como PNG en base64. */
import katex from 'katex'
import { GLOSSARY } from '../content/glossary'
import { appUrl, qrPath } from '../print/qr'
import { validateDoc } from '../print/schema'
import type { Block } from '../print/schema'
import { BIBLIOGRAPHY, apa } from '../content/book/bibliography'
import { BOOK } from './config'
import { CREDITS, HOWTO } from './texts'
import { PARTS, book } from './manifest'

/** Quita lo que no es dato (nodos de React, funciones) para poder pasarlo como JSON. */
const plain = (blocks: Block[]): Block[] => JSON.parse(JSON.stringify(blocks, (k, v) => (k === 'node' || typeof v === 'function' ? undefined : v)))

const DOLLAR = /\$\$([^$]+)\$\$|\$([^$\n]+)\$/g
const MATH_KEYS = new Set(['tex', 'statement'])

/** Toda la LaTeX del libro: los campos de fórmula enteros y los $…$ dentro del markdown. */
function collectTex(value: unknown, out: Set<string>, key = '', mathTable = false): void {
  if (typeof value === 'string') {
    if (MATH_KEYS.has(key) || key === 'lines' || mathTable) out.add(value.trim())
    for (const m of value.matchAll(DOLLAR)) out.add((m[1] ?? m[2]).trim())
    return
  }
  if (Array.isArray(value)) {
    for (const v of value) collectTex(v, out, key, mathTable)
    return
  }
  if (value && typeof value === 'object') {
    const o = value as Record<string, unknown>
    const isMathTable = o.t === 'table' && o.math === true
    for (const [k, v] of Object.entries(o)) collectTex(v, out, k, isMathTable && k === 'rows')
  }
}

function mathml(tex: string): string | null {
  try {
    const html = katex.renderToString(tex, { output: 'mathml', throwOnError: true, strict: 'ignore', displayMode: false })
    const m = html.match(/<math[\s\S]*<\/math>/)
    return m ? m[0] : null
  } catch {
    return null
  }
}

function qrPng(href: string): string {
  const { d, size } = qrPath(appUrl(href))
  const scale = 12
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = (size + 4) * scale
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = '#111'
  for (const m of d.matchAll(/M(\d+) (\d+)/g)) ctx.fillRect((Number(m[1]) + 2) * scale, (Number(m[2]) + 2) * scale, scale, scale)
  return canvas.toDataURL('image/png')
}

const fold = (s: string) => s.normalize('NFC').toLowerCase()

export function bookData() {
  const units = book().map((u) => {
    if (u.kind === 'front') return { kind: u.kind, id: u.id, title: u.title }
    if (u.kind === 'part')
      return { kind: u.kind, id: u.id, part: u.part.n, roman: u.part.roman, partTitle: u.part.title, module: u.part.module, why: u.part.why, chapters: u.chapters }
    if (u.kind === 'chapter') {
      const blocks = plain(validateDoc(u.doc).doc.blocks)
      const answers = u.answers.length ? plain(validateDoc({ ...u.doc, blocks: u.answers }).doc.blocks) : []
      return { kind: u.kind, id: u.id, n: u.n, title: u.title, why: u.why, module: u.module, part: u.part.n, roman: u.part.roman, partTitle: u.part.title, lessons: u.lessons, blocks, answers }
    }
    return { kind: u.kind, id: u.id, title: u.title, blocks: u.doc ? plain(validateDoc(u.doc).doc.blocks) : [] }
  })

  // Fórmulas.
  const tex = new Set<string>()
  collectTex(units, tex)
  collectTex(CREDITS, tex)
  collectTex(HOWTO, tex)
  const math: Record<string, string> = {}
  for (const t of tex) {
    const m = t && mathml(t)
    if (m) math[t] = m
  }

  // QR de cada apertura y cada ejercicio.
  const hrefs = new Set<string>()
  const walk = (v: unknown): void => {
    if (Array.isArray(v)) return v.forEach(walk)
    if (v && typeof v === 'object') {
      const o = v as Record<string, unknown>
      if ((o.t === 'opener' || o.t === 'exercise') && typeof o.href === 'string') hrefs.add(o.href)
      Object.values(o).forEach(walk)
    }
  }
  walk(units)
  const qrs: Record<string, string> = {}
  for (const h of hrefs) qrs[h] = qrPng(h)

  // Índice alfabético: cada término marca (campo XE) las lecciones donde aparece, como el PDF marca sus páginas.
  const xe: Record<string, string[]> = {}
  const patterns = GLOSSARY.map((t) => ({ term: t.term, rx: new RegExp(`(?<![\\p{L}\\p{N}])${fold(t.term).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'u') }))
  const seen: Record<string, number> = {}
  for (const u of units) {
    if (u.kind !== 'chapter' || !('blocks' in u)) continue
    let lesson = ''
    let text = ''
    const flush = () => {
      if (!lesson) return
      const low = fold(text)
      for (const p of patterns) {
        if ((seen[p.term] ?? 0) >= 6 || !p.rx.test(low)) continue
        ;(xe[lesson] ??= []).push(p.term)
        seen[p.term] = (seen[p.term] ?? 0) + 1
      }
    }
    for (const b of u.blocks) {
      if (b.t === 'opener') {
        flush()
        lesson = b.lesson
        text = ''
      }
      text += ' ' + JSON.stringify(b)
    }
    flush()
  }

  return {
    meta: {
      title: BOOK.title,
      subtitle: BOOK.subtitle,
      authors: BOOK.authors,
      authorsLine: BOOK.authors.map((a) => `${a.name}, ${a.degree}`).join(' y '),
      metaAuthor: BOOK.metaAuthor,
      imprint: BOOK.imprint,
      keywords: BOOK.keywords,
      lang: BOOK.language,
      year: BOOK.year,
    },
    parts: PARTS.map((p) => ({ title: p.title, module: p.module })),
    texts: { credits: CREDITS, howto: HOWTO },
    bibliography: BIBLIOGRAPHY.map(apa),
    units,
    math,
    qrs,
    xe,
  }
}
