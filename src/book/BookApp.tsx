/* El libro impreso, unidad por unidad: `#/libro/<unidad>` compone una unidad (preliminar, parte, capítulo
   o final) para que scripts/book/build-book.mjs la guarde como PDF. No es una pantalla de la app: no
   tiene barra ni menú y solo se abre desde el script.
   El script inyecta `window.__bookPages` (las páginas de la pasada anterior) para el contenido, las
   listas y el índice; la página avisa que terminó con `window.__bookReady`. */
import { Fragment, useLayoutEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { Md } from '../components/Tex'
import { GLOSSARY } from '../content/glossary'
import { fitDocument } from '../print/fit'
import { PrintDocView } from '../print/PrintDocView'
import { setAppBase } from '../print/qr'
import { BOOK_TEXT_MM, gridForWidth, validateDoc } from '../print/schema'
import type { PrintDoc } from '../print/schema'
import { CREDITS, HOWTO } from './texts'
import { bookData } from './data'
import { BOOK, BOOK_APP_URL, TODO } from './config'
import { BOOK_OPTIONS, PARTS, book, unitById } from './manifest'
import type { BookUnit } from './manifest'
import '../print/print.css'
import './book.css'

/** Lo que el script sabe de la pasada anterior: en qué página quedó cada cosa (folio impreso). */
export interface BookPages {
  units: Record<string, string>
  lessons: Record<string, string>
  captions: Record<string, string>
  terms: Record<string, string[]>
}

declare global {
  interface Window {
    __bookPages?: BookPages
    __bookReady?: boolean
    __bookError?: string
    __bookUnits?: unknown
    __bookTerms?: { id: string; term: string }[]
    __bookData?: () => unknown
  }
}

setAppBase(BOOK_APP_URL)

const pages = (): BookPages => window.__bookPages ?? { units: {}, lessons: {}, captions: {}, terms: {} }
const AUTHORS = BOOK.authors.map((a) => `${a.name}, ${a.degree}`).join(' y ')

/** El resumen que lee el script: qué unidades hay, en orden, y qué buscar en cada PDF. */
export function bookSummary() {
  return book().map((u) => ({
    id: u.id,
    kind: u.kind,
    title: u.kind === 'part' ? `Parte ${u.part.roman} · ${u.part.title}` : u.title,
    module: u.kind === 'chapter' ? u.module : u.kind === 'part' ? u.part.module : null,
    part: u.kind === 'chapter' ? u.part.n : u.kind === 'part' ? u.part.n : null,
    chapter: u.kind === 'chapter' ? u.n : null,
    lessons: u.kind === 'chapter' ? u.lessons.map((l) => ({ n: l.n, title: l.title })) : [],
    captions: u.kind === 'chapter' ? u.captions.map((c) => ({ label: c.label, id: c.id ?? null })) : [],
  }))
}

// ---------------------------------------------------------------- piezas

const Todo = ({ children }: { children: ReactNode }) => <span className="bk-todo">{TODO} {children}</span>

function Leader({ label, page, level = 1 }: { label: ReactNode; page?: string; level?: number }) {
  return (
    <li className={`bk-toc-row bk-toc-l${level}`}>
      <span className="bk-toc-label">{label}</span>
      <span className="bk-toc-dots" aria-hidden="true" />
      <span className="bk-toc-page">{page ?? '—'}</span>
    </li>
  )
}

function Inline({ md }: { md: string }) {
  return <Md>{md}</Md>
}

// ---------------------------------------------------------------- preliminares

function Front({ id }: { id: string }) {
  const p = pages()
  switch (id) {
    case 'portadilla':
      return (
        <section className="bk-front bk-halftitle">
          <h1 className="bk-display">{BOOK.title}</h1>
        </section>
      )
    case 'portada':
      return (
        <>
          <section className="bk-front bk-titlepage">
            <h1 className="bk-display bk-display-xl">{BOOK.title}</h1>
            <p className="bk-subtitle">{BOOK.subtitle}</p>
            <ul className="bk-modules">
              {PARTS.map((x) => (
                <li key={x.n} data-module={x.module}>{x.title}</li>
              ))}
            </ul>
            <p className="bk-authors">{AUTHORS}</p>
            <p className="bk-imprint">{BOOK.imprint}</p>
          </section>
          <section className="bk-front bk-credits">
            {CREDITS.map((md, i) => (
              <p key={i}>{md.includes(TODO) ? <>{md.slice(0, md.indexOf(TODO))}<Todo>{md.slice(md.indexOf(TODO) + TODO.length).trim()}</Todo></> : <Inline md={md} />}</p>
            ))}
          </section>
        </>
      )
    case 'dedicatoria':
      return (
        <section className="bk-front bk-dedication">
          <h1 className="bk-hidden-h">Dedicatoria</h1>
          <p><Todo>dedicatoria</Todo></p>
        </section>
      )
    case 'autores':
      return (
        <section className="bk-front">
          <h1 className="bk-h1">Sobre los autores</h1>
          {BOOK.authors.map((a) => (
            <div key={a.name} className="bk-author">
              <h2 className="bk-h2">{a.name}, {a.degree}</h2>
              <p><Todo>biografía (formación, experiencia docente y profesional)</Todo></p>
            </div>
          ))}
        </section>
      )
    case 'prologo':
      return (
        <section className="bk-front">
          <h1 className="bk-h1">Prólogo</h1>
          <p><Todo>texto del prólogo</Todo></p>
          <p className="bk-signature"><Todo>firma, lugar y fecha</Todo></p>
        </section>
      )
    case 'como-usar':
      return (
        <section className="bk-front bk-howto">
          <h1 className="bk-h1">Cómo usar este libro</h1>
          {HOWTO.map((x, i) => (
            <Fragment key={i}>
              {x.h && <h2 className="bk-h2">{x.h}</h2>}
              <Inline md={x.md} />
            </Fragment>
          ))}
        </section>
      )
    case 'contenido':
      return (
        <section className="bk-front">
          <h1 className="bk-h1">Contenido</h1>
          <ol className="bk-toc">
            {book().map((u) => {
              if (u.kind === 'front') return u.id === 'como-usar' ? <Leader key={u.id} label={u.title} page={p.units[u.id]} /> : null
              if (u.kind === 'part')
                return (
                  <li key={u.id} className="bk-toc-part" data-module={u.part.module}>
                    Parte {u.part.roman} · {u.part.title}
                  </li>
                )
              if (u.kind === 'chapter')
                return (
                  <Fragment key={u.id}>
                    <Leader label={<><b className="bk-toc-n">{u.n}</b> {u.title}</>} page={p.units[u.id]} />
                    {u.lessons.map((l) => (
                      <Leader key={l.n} level={2} label={<><span className="bk-toc-n">{l.n}</span> <MdLine text={l.title} /></>} page={p.lessons[l.n]} />
                    ))}
                  </Fragment>
                )
              return <Leader key={u.id} label={u.title} page={p.units[u.id]} />
            })}
          </ol>
        </section>
      )
    case 'figuras':
    case 'tablas': {
      const kind = id === 'figuras' ? 'figura' : 'tabla'
      return (
        <section className="bk-front">
          <h1 className="bk-h1">{id === 'figuras' ? 'Lista de figuras' : 'Lista de tablas'}</h1>
          <ol className="bk-toc bk-lof">
            {book().flatMap((u) =>
              u.kind === 'chapter'
                ? u.captions.filter((c) => c.kind === kind).map((c) => <Leader key={c.label} label={<><b className="bk-toc-n">{c.label}</b> <MdLine text={c.caption} /></>} page={p.captions[c.label]} />)
                : [],
            )}
          </ol>
        </section>
      )
    }
  }
  return null
}

/** Texto de una línea con $LaTeX$ y **negritas**, sin párrafos. */
function MdLine({ text }: { text: string }) {
  return (
    <span className="bk-mdline">
      <Md>{text}</Md>
    </span>
  )
}

// ---------------------------------------------------------------- partes y capítulos

function PartView({ u }: { u: Extract<BookUnit, { kind: 'part' }> }) {
  return (
    <section className="bk-sep bk-part" data-module={u.part.module}>
      <div className="bk-sep-inner">
        <p className="bk-part-n">Parte {u.part.roman}</p>
        <h1 className="bk-part-title">{u.part.title}</h1>
        <p className="bk-part-why">{u.part.why}</p>
        <ol className="bk-part-list">
          {u.chapters.map((c) => (
            <li key={c.n}>
              <b>{c.n}</b> {c.title}
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

function ChapterView({ u }: { u: Extract<BookUnit, { kind: 'chapter' }> }) {
  const doc = validateDoc(u.doc).doc
  const answers: PrintDoc | null = u.answers.length ? validateDoc({ ...u.doc, blocks: u.answers, file: `${u.doc.file}-respuestas` }).doc : null
  return (
    <>
      <section className="bk-sep bk-chapter" data-module={u.module}>
        <div className="bk-chapter-band">
          <span className="bk-chapter-num">{u.n}</span>
        </div>
        <div className="bk-sep-inner">
          <p className="bk-chapter-kicker">Parte {u.part.roman} · {u.part.title} · Capítulo {u.n}</p>
          <h1 className="bk-chapter-title">{u.title}</h1>
          <div className="bk-chapter-why"><Md>{u.why}</Md></div>
        </div>
        <div className="bk-sep-foot" />
      </section>
      <section className="bk-overview pd" data-module={u.module}>
        <p className="bk-overview-title">En este capítulo</p>
        <ol className="bk-overview-list">
          {u.lessons.map((l) => (
            <li key={l.n}>
              <span className="bk-overview-n">{l.n}</span>
              <div>
                <div className="bk-overview-lesson"><MdLine text={l.title} /></div>
                {l.goals.length > 0 && <div className="bk-overview-goals"><MdLine text={l.goals.join(' ')} /></div>}
              </div>
            </li>
          ))}
        </ol>
      </section>
      <div className="bk-body">
        <PrintDocView doc={doc} o={BOOK_OPTIONS} />
      </div>
      {answers && (
        <div className="bk-answers">
          <h2 className="bk-h2 bk-answers-title">Respuestas de la práctica · Capítulo {u.n}</h2>
          <PrintDocView doc={answers} o={BOOK_OPTIONS} />
        </div>
      )}
    </>
  )
}

// ---------------------------------------------------------------- finales

function BackView({ u }: { u: Extract<BookUnit, { kind: 'back' }> }) {
  if (u.id === 'indice') {
    const p = pages()
    const terms = [...GLOSSARY].sort((a, b) => a.term.localeCompare(b.term, 'es')).filter((t) => p.terms[t.id]?.length)
    let letter = ''
    return (
      <section className="bk-front bk-index">
        <h1 className="bk-h1">Índice alfabético</h1>
        <ul className="bk-index-list">
          {terms.map((t) => {
            const first = t.term.normalize('NFD')[0].toUpperCase()
            const head = first !== letter
            letter = first
            return (
              <Fragment key={t.id}>
                {head && <li className="bk-index-letter">{first}</li>}
                <li className="bk-index-row">
                  {t.term}, {p.terms[t.id].join(', ')}
                </li>
              </Fragment>
            )
          })}
        </ul>
      </section>
    )
  }
  const doc = u.doc ? validateDoc(u.doc).doc : null
  return (
    <section className={`bk-back bk-back-${u.id}`}>
      <h1 className="bk-h1">{u.title}</h1>
      {doc && <PrintDocView doc={doc} o={BOOK_OPTIONS} />}
    </section>
  )
}

// ---------------------------------------------------------------- la página

export function BookApp() {
  const id = decodeURIComponent(location.hash.replace(/^#\/libro\/?/, '').split('?')[0])
  const root = useRef<HTMLDivElement>(null)
  window.__bookUnits = bookSummary()
  window.__bookTerms = GLOSSARY.map((t) => ({ id: t.id, term: t.term }))
  window.__bookData = bookData
  const u = id ? unitById(id) : undefined
  useLayoutEffect(() => {
    let alive = true
    void document.fonts.ready.then(() => {
      if (!alive || !root.current) return
      try {
        for (const el of root.current.querySelectorAll<HTMLElement>('.pd')) fitDocument(el)
      } catch (e) {
        window.__bookError = e instanceof Error ? e.message : String(e)
      }
      window.__bookReady = true
    })
    return () => {
      alive = false
    }
  }, [id])
  const grid = gridForWidth(BOOK_TEXT_MM)
  const style = {
    ['--pd-size' as string]: '11pt',
    ['--pd-text' as string]: `${grid.text}mm`,
    ['--pd-col' as string]: `${grid.col.toFixed(2)}mm`,
    ['--pd-gutter' as string]: `${grid.gutter}mm`,
    ['--pd-rail' as string]: `${grid.rail.toFixed(2)}mm`,
    ['--pd-main' as string]: `${grid.main.toFixed(2)}mm`,
  }
  return (
    <div ref={root} className="bk" lang="es" style={style}>
      {!u && <p>Unidad desconocida: {id || '(ninguna)'}. Unidades: {book().map((x) => x.id).join(', ')}</p>}
      {u?.kind === 'front' && <Front id={u.id} />}
      {u?.kind === 'part' && <PartView u={u} />}
      {u?.kind === 'chapter' && <ChapterView u={u} />}
      {u?.kind === 'back' && <BackView u={u} />}
    </div>
  )
}
