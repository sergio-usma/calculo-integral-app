/* Plantilla del proyecto final de un módulo: un ejercicio grande en partes, con intento antes de mirar,
   el procedimiento línea por línea, figuras, GeoGebra y conclusiones, y su PDF para entregar.
   Cada módulo describe su proyecto con un `Capstone`; la plantilla se encarga de la navegación,
   el enunciado, el «siguiente» y el PDF. */
import { compile } from 'mathjs/number'
import { useMemo, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import type { SetURLSearchParams } from 'react-router-dom'
import { LATEX_HINT, useAgent } from '../agent/AgentContext'
import { attemptNote } from '../agent/shown'
import { ATTEMPT_QUICK, useBossContext, useLineActions } from '../components/boss-agent'
import { Lbl } from '../components/Icon'
import { MathField } from '../components/MathField'
import { StepDebugger } from '../components/StepDebugger'
import { Md, Tex } from '../components/Tex'
import type { ModuleId } from '../courses'
import { latexToExpr } from '../engine/latex'
import type { Step } from '../engine/types'
import { PrintAction, usePrintable } from '../print/PrintContext'
import { judgeChallenge } from './judge'
import type { Printable } from '../print/PrintContext'

export interface PartContext {
  sp: URLSearchParams
  setSp: SetURLSearchParams
}

export interface CapstonePart {
  /** Va en la dirección (`?parte=`); la primera parte no lleva parámetro. */
  id: string
  label: string
  render: (ctx: PartContext) => ReactNode
}

export interface Capstone {
  module: ModuleId
  /** Dirección de la página del proyecto. */
  base: string
  title: string
  /** De qué trata, en pocas palabras (va bajo el título). */
  subject: string
  /** Enunciado completo: markdown con $LaTeX$. */
  statement: string
  parts: CapstonePart[]
  /** El PDF del proyecto completo. */
  print: Printable
}

export function CapstonePage({ capstone: c }: { capstone: Capstone }) {
  const [sp, setSp] = useSearchParams()
  const index = Math.max(0, c.parts.findIndex((p) => p.id === sp.get('parte')))
  const part = c.parts[index]
  const next = c.parts[index + 1]
  const href = (id: string) => (id === c.parts[0].id ? c.base : `${c.base}?parte=${id}`)
  usePrintable(c.print)
  return (
    <div className="page fb">
      <header className="fb-head">
        <h1>{c.title}</h1>
        <p className="fb-subject">{c.subject}</p>
        {index === 0 ? (
          <div className="fb-statement"><Md>{c.statement}</Md></div>
        ) : (
          <details className="fb-statement">
            <summary>Ver el enunciado</summary>
            <Md>{c.statement}</Md>
          </details>
        )}
      </header>
      <nav className="fb-parts" aria-label="Partes del proyecto">
        {c.parts.map((p, i) => (
          <Link key={p.id} to={href(p.id)} className={i === index ? 'on' : ''} aria-current={i === index ? 'page' : undefined}>
            <span className="fb-part-n" aria-hidden="true">{i + 1}</span>
            {p.label}
          </Link>
        ))}
      </nav>

      <div key={part.id}>{part.render({ sp, setSp })}</div>

      <div className="fb-next">
        {next ? (
          <Link className="btn btn-big" to={href(next.id)}>
            Seguir: {next.label}
          </Link>
        ) : (
          <PrintAction printable={c.print} className="btn btn-primary btn-big btn-with-icon">
            Guardar el proyecto en PDF
          </PrintAction>
        )}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- partes reutilizables

interface Context {
  id: string
  title: string
  method: string
  /** Lo que ve el estudiante, para el agente. */
  sees: string
  statement: string
  statementTex: string
}

/** Una parte que se lee: la figura fija arriba (o al lado) y el procedimiento línea por línea. */
export function StepsPart({ steps, figure, figureLabel, context, label }: { steps: Step[]; figure: ReactNode; figureLabel: string; context: Context; label: string }) {
  const lines = useMemo(() => steps.flatMap((s) => s.lines), [steps])
  const actions = useLineActions()
  useBossContext({ id: context.id, title: context.title, method: context.method, lines, extra: `EL ESTUDIANTE VE: ${context.sees}`, statement: context.statement, statementTex: context.statementTex })
  return (
    <section className="fb-region" aria-label={label}>
      <div className="fb-region-figure" data-sticky-top role="group" aria-label={figureLabel}>
        {figure}
      </div>
      <div className="fb-steps">
        <StepDebugger stacked steps={steps} onAsk={actions.onAsk} onSelectLine={actions.onSelectLine} />
      </div>
    </section>
  )
}

/** Un reto con respuesta numérica: se intenta primero, con pistas graduadas y errores reconocidos. */
export interface Challenge {
  id: string
  /** Lo que se pide, para el agente («la pendiente de la tangente en x = 3»). */
  what: string
  /** Instrucción en pantalla (markdown con $LaTeX$). */
  prompt: string
  /** Rótulo del campo de respuesta. */
  answerLabel: string
  /** Resultado en LaTeX, para mostrarlo al acertar. */
  answerTex: string
  value: number
  hints: string[]
  /** Respuestas equivocadas que se reconocen, con lo que se le dice al estudiante. */
  slips: [value: number, message: string][]
  /** Mensaje cuando no coincide con nada conocido. */
  otherwise: string
  statement: string
  statementTex: string
}

function numberOf(latex: string): number | null {
  try {
    const v: unknown = compile(latexToExpr(latex)).evaluate({})
    return typeof v === 'number' && Number.isFinite(v) ? v : null
  } catch {
    return null
  }
}

const NO_LINES: string[] = []

export function ChallengePart({ ch, figure, onSteps }: { ch: Challenge; figure: ReactNode; onSteps: () => void }) {
  const agent = useAgent()
  const [text, setText] = useState('')
  const [message, setMessage] = useState('')
  const [shown, setShown] = useState(0)
  const [ok, setOk] = useState(false)
  useBossContext({
    id: `${ch.id}-intento`,
    title: `Intento: ${ch.what}`,
    method: 'Lo decide el estudiante',
    lines: NO_LINES,
    extra: `MODO PRÁCTICA: el estudiante intenta hallar ${ch.what}. NO reveles la respuesta ni el procedimiento completo; da pistas graduadas.`,
    quick: ATTEMPT_QUICK,
    statement: ch.statement,
    statementTex: ch.statementTex,
  })
  const check = (e: FormEvent) => {
    e.preventDefault()
    if (!text.trim() || ok) return
    const value = numberOf(text)
    if (value === null) return setMessage('No entiendo lo que escribiste. Revisa que no falte ningún número ni signo.')
    const r = judgeChallenge(ch, value)
    setOk(r.ok)
    setMessage(r.message)
  }
  const checkId = `${ch.id}-check`
  return (
    <div className="fb-attempt">
      <div className="fb-attempt-figure">{figure}</div>
      <form onSubmit={check}>
        <div className="solve-lead"><Md>{ch.prompt}</Md></div>
        <p className="solve-answer-label">{ch.answerLabel}</p>
        <MathField
          label={ch.answerLabel}
          value={text}
          onChange={(v) => {
            setText(v)
            setMessage('')
          }}
          onEnter={() => document.getElementById(checkId)?.click()}
          variable={null}
          disabled={ok}
          invalid={!!message}
          feedback={<div className="solve-wrong">{message && <Md>{message}</Md>}</div>}
        />
        <div aria-live="polite">
          {ok && (
            <div className="solve-right">
              <b>Correcto.</b> <Tex>{ch.answerTex}</Tex>. Compara tu procedimiento con el de la app.
            </div>
          )}
          {ch.hints.slice(0, shown).map((hint, i) => (
            <div key={i} className="solve-hint">
              <b>Pista {i + 1}</b>
              <Md>{hint}</Md>
            </div>
          ))}
        </div>
        <div className="solve-bar">
          <div className="solve-actions">
            {!ok && (
              <button type="submit" id={checkId} className="btn btn-primary btn-big btn-with-icon" disabled={!text.trim()}>
                <Lbl icon="check">Comprobar</Lbl>
              </button>
            )}
            {!ok && shown < ch.hints.length && (
              <button type="button" className="btn btn-big btn-with-icon" onClick={() => setShown(shown + 1)}>
                <Lbl icon="hint">Pista {shown + 1} de {ch.hints.length}</Lbl>
              </button>
            )}
          </div>
          <div className="solve-more">
            <button type="button" className={ok ? 'btn btn-primary btn-big btn-with-icon' : 'btn btn-big btn-with-icon'} onClick={onSteps}>
              <Lbl icon="steps">Ver paso a paso</Lbl>
            </button>
            {!ok && (
              <button
                type="button"
                className="btn btn-big btn-with-icon"
                disabled={agent.busy}
                onClick={() => {
                  agent.setOpen(true)
                  if (!agent.configured) return
                  void agent.send(
                    `Estoy intentando hallar ${ch.what}. Mi intento es: ${text ? `$${text}$` : '(nada todavía)'}. Dame UNA pista corta sobre qué sigue, sin darme la respuesta.` + LATEX_HINT,
                    `RESPUESTA CORRECTA (SECRETA, NO LA REVELES): ${ch.answerTex}`,
                    { action: 'Pista, por favor', note: `${ch.answerLabel}.\n\n${attemptNote([text])}` },
                  )
                }}
              >
                <Lbl icon="agent">Pista del agente</Lbl>
              </button>
            )}
          </div>
        </div>
      </form>
    </div>
  )
}

/** Una parte con reto: primero el intento; con `?ver=pasos`, el procedimiento. */
export function ChallengeThenSteps({ ctx, partId, heading, solvedTitle, ch, figure, steps, context }: { ctx: PartContext; partId: string; heading: string; solvedTitle: ReactNode; ch: Challenge; figure: ReactNode; steps: Step[]; context: Context }) {
  const solved = ctx.sp.get('ver') === 'pasos'
  return (
    <section aria-labelledby={`${partId}-title`}>
      <div className="fb-axis-head">
        <h2 id={`${partId}-title`}>{solved ? solvedTitle : heading}</h2>
        {solved && <button className="btn" onClick={() => ctx.setSp({ parte: partId }, { replace: true })}>Volver a intentarlo</button>}
      </div>
      {solved ? (
        <StepsPart steps={steps} figure={figure} figureLabel={heading} context={context} label={heading} />
      ) : (
        <ChallengePart ch={ch} figure={figure} onSteps={() => ctx.setSp({ parte: partId, ver: 'pasos' }, { replace: true })} />
      )}
    </section>
  )
}

/** Tabla de comparación (filas con rótulo y celdas en LaTeX). */
export function CompareTable({ head, rows }: { head: string[]; rows: { label: string; cells: string[] }[] }) {
  return (
    <div className="table-scroll">
      <table className="fb-table">
        <thead>
          <tr>
            <td />
            {head.map((h) => <th key={h} scope="col">{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label}>
              <th scope="row">{row.label}</th>
              {row.cells.map((c, i) => <td key={i}><Tex>{c}</Tex></td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function ConclusionList({ items }: { items: string[] }) {
  return (
    <ol className="fb-conclusions">
      {items.map((text) => (
        <li key={text}>
          <Md>{text}</Md>
        </li>
      ))}
    </ol>
  )
}

