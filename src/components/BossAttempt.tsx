/* Intentar antes de mirar: escribir el volumen, pedir pistas de menos a más y, si hace falta, ir paso a paso. */
import { compile } from 'mathjs/number'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { LATEX_HINT, useAgent } from '../agent/AgentContext'
import { attemptNote } from '../agent/shown'
import { ATTEMPT, VOLUME_TEX, isRight, judge } from '../engine/finalboss'
import type { Axis } from '../engine/finalboss'
import { latexToExpr } from '../engine/latex'
import { ATTEMPT_QUICK, useBossContext } from './boss-agent'
import { Lbl } from './Icon'
import { MathField } from './MathField'
import { RegionFigure } from './RegionFigure'
import { Md, Tex } from './Tex'

const NO_LINES: string[] = []

function numberOf(latex: string): number | null {
  try {
    const v: unknown = compile(latexToExpr(latex)).evaluate({})
    return typeof v === 'number' && Number.isFinite(v) ? v : null
  } catch {
    return null
  }
}

export function BossAttempt({ axis, onSteps }: { axis: Axis; onSteps: () => void }) {
  const agent = useAgent()
  const [text, setText] = useState('')
  const [message, setMessage] = useState('')
  const [shown, setShown] = useState(0)
  const [ok, setOk] = useState(false)
  const name = axis.toUpperCase()
  const { hints } = ATTEMPT[axis]
  useBossContext({
    id: `final-${axis}-intento`,
    title: `Final Boss: intento, eje ${name}`,
    method: 'Lo decide el estudiante',
    lines: NO_LINES,
    extra: `MODO PRÁCTICA: el estudiante intenta hallar el volumen al girar sobre el eje ${name}. NO reveles la respuesta ni el procedimiento completo; da pistas graduadas.`,
    quick: ATTEMPT_QUICK,
  })

  const check = (e: FormEvent) => {
    e.preventDefault()
    if (!text.trim() || ok) return
    const value = numberOf(text)
    if (value === null) return setMessage('No entiendo lo que escribiste. Revisa que no falte ningún número ni signo.')
    if (isRight(axis, value)) {
      setOk(true)
      return setMessage('')
    }
    setMessage(judge(axis, value))
  }

  return (
    <div className="fb-attempt">
      <div className="fb-attempt-figure">
        <RegionFigure axis={axis} label={`Región y eje de giro ${name}`} />
      </div>
      <form onSubmit={check}>
        <p className="solve-lead">
          Resuélvelo en tu cuaderno: dibuja el elemento, plantea la integral y escribe aquí el volumen al girar sobre el eje {name}.
        </p>
        <p className="solve-answer-label">Volumen</p>
        <MathField
          label={`Volumen al girar sobre el eje ${name}`}
          value={text}
          onChange={(v) => {
            setText(v)
            setMessage('')
          }}
          onEnter={() => document.getElementById('fb-check')?.click()}
          variable={null}
          disabled={ok}
          invalid={!!message}
          feedback={<div className="solve-wrong">{message && <Md>{message}</Md>}</div>}
        />
        <div aria-live="polite">
          {ok && (
            <div className="solve-right">
              <b>Correcto.</b> <Tex>{`V_{${axis}}=${VOLUME_TEX[axis]}`}</Tex>. Compara tu procedimiento con el de la app.
            </div>
          )}
          {hints.slice(0, shown).map((hint, i) => (
            <div key={i} className="solve-hint">
              <b>Pista {i + 1}</b>
              <Md>{hint}</Md>
            </div>
          ))}
        </div>
        <div className="solve-bar">
        <div className="solve-actions">
          {!ok && (
            <button type="submit" id="fb-check" className="btn btn-primary btn-big btn-with-icon" disabled={!text.trim()}>
              <Lbl icon="check">Comprobar</Lbl>
            </button>
          )}
          {!ok && shown < hints.length && (
            <button type="button" className="btn btn-big btn-with-icon" onClick={() => setShown(shown + 1)}>
              <Lbl icon="hint">Pista {shown + 1} de {hints.length}</Lbl>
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
                  `Estoy intentando el volumen al girar sobre el eje ${name}. Mi intento es: ${text ? `$${text}$` : '(nada todavía)'}. Dame UNA pista corta sobre qué sigue, sin darme la respuesta.` + LATEX_HINT,
                  `RESPUESTA CORRECTA (SECRETA, NO LA REVELES): ${VOLUME_TEX[axis]}`,
                  { action: 'Pista, por favor', note: `Volumen al girar sobre el eje ${name}.\n\n${attemptNote([text])}` },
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
