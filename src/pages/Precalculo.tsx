/* Pre-cálculo: el mapa, las lecciones (con modo enfoque), el diagnóstico, el repaso exprés y el glosario. */
import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { LATEX_HINT, useAgent } from '../agent/AgentContext'
import { dueLessons, getAlg, recordAlg, reviewLesson } from '../app-storage'
import { LESSON_SECTION } from '../content/links'
import { GLOSSARY, TERM_LESSON, searchGlossary } from '../content/glossary'
import { lessonHref } from '../courses'
import { UnitRow } from '../components/UnitRow'
import { Icon } from '../components/Icon'
import { VisualView } from '../components/precalc/Visual'
import { getMastery, saveLast } from '../progress'
import { LESSON_PASS, nextItem, unitsOf } from '../path'
import { isReturnPath } from '../engine/practice'
import { answerExpr } from '../engine/latex'
import { MathField } from '../components/MathField'
import { NotFound } from './NotFound'
import { Row } from '../components/Sheet'
import { Inline, Md, Tex } from '../components/Tex'
import { LESSONS, UNITS, diagnostic, lessonById, lessonsOf, unitTitle } from '../engine/algebra'
import type { AlgEx, Lesson, UnitId } from '../engine/algebra'
import { rng } from '../engine/util'
import { getItem, setItem } from '../storage'
import { lessonDoc } from '../print/builders'
import { usePrintable } from '../print/PrintContext'
import type { Printable } from '../print/PrintContext'

// ---------------------------------------------------------------- mensajes amables

const CHEERS = ['¡Bien!', '¡Eso es!', '¡Exacto!', '¡Muy bien!', '¡Lo tienes!', '¡Perfecto!']
const RETRY = ['Todavía no, pero vas cerca.', 'Casi. Mira este paso:', 'No pasa nada: así se aprende.', 'Aún no. Revisa esto:']
const pickMsg = (list: string[], seed: number) => list[Math.abs(seed) % list.length]

// ---------------------------------------------------------------- preferencias: enfoque y letra grande

function usePref(key: string): [boolean, (v: boolean) => void] {
  const [v, setV] = useState(() => getItem(key) === '1')
  return [v, (x: boolean) => { setItem(key, x ? '1' : '0'); setV(x) }]
}

// ---------------------------------------------------------------- mapa

export function PrecalculoHome() {
  const [alg] = useState(getAlg)
  const [mastery] = useState(getMastery)
  const next = nextItem(mastery, alg)
  const due = dueLessons().map(lessonById).filter((l): l is Lesson => !!l)
  const units = unitsOf('precalculo')
  const learned = LESSONS.filter((l) => alg[l.id] && alg[l.id].ok / alg[l.id].total >= LESSON_PASS).length
  const started = LESSONS.some((l) => alg[l.id])
  const nextLesson = next && next.unit.module === 'precalculo' && next.item.kind === 'lesson' ? lessonById(next.item.id) : undefined
  return (
    <div className="page pc-page">
      <Row>
        <h1>Pre-cálculo</h1>
        <p className="lead">
          Todo lo que necesitas antes de Cálculo, desde cero y sin prisa: números, álgebra, funciones, gráficas, logaritmos y trigonometría. Cada tema trae un dibujo que se mueve, un ejemplo paso a paso, los errores típicos y práctica con pistas. <b>Aquí equivocarse es parte del plan.</b>
        </p>
        <div className="pc-hero">
          <Link className="btn btn-primary btn-big" to="/precalculo/diagnostico"><Icon name="route" /> Diagnóstico ({diagnostic(1).length} preguntas)</Link>
          <Link className="btn btn-big" to={nextLesson ? lessonHref(nextLesson.id) : '/precalculo/diagnostico'}>
            <Icon name="play" /> {started ? `Seguir: ${nextLesson?.title ?? 'siguiente tema'}` : 'No sé por dónde empezar'}
          </Link>
          <Link className="btn btn-big" to="/precalculo/repaso"><Icon name="bulb" /> Repaso exprés</Link>
          <Link className="btn btn-big" to="/precalculo/glosario"><Icon name="book" /> Glosario</Link>
        </div>
        <p className="pc-progress">
          <progress max={LESSONS.length} value={learned} aria-label={`${learned} de ${LESSONS.length} temas aprendidos`} /> {learned} de {LESSONS.length} temas aprendidos
        </p>
        {due.length > 0 && (
          <div className="note tip pc-due">
            <b>Tienes {due.length} {due.length === 1 ? 'tema' : 'temas'} para repasar hoy.</b> Lo que fallaste vuelve a los pocos minutos y luego cada vez más espaciado: así se queda para siempre.
            <div className="links">{due.slice(0, 6).map((l) => <Link key={l.id} to={lessonHref(l.id)}>{l.title}</Link>)}</div>
          </div>
        )}
      </Row>
      {units.map((u, i) => (
        <UnitRow key={u.id} unit={{ ...u, title: `${i + 1}. ${u.title}` }} mastery={mastery} alg={alg} next={next?.unit.id === u.id ? next.item : undefined} open={next?.unit.id === u.id || (!next && i === 0)} />
      ))}
      <Row rule>
        <p className="links">
          <Link to="/consultar?modulo=precalculo">Fórmulas, conceptos y catálogo de funciones</Link>
          <Link to="/guia?modulo=precalculo">Armar una guía para imprimir</Link>
          <Link to="/calculo-1">¿Listo? Ir a Cálculo I</Link>
        </p>
      </Row>
      <GlossaryDrawer />
    </div>
  )
}

// ---------------------------------------------------------------- respuesta: campo de fórmula u opciones

function Answer({ ex, id, value, onChange, onEnter, disabled, feedback }: { ex: AlgEx; id: string; value: string; onChange: (v: string) => void; onEnter: () => void; disabled?: boolean; feedback?: ReactNode }) {
  if (ex.kind === 'choice')
    return (
      <div className="pc-choices" role="radiogroup" aria-label="Elige una respuesta">
        {ex.choices!.map((c) => (
          <button key={c} role="radio" aria-checked={value === c} className={`pc-choice${value === c ? ' is-on' : ''}`} disabled={disabled} onClick={() => onChange(c)}>
            <Inline>{c}</Inline>
          </button>
        ))}
        {feedback}
      </div>
    )
  return <MathField key={id} label="Tu respuesta" value={value} variable={ex.kind === 'expr' ? 'x' : null} disabled={disabled} onChange={onChange} onEnter={onEnter} feedback={feedback} />
}

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a))
/** La respuesta esperada como se escribe a mano: fracciones reducidas y con su raya, productos con punto. */
function shownAnswer(ex: AlgEx) {
  if (ex.kind === 'choice') return ex.expected
  const f = ex.expected.match(/^(-?)(\d+)\/(\d+)$/)
  if (f) {
    const g = gcd(+f[2], +f[3])
    const n = +f[2] / g, d = +f[3] / g
    return `$${f[1]}${d === 1 ? n : `\\frac{${n}}{${d}}`}$`
  }
  return `$${ex.expected.replace(/\*/g, '\\cdot ')}$`
}

const isRight = (ex: AlgEx, ans: string) => (ex.kind === 'choice' ? ex.check(ans) : ex.check(answerExpr(ans)))

/** Un ejercicio con comprobar, pista, otro y "explícame más". Se usa en la práctica y en el mini reto. */
function Exercise({ l, make, seed0, title, onResult }: { l: Lesson; make: (r: ReturnType<typeof rng>) => AlgEx; seed0: number; title: string; onResult: (ok: boolean) => void }) {
  const agent = useAgent()
  const [seed, setSeed] = useState(seed0)
  const ex = useMemo(() => make(rng(seed * 977 + l.id.length)), [make, seed, l.id])
  const [ans, setAns] = useState('')
  const [res, setRes] = useState<boolean | null>(null)
  const [hint, setHint] = useState(false)
  const check = () => {
    const ok = isRight(ex, ans)
    setRes(ok)
    onResult(ok)
  }
  const another = () => { setSeed(seed + 1); setAns(''); setRes(null); setHint(false) }
  return (
    <div className="quiz-q">
      <Md>{ex.prompt}</Md>
      <Answer
        ex={ex}
        id={`${l.id}-${title}-${seed}`}
        value={ans}
        onChange={(v) => { setAns(v); setRes(null) }}
        onEnter={() => (res ? another() : ans.trim() && check())}
        feedback={
          <>
            {hint && <div className="note tip"><b>Pista:</b> <Md>{ex.hint}</Md></div>}
            {res !== null && (
              <div className={`note ${res ? 'tip' : 'warn'}`} role="status">
                <b>{res ? pickMsg(CHEERS, seed) : pickMsg(RETRY, seed)}</b> <Md>{ex.explain}</Md>
                {!res && <p className="muted">La respuesta era: <Inline>{shownAnswer(ex)}</Inline></p>}
              </div>
            )}
          </>
        }
      />
      <div className="row tight">
        {res ? <button className="btn btn-primary btn-big" onClick={another}>Otro ejercicio</button> : <button className="btn btn-primary btn-big" onClick={check} disabled={!ans.trim()}>Comprobar</button>}
        {!hint && res === null && <button className="btn btn-big" onClick={() => setHint(true)}><Icon name="hint" /> Pista</button>}
        {res === false && <button className="btn btn-big" onClick={() => { setAns(''); setRes(null) }}><Icon name="again" /> Intentar otra vez</button>}
        <button className="btn btn-big" onClick={another}>Saltar</button>
        <button className="btn btn-big" onClick={() => void agent.send(`Soy principiante y me cuesta. Explícame paso a paso, con palabras sencillas y un ejemplo distinto, este tema de pre-cálculo: ${l.title}. Mi ejercicio era: ${ex.prompt}` + LATEX_HINT, undefined, { action: 'Explícame más', note: l.title })}>
          <Icon name="agent" /> Explícame más
        </button>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- lección

export function PrecalculoLesson() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const ret = params.get('volver')
  const volver = ret && isReturnPath(ret) ? ret : null
  const lesson = LESSONS.find((x) => x.id === id)
  return lesson ? <LessonPage key={lesson.id} l={lesson} volver={volver} /> : <NotFound />
}

function LessonPage({ l, volver }: { l: Lesson; volver: string | null }) {
  const [focus, setFocus] = usePref('ci.enfoque')
  const [big, setBig] = usePref('ci.letra')
  const [part, setPart] = useState(0)
  const [step, setStep] = useState(0)
  const [streak, setStreak] = useState(0)
  const [best, setBest] = useState(0)
  const [won, setWon] = useState(false)
  usePrintable(useMemo<Printable>(() => ({ what: 'esta lección', options: ['solutions', 'notes', 'workspace'], defaults: { workspace: true }, build: (o) => lessonDoc(l, o, lessonHref(l.id)) }), [l]))
  useEffect(() => saveLast({ kind: 'algebra', id: l.id }), [l.id])
  const practice = (ok: boolean) => {
    recordAlg(l.id, ok)
    reviewLesson(l.id, ok)
    const s = ok ? streak + 1 : 0
    setStreak(s)
    setBest(Math.max(best, s))
  }
  const unitLessons = lessonsOf(l.unit)
  const at = unitLessons.findIndex((x) => x.id === l.id)
  const flat = LESSONS.findIndex((x) => x.id === l.id)
  const prev = LESSONS[flat - 1], next = LESSONS[flat + 1]

  const sections: { id: string; title: string; icon?: string; body: ReactNode }[] = [
    {
      id: 'idea',
      title: 'La idea',
      body: (
        <>
          <div className="pc-idea"><Md>{l.idea}</Md></div>
          <p className="muted pc-why"><b>¿Para qué?</b> <Inline>{l.why}</Inline></p>
        </>
      ),
    },
    ...(l.visual?.length ? [{ id: 'visual', title: 'Míralo', body: <>{l.visual.map((v, i) => <VisualView key={i} v={v} />)}</> }] : []),
    {
      id: 'reglas',
      title: 'Las reglas',
      body: (
        <div className="pc-rules">
          {l.rules.map((r, i) => (
            <div key={i} className="pc-rule">
              <Tex block>{r.tex}</Tex>
              <Md>{r.say}</Md>
            </div>
          ))}
        </div>
      ),
    },
    {
      id: 'ejemplo',
      title: 'Ejemplo paso a paso',
      body: (
        <>
          <p><b><Inline>{l.example.title}</Inline></b></p>
          <ol className="pc-steps">
            {l.example.steps.slice(0, step + 1).map((s, i) => (
              <li key={i} className={i === step ? 'is-new' : ''}>
                <Tex block>{s.tex}</Tex>
                <Md>{s.say}</Md>
              </li>
            ))}
          </ol>
          {step < l.example.steps.length - 1 ? (
            <button className="btn btn-primary btn-big" onClick={() => setStep(step + 1)}>Siguiente paso ({step + 1} de {l.example.steps.length})</button>
          ) : (
            <button className="btn btn-big" onClick={() => setStep(0)}><Icon name="again" /> Ver otra vez</button>
          )}
          {l.more?.map((m, k) => (
            <details key={k} className="pc-more">
              <summary><Inline>{`Otro ejemplo: ${m.title}`}</Inline></summary>
              <ol className="pc-steps">
                {m.steps.map((s, i) => (
                  <li key={i}>
                    <Tex block>{s.tex}</Tex>
                    <Md>{s.say}</Md>
                  </li>
                ))}
              </ol>
            </details>
          ))}
        </>
      ),
    },
    {
      id: 'errores',
      title: 'Errores frecuentes',
      body: (
        <div className="pc-mistakes">
          {l.mistakes.map((m, i) => (
            <div key={i} className="pc-mistake">
              <div className="pc-wrong" aria-label="Mal"><span className="pc-tag">✗ Mal</span><Tex>{m.wrong}</Tex></div>
              <div className="pc-right" aria-label="Bien"><span className="pc-tag">✓ Bien</span><Tex>{m.right}</Tex></div>
              <Md>{m.why}</Md>
            </div>
          ))}
        </div>
      ),
    },
    {
      id: 'practica',
      title: 'Practica',
      body: (
        <>
          <p className="muted">Racha: <b>{streak}</b> {streak >= 3 ? '🔥' : ''} · Tres seguidas y el tema queda dominado.</p>
          {best >= 3 && <div className="note tip pc-win" role="status"><b>¡Dominaste este tema!</b> Puedes seguir practicando, probar el mini reto o pasar al siguiente.</div>}
          <Exercise l={l} make={l.gen} seed0={1} title="practica" onResult={practice} />
        </>
      ),
    },
    {
      id: 'reto',
      title: 'Mini reto',
      body: (
        <>
          <p className="muted">Un poco más difícil. Si sale, ya estás listo para usarlo en Cálculo.</p>
          {won && <div className="note tip" role="status"><b>¡Reto superado! 🏆</b></div>}
          <Exercise l={l} make={l.challenge} seed0={7} title="reto" onResult={(ok) => { recordAlg(l.id, ok); reviewLesson(l.id, ok); if (ok) setWon(true) }} />
        </>
      ),
    },
    {
      id: 'puente',
      title: 'Y en Cálculo…',
      body: <div className="note pc-bridge"><Md>{l.bridge}</Md></div>,
    },
    {
      id: 'resumen',
      title: 'Tarjeta resumen',
      body: (
        <div className="pc-card">
          <h3><Inline>{l.title}</Inline></h3>
          <Md>{l.idea}</Md>
          <div className="pc-card-rules">{l.rules.slice(0, 3).map((r, i) => <Tex key={i} block>{r.tex}</Tex>)}</div>
          <div className="note tip"><b>Para recordarlo:</b> <Md>{l.memory}</Md></div>
          <p className="links">
            <Link to={`/consultar?tema=${LESSON_SECTION[l.id]}`}>Ver las fórmulas de este tema</Link>
          </p>
        </div>
      ),
    },
  ]
  const cur = Math.min(part, sections.length - 1)
  const shown = focus ? [sections[cur]] : sections
  return (
    <div className={`page pc-page${focus ? ' focus-mode' : ''}${big ? ' big-text' : ''}`}>
      <Row>
        <div className="crumbs">
          <Link to="/precalculo">← Pre-cálculo</Link> / {UNITS.findIndex((u) => u.id === l.unit) + 1}. {unitTitle(l.unit)} · tema {at + 1} de {unitLessons.length}
        </div>
        {volver && <p><Link className="btn btn-primary btn-big" to={volver}>Volver a tu ejercicio</Link></p>}
        <h1><Inline>{l.title}</Inline></h1>
        <div className="pc-toggles" role="group" aria-label="Cómo ver la lección">
          <button className={`chip${focus ? ' is-on' : ''}`} aria-pressed={focus} onClick={() => { setFocus(!focus); setPart(0) }}><Icon name="eyeOff" /> Modo enfoque</button>
          <button className={`chip${big ? ' is-on' : ''}`} aria-pressed={big} onClick={() => setBig(!big)}>A<sup>+</sup> Letra grande</button>
        </div>
        {focus && (
          <div className="pc-focusbar">
            <progress max={sections.length} value={cur + 1} aria-label={`Parte ${cur + 1} de ${sections.length}`} />
            <span>Parte {cur + 1} de {sections.length}: <b>{sections[cur].title}</b></span>
          </div>
        )}
      </Row>
      {shown.map((s) => (
        <Row key={s.id} rule margin={<h2>{s.title}</h2>}>
          <section aria-label={s.title}>{s.body}</section>
        </Row>
      ))}
      <Row rule>
        {focus ? (
          <div className="row tight pc-nav">
            <button className="btn btn-big" disabled={cur === 0} onClick={() => { setPart(cur - 1); window.scrollTo(0, 0) }}><Icon name="prev" /> Anterior</button>
            {cur < sections.length - 1 ? (
              <button className="btn btn-primary btn-big" onClick={() => { setPart(cur + 1); window.scrollTo(0, 0) }}>Siguiente: {sections[cur + 1].title} <Icon name="next" /></button>
            ) : next ? (
              <Link className="btn btn-primary btn-big" to={lessonHref(next.id)}>Siguiente tema: <Inline>{next.title}</Inline> <Icon name="next" /></Link>
            ) : null}
          </div>
        ) : (
          <div className="row tight pc-nav">
            {prev && <Link className="btn btn-big" to={lessonHref(prev.id)}><Icon name="prev" /> <Inline>{prev.title}</Inline></Link>}
            {next && <Link className="btn btn-primary btn-big" to={lessonHref(next.id)}><Inline>{next.title}</Inline> <Icon name="next" /></Link>}
          </div>
        )}
      </Row>
      <GlossaryDrawer terms={l.glossary} />
    </div>
  )
}

// ---------------------------------------------------------------- diagnóstico

export function PrecalculoDiagnostic() {
  const nav = useNavigate()
  return (
    <div className="page pc-page">
      <Row>
        <div className="crumbs"><Link to="/precalculo">← Pre-cálculo</Link></div>
        <h1>Diagnóstico de pre-cálculo</h1>
        <p className="lead">Una pregunta por cada bloque importante. No es un examen: fallar aquí solo te dice por dónde empezar. Si no sabes, toca «No sé» y sigue.</p>
      </Row>
      <Diagnostic onDone={() => nav('/precalculo')} />
      <GlossaryDrawer />
    </div>
  )
}

function Diagnostic({ onDone }: { onDone: () => void }) {
  const seed = useState(() => Math.floor(Math.random() * 1e6))[0]
  const qs = useMemo(() => diagnostic(seed), [seed])
  const [i, setI] = useState(0)
  const [ans, setAns] = useState('')
  const [res, setRes] = useState<boolean[]>([])
  const [shown, setShown] = useState<boolean | null>(null)
  const done = i >= qs.length
  const q = qs[i]
  const submit = (skip = false) => {
    const ok = !skip && isRight(q.ex, ans)
    recordAlg(q.lesson.id, ok)
    if (!ok) reviewLesson(q.lesson.id, false)
    setRes([...res, ok])
    setShown(ok)
  }
  const next = () => { setI(i + 1); setAns(''); setShown(null) }
  if (done) {
    const byUnit = new Map<UnitId, boolean[]>()
    qs.forEach((x, k) => byUnit.set(x.lesson.unit, [...(byUnit.get(x.lesson.unit) ?? []), res[k]]))
    const weak = qs.filter((_, k) => !res[k]).map((x) => x.lesson)
    const ok = res.filter(Boolean).length
    return (
      <Row rule margin={<h2>Tu ruta</h2>}>
        <h3>Acertaste {ok} de {qs.length}</h3>
        <p>{ok === qs.length ? '¡Base excelente! Puedes ir directo a Cálculo I, y volver aquí cuando algo se enrede.' : ok >= qs.length * 0.7 ? 'Muy buena base. Repasa los temas marcados y estarás listo.' : 'Perfecto que lo hayas hecho: ya sabemos por dónde empezar. Vamos tema por tema, sin prisa.'}</p>
        {weak.length > 0 && (
          <p><Link className="btn btn-primary btn-big" to={lessonHref(weak[0].id)}>Empezar por: <Inline>{weak[0].title}</Inline></Link></p>
        )}
        <ul className="pc-route">
          {UNITS.filter((u) => byUnit.has(u.id)).map((u) => {
            const r = byUnit.get(u.id)!
            const good = r.every(Boolean)
            const lesson = qs.find((x) => x.lesson.unit === u.id)!.lesson
            return (
              <li key={u.id} className={good ? 'is-good' : 'is-weak'}>
                <span className="pc-tag">{good ? '✓ Dominado' : '↻ Repasar'}</span> <b>{u.title}</b>
                {!good && <> — <Link to={lessonHref(lesson.id)}><Inline>{lesson.title}</Inline></Link></>}
              </li>
            )
          })}
        </ul>
        {!weak.length && <p><Link className="btn btn-primary btn-big" to="/calculo-1">Ir a Cálculo I</Link></p>}
        <button className="btn btn-big" onClick={onDone}>Ver el mapa de Pre-cálculo</button>
      </Row>
    )
  }
  return (
    <Row
      rule
      margin={
        <>
          <h2>Pregunta {i + 1} de {qs.length}</h2>
          <p>{unitTitle(q.lesson.unit)}</p>
          <progress max={qs.length} value={i} aria-label={`Pregunta ${i + 1} de ${qs.length}`} />
        </>
      }
    >
      <div className="quiz-q">
        <Md>{q.ex.prompt}</Md>
        <Answer
          ex={q.ex}
          id={`diag-${i}`}
          value={ans}
          disabled={shown !== null}
          onChange={(v) => { setAns(v); setShown(null) }}
          onEnter={() => (shown === null ? ans.trim() && submit() : next())}
          feedback={shown !== null && <div className={`note ${shown ? 'tip' : 'warn'}`} role="status"><b>{shown ? pickMsg(CHEERS, i) : 'Anotado: lo repasaremos.'}</b> <Md>{q.ex.explain}</Md></div>}
        />
        <div className="row tight">
          {shown === null ? (
            <>
              <button className="btn btn-primary btn-big" disabled={!ans.trim()} onClick={() => submit()}>Comprobar</button>
              <button className="btn btn-big" onClick={() => submit(true)}>No sé</button>
            </>
          ) : (
            <button className="btn btn-primary btn-big" onClick={next}>{i + 1 < qs.length ? 'Siguiente' : 'Ver mi ruta'}</button>
          )}
        </div>
      </div>
    </Row>
  )
}

// ---------------------------------------------------------------- repaso exprés

export function PrecalculoRepaso() {
  return (
    <div className="page pc-page">
      <Row>
        <div className="crumbs"><Link to="/precalculo">← Pre-cálculo</Link></div>
        <h1>Repaso exprés antes de Cálculo</h1>
        <p className="lead">Una tarjeta por tema: la idea, la regla clave y el truco para recordarla. Léelas la noche antes de empezar Cálculo o antes de un parcial.</p>
      </Row>
      {UNITS.map((u, i) => (
        <Row key={u.id} rule margin={<h2>{i + 1}. {u.title}</h2>}>
          <div className="pc-cards">
            {lessonsOf(u.id).map((l) => (
              <Link key={l.id} to={lessonHref(l.id)} className="pc-card pc-card-link">
                <h3><Inline>{l.title}</Inline></h3>
                <Md>{l.idea}</Md>
                <Tex block>{l.rules[0].tex}</Tex>
                <p className="muted"><Inline>{l.memory}</Inline></p>
              </Link>
            ))}
          </div>
        </Row>
      ))}
      <GlossaryDrawer />
    </div>
  )
}

// ---------------------------------------------------------------- glosario

function TermList({ q, only }: { q: string; only?: string[] }) {
  const list = (only && !q ? GLOSSARY.filter((g) => only.includes(g.id)) : searchGlossary(q)).slice().sort((a, b) => a.term.localeCompare(b.term, 'es'))
  if (!list.length) return <p className="muted">No hay términos con esa palabra. Prueba con otra o pregúntale al agente.</p>
  return (
    <dl className="pc-terms">
      {list.map((g) => (
        <div key={g.id} className="pc-term">
          <dt>
            {g.term} {g.sym && <span className="pc-sym"><Tex>{g.sym}</Tex></span>}
          </dt>
          <dd>
            <Inline>{g.def}</Inline>
            {g.ex && <div className="pc-term-ex"><Tex>{g.ex}</Tex></div>}
            {TERM_LESSON[g.id] && <Link to={lessonHref(TERM_LESSON[g.id])}>Ver la lección</Link>}
          </dd>
        </div>
      ))}
    </dl>
  )
}

export function PrecalculoGlosario() {
  const [q, setQ] = useState('')
  return (
    <div className="page pc-page">
      <Row>
        <div className="crumbs"><Link to="/precalculo">← Pre-cálculo</Link></div>
        <h1>Glosario</h1>
        <p className="lead">{GLOSSARY.length} palabras y símbolos que vas a encontrar en Cálculo, explicados en una línea.</p>
        <label className="pc-search">
          <Icon name="search" /> <input type="search" placeholder="Buscar: dominio, pendiente, logaritmo…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar en el glosario" />
        </label>
      </Row>
      <Row rule>
        <TermList q={q} />
      </Row>
    </div>
  )
}

/** Botón flotante con el glosario: primero los términos de la lección, y un buscador para todo lo demás. */
function GlossaryDrawer({ terms }: { terms?: string[] }) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  useEffect(() => {
    if (!open) return
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [open])
  return (
    <>
      <button className="pc-gloss-btn" onClick={() => setOpen(true)} aria-label="Abrir el glosario" title="Glosario">
        <Icon name="book" /> <span>Glosario</span>
      </button>
      {open && (
        <div className="pc-drawer-back" onClick={() => setOpen(false)}>
          <aside className="pc-drawer" role="dialog" aria-modal="true" aria-label="Glosario" onClick={(e) => e.stopPropagation()}>
            <div className="pc-drawer-head">
              <h2>Glosario</h2>
              <button className="btn" onClick={() => setOpen(false)} aria-label="Cerrar el glosario"><Icon name="close" /></button>
            </div>
            <label className="pc-search">
              <Icon name="search" /> <input autoFocus type="search" placeholder="Buscar una palabra…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar en el glosario" />
            </label>
            {!q && terms?.length ? <p className="muted">Palabras de este tema:</p> : null}
            <TermList q={q} only={terms?.length ? terms : undefined} />
            <p><Link to="/precalculo/glosario" onClick={() => setOpen(false)}>Ver el glosario completo</Link></p>
          </aside>
        </div>
      )}
    </>
  )
}
