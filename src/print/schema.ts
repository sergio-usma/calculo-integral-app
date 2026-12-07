/* El documento imprimible: un esquema cerrado, como un XML con su DTD. Cada pantalla que se puede
   imprimir (ejercicio, lección, cálculo, respuesta del agente, proyecto final, guía) describe su
   contenido con estos bloques, y un solo renderizador los compone para el papel. Así ninguna pantalla
   decide tamaños, cortes de página ni márgenes: lo hace el renderizador, siempre igual.

   `validateDoc` es la validación contra el esquema: repara lo que puede (líneas sin nota, tablas
   cojas, fórmulas que KaTeX no entiende) y devuelve la lista de lo que corrigió. */
import katex from 'katex'
import type { ReactNode } from 'react'
import type { PlotSpec } from './plot'
import type { ModuleId } from '../courses'

/** Qué es el documento. Va en el encabezado de cada página. */
export type DocKind = 'ejercicio' | 'leccion' | 'calculo' | 'agente' | 'proyecto' | 'guia' | 'formulario'

export const KIND_NAME: Record<DocKind, string> = {
  ejercicio: 'Ejercicio resuelto',
  leccion: 'Lección',
  calculo: 'Cálculo',
  agente: 'Explicación del agente',
  proyecto: 'Proyecto final',
  guia: 'Guía de ejercicios',
  formulario: 'Formulario',
}

/** Un paso del procedimiento: título, porqué y las líneas con su nota al margen. */
export interface PrintStep {
  title: string
  /** Markdown con $LaTeX$. */
  why?: string
  lines: string[]
  /** Una nota por línea (markdown con $LaTeX$); mismo largo que `lines`. */
  notes?: string[]
  tip?: string
  warn?: string
  /** Intuición o porqué, en su propio recuadro. */
  idea?: string
  /** Regla o definición que conviene recordar. */
  remember?: string
}

/** Los seis recuadros de la página, cada uno con un solo nombre. */
export type Tone = 'tip' | 'idea' | 'remember' | 'warn' | 'ok' | 'casio'
/** Los recuadros que puede llevar un paso, en el orden en que se imprimen. */
export const STEP_BOXES = ['remember', 'idea', 'tip', 'warn'] as const
export const TONE_LABEL: Record<Tone, string> = { tip: 'Consejo', idea: 'Idea', remember: 'Recuerda', warn: 'Cuidado', ok: 'Comprobado', casio: 'Casio' }

export type Block =
  /** Sección con título; `page` la empieza en una hoja nueva. */
  | { t: 'section'; title: string; blocks: Block[]; page?: boolean }
  /** Subtítulo dentro de una sección. */
  | { t: 'heading'; text: string }
  /** Párrafo de markdown con $LaTeX$. `steps` aplica la regla de un paso por renglón del agente. */
  | { t: 'text'; md: string; steps?: boolean }
  /** Fórmula sola en su renglón. */
  | { t: 'math'; tex: string; /** El problema a resolver: centrado y 1,2 veces más grande. */ statement?: boolean }
  /** Líneas con su nota al margen, sin títulos de paso (reglas de una lección). */
  | { t: 'lines'; lines: string[]; notes?: string[]; start?: number }
  /** Procedimiento numerado. `start` es el número de la primera línea (para citarla en la app como @L). */
  | { t: 'steps'; steps: PrintStep[]; start?: number }
  /** Figura: un dibujo de la app, una gráfica descrita con datos o una imagen. */
  | { t: 'figure'; caption: string; alt: string; plot?: PlotSpec; node?: ReactNode; src?: string; size?: 'small' | 'medium' | 'large'; /** Rótulo numerado del libro («Figura 3.2»). */ number?: string; /** Identificador estable para exportarla (DOCX). */ id?: string }
  /** Varias figuras lado a lado (dos por fila). */
  | { t: 'figures'; items: Extract<Block, { t: 'figure' }>[] }
  | { t: 'table'; head: string[]; rows: string[][]; /** Celdas en LaTeX en vez de texto. */ math?: boolean; caption?: string; /** Rótulo numerado del libro («Tabla 3.1»). */ number?: string }
  /** Recuadro. `label` es su título (opcional) bajo el rótulo fijo del tipo; `wide` lo lleva a todo el ancho. */
  | { t: 'note'; tone: Tone; label?: string; md: string; wide?: boolean }
  /** El resultado, marcado con resaltador. */
  | { t: 'answer'; label?: string; tex: string; extra?: string }
  /** Espacio cuadriculado para resolver a mano. */
  | { t: 'workspace'; lines: number }
  | { t: 'list'; items: string[]; ordered?: boolean }
  /** Teclas de la Casio. */
  | { t: 'keys'; title: string; keys: string[]; expect?: string }
  /** Apertura de una lección del libro: libro, capítulo, número de lección, título y objetivos. */
  | { t: 'opener'; book: string; chapter: number; chapterTitle: string; lesson: string; title: string; goals: string[]; /** En el libro: QR a la lección en la app. */ href?: string }
  /** El enunciado en un recuadro de libro con su rótulo («Ejemplo 2.4»). */
  | { t: 'example'; label: string; blocks: Block[] }
  /** Párrafo de teoría: justificado, como en un libro. */
  | { t: 'prose'; md: string }
  /** Recuadros en dos columnas (pistas y trucos de una lección). */
  | { t: 'boxes'; items: Extract<Block, { t: 'note' }>[] }
  /** Línea de fuentes al pie de una lección. */
  | { t: 'sources'; items: { label: string; url: string }[] }
  /** Un ejercicio dentro de una guía: número, enunciado y su enlace a la app. */
  | { t: 'exercise'; n: number; title: string; statement: string; task?: string; href: string; blocks: Block[] }

export interface PrintDoc {
  kind: DocKind
  title: string
  /** Una línea de datos bajo el título: módulo, ejercicio, nivel. */
  meta: string[]
  /** Dirección dentro de la app (`/calculo-2/resueltos/4`) para el QR. Sin ella, no hay QR. */
  href?: string
  /** Módulo al que pertenece: da el color del documento (verde azulado, magenta o índigo). */
  module?: ModuleId
  /** Pide nombre, curso y fecha en la cabecera (guías, talleres, proyectos). */
  student?: boolean
  blocks: Block[]
  /** Nombre del archivo PDF sin extensión. */
  file: string
}

/** Lo que se puede ajustar antes de imprimir. Cada documento usa las opciones que le aplican. */
export interface PrintOptions {
  paper: 'carta' | 'a4'
  /** Letra del cuerpo, en puntos. Nunca menos de 10. */
  size: 11 | 12
  /** Incluir el procedimiento y la respuesta (apagado: taller para resolver). */
  solutions: boolean
  /** La nota al margen de cada línea. */
  notes: boolean
  /** Espacio cuadriculado para resolver. */
  workspace: boolean
  /** Las teclas de la Casio para comprobar. */
  casio: boolean
  /** La lección del tema (teoría, fórmulas, recuadros) antes del ejercicio. */
  theory: boolean
  /** Composición de libro: sin cabecera ni pie por documento y con los títulos un nivel más abajo
      (el capítulo es h1 y la lección h2), para que el índice del PDF salga de los títulos. */
  book?: boolean
  /** Datos del estudiante: solo se imprimen, no se guardan. */
  name: string
  course: string
}

export const DEFAULT_OPTIONS: PrintOptions = { paper: 'carta', size: 11, solutions: true, notes: true, workspace: false, casio: false, theory: true, name: '', course: '' }

/** Qué opciones ofrece un documento en la vista previa. */
export type OptionKey = 'solutions' | 'notes' | 'workspace' | 'casio' | 'theory'

// ---------------------------------------------------------------- tipografía del papel

/** Tamaños de letra del documento, en puntos. Ninguno baja de 10: lo comprueban las pruebas. */
export const TYPE_PT = {
  min: 10,
  body: 11,
  note: 10,
  caption: 10,
  meta: 10,
  running: 10,
  h3: 12.5,
  h2: 15,
  title: 21,
} as const

/** La matemática del papel, fija sea cual sea la letra del texto: el procedimiento y el resultado a 13 pt,
    el enunciado (el problema) 1,2 veces más grande, 15,6 pt. Subíndices y exponentes con un mínimo de
    7,6 pt, la proporción de 7 pt sobre 12 pt. Una fórmula que no cabe en su renglón se reduce hasta
    10 pt antes de partirse. La matemática dentro del texto va al tamaño del texto (11 o 12 pt). */
export const MATH_PT = { line: 13, statement: 15.6, answer: 13, scriptMin: 7.6, fitMin: 10 } as const

/** Área de texto de cada papel, en milímetros (papel menos márgenes). */
export const PAPER = {
  carta: { size: 'letter', width: 215.9, height: 279.4 },
  a4: { size: 'A4', width: 210, height: 297 },
} as const
export const MARGIN_MM = { top: 20, side: 18, bottom: 20 } as const
export const textWidthMm = (paper: PrintOptions['paper']) => PAPER[paper].width - 2 * MARGIN_MM.side

/** El libro impreso (KDP, 8,5 x 11 in): caja de texto de 8,5 − 0,875 (lomo) − 0,6 (exterior) = 7,025 in. */
export const BOOK_TEXT_MM = 7.025 * 25.4

/** La rejilla del área de texto: 12 columnas con 4 mm de separación. El riel (columnas 1–4) lleva las
    notas y los recuadros; el cuerpo (5–12), el número de línea y la fórmula. */
export const GRID = { cols: 12, gutter: 4, rail: 5 } as const
export function gridMm(paper: PrintOptions['paper']) {
  return gridForWidth(textWidthMm(paper))
}
/** La rejilla para cualquier ancho de texto (el libro tiene el suyo). */
export function gridForWidth(text: number) {
  const col = (text - (GRID.cols - 1) * GRID.gutter) / GRID.cols
  const span = (n: number) => n * col + (n - 1) * GRID.gutter
  return { text, col, gutter: GRID.gutter, rail: span(GRID.rail), main: span(GRID.cols - GRID.rail) }
}

// ---------------------------------------------------------------- validación

export interface Issue {
  path: string
  problem: string
}

/** ¿KaTeX entiende esta fórmula? */
export function texOk(tex: string): boolean {
  if (!tex.trim()) return false
  try {
    katex.renderToString(tex, { throwOnError: true, strict: 'ignore', displayMode: true })
    return true
  } catch {
    return false
  }
}

/** Fórmulas dentro de un texto con markdown: lo que va entre $…$ o $$…$$. */
export function mathIn(md: string): string[] {
  return [...md.matchAll(/\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g)].map((m) => (m[1] ?? m[2]).trim())
}

const clean = (s: string | undefined) => (s ?? '').trim()

/** Una fórmula que no compila se imprime como texto en vez de como un error rojo. */
const safeTex = (tex: string, path: string, issues: Issue[]): string => {
  if (texOk(tex)) return tex
  issues.push({ path, problem: `Fórmula que KaTeX no entiende: ${tex.slice(0, 60)}` })
  return `\\text{${tex.replace(/[\\{}$&#^_%~]/g, ' ').slice(0, 200)}}`
}

function checkMd(md: string, path: string, issues: Issue[]) {
  for (const tex of mathIn(md)) if (!texOk(tex)) issues.push({ path, problem: `Fórmula en el texto que KaTeX no entiende: ${tex.slice(0, 60)}` })
}

function fixBlocks(blocks: Block[], path: string, issues: Issue[]): Block[] {
  const out: Block[] = []
  blocks.forEach((b, i) => {
    const at = `${path}/${b.t}[${i}]`
    switch (b.t) {
      case 'section': {
        const inner = fixBlocks(b.blocks, at, issues)
        if (!inner.length) return void issues.push({ path: at, problem: 'Sección vacía: se omite.' })
        out.push({ ...b, title: clean(b.title) || 'Sin título', blocks: inner })
        return
      }
      case 'heading':
        if (clean(b.text)) out.push(b)
        return
      case 'text':
        if (!clean(b.md)) return
        checkMd(b.md, at, issues)
        out.push(b)
        return
      case 'math':
        // Se conserva `statement`: el enunciado se imprime más grande que el procedimiento.
        if (clean(b.tex)) out.push({ t: 'math', tex: safeTex(b.tex, at, issues), ...(b.statement ? { statement: true } : {}) })
        return
      case 'example': {
        const inner = fixBlocks(b.blocks, at, issues)
        if (!inner.length) return void issues.push({ path: at, problem: 'Ejemplo vacío: se omite.' })
        out.push({ ...b, label: clean(b.label) || 'Ejemplo', blocks: inner })
        return
      }
      case 'opener': {
        const goals = b.goals.filter((g) => clean(g))
        goals.forEach((g, k) => checkMd(g, `${at}/goal[${k}]`, issues))
        if (clean(b.title)) out.push({ ...b, goals })
        return
      }
      case 'prose':
        if (!clean(b.md)) return
        checkMd(b.md, at, issues)
        out.push(b)
        return
      case 'boxes': {
        const items = fixBlocks(b.items, at, issues) as Extract<Block, { t: 'note' }>[]
        if (items.length) out.push({ t: 'boxes', items })
        return
      }
      case 'sources': {
        const items = b.items.filter((x) => clean(x.label))
        if (items.length) out.push({ t: 'sources', items })
        return
      }
      case 'steps': {
        const steps = b.steps
          .map((s, k) => {
            const sp = `${at}/step[${k}]`
            const lines = s.lines.filter((l) => clean(l)).map((l, j) => safeTex(l, `${sp}/line[${j}]`, issues))
            let notes = s.notes
            if (notes && notes.length !== s.lines.length) {
              issues.push({ path: sp, problem: `Hay ${s.lines.length} líneas y ${notes.length} notas: se completan.` })
              notes = s.lines.map((_, j) => notes?.[j] ?? '')
            }
            notes = notes?.filter((_, j) => clean(s.lines[j]))
            notes?.forEach((n, j) => checkMd(n, `${sp}/note[${j}]`, issues))
            if (s.why) checkMd(s.why, sp, issues)
            // Los recuadros del paso: se revisan como el resto y los vacíos no llegan al papel.
            const boxes: Partial<Record<(typeof STEP_BOXES)[number], string>> = {}
            for (const key of STEP_BOXES) {
              const md = s[key]
              if (md && clean(md)) {
                checkMd(md, `${sp}/${key}`, issues)
                boxes[key] = md
              }
            }
            const { tip: _t, warn: _w, idea: _i, remember: _r, ...rest } = s
            return { ...rest, ...boxes, title: clean(s.title) || `Paso ${k + 1}`, lines, notes }
          })
          .filter((s) => s.lines.length || s.why)
        if (steps.length) out.push({ ...b, steps })
        return
      }
      case 'lines': {
        const [fixed] = fixBlocks([{ t: 'steps', steps: [{ title: '-', lines: b.lines, notes: b.notes }] }], at, issues) as Extract<Block, { t: 'steps' }>[]
        if (fixed) out.push({ ...b, lines: fixed.steps[0].lines, notes: fixed.steps[0].notes })
        return
      }
      case 'figure':
        if (!b.plot && !b.node && !b.src) return void issues.push({ path: at, problem: 'Figura sin contenido: se omite.' })
        if (!clean(b.alt)) issues.push({ path: at, problem: 'Figura sin texto alternativo.' })
        out.push({ ...b, alt: clean(b.alt) || clean(b.caption) })
        return
      case 'figures': {
        const items = fixBlocks(b.items, at, issues) as Extract<Block, { t: 'figure' }>[]
        if (items.length) out.push({ t: 'figures', items })
        return
      }
      case 'table': {
        const cols = b.head.length
        const rows = b.rows.map((r, k) => {
          if (r.length === cols) return r
          issues.push({ path: `${at}/row[${k}]`, problem: `Fila con ${r.length} celdas en una tabla de ${cols} columnas.` })
          return Array.from({ length: cols }, (_, j) => r[j] ?? '')
        })
        out.push({ ...b, rows: b.math ? rows.map((r, k) => r.map((c, j) => (c ? safeTex(c, `${at}/row[${k}]/col[${j}]`, issues) : c))) : rows })
        return
      }
      case 'note':
        if (!clean(b.md)) return
        checkMd(b.md, at, issues)
        out.push(b)
        return
      case 'answer':
        if (clean(b.tex)) out.push({ ...b, tex: safeTex(b.tex, at, issues) })
        return
      case 'workspace':
        out.push({ t: 'workspace', lines: Math.max(3, Math.min(30, Math.round(b.lines))) })
        return
      case 'list': {
        const items = b.items.filter((x) => clean(x))
        items.forEach((x, k) => checkMd(x, `${at}/item[${k}]`, issues))
        if (items.length) out.push({ ...b, items })
        return
      }
      case 'keys':
        if (b.keys.length) out.push(b)
        return
      case 'exercise':
        out.push({ ...b, statement: safeTex(b.statement, at, issues), blocks: fixBlocks(b.blocks, at, issues) })
        return
    }
  })
  return out
}

/** Valida el documento contra el esquema y lo devuelve reparado, con la lista de correcciones. */
export function validateDoc(doc: PrintDoc): { doc: PrintDoc; issues: Issue[] } {
  const issues: Issue[] = []
  const title = clean(doc.title)
  if (!title) issues.push({ path: '/', problem: 'Documento sin título.' })
  const blocks = fixBlocks(doc.blocks, '', issues)
  if (!blocks.length) issues.push({ path: '/', problem: 'Documento sin contenido.' })
  const file = (doc.file || title || 'documento')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\w-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
    .slice(0, 80)
  return { doc: { ...doc, title: title || KIND_NAME[doc.kind], meta: doc.meta.filter((m) => clean(m)), blocks, file: file || 'documento' }, issues }
}

/** Cuántas líneas numeradas tiene un procedimiento: para seguir la numeración en el siguiente. */
export const lineCount = (steps: PrintStep[]) => steps.reduce((n, s) => n + s.lines.length, 0)
