import { lessonHref, practiceHref } from '../courses'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { LATEX_HINT, useAgent } from '../agent/AgentContext'
import { attemptNote } from '../agent/shown'
import { bumpCounter } from '../app-storage'
import { answerExpr } from '../engine/latex'
import { exactOf, fmtRead, withApprox } from '../engine/util'
import { diagnose, finalQuestions, lessonFor } from '../engine/practice'
import { buildQuiz, texPreview } from '../engine/quiz'
import type { Question } from '../engine/quiz'
import type { Problem } from '../engine/types'
import { speakText } from '../speak'
import { clearWork, exerciseCode, getWork, markMastery, markSeen, saveLast, saveWork, wasSeen } from '../progress'
import { CasioNotes } from './CasioNote'
import { Icon, Lbl } from './Icon'
import { MasteryMark } from './MasteryMark'
import { MathField } from './MathField'
import { Inline, Md, Tex } from './Tex'

interface Props {
  p: Problem
  /** Abre la solución línea por línea. */
  onSolution: () => void
}

type Stage = 'attempt' | 'steps' | 'end'

const seedOf = (p: Problem) => Number(p.id.split('-')[2])

/** Un solo recorrido: intentar el resultado, ir paso a paso si hace falta y cerrar. */
export function Solve({ p, onSolution }: Props) {
  const [sp, setSp] = useSearchParams()
  const agent = useAgent()
  const code = exerciseCode(p.family, p.level)
  const questions = useMemo(() => buildQuiz(p), [p])
  const finals = useMemo(() => finalQuestions(p), [p])
  const [saved] = useState(() => getWork(p.id))
  const [seenBefore] = useState(() => wasSeen(p.id))
  const [stage, setStage] = useState<Stage>(() => (questions.length && (sp.get('modo') === 'pasos' || saved?.mode === 'steps') ? 'steps' : 'attempt'))
  const [index, setIndex] = useState(() => Math.min(saved?.q ?? 0, Math.max(0, questions.length - 1)))
  const [firstTry, setFirstTry] = useState(saved?.first ?? 0)
  const [hintsUsed, setHintsUsed] = useState(saved?.hints ?? 0)
  const [nextSeed] = useState(() => Math.floor(Math.random() * 100000) + 1)
  const [solvedAlone, setSolvedAlone] = useState<boolean | null>(null)
  const current = useRef({ shown: saved?.shown ?? 0, failed: saved?.failed ?? false })
  const sawSteps = useRef(stage === 'steps' || !!saved)

  useEffect(() => {
    agent.setProblem({
      id: p.id, title: p.title, statement: p.statement, method: p.method,
      mathLines: p.steps.flatMap((s) => s.lines), pyLines: [],
      extra: 'MODO PRÁCTICA: el estudiante intenta resolver. NO reveles la respuesta ni el método; da pistas graduadas.',
    })
    return () => agent.setProblem(null)
  }, [p]) // eslint-disable-line react-hooks/exhaustive-deps

  // Entrar al paso a paso (por botón o por enlace) ya muestra el camino: la variante cuenta como vista.
  useEffect(() => {
    if (stage !== 'steps') return
    markSeen(p.id)
    markMastery(code, 'intentado')
  }, [stage, p.id, code])

  const remember = (q: number, first: number, hints: number) => {
    saveWork(p.id, { mode: 'steps', q, first, hints, ...current.current })
    saveLast({ kind: 'quiz', family: p.family, level: p.level, seed: seedOf(p) })
  }
  const toSteps = () => {
    sawSteps.current = true
    setStage('steps')
    remember(index, firstTry, hintsUsed)
  }
  const finish = () => {
    clearWork(p.id)
    const total = p.steps.reduce((n, s) => n + s.lines.length, 0)
    saveLast({ kind: 'problem', family: p.family, level: p.level, seed: seedOf(p), line: total, total })
    setStage('end')
  }
  const another = () => {
    const next = new URLSearchParams({ seed: String(nextSeed), intento: '1' })
    return practiceHref(p.family, p.level === 'T' ? 'G1' : p.level, String(next))
  }
  const openSolution = () => {
    markSeen(p.id)
    clearWork(p.id)
    onSolution()
  }

  if (stage === 'end')
    return (
      <div className="solve" role="status">
        <Line
          margin={
            <p className="solve-mastery">
              <MasteryMark state={solvedAlone ? 'solo' : 'intentado'} />
              {solvedAlone ? 'Resuelto sin mirar' : 'Intentado'}
            </p>
          }
        >
          <h2>{solvedAlone === null ? 'Terminaste el paso a paso' : 'Correcto'}</h2>
          <p>
            {solvedAlone === null
              ? `Acertaste ${firstTry} de ${questions.length} a la primera, con ${hintsUsed} ${hintsUsed === 1 ? 'pista' : 'pistas'}.`
              : solvedAlone
                ? 'Lo resolviste sin pistas. Eso es dominar el método.'
                : 'Para marcarlo sin mirar, resuelve sin pistas una variante que no hayas visto.'}
          </p>
          <p className="solve-label">Respuesta</p>
          <div className="solve-math">
            <Tex block>{p.answer}</Tex>
          </div>
          <div className="solve-actions">
            <Link className="btn btn-primary btn-big" to={another()}>
              Otra variante, sin mirar
            </Link>
            <button className="btn btn-big" onClick={openSolution}>
              Ver la solución paso a paso
            </button>
          </div>
        </Line>
        <Line>
          <div className="casio-dock">
            <CasioNotes items={p.casio} />
          </div>
        </Line>
      </div>
    )

  return (
    <div className="solve">
      {stage === 'attempt' ? (
        <Round
          key="attempt"
          p={p}
          questions={finals}
          hints={p.hints}
          lessons={false}
          onHint={() => {
            markSeen(p.id)
            markMastery(code, 'intentado')
          }}
          onWrong={() => markMastery(code, 'intentado')}
          onCorrect={(used) => {
            const alone = !seenBefore && !sawSteps.current && used === 0
            markMastery(code, alone ? 'solo' : 'intentado')
            markSeen(p.id)
            bumpCounter('solved')
            setSolvedAlone(alone)
            finish()
          }}
          extra={(exhausted) => (
            <>
              {questions.length > 0 && (
                <button type="button" className="btn btn-big btn-with-icon" onClick={toSteps}>
                  <Lbl icon="steps">Ir paso a paso</Lbl>
                </button>
              )}
              {exhausted && (
                <button type="button" className="btn btn-big btn-with-icon" onClick={openSolution}>
                  <Lbl icon="solution">Ver la solución</Lbl>
                </button>
              )}
            </>
          )}
        />
      ) : (
        <Round
          key={index}
          p={p}
          progress={`Pregunta ${index + 1} de ${questions.length}`}
          questions={[questions[index]]}
          hints={questions[index].hints}
          lessons
          reveal
          initial={current.current}
          onState={(state, usedHint) => {
            current.current = state
            if (usedHint) setHintsUsed((n) => n + 1)
            remember(index, firstTry, hintsUsed + (usedHint ? 1 : 0))
          }}
          onHint={() => {}}
          onCorrect={() => bumpCounter('solved')}
          onNext={(clean) => {
            const first = firstTry + (clean ? 1 : 0)
            setFirstTry(first)
            current.current = { shown: 0, failed: false }
            if (index + 1 >= questions.length) {
              bumpCounter('quizzes')
              finish()
            } else {
              setIndex(index + 1)
              remember(index + 1, first, hintsUsed)
            }
          }}
          nextLabel={index + 1 >= questions.length ? 'Terminar' : 'Siguiente pregunta'}
          extra={() => (
            <button
              type="button"
              className="btn btn-big btn-with-icon"
              onClick={() => {
                setStage('attempt')
                saveWork(p.id, { mode: 'attempt', q: index, first: firstTry, hints: hintsUsed, ...current.current })
                if (sp.has('modo'))
                  setSp((s) => {
                    s.delete('modo')
                    return s
                  }, { replace: true })
              }}
            >
              <Lbl icon="again">Volver a intentar el resultado</Lbl>
            </button>
          )}
        />
      )}
      {/* Mientras se intenta solo se ofrece preparar la calculadora: las demás notas traen valores que delatarían el resultado. */}
      <Line>
        <div className="casio-dock">
          <CasioNotes items={stage === 'attempt' ? p.casio.slice(0, 1) : p.casio} />
        </div>
      </Line>
    </div>
  )
}

/** Fila de la hoja: ayuda en el margen, trabajo a la derecha. */
function Line({ margin, children }: { margin?: ReactNode; children: ReactNode }) {
  return (
    <div className="solve-row">
      <div className="solve-body">{children}</div>
      <div className="solve-margin">{margin}</div>
    </div>
  )
}

interface RoundProps {
  p: Problem
  questions: Question[]
  hints: string[]
  progress?: string
  /** Enlazar la lección de álgebra de cada pregunta. */
  lessons: boolean
  /** Permitir ver la respuesta de la pregunta una vez usadas las pistas. */
  reveal?: boolean
  nextLabel?: string
  /** Estado guardado de la pregunta y aviso cuando cambia. */
  initial?: { shown: number; failed: boolean }
  onState?: (state: { shown: number; failed: boolean }, usedHint: boolean) => void
  onHint: () => void
  onWrong?: () => void
  onCorrect: (hintsUsed: number) => void
  onNext?: (clean: boolean) => void
  extra: (hintsExhausted: boolean) => ReactNode
}

function Round({ p, questions, hints, progress, lessons, reveal, nextLabel, initial, onState, onHint, onWrong, onCorrect, onNext, extra }: RoundProps) {
  const agent = useAgent()
  const location = useLocation()
  const [texts, setTexts] = useState<string[]>(() => questions.map(() => ''))
  const [choice, setChoice] = useState<number>()
  const [shown, setShown] = useState(initial?.shown ?? 0)
  const [messages, setMessages] = useState<string[]>([])
  const [ok, setOk] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const [failed, setFailed] = useState(initial?.failed ?? false)
  const asked = useRef(false)
  const [askedAgent, setAskedAgent] = useState(false)
  const nextButton = useRef<HTMLButtonElement>(null)
  const settled = ok || revealed
  const q = questions[0]
  const inline = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!asked.current) return
    const last = inline.current?.lastElementChild
    if (last && window.matchMedia('(max-width: 799px)').matches) last.scrollIntoView({ block: 'nearest' })
  }, [shown])
  const empty = questions.some((x, i) => (x.kind === 'choice' ? choice === undefined : !texts[i].trim()))
  const exhausted = shown >= hints.length

  useEffect(() => {
    if (settled) nextButton.current?.focus()
  }, [settled])

  const form = useRef<HTMLFormElement>(null)
  // La barra de Comprobar va pegada abajo solo si deja ver el campo de la respuesta: si el campo quedaría
  // debajo de ella, la barra vuelve a su sitio, justo bajo el campo.
  useEffect(() => {
    const f = form.current
    if (!f) return
    let frame = 0
    const update = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const field = [...f.querySelectorAll<HTMLElement>('.mathfield')].pop()
        // En el celular la barra única es `display: contents` y la que se pega es la de acciones.
        const bar = [...f.querySelectorAll<HTMLElement>('.solve-bar, .solve-actions')].find((el) => el.offsetHeight > 0)
        if (!field || !bar) return
        const below = field.getBoundingClientRect().bottom + bar.offsetHeight > window.innerHeight
        const visible = field.getBoundingClientRect().top < window.innerHeight
        f.classList.toggle('bar-free', below && visible)
      })
    }
    update()
    const ro = new ResizeObserver(update)
    ro.observe(f)
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      cancelAnimationFrame(frame)
      ro.disconnect()
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])
  const check = (e: FormEvent) => {
    e.preventDefault()
    if (empty || settled) return
    const wrong = questions.map((x, i) => {
      const expr = x.kind === 'choice' ? '' : answerExpr(texts[i])
      return x.check(expr, choice) ? '' : diagnose(x, expr)
    })
    if (wrong.every((m) => !m)) {
      setMessages([])
      setOk(true)
      onCorrect(shown + (askedAgent ? 1 : 0))
    } else {
      setMessages(wrong)
      setFailed(true)
      onState?.({ shown, failed: true }, false)
      onWrong?.()
    }
  }
  const setText = (i: number, value: string) => {
    setTexts((t) => t.map((x, k) => (k === i ? value : x)))
    setMessages([])
  }

  const lesson = lessons ? lessonFor(q, p) : null
  const back = location.pathname + location.search + (location.search.includes('modo=pasos') ? '' : `${location.search ? '&' : '?'}modo=pasos`)

  const hintList = hints.slice(0, shown).map((h, i) => (
    <div key={i} className="solve-hint">
      <b>Pista {i + 1}</b>
      <Md>{h}</Md>
    </div>
  ))
  const help = (
    <>
      <div className="wide-only">{hintList}</div>
      {lesson && (
        <p>
          <Link to={lessonHref(lesson.id, `volver=${encodeURIComponent(back)}`)}>Repasar: {lesson.title}</Link>
        </p>
      )}
    </>
  )

  return (
    <form ref={form} onSubmit={check}>
      <Line margin={help}>
        {progress && (
          <p className="solve-progress">
            {progress} · <Inline>{q.label}</Inline>
          </p>
        )}
        {progress ? <Md>{q.prompt}</Md> : <p className="solve-lead">Resuélvelo en tu cuaderno y escribe tu resultado.</p>}

        {questions.map((x, i) =>
          x.kind === 'choice' ? (
            <fieldset key={x.id} className="choices" disabled={settled}>
              <legend className="visually-hidden">{x.label}</legend>
              {x.choices!.map((c, k) => (
                <label key={k} className={`choice${choice === k ? ' on' : ''}${ok && x.correct === k ? ' right' : ''}`}>
                  <input
                    type="radio"
                    aria-label={speakText(c)}
                    name={x.id}
                    checked={choice === k}
                    onChange={() => {
                      setChoice(k)
                      setMessages([])
                    }}
                  />
                  <Md>{c}</Md>
                </label>
              ))}
            </fieldset>
          ) : (
            <Answer
              key={x.id}
              q={x}
              label={progress ? 'Tu respuesta' : answerLabel(x, p)}
              value={texts[i]}
              disabled={settled}
              onChange={(v) => setText(i, v)}
              onEnter={() => form.current?.requestSubmit()}
              message={messages[i]}
            />
          ),
        )}

        <div aria-live="polite">
          {q.kind === 'choice' && messages[0] && <p className="solve-wrong">{messages[0]}</p>}
          {ok && (
            <div className="solve-right">
              <b>Correcto.</b> <Md>{q.explain}</Md>
            </div>
          )}
          {revealed && (
            <div className="solve-hint">
              <b>Respuesta</b>
              <Expected q={q} />
              <Md>{q.explain}</Md>
            </div>
          )}
        </div>

        <div className="phone-only" ref={inline}>
          {hintList}
        </div>

        <div className="solve-bar">
        <div className="solve-actions">
          {settled && onNext ? (
            <button type="button" ref={nextButton} className="btn btn-primary btn-big btn-with-icon" onClick={() => onNext(ok && !failed && shown === 0 && !askedAgent)}>
              <span>{nextLabel}</span>
              <Icon name="next" />
            </button>
          ) : (
            <button type="submit" className="btn btn-primary btn-big btn-with-icon" disabled={empty}>
              <Lbl icon="check">Comprobar</Lbl>
            </button>
          )}
          {!settled && !exhausted && (
            <button
              type="button"
              className="btn btn-big btn-with-icon"
              onClick={() => {
                asked.current = true
                setShown(shown + 1)
                onState?.({ shown: shown + 1, failed }, true)
                onHint()
              }}
            >
              <Lbl icon="hint">Pista {shown + 1} de {hints.length}</Lbl>
            </button>
          )}
          {!settled && exhausted && reveal && (
            <button type="button" className="btn btn-big btn-with-icon" onClick={() => setRevealed(true)}>
              <Lbl icon="solution">Ver respuesta</Lbl>
            </button>
          )}
        </div>
        <div className="solve-more">
          {!settled && extra(exhausted)}
          {!settled && agent.configured && (
            <button
              type="button"
              className="btn btn-big btn-with-icon"
              disabled={agent.busy}
              onClick={() => {
                agent.setOpen(true)
                setAskedAgent(true)
                onState?.({ shown, failed: true }, true)
                onHint()
                void agent.send(
                  `Estoy practicando${progress ? `, pregunta "${q.label}"` : ''}. Mi intento es: ${texts.filter(Boolean).map((t) => `$${t}$`).join('; ') || '(nada todavía)'}. Dame UNA pista corta sobre qué sigue, sin darme la respuesta.` + LATEX_HINT,
                  `PREGUNTA ACTUAL: ${progress ? q.prompt : p.statement}\nRESPUESTA CORRECTA (SECRETA, NO LA REVELES): ${questions.map((x) => x.expectedTex ?? x.expected).join(' | ')}`,
                  { action: 'Pista, por favor', note: [progress ? q.label : '', attemptNote(texts)].filter(Boolean).join('\n\n') },
                )
              }}
            >
              <Lbl icon="agent">Pista del agente</Lbl>
            </button>
          )}
        </div>
        </div>
      </Line>
    </form>
  )
}

const answerLabel = (q: Question, p: Problem) =>
  p.asks ? q.label : q.id === 'area' ? 'Área' : q.id === 'vol' ? 'Volumen' : p.kind === 'integral' ? 'Antiderivada $F(x)$, sin la constante' : 'Resultado'

function Answer({ q, label, value, disabled, onChange, onEnter, message }: { q: Question; label: string; value: string; disabled: boolean; onChange: (v: string) => void; onEnter: () => void; message?: string }) {
  const id = `resp-${q.id}`
  return (
    <div className="solve-answer" id={id}>
      <p className="solve-answer-label">
        <Inline>{label}</Inline>
      </p>
      <MathField
        label={label.replace(/\$/g, '')}
        value={value}
        onChange={onChange}
        onEnter={onEnter}
        disabled={disabled}
        variable={q.kind === 'expr' ? (q.v ?? 'x') : null}
        several={q.kind === 'nums'}
        lead={q.lead}
        invalid={!!message}
        describedBy={`${id}-msg`}
        feedback={
          <div id={`${id}-msg`} className="solve-wrong">
            {message && <Md>{message}</Md>}
          </div>
        }
      />
    </div>
  )
}

/** La respuesta de una pregunta, siempre como fórmula. */
function Expected({ q }: { q: Question }) {
  if (q.kind === 'choice') return <Md>{q.choices![q.correct!]}</Md>
  // Una respuesta numérica guardada con decimales (1.333333) se lee exacta y con su decimal: «\frac{4}{3}\approx 1.33».
  const part = (e: string) => {
    const t = e.trim()
    if ((q.kind === 'num' || q.kind === 'nums') && /^-?\d*\.\d+$/.test(t)) {
      const v = Number(t)
      const ex = exactOf(v, 5e-7)
      return ex ? withApprox(ex.tex, v) : `\\approx ${fmtRead(v)}`
    }
    return texPreview(e) ?? e
  }
  const tex = q.expectedTex ?? q.expected.split(';').map(part).join(';\\ ')
  return <Tex block>{tex}</Tex>
}
