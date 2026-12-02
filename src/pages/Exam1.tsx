/* Simulacro de Cálculo I: diez ejercicios, con reloj, y la corrección al entregar. */
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { MathField } from '../components/MathField'
import { Row } from '../components/Sheet'
import { Inline, Md, Tex } from '../components/Tex'
import { familyInfo, lessonHref, practiceHref } from '../courses'
import { generate } from '../engine'
import { answerExpr } from '../engine/latex'
import { finalQuestions } from '../engine/practice'
import type { Level } from '../engine/types'
import { DEFAULT_MINUTES, MAX_MINUTES, MIN_MINUTES, clampMinutes } from '../exam-store'
import { clearExam1, loadExam1, saveExam1 } from '../exam1-store'
import type { Exam1State } from '../exam1-store'
import { byTopic1, exam1Problems } from '../exam1'

const newExam = (minutes: number): Exam1State => ({
  seed: Math.floor(Math.random() * 90000) + 1,
  deadline: Date.now() + minutes * 60_000,
  cur: 0,
  submitted: false,
  answers: {},
})

export function Exam1() {
  const [minutes, setMinutes] = useState(String(DEFAULT_MINUTES))
  const [exam, setExam] = useState<Exam1State | null>(loadExam1)
  const start = () => {
    const next = newExam(clampMinutes(minutes))
    saveExam1(next)
    setExam(next)
  }
  if (exam === null)
    return (
      <div className="page">
        <Row>
          <h1>Examen de Cálculo I</h1>
          <p className="lead">Diez ejercicios: límites, continuidad, derivadas, rectas, extremos y optimización. No ves la solución hasta que entregues.</p>
        </Row>
        <Row rule margin={<b>Antes de empezar</b>}>
          <ul>
            <li>Escribe las respuestas como en tu cuaderno: cada campo tiene un teclado matemático.</li>
            <li>Cada respuesta correcta vale un punto.</li>
            <li>Puedes tener tu Casio al lado. ¡Ensáyala!</li>
          </ul>
          <label className="field">
            Tiempo (minutos)
            <input type="number" inputMode="numeric" min={MIN_MINUTES} max={MAX_MINUTES} value={minutes} onChange={(e) => setMinutes(e.target.value)} onBlur={() => setMinutes(String(clampMinutes(minutes)))} />
            <small className="muted">Entre {MIN_MINUTES} y {MAX_MINUTES}. El reloj sigue aunque salgas de la página.</small>
          </label>
          <button className="btn btn-primary btn-big" onClick={start}>Empezar examen</button>
        </Row>
      </div>
    )
  return <Run key={exam.seed} initial={exam} onExit={() => { clearExam1(); setExam(null) }} />
}

function Run({ initial, onExit }: { initial: Exam1State; onExit: () => void }) {
  const { seed, deadline } = initial
  const items = useMemo(() => exam1Problems(seed).map(([family, level, s]) => {
    const p = generate(family, level as Level, s)
    return { p, seed: s, questions: finalQuestions(p) }
  }), [seed])
  const [answers, setAnswers] = useState(initial.answers)
  const [cur, setCur] = useState(initial.cur)
  const secondsLeft = () => Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
  const [left, setLeft] = useState(secondsLeft)
  const [submitted, setSubmitted] = useState(() => initial.submitted || secondsLeft() === 0)

  // El tiempo sale de la hora real: no se atrasa con la pantalla apagada ni al recargar.
  useEffect(() => {
    if (submitted) return
    const t = setInterval(() => {
      const s = secondsLeft()
      setLeft(s)
      if (s === 0) setSubmitted(true)
    }, 1000)
    return () => clearInterval(t)
  }, [submitted]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    saveExam1({ seed, deadline, cur, submitted, answers })
  }, [seed, deadline, cur, submitted, answers])

  const key = (i: number, q: string) => `${i}:${q}`
  const answered = (i: number) => items[i].questions.every((q) => answers[key(i, q.id)]?.trim())
  const mm = String(Math.floor(left / 60)).padStart(2, '0')
  const ss = String(left % 60).padStart(2, '0')

  if (submitted) {
    const marks = items.map((it, i) => it.questions.map((q) => !!answers[key(i, q.id)]?.trim() && q.check(answerExpr(answers[key(i, q.id)]))))
    const total = marks.flat().filter(Boolean).length
    const max = marks.flat().length
    const topics = byTopic1(items.map(({ p }, i) => ({ family: p.family, ok: marks[i].filter(Boolean).length, max: marks[i].length })))
    return (
      <div className="page">
        <Row>
          <h1>Resultados del examen</h1>
          <p className="exam-grade">
            Nota: <b>{((total / max) * 5).toFixed(1)} / 5.0</b> <span className="muted">({total} de {max} puntos)</span>
          </p>
          <p>{total === max ? 'Todo correcto. Prueba un examen nuevo en otro momento para confirmarlo.' : 'Un simulacro sirve para saber qué repasar: practica los que fallaste.'}</p>
        </Row>
        {total < max && (
          <Row rule margin={<h2>Qué repasar</h2>}>
            <ol className="nb-list">
              {topics.map((t, i) => (
                <li key={t.name} className="nb-entry">
                  <b>{t.name}</b>
                  <span className="muted">{t.ok === t.max ? 'Completo' : `${t.ok} de ${t.max} puntos`}</span>
                  {t.ok < t.max && (
                    <div className="row tight">
                      <Link className={i === 0 ? 'btn btn-primary btn-big' : 'btn btn-big'} to={practiceHref(t.weakest, 'G1', `seed=${seed + 7}&intento=1`)}>Practicar</Link>
                      <Link className="btn btn-big" to={lessonHref(t.lesson)}>Repasar la base</Link>
                    </div>
                  )}
                </li>
              ))}
            </ol>
          </Row>
        )}
        {items.map(({ p, seed: s, questions }, i) => (
          <Row key={p.id} rule margin={<><h2>Ejercicio {i + 1}</h2><p>{familyInfo(p.family).title}<br />{marks[i].filter(Boolean).length} de {questions.length}</p></>}>
            <Tex block>{p.statement}</Tex>
            <ul className="rubric">
              {questions.map((q, k) => (
                <li key={q.id} className={marks[i][k] ? 'ok' : 'bad'}>
                  <b>{marks[i][k] ? 'Bien:' : 'Falta:'}</b> <Inline>{q.label}</Inline>
                </li>
              ))}
            </ul>
            <details className="nb-details">
              <summary>Ver la respuesta</summary>
              <Tex block>{p.answer}</Tex>
            </details>
            <p>
              <Link className="btn btn-big" to={practiceHref(p.family, p.level, marks[i].every(Boolean) ? `seed=${s}` : `seed=${s + 1}&intento=1`)}>
                {marks[i].every(Boolean) ? 'Abrir paso a paso' : 'Practicar uno parecido'}
              </Link>
            </p>
          </Row>
        ))}
        <Row>
          <button className="btn btn-primary btn-big" onClick={onExit}>Nuevo examen</button>
        </Row>
      </div>
    )
  }

  const { p, questions } = items[cur]
  const pending = items.filter((_, i) => !answered(i)).length
  return (
    <div className="page">
      <h1 className="visually-hidden">Examen en curso</h1>
      <div className="exam-bar">
        <p className={`pomo ${left < 300 ? 'zero' : ''}`} role="timer" aria-label={`Quedan ${Number(mm)} minutos y ${Number(ss)} segundos`}>{mm}:{ss}</p>
        <span className="muted">{items.length - pending}/{items.length} respondidos</span>
        <button className="btn btn-big" onClick={() => { if (confirm(`${pending ? `Faltan ejercicios por responder: ${pending}.` : 'Todos los ejercicios tienen respuesta.'} ¿Entregar el examen? Después no podrás cambiarlo.`)) setSubmitted(true) }}>Entregar</button>
      </div>
      <Row margin={<b>Ejercicios</b>}>
        <div className="exam-nav" role="group" aria-label="Ejercicios">
          {items.map((_, i) => (
            <button key={i} className={`seg-b ${i === cur ? 'on' : ''} ${answered(i) ? 'done' : ''}`} aria-current={i === cur} aria-label={`Ejercicio ${i + 1}${answered(i) ? ', con respuesta' : ''}`} onClick={() => setCur(i)}>
              {i + 1}
            </button>
          ))}
        </div>
      </Row>
      <Row rule margin={<h2>Ejercicio {cur + 1}</h2>}>
        <Tex block>{p.statement}</Tex>
        {p.task && <Md>{p.task}</Md>}
      </Row>
      {questions.map((q) => (
        <Row key={`${cur}:${q.id}`}>
          <Md>{q.prompt}</Md>
          <MathField
            label={q.label.replace(/\$/g, '')}
            value={answers[key(cur, q.id)] ?? ''}
            variable={q.kind === 'expr' ? 'x' : null}
            lead={q.lead}
            several={q.kind === 'nums'}
            onChange={(v) => setAnswers((a) => ({ ...a, [key(cur, q.id)]: v }))}
          />
        </Row>
      ))}
      <Row>
        <div className="row tight">
          <button className="btn btn-big" disabled={cur === 0} onClick={() => setCur(cur - 1)}>Anterior</button>
          <button className="btn btn-big" disabled={cur === items.length - 1} onClick={() => setCur(cur + 1)}>Siguiente</button>
        </div>
      </Row>
    </div>
  )
}
