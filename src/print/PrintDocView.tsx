/* Compone un documento del esquema para el papel. Es el único sitio que sabe cómo se ve impreso. */
import { Fragment } from 'react'
import type { ReactNode } from 'react'
import { Md, Tex } from '../components/Tex'
import { PlotSvg } from './plot'
import { QrCode, appUrl } from './qr'
import { Icon } from '../components/Icon'
import type { IconName } from '../components/Icon'
import { KIND_NAME, STEP_BOXES, TONE_LABEL } from './schema'
import type { Block, PrintDoc, PrintOptions, PrintStep, Tone } from './schema'

type Figure = Extract<Block, { t: 'figure' }>

/** Ancho impreso de cada tamaño de figura. */
const FIGURE_MM = { small: 80, medium: 120, large: 170 } as const

/** Una fórmula sola en su renglón. El ajuste al ancho lo hace `fitDocument` después de pintar. */
function MathLine({ tex, statement = false }: { tex: string; statement?: boolean }) {
  return (
    <div className={statement ? 'pd-math pd-statement' : 'pd-math'} data-tex={tex}>
      <Tex block>{tex}</Tex>
    </div>
  )
}

function Lines({ step, from, notes }: { step: PrintStep; from: number; notes: boolean }) {
  return (
    <>
      {step.lines.map((tex, j) => {
        const note = step.notes?.[j]?.trim()
        return (
          <div key={j} className={notes ? 'pd-line' : 'pd-line pd-line-bare'}>
            {notes && <div className="pd-note">{note && <Md>{note}</Md>}</div>}
            <span className="pd-num" aria-label={`Línea ${from + j}`}>{from + j}</span>
            <MathLine tex={tex} />
          </div>
        )
      })}
    </>
  )
}

function Steps({ steps, start = 1, notes }: { steps: PrintStep[]; start?: number; notes: boolean }) {
  // Número de la primera línea de cada paso: la numeración sigue de un paso al siguiente.
  const starts = steps.map((_, k) => start + steps.slice(0, k).reduce((sum, s) => sum + s.lines.length, 0))
  const hasNotes = notes && steps.some((s) => s.notes?.some((x) => x.trim()))
  return (
    <ol className={hasNotes ? 'pd-steps pd-steps-notes' : 'pd-steps'}>
      {steps.map((s, k) => {
        const from = starts[k]
        const [first, ...rest] = s.lines
        const restStep = { ...s, lines: rest, notes: s.notes?.slice(1) }
        const boxes = STEP_BOXES.filter((key) => s[key]).map((key) => <Note key={key} tone={key} md={s[key]!} />)
        // Con el riel libre (sin notas por línea), los recuadros van a su lado, como la caja lateral de un libro.
        const aside = boxes.length > 0 && !hasNotes
        return (
          <li key={k} className={aside ? 'pd-step pd-step-aside' : 'pd-step'}>
            {aside && <div className="pd-rail">{boxes}</div>}
            {/* El título, el porqué y la primera línea van juntos: nunca queda un título solo al pie de una hoja. */}
            <div className="pd-keep">
              <div className="pd-step-head">
                <span className="pd-step-n" aria-hidden="true">{k + 1}</span>
                <h4><MdInline text={s.title} /></h4>
              </div>
              {s.why && (
                <div className="pd-why">
                  <Md steps>{s.why}</Md>
                </div>
              )}
              {first !== undefined && <Lines step={{ ...s, lines: [first], notes: s.notes?.slice(0, 1) }} from={from} notes={hasNotes} />}
            </div>
            <Lines step={restStep} from={from + 1} notes={hasNotes} />
            {!aside && boxes}
          </li>
        )
      })}
    </ol>
  )
}

/** Texto corto con $LaTeX$ (títulos de paso). */
function MdInline({ text }: { text: string }) {
  return (
    <>
      {text.split('$').map((part, i) => (i % 2 ? <Tex key={i}>{part}</Tex> : <Fragment key={i}>{part.replace(/\*\*/g, '')}</Fragment>))}
    </>
  )
}

const TONE_ICON: Record<Tone, IconName> = { tip: 'hint', idea: 'bulb', remember: 'book', warn: 'alert', ok: 'check', casio: 'calculator' }

/** Un recuadro: rótulo fijo con su icono (se distingue también en blanco y negro) y, si lo hay, un título. */
/** El rótulo va en línea al comienzo del texto (como en un libro) y el texto fluye sin cortes forzados:
    un recuadro de una idea ocupa uno o dos renglones, no cuatro. */
function Note({ tone, label, md, wide = false }: { tone: Tone; label?: string; md: string; wide?: boolean }) {
  return (
    <aside className={`pd-callout pd-${tone}${wide ? ' pd-wide' : ''}`}>
      <span className="pd-callout-label">
        <Icon name={TONE_ICON[tone]} size={14} />
        <b>{TONE_LABEL[tone]}</b>
        {label && label !== TONE_LABEL[tone] && <span>· {label}</span>}
      </span>
      <Md>{md}</Md>
    </aside>
  )
}

function FigureView({ f }: { f: Figure }) {
  const legend = f.plot?.curves.filter((c) => c.label)
  return (
    <figure className={`pd-figure pd-figure-${f.size ?? 'medium'}`} data-fig={f.id}>
      <div className="pd-figure-art">
        {f.plot ? <PlotSvg spec={f.plot} label={f.alt} widthMm={FIGURE_MM[f.size ?? 'medium']} /> : f.src ? <img src={f.src} alt={f.alt} /> : f.node}
      </div>
      {legend && legend.length > 0 && (
        <ul className="pd-legend">
          {legend.map((c) => (
            <li key={c.expr + c.label}>
              <svg className="pd-swatch" viewBox="0 0 24 8" aria-hidden="true">
                <line x1="1" x2="23" y1="4" y2="4" stroke={c.color} strokeWidth="3" strokeDasharray={c.dashed ? '5 3' : undefined} />
              </svg>
              <Tex>{c.label!}</Tex>
            </li>
          ))}
        </ul>
      )}
      <figcaption>
        {f.number && <b className="pd-label">{f.number}. </b>}
        <MdInline text={f.caption} />
        {f.plot?.note && <> <MdInline text={f.plot.note} /></>}
      </figcaption>
    </figure>
  )
}

function Workspace({ lines }: { lines: number }) {
  return <div className="pd-workspace" style={{ height: `${lines * 8}mm` }} aria-label="Espacio para resolver" />
}

function BlockView({ b, o }: { b: Block; o: PrintOptions }): ReactNode {
  switch (b.t) {
    case 'section':
      return (
        <section className={b.page ? 'pd-section pd-page' : 'pd-section'}>
          {o.book ? <h3 className="pd-h2"><MdInline text={b.title} /></h3> : <h2><MdInline text={b.title} /></h2>}
          <Blocks blocks={b.blocks} o={o} />
        </section>
      )
    case 'heading':
      return o.book ? <h4 className="pd-h3"><MdInline text={b.text} /></h4> : <h3 className="pd-h3"><MdInline text={b.text} /></h3>
    case 'text':
      return (
        <div className="pd-text">
          <Md steps={b.steps}>{b.md}</Md>
        </div>
      )
    case 'math':
      return <MathLine tex={b.tex} statement={b.statement} />
    case 'lines': {
      const notes = o.notes && !!b.notes?.some((x) => x.trim())
      return (
        <div className={notes ? 'pd-steps pd-steps-notes pd-lines' : 'pd-steps pd-lines'}>
          <Lines step={{ title: '', lines: b.lines, notes: b.notes }} from={b.start ?? 1} notes={notes} />
        </div>
      )
    }
    case 'steps':
      return <Steps steps={b.steps} start={b.start} notes={o.notes} />
    case 'figure':
      return <FigureView f={b} />
    case 'figures':
      return (
        <div className="pd-figures">
          {b.items.map((f, i) => <FigureView key={i} f={f} />)}
        </div>
      )
    case 'table':
      return (
        <figure className="pd-table-wrap">
          <table className="pd-table">
            <thead>
              <tr>{b.head.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr>
            </thead>
            <tbody>
              {b.rows.map((r, i) => (
                <tr key={i}>
                  {r.map((c, j) => (j === 0 && !b.math ? <th key={j} scope="row"><MdInline text={c} /></th> : <td key={j}>{b.math && j > 0 ? <Tex>{c}</Tex> : <MdInline text={c} />}</td>))}
                </tr>
              ))}
            </tbody>
          </table>
          {(b.caption || b.number) && (
            <figcaption>
              {b.number && <b className="pd-label">{b.number}. </b>}
              {b.caption && <MdInline text={b.caption} />}
            </figcaption>
          )}
        </figure>
      )
    case 'note':
      return <Note tone={b.tone} label={b.label} md={b.md} wide={b.wide} />
    case 'answer':
      return (
        <div className="pd-answer">
          <b className="pd-answer-label">{b.label ?? 'Resultado'}</b>
          <MathLine tex={b.tex} />
          {b.extra && <div className="pd-answer-extra"><Md>{b.extra}</Md></div>}
        </div>
      )
    case 'workspace':
      return <Workspace lines={b.lines} />
    case 'list': {
      const Tag = b.ordered ? 'ol' : 'ul'
      return (
        <Tag className="pd-list">
          {b.items.map((x, i) => <li key={i}><Md>{x}</Md></li>)}
        </Tag>
      )
    }
    case 'keys':
      return (
        <div className="pd-keys">
          <p className="pd-keys-title"><MdInline text={b.title} /></p>
          <p className="pd-keys-row">
            {b.keys.map((k, i) => <kbd key={i}>{k}</kbd>)}
          </p>
          {b.expect && <p className="pd-keys-expect">Debe mostrar: <MdInline text={b.expect} /></p>}
        </div>
      )
    case 'example':
      return (
        <section className="pd-example">
          <p className="pd-example-label">{b.label}</p>
          <Blocks blocks={b.blocks} o={o} />
        </section>
      )
    case 'opener':
      return (
        <header className="pd-opener">
          <div className="pd-opener-tag">
            <p className="pd-opener-book">{b.book}</p>
            <p className="pd-opener-chapter">Capítulo {b.chapter} · {b.chapterTitle}</p>
            <span className="pd-opener-n" aria-label={`Lección ${b.lesson}`}>{b.lesson}</span>
            {b.href && (
              <span className="pd-opener-qr">
                <QrCode href={b.href} label={`Código QR de la lección ${b.lesson}`} />
                <span>Ábrela en la app</span>
              </span>
            )}
          </div>
          <div className="pd-opener-body">
            <h2><MdInline text={b.title} /></h2>
            {b.goals.length > 0 && (
              <>
                <p className="pd-opener-goals-title">Al terminar podrás</p>
                <ul className="pd-opener-goals">
                  {b.goals.map((g, i) => <li key={i}><Md>{g}</Md></li>)}
                </ul>
              </>
            )}
          </div>
        </header>
      )
    case 'prose':
      return (
        <div className="pd-prose">
          <Md>{b.md}</Md>
        </div>
      )
    case 'boxes':
      return (
        <div className="pd-theory-boxes">
          {b.items.map((n, i) => <Note key={i} tone={n.tone} label={n.label} md={n.md} />)}
        </div>
      )
    case 'sources':
      return (
        <p className="pd-sources">
          <b>Fuentes: </b>
          {b.items.map((x, i) => (
            <Fragment key={i}>
              {i > 0 && '; '}
              {x.label}
              {x.url && <> ({x.url.replace(/^https?:\/\//, '')})</>}
            </Fragment>
          ))}
          .
        </p>
      )
    case 'exercise':
      return (
        <article className="pd-exercise">
          <header className="pd-keep pd-exercise-head">
            <div className="pd-exercise-main">
              <h3><span className="pd-exercise-n">{b.n}</span> <MdInline text={b.title} /></h3>
              <MathLine tex={b.statement} statement />
              {b.task && <div className="pd-text"><Md>{b.task}</Md></div>}
            </div>
            <div className="pd-exercise-qr">
              <QrCode href={b.href} label={`Código QR del ejercicio ${b.n}`} />
              <span>Paso a paso en la app</span>
            </div>
          </header>
          <Blocks blocks={b.blocks} o={o} />
        </article>
      )
  }
}

function Blocks({ blocks, o }: { blocks: Block[]; o: PrintOptions }) {
  return (
    <>
      {blocks.map((b, i) => (
        <Fragment key={i}>{BlockView({ b, o })}</Fragment>
      ))}
    </>
  )
}

const hasSteps = (blocks: Block[]): boolean => blocks.some((b) => b.t === 'steps' || ((b.t === 'section' || b.t === 'exercise') && hasSteps(b.blocks)))

const today = () => new Date().toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' })

export function PrintDocView({ doc, o }: { doc: PrintDoc; o: PrintOptions }) {
  // En el libro, el capítulo y la lección ya llevan su apertura: el documento es solo su contenido.
  if (o.book)
    return (
      <article className="pd pd-book" lang="es" data-module={doc.module}>
        <Blocks blocks={doc.blocks} o={o} />
      </article>
    )
  const student = doc.student || !!o.name.trim() || !!o.course.trim()
  return (
    <article className="pd" lang="es" data-module={doc.module}>
      <header className="pd-head">
        <div className="pd-head-main">
          <h1>{doc.title}</h1>
          <p className="pd-meta">
            {[KIND_NAME[doc.kind], ...doc.meta, today()].join('  ·  ')}
          </p>
          {doc.href && <p className="pd-url">{appUrl(doc.href)}</p>}
        </div>
        {doc.href && (
          <div className="pd-qr">
            <QrCode href={doc.href} label="Código QR para abrirlo en la app" />
            <p>Escanéalo para verlo paso a paso en la app</p>
          </div>
        )}
      </header>
      {student && (
        <dl className="pd-student">
          <div><dt>Nombre</dt><dd>{o.name.trim()}</dd></div>
          <div><dt>Curso</dt><dd>{o.course.trim()}</dd></div>
          <div className="pd-student-date"><dt>Fecha</dt><dd /></div>
        </dl>
      )}
      <Blocks blocks={doc.blocks} o={o} />
      <footer className="pd-end">
        <p>
          Hecho con Cálculo desde cero.
          {doc.href && hasSteps(doc.blocks) && ' En la app, el agente explica cualquier línea numerada: cítala como @L y su número.'}
        </p>
      </footer>
    </article>
  )
}
