import { useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { MasteryMark } from '../components/MasteryMark'
import { Inline, Md, Tex } from '../components/Tex'
import { practiceHref } from '../courses'
import { generate } from '../engine'
import { LESSONS } from '../engine/algebra'
import { FINAL_BOSS } from '../features'
import { getAlg } from '../app-storage'
import { itemHref, itemTitle, nextItem } from '../path'
import { MASTERY_LABEL, exerciseCode, getLast, getMastery, getWork, resumeHref } from '../progress'
import type { Last, Mastery } from '../progress'

type ProblemLast = Extract<Last, { kind: 'problem' }>

const VISIBLE_LINES = 3
/** En celular caben la línea actual y la anterior sin que los botones tapen el porqué. */
const PHONE_LINES = 2

export function Home() {
  const [last] = useState(getLast)
  return (
    <div className="page home">
      {!last ? <FirstVisit /> : last.kind === 'problem' ? <ResumeProblem last={last} /> : <ResumeOther last={last} />}
      <BelowFold returning={!!last} />
    </div>
  )
}

/** Una fila de la hoja: el porqué en el margen, el trabajo a la derecha. */
function Row({ margin, children, className = '' }: { margin?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={`sheet-row ${className}`}>
      <div className="sheet-margin">{margin}</div>
      <div className="sheet-body">{children}</div>
    </div>
  )
}

function FirstVisit() {
  const first = generate(1, 'T')
  const lesson = LESSONS[0]
  return (
    <div className="sheet">
      <Row className="sheet-head">
        <h1>¿Por dónde empiezas?</h1>
        <p className="muted">Cálculo paso a paso, aunque el álgebra se te enrede. <Link to="/ruta">Ver el temario completo</Link></p>
      </Row>
      <Row className="route" margin="Si los signos o las fracciones te frenan.">
        <h2>Voy desde cero</h2>
        <p>
          Un diagnóstico de {LESSONS.length} preguntas dice qué repasar. La primera lección: {lesson.title.toLowerCase()}.
        </p>
        <div className="route-sample">
          <Tex>{lesson.example.steps[0].tex}</Tex>
        </div>
        <Link className="btn btn-primary btn-big" to="/precalculo/diagnostico">
          Hacer el diagnóstico
        </Link>
      </Row>
      <Row className="route" margin="Si estás viendo límites y derivadas.">
        <h2>Estoy en Cálculo I</h2>
        <p>Cálculo diferencial en orden. El primer ejercicio resuelto:</p>
        <div className="route-sample">
          <Tex>{generate(101, 'T').statement}</Tex>
        </div>
        <Link className="btn btn-primary btn-big" to="/calculo-1">
          Empezar Cálculo I
        </Link>
      </Row>
      <Row className="route" margin="Si ya viste los temas y el examen está cerca.">
        <h2>Tengo examen pronto</h2>
        <p>Cálculo II: un plan por bloques de 15 minutos. El primer ejercicio resuelto:</p>
        <div className="route-sample">
          <Tex>{first.statement}</Tex>
        </div>
        <Link className="btn btn-primary btn-big" to="/plan">
          Ver el plan
        </Link>
      </Row>
    </div>
  )
}

const earlier = (n: number) => `${n} ${n === 1 ? 'línea anterior' : 'líneas anteriores'}`

function ResumeProblem({ last }: { last: ProblemLast }) {
  const p = generate(last.family, last.level, last.seed)
  const lines = p.steps.flatMap((s) => s.lines.map((tex, i) => ({ tex, step: s.title, first: i === 0, note: s.notes?.[i] })))
  const line = Math.min(last.line, lines.length)
  const done = line >= lines.length
  const from = Math.max(0, line - VISIBLE_LINES)
  const shown = lines.slice(from, line)
  const code = exerciseCode(last.family, last.level)
  const [practiceSeed] = useState(() => Math.floor(Math.random() * 100000) + 1)
  const practiceLevel = last.level === 'T' ? 'G1' : last.level
  const here = resumeHref({ ...last, line })

  return (
    <div className="sheet">
      <Row className="sheet-head">
        <h1>{done ? `Terminaste ${code}` : `Ibas en la línea ${line}`}</h1>
        <p className="muted">
          {code} · {p.method} · {line} de {lines.length} líneas
        </p>
        <div className="sheet-statement">
          <Tex>{p.statement}</Tex>
        </div>
      </Row>
      {from > 0 && (
        <Row className="sheet-earlier wide-only">
          <p className="muted">{earlier(from)}</p>
        </Row>
      )}
      {line > PHONE_LINES && (
        <Row className="sheet-earlier phone-only">
          <p className="muted">{earlier(line - PHONE_LINES)}</p>
        </Row>
      )}
      <ol className="sheet-lines" start={from + 1}>
        {shown.map((l, i) => {
          const n = from + i + 1
          const current = n === line
          return (
            <li key={n} className={`sheet-row${current ? ' current' : ''}${n <= line - PHONE_LINES ? ' wide-only' : ''}`} aria-current={current ? 'step' : undefined}>
              <div className="sheet-body">
                <div className="sheet-line">
                  <span className="sheet-n">{n}</span>
                  <span className="sheet-tex">
                    <Tex>{l.tex}</Tex>
                  </span>
                </div>
              </div>
              {/* En el documento va después de la línea; en computador pasa al margen. */}
              <div className="sheet-margin sheet-why">
                {(l.first || i === 0) && <b><Inline>{l.step}</Inline></b>}
                {l.note && <Md>{l.note}</Md>}
              </div>
            </li>
          )
        })}
      </ol>
      <Row className="sheet-actions" margin={done ? 'Para saber si ya sale, prueba otro.' : null}>
        {done ? (
          <>
            <Link className="btn btn-primary btn-big" to={practiceHref(last.family, practiceLevel, `seed=${practiceSeed}&intento=1`)}>
              Ahora uno parecido, sin mirar
            </Link>
            <Link className="btn btn-big" to={here}>
              Repasar la solución
            </Link>
          </>
        ) : (
          <>
            <Link className="btn btn-primary btn-big" to={resumeHref({ ...last, line: line + 1 })}>
              Ver la línea {line + 1}
            </Link>
            <Link className="btn btn-big" to={`${here}&intento=1`}>
              Lo intento en papel
            </Link>
          </>
        )}
      </Row>
    </div>
  )
}

function ResumeOther({ last }: { last: Exclude<Last, ProblemLast> }) {
  if (last.kind === 'algebra') {
    const l = LESSONS.find((x) => x.id === last.id)!
    return (
      <div className="sheet">
        <Row className="sheet-head">
          <h1>Ibas en álgebra</h1>
          <p className="muted">{l.title}</p>
        </Row>
        <Row margin="Por qué importa">
          <div className="sheet-note">
            <Md>{l.why}</Md>
          </div>
        </Row>
        <Row className="sheet-actions">
          <Link className="btn btn-primary btn-big" to={resumeHref(last)}>
            Seguir con la lección
          </Link>
        </Row>
      </div>
    )
  }
  const p = generate(last.family, last.level, last.seed)
  const code = exerciseCode(last.family, last.level)
  const question = (getWork(p.id)?.q ?? 0) + 1
  return (
    <div className="sheet">
      <Row className="sheet-head">
        <h1>Ibas en la pregunta {question}</h1>
        <p className="muted">{code} · paso a paso</p>
        <div className="sheet-statement">
          <Tex>{p.statement}</Tex>
        </div>
      </Row>
      <Row className="sheet-actions">
        <Link className="btn btn-primary btn-big" to={resumeHref(last)}>
          Seguir paso a paso
        </Link>
      </Row>
    </div>
  )
}

function BelowFold({ returning }: { returning: boolean }) {
  const [mastery] = useState(getMastery)
  const next = nextItem(mastery, getAlg())
  const entries = Object.entries(mastery) as [string, Mastery][]
  return (
    <div className="sheet sheet-after">
      {FINAL_BOSS && (
        <Row className="home-boss" margin="Un proyecto por módulo, para poner a prueba todo lo aprendido.">
          <h2>Final Boss</h2>
          <p>Un ejercicio grande en partes: lo intentas, lo ves resuelto línea por línea, lo exploras en GeoGebra y te lo llevas en PDF para entregar.</p>
          <p className="links">
            <Link className="btn btn-big" to="/calculo-1/final">Cálculo I: estudio de una función</Link>
            <Link className="btn btn-big" to="/calculo-2/final">Cálculo II: sólidos de revolución</Link>
          </p>
        </Row>
      )}
      {returning && next && (
        <Row margin="Lo que sigue en el temario.">
          <h2>Tu ruta</h2>
          <p>
            {next.unit.title}: <b>{itemTitle(next.item)}</b>
          </p>
          <p className="links">
            <Link to={itemHref(next.item)}>Ir a lo siguiente</Link>
            <Link to="/ruta">Ver toda la ruta</Link>
          </p>
        </Row>
      )}
      {returning && (
        <Row>
          <h2>Cambiar de ruta</h2>
          <p className="links">
            <Link to="/precalculo/diagnostico">Voy desde cero</Link>
            <Link to="/plan">Tengo examen pronto</Link>
            <Link to="/calculo-1">Cálculo I</Link>
            <Link to="/calculo-2">Cálculo II</Link>
          </p>
        </Row>
      )}
      {entries.length > 0 && (
        <Row>
          <h2>Tus ejercicios</h2>
          <ul className="mastery">
            {entries.map(([code, state]) => (
              <li key={code}>
                <MasteryMark state={state} />
                <b>{code}</b>
                <span>{MASTERY_LABEL[state]}</span>
              </li>
            ))}
          </ul>
          <p className="links">
            <Link to="/plan">Ver plan y progreso</Link>
          </p>
        </Row>
      )}
      <Row>
        <p className="muted">Después de la primera visita la app funciona sin internet, menos el agente de IA y ejecutar Python.</p>
      </Row>
    </div>
  )
}
