/* El libro completo como una lista ordenada de unidades: preliminares, partes, capítulos y finales.
   No escribe contenido nuevo: arma cada capítulo con los mismos datos y constructores que usan los PDF
   de la app (lecciones de Pre-cálculo, lecciones del tema y ejercicios resueltos de cada familia). */
import type { ReactNode } from 'react'
import { VisualView } from '../components/precalc/Visual'
import { CHAPTERS, lessonFor } from '../content/book'
import { CHEATSHEET } from '../content/cheatsheet'
import { GLOSSARY } from '../content/glossary'
import { BIBLIOGRAPHY, apa } from '../content/book/bibliography'
import { familyInfo, lessonHref, practiceHref, solvedHref } from '../courses'
import type { ModuleId } from '../courses'
import { UNITS, lessonsOf } from '../engine/algebra'
import type { Lesson } from '../engine/algebra'
import type { AlgEx } from '../engine/precalc/types'
import { generate } from '../engine'
import type { Level, Problem } from '../engine/types'
import { levelLabel } from '../engine/types'
import { rng } from '../engine/util'
import { solutionBlocks, statementOf, taskOf, topicBlocks } from '../print/builders'
import type { Block, PrintDoc, PrintOptions } from '../print/schema'
import { numberChapter } from './numbering'
import type { Caption } from './numbering'

export const BOOK_OPTIONS: PrintOptions = { paper: 'carta', size: 11, solutions: true, notes: true, workspace: false, casio: false, theory: true, book: true, name: '', course: '' }

export const PARTS = [
  { n: 1, roman: 'I', module: 'precalculo', title: 'Pre-cálculo', why: 'El álgebra, las funciones y la trigonometría que necesitas antes de empezar, desde cero.' },
  { n: 2, roman: 'II', module: 'calculo-1', title: 'Cálculo I', why: 'Límites, derivadas y sus aplicaciones: cómo cambia una función.' },
  { n: 3, roman: 'III', module: 'calculo-2', title: 'Cálculo II', why: 'La integral, sus técnicas y sus aplicaciones: áreas y volúmenes.' },
] as const

/** Una lección dentro del capítulo: su número («3.2»), su título y lo que se aprende. */
export interface LessonRef {
  n: string
  title: string
  goals: string[]
}

export type BookUnit =
  | { kind: 'front'; id: FrontId; title: string }
  | { kind: 'part'; id: string; part: (typeof PARTS)[number]; chapters: { n: number; title: string }[] }
  | {
      kind: 'chapter'
      id: string
      n: number
      title: string
      why: string
      module: ModuleId
      part: (typeof PARTS)[number]
      lessons: LessonRef[]
      doc: PrintDoc
      /** Respuestas de la práctica, al final del capítulo. */
      answers: Block[]
      captions: Caption[]
    }
  | { kind: 'back'; id: BackId; title: string; doc?: PrintDoc }

export type FrontId = 'portadilla' | 'portada' | 'dedicatoria' | 'autores' | 'prologo' | 'como-usar' | 'contenido' | 'figuras' | 'tablas'
export type BackId = 'formulario' | 'glosario' | 'bibliografia' | 'indice'

const FRONT: { id: FrontId; title: string }[] = [
  { id: 'portadilla', title: 'Portadilla' },
  { id: 'portada', title: 'Portada y créditos' },
  { id: 'dedicatoria', title: 'Dedicatoria' },
  { id: 'autores', title: 'Sobre los autores' },
  { id: 'prologo', title: 'Prólogo' },
  { id: 'como-usar', title: 'Cómo usar este libro' },
  { id: 'contenido', title: 'Contenido' },
  { id: 'figuras', title: 'Lista de figuras' },
  { id: 'tablas', title: 'Lista de tablas' },
]

// ---------------------------------------------------------------- práctica

/** Un ejercicio de práctica de Pre-cálculo en una línea: el enunciado y, si es de opción, sus opciones. */
function practiceItem(x: AlgEx): string {
  if (x.kind !== 'choice' || !x.choices?.length) return x.prompt
  return `${x.prompt} Opciones: ${x.choices.map((c, i) => `(${String.fromCharCode(97 + i)}) ${c}`).join('; ')}.`
}

const figure = (node: ReactNode, caption: string, alt: string): Block => ({ t: 'figure', node, caption, alt, size: 'large' })

const INTERACTIVE = /^(Toca|Mueve|Arrastra|Desliza|Cambia|Pulsa|Elige|Usa el deslizador)\b/
/** Las leyendas de la app invitan a tocar el dibujo; en papel se queda solo lo que se ve. Una frase que empieza
    con «Mueve …: lo que pasa» conserva lo que pasa; una que solo pide tocar se quita. */
export function printCaption(caption: string): string {
  const sentences = caption.match(/[^.]+(?:\.(?!\d)|$)/g) ?? [caption]
  const kept = sentences
    .map((x) => x.trim())
    .filter(Boolean)
    .map((x) => {
      if (!INTERACTIVE.test(x)) return x
      const i = x.indexOf(':')
      if (i < 0) return ''
      const rest = x.slice(i + 1).trim()
      return rest.charAt(0).toUpperCase() + rest.slice(1)
    })
    .filter(Boolean)
  return kept.length ? kept.join(' ') : caption
}

// ---------------------------------------------------------------- capítulos de Pre-cálculo (lecciones)

function precalcLesson(l: Lesson, c: number, k: number): { blocks: Block[]; answers: Block[]; ref: LessonRef } {
  const n = `${c}.${k}`
  const unit = UNITS.find((u) => u.id === l.unit)!
  const r = rng(l.id.length * 977 + 3)
  const practice = Array.from({ length: 4 }, () => l.gen(r))
  const reto = l.challenge(rng(l.id.length * 131 + 7))
  const visuals: Block[] = (l.visual ?? []).map((v) =>
    v.kind === 'table'
      ? { t: 'table', head: v.head, rows: v.rows, caption: printCaption(v.caption) }
      : figure(<VisualView v={v} />, printCaption(v.caption), printCaption(v.caption).replace(/\$/g, '')),
  )
  const blocks: Block[] = [
    { t: 'opener', book: 'Pre-cálculo', chapter: c, chapterTitle: unit.title, lesson: n, title: l.title, goals: [], href: lessonHref(l.id) },
    { t: 'prose', md: l.idea },
    { t: 'prose', md: `**Por qué importa.** ${l.why}` },
    ...visuals,
    { t: 'section', title: 'Reglas', blocks: [{ t: 'lines', lines: l.rules.map((x) => x.tex), notes: l.rules.map((x) => x.say) }] },
    {
      t: 'example',
      label: `Ejemplo ${n}`,
      blocks: [{ t: 'text', md: l.example.title }, { t: 'lines', lines: l.example.steps.map((s) => s.tex), notes: l.example.steps.map((s) => s.say), start: l.rules.length + 1 }],
    },
    ...(l.more ?? []).map(
      (m, j): Block => ({ t: 'example', label: `Ejemplo ${n}.${j + 2}`, blocks: [{ t: 'text', md: m.title }, { t: 'lines', lines: m.steps.map((s) => s.tex), notes: m.steps.map((s) => s.say) }] }),
    ),
    { t: 'note', tone: 'warn', wide: true, label: 'Errores frecuentes', md: l.mistakes.map((m) => `- Mal: $${m.wrong}$ · Bien: $${m.right}$. ${m.why}`).join('\n') },
    { t: 'note', tone: 'remember', wide: true, md: l.memory },
    { t: 'section', title: 'Y en Cálculo…', blocks: [{ t: 'text', md: l.bridge }] },
    {
      t: 'section',
      title: `Practica ${n}`,
      blocks: [
        { t: 'list', ordered: true, items: practice.map(practiceItem) },
        { t: 'text', md: `**Reto.** ${practiceItem(reto)}` },
        { t: 'text', md: `Las respuestas están al final del capítulo ${c}.` },
      ],
    },
  ]
  const answers: Block[] = [
    { t: 'heading', text: `${n} ${l.title}` },
    { t: 'list', ordered: true, items: practice.map((x) => x.explain) },
    { t: 'text', md: `**Reto.** ${reto.explain}` },
  ]
  return { blocks, answers, ref: { n, title: l.title, goals: [] } }
}

// ---------------------------------------------------------------- capítulos de ejercicios resueltos

const PRACTICE_LEVELS: Level[] = ['G1', 'H1']

function tryGenerate(family: number, level: Level, seed: number): Problem | null {
  try {
    return generate(family, level, seed)
  } catch {
    return null
  }
}

function familyLesson(family: number, c: number, k: number, chapterTitle: string, book: string): { blocks: Block[]; answers: Block[]; ref: LessonRef } {
  const n = `${c}.${k}`
  const info = familyInfo(family)
  const p = generate(family, 'T', 1)
  const topic = lessonFor(family)
  // La lección del tema lleva el número del libro completo, no el del módulo.
  const theory = topicBlocks(family).map((b): Block => (b.t === 'opener' ? { ...b, book, chapter: c, chapterTitle, lesson: n, href: solvedHref(family) } : b))
  const opener: Block[] = theory.length ? [] : [{ t: 'opener', book, chapter: c, chapterTitle, lesson: n, title: info.title, goals: [], href: solvedHref(family) }]
  const task = taskOf(p)
  const variants = PRACTICE_LEVELS.map((lv) => ({ lv, v: tryGenerate(family, lv, 1) })).filter((x): x is { lv: Level; v: Problem } => !!x.v)
  const blocks: Block[] = [
    ...opener,
    ...theory,
    { t: 'example', label: `Ejemplo ${n}`, blocks: [{ t: 'math', tex: statementOf(p), statement: true }, ...(task ? [{ t: 'text', md: task } as Block] : [])] },
    { t: 'section', title: 'Solución paso a paso', blocks: solutionBlocks(p, BOOK_OPTIONS) },
  ]
  if (variants.length)
    blocks.push({
      t: 'section',
      title: `Practica ${n}`,
      blocks: [
        { t: 'text', md: `Resuelve sin mirar la solución. Cada código abre la variante en la app, paso a paso. Las respuestas están al final del capítulo ${c}.` },
        ...variants.map(
          ({ lv, v }, i): Block => ({ t: 'exercise', n: i + 1, title: levelLabel(family, lv), statement: statementOf(v), task: taskOf(v), href: practiceHref(family, lv, `seed=1&ver=solucion`), blocks: [] }),
        ),
      ],
    })
  const answers: Block[] = variants.length
    ? [{ t: 'heading', text: `${n} ${topic?.title ?? info.title}` }, { t: 'table', head: ['Ejercicio', 'Respuesta'], math: true, caption: `Respuestas de la práctica ${n}.`, rows: variants.map(({ lv, v }, i) => [`${i + 1}. ${levelLabel(family, lv)}`, v.answer]) }]
    : []
  return { blocks, answers, ref: { n, title: topic?.title ?? info.title, goals: topic?.goals ?? [] } }
}

// ---------------------------------------------------------------- el libro

function chapter(n: number, title: string, why: string, part: (typeof PARTS)[number], parts: { blocks: Block[]; answers: Block[]; ref: LessonRef }[]): Extract<BookUnit, { kind: 'chapter' }> {
  const module = part.module as ModuleId
  // Cada lección empieza en una hoja nueva: lo hace la hoja de estilo del libro en cada apertura.
  const blocks = parts.flatMap((x) => x.blocks)
  const answers = parts.flatMap((x) => x.answers)
  const numbered = numberChapter(n, [...blocks, ...answers])
  const doc: PrintDoc = { kind: 'leccion', title, meta: [part.title], module, blocks: numbered.blocks.slice(0, blocks.length), file: `capitulo-${n}` }
  return { kind: 'chapter', id: `c${String(n).padStart(2, '0')}`, n, title, why, module, part, lessons: parts.map((x) => x.ref), doc, answers: numbered.blocks.slice(blocks.length), captions: numbered.captions }
}

function buildBook(): BookUnit[] {
  const units: BookUnit[] = FRONT.map((f) => ({ kind: 'front', ...f }))
  let c = 0
  const chapters: Extract<BookUnit, { kind: 'chapter' }>[][] = [[], [], []]
  // Parte I: las unidades de Pre-cálculo, con sus lecciones, y después sus ejercicios resueltos.
  for (const u of UNITS) {
    c++
    chapters[0].push(chapter(c, u.title, u.why, PARTS[0], lessonsOf(u.id).map((l, k) => precalcLesson(l, c, k + 1))))
  }
  const modules: ModuleId[] = ['precalculo', 'calculo-1', 'calculo-2']
  modules.forEach((m, i) => {
    for (const ch of CHAPTERS[m]) {
      c++
      const title = m === 'precalculo' ? `Ejercicios resueltos: ${ch.title.toLowerCase()}` : ch.title
      const lessons = ch.families.map((f, k) => familyLesson(f, c, k + 1, title, PARTS[i].title))
      const why = lessons.map((x) => x.ref.title).join(', ') + '.'
      chapters[i].push(chapter(c, title, why, PARTS[i], lessons))
    }
  })
  PARTS.forEach((part, i) => {
    units.push({ kind: 'part', id: `p${part.n}`, part, chapters: chapters[i].map((x) => ({ n: x.n, title: x.title })) })
    units.push(...chapters[i])
  })
  units.push(
    { kind: 'back', id: 'formulario', title: 'Formulario', doc: formulario() },
    { kind: 'back', id: 'glosario', title: 'Glosario', doc: glosario() },
    { kind: 'back', id: 'bibliografia', title: 'Bibliografía', doc: bibliografia() },
    { kind: 'back', id: 'indice', title: 'Índice alfabético' },
  )
  return units
}

// ---------------------------------------------------------------- finales

function formulario(): PrintDoc {
  const blocks: Block[] = CHEATSHEET.map((s) => ({
    t: 'section',
    title: s.title,
    blocks: [{ t: 'lines', lines: s.entries.map((e) => e.tex), notes: s.entries.map((e) => `**${e.name}.** ${e.why}`) }],
  }))
  return { kind: 'formulario', title: 'Formulario', meta: [], blocks, file: 'formulario' }
}

function glosario(): PrintDoc {
  const terms = [...GLOSSARY].sort((a, b) => a.term.localeCompare(b.term, 'es'))
  const items = terms.map((t) => `**${t.term}**${t.sym ? ` ($${t.sym}$)` : ''}. ${t.def}${t.ex ? ` Ejemplo: $${t.ex}$.` : ''}`)
  return { kind: 'formulario', title: 'Glosario', meta: [], blocks: [{ t: 'list', items }], file: 'glosario' }
}

function bibliografia(): PrintDoc {
  return {
    kind: 'formulario',
    title: 'Bibliografía',
    meta: [],
    blocks: [
      { t: 'text', md: 'Obras citadas en las lecciones (cada lección indica la sección exacta al pie). Formato APA, 7.ª edición.' },
      { t: 'list', items: BIBLIOGRAPHY.map(apa) },
    ],
    file: 'bibliografia',
  }
}

let cache: BookUnit[] | null = null
/** El libro, construido una vez (las variantes usan semillas fijas: siempre sale igual). */
export const book = (): BookUnit[] => (cache ??= buildBook())
export const unitById = (id: string) => book().find((u) => u.id === id)
