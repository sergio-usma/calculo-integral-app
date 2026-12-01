import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { LATEX_HINT, useAgent } from '../agent/AgentContext'
import { getAlg, recordAlg } from '../app-storage'
import { LESSON_SECTION } from '../content/links'
import { familiesOf, lessonHref } from '../courses'
import { ExerciseList } from './Pages'
import { isReturnPath } from '../engine/practice'
import { latexToExpr } from '../engine/latex'
import { saveLast } from '../progress'
import { MathField } from '../components/MathField'
import { NotFound } from './NotFound'
import { Row } from '../components/Sheet'
import { Md, Tex } from '../components/Tex'
import { LESSONS, diagnostic } from '../engine/algebra'
import { rng } from '../engine/util'

export function AlgebraHome() {
  const [alg] = useState(getAlg)
  return (
    <div className="page">
      <Row>
        <h1>Fundamentos</h1>
        <p className="lead">Lo que se necesita antes del cálculo. Si algo se te enreda, casi siempre es por aquí: ejemplos mínimos y práctica inmediata.</p>
        <Link className="btn btn-primary btn-big" to="/fundamentos/diagnostico">Hacer diagnóstico ({LESSONS.length} preguntas)</Link>
      </Row>
      {([['Álgebra', undefined, 'Signos, fracciones, potencias, factorización, despejes, trigonometría y logaritmos.'], ['Funciones y plano', 'funciones', 'Números, parejas ordenadas, funciones y sus gráficas.']] as const).map(([title, unit, what]) => (
      <Row key={title} rule margin={<><h2>{title}</h2><p>{what}</p></>}>
        <ul className="nb-list">
          {LESSONS.filter((l) => l.unit === unit).map((l) => {
            const s = alg[l.id]
            const pct = s ? Math.round((s.ok / s.total) * 100) : null
            return (
              <li key={l.id}>
                <Link className="nb-item" to={lessonHref(l.id)}>
                  <span className="nb-title">{l.title}</span>
                  <span className="muted">{s ? `Aciertos: ${s.ok}/${s.total}` : 'Sin practicar todavía'}</span>
                  {pct !== null && pct < 70 && <span className="weak">Conviene repasarla</span>}
                </Link>
              </li>
            )
          })}
        </ul>
      </Row>
      ))}
      <Row rule margin={<><h2>Ejercicios resueltos</h2><p>Analizar, construir y resolver con funciones. Cada uno tiene variantes para practicar.</p></>}>
        <ExerciseList families={familiesOf('fundamentos').map((f) => f.id)} titled />
      </Row>
      <Row rule>
        <p className="links">
          <Link to="/consultar?modulo=fundamentos">Fórmulas, conceptos y catálogo de funciones</Link>
        </p>
      </Row>
    </div>
  )
}

export function AlgebraDiagnostic() {
  const nav = useNavigate()
  return (
    <div className="page">
      <Row>
        <h1>Diagnóstico de fundamentos</h1>
        <p className="lead">{LESSONS.length} preguntas cortas para saber qué repasar. Fallar aquí no cuenta: solo señala por dónde empezar.</p>
      </Row>
      <Diagnostic onDone={() => nav('/fundamentos')} />
    </div>
  )
}

function Diagnostic({ onDone }: { onDone: () => void }) {
  const seed = useMemo(() => Math.floor(Math.random() * 1e6), [])
  const qs = useMemo(() => diagnostic(seed), [seed])
  const [i, setI] = useState(0)
  const [ans, setAns] = useState('')
  const [res, setRes] = useState<boolean[]>([])
  const [shown, setShown] = useState<boolean | null>(null)
  const done = i >= qs.length
  const q = qs[i]
  const submit = () => {
    const ok = q.ex.check(latexToExpr(ans))
    recordAlg(q.lesson.id, ok)
    setRes([...res, ok])
    setShown(ok)
  }
  const next = () => { setI(i + 1); setAns(''); setShown(null) }
  if (done) {
    const weak = qs.filter((_, k) => !res[k]).map((x) => x.lesson)
    return (
      <Row rule margin={<h2>Diagnóstico</h2>}>
        <h3>Resultado: {res.filter(Boolean).length} de {qs.length}</h3>
        {weak.length ? (
          <>
            <p>Te recomiendo repasar:</p>
            <div className="links">{weak.map((w) => <Link key={w.id} to={lessonHref(w.id)}>{w.title}</Link>)}</div>
          </>
        ) : (
          <p>¡Excelente base! Pasa directo a los <Link to="/calculo-2">ejercicios resueltos</Link>.</p>
        )}
        <button className="btn btn-primary btn-big" onClick={onDone}>Cerrar</button>
      </Row>
    )
  }
  return (
    <Row
      rule
      margin={
        <>
          <h2>Diagnóstico</h2>
          <p>Pregunta {i + 1} de {qs.length}<br />{q.lesson.title}</p>
        </>
      }
    >
      <Md>{q.ex.prompt}</Md>
      <MathField label="Tu respuesta" value={ans} variable={q.ex.kind === 'expr' ? 'x' : null} onChange={(v) => { setAns(v); setShown(null) }} onEnter={() => (shown === null ? ans.trim() && submit() : next())} feedback={shown !== null && <div className={`note ${shown ? 'tip' : 'warn'}`}><b>{shown ? 'Correcto.' : 'No exactamente.'}</b> <Md>{q.ex.explain}</Md></div>} />
      <div className="row tight">
        {shown === null ? <button className="btn btn-primary btn-big" disabled={!ans.trim()} onClick={submit}>Comprobar</button> : <button className="btn btn-primary btn-big" onClick={next}>Siguiente</button>}
      </div>
    </Row>
  )
}

export function AlgebraLesson() {
  const { id } = useParams()
  const [params] = useSearchParams()
  // Solo rutas internas de práctica.
  const ret = params.get('volver')
  const volver = ret && isReturnPath(ret) ? ret : null
  const lesson = LESSONS.find((x) => x.id === id)
  return lesson ? <Lesson key={lesson.id} l={lesson} volver={volver} /> : <NotFound />
}

function Lesson({ l, volver }: { l: (typeof LESSONS)[number]; volver: string | null }) {
  const agent = useAgent()
  const [step, setStep] = useState(0)
  const [seed, setSeed] = useState(1)
  const ex = useMemo(() => l.gen(rng(seed * 977 + l.id.length)), [l, seed])
  const [ans, setAns] = useState('')
  const [res, setRes] = useState<boolean | null>(null)
  const [hint, setHint] = useState(false)
  const [streak, setStreak] = useState(0)
  const check = () => {
    const ok = ex.check(latexToExpr(ans))
    recordAlg(l.id, ok)
    saveLast({ kind: 'algebra', id: l.id })
    setRes(ok)
    setStreak(ok ? streak + 1 : 0)
  }
  const another = () => { setSeed(seed + 1); setAns(''); setRes(null); setHint(false) }
  return (
    <div className="page">
      <Row>
        <div className="crumbs"><Link to="/fundamentos">← Fundamentos</Link></div>
        {volver && <p><Link className="btn btn-primary btn-big" to={volver}>Volver a tu ejercicio</Link></p>}
        <h1>{l.title}</h1>
      </Row>
      <Row margin={<b>Por qué importa</b>}>
        <Md>{l.why}</Md>
      </Row>
      <Row rule margin={<h2>Reglas</h2>} />
      {l.rules.map((r, i) => (
        <Row key={i} margin={<Md>{r.say}</Md>}>
          <Tex block>{r.tex}</Tex>
        </Row>
      ))}
      <Row rule margin={<h2>Ejemplo paso a paso</h2>}>
        <Md>{l.example.title}</Md>
      </Row>
      {l.example.steps.slice(0, step + 1).map((s, i) => (
        <Row key={i} margin={<Md>{s.say}</Md>}>
          <Tex block>{s.tex}</Tex>
        </Row>
      ))}
      <Row>
        {step < l.example.steps.length - 1 ? (
          <button className="btn btn-primary btn-big" onClick={() => { saveLast({ kind: 'algebra', id: l.id }); setStep(step + 1) }}>Siguiente paso</button>
        ) : (
          <button className="btn btn-big" onClick={() => setStep(0)}>Ver otra vez</button>
        )}
      </Row>
      <Row margin={<b>Para recordarlo</b>}>
        <div className="note tip"><Md>{l.memory}</Md></div>
        <p className="links"><Link to={`/consultar?tema=${LESSON_SECTION[l.id]}`}>Ver las fórmulas de este tema</Link></p>
      </Row>
      <Row
        rule
        margin={
          <>
            <h2>Practica</h2>
            <p>Racha: {streak}</p>
          </>
        }
      >
        <div className="quiz-q">
          <Md>{ex.prompt}</Md>
          <MathField
            key={`${l.id}-${seed}`}
            label="Tu respuesta"
            value={ans}
            variable={ex.kind === 'expr' ? 'x' : null}
            onChange={(v) => { setAns(v); setRes(null) }}
            onEnter={() => (res ? another() : ans.trim() && check())}
            feedback={
              <>
                {hint && <div className="note tip"><b>Pista:</b> <Md>{ex.hint}</Md></div>}
                {res !== null && <div className={`note ${res ? 'tip' : 'warn'}`}><b>{res ? '¡Bien!' : 'Todavía no.'}</b> <Md>{ex.explain}</Md></div>}
              </>
            }
          />
          <div className="row tight">
            {res ? <button className="btn btn-primary btn-big" onClick={another}>Otro ejercicio</button> : <button className="btn btn-primary btn-big" onClick={check} disabled={!ans.trim()}>Comprobar</button>}
            <button className="btn btn-big" onClick={() => setHint(true)}>Pista</button>
            <button className="btn btn-big" onClick={another}>Saltar</button>
            <button className="btn btn-big" onClick={() => void agent.send(`Soy principiante. Explícame paso a paso, con un ejemplo distinto, esta idea de álgebra: ${l.title}. Mi ejercicio actual era: ${ex.prompt}` + LATEX_HINT, undefined, { action: 'Explícame más', note: l.title })}>Explícame más</button>
          </div>
        </div>
      </Row>
    </div>
  )
}
