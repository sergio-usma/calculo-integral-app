import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Graph } from '../components/Graph'
import { MathField } from '../components/MathField'
import { Row } from '../components/Sheet'
import { latexToExpr } from '../engine/latex'
import { Md, Tex } from '../components/Tex'
import { generate } from '../engine'
import { METHODS, derivativeIs, numberOf } from '../engine/quiz'
import { fmtNum, fn } from '../engine/util'
import type { Level, Problem } from '../engine/types'

interface Answer {
  method?: number
  text: string
  marks: { x: number; y: number }[]
  top?: number
}

const PLAN: [number, Level[]][] = [
  [1, ['G1', 'G2']], [2, ['G1', 'G2', 'H1']], [3, ['G1', 'G2']], [4, ['G1', 'G2', 'H1']], [5, ['G1', 'G2']], [6, ['G1', 'G2']],
  [7, ['G1', 'G2']], [8, ['G1', 'G2']], [9, ['G1', 'G2']],
  [10, ['G1', 'G2']], [11, ['G1', 'G2']],
]
const label = (i: number) => (i < 6 ? `${i + 1}` : i < 9 ? `7${'abc'[i - 6]}` : `V-${'I'.repeat(i - 8)}`)

function methodIdx(p: Problem) {
  return p.py?.kind === 'subst' ? 0 : p.py?.kind === 'parts' ? 1 : p.py?.kind === 'trig' ? 2 : p.py?.kind === 'pf' ? 3 : -1
}

interface Score {
  total: number
  max: number
  parts: { name: string; ok: boolean; pts: number }[]
}

function grade(p: Problem, a: Answer): Score {
  const expr = latexToExpr(a.text)
  const parts: Score['parts'] = []
  if (p.kind === 'integral') {
    parts.push({ name: 'Método identificado', ok: a.method === methodIdx(p), pts: 1 })
    const f = fn(p.fExpr!)
    parts.push({ name: 'Resultado (la derivada de tu respuesta es el integrando)', ok: !!expr && derivativeIs(expr, f, p.testPts ?? [0.4, 0.8, 1.3]), pts: 3 })
  } else if (p.kind === 'volume') {
    const ar = p.area!
    const reg = ar.regions[0]
    const span = ar.view[1] - ar.view[0]
    const hit = [reg.a, reg.b].every((c) => a.marks.some((m) => Math.abs(m.x - c) < 0.05 * span))
    parts.push({ name: 'Gráfica: marcaste los dos límites de integración', ok: hit, pts: 1 })
    parts.push({ name: 'Elemento de integración correcto (disco / arandela)', ok: a.top === (reg.bottom === '0' ? 0 : 1), pts: 1 })
    const n = numberOf(expr)
    parts.push({ name: 'Volumen correcto', ok: n !== null && Math.abs(n - ar.value) < 1e-3 * Math.max(1, ar.value), pts: 3 })
  } else {
    const ar = p.area!
    const cuts = [...new Set(ar.regions.flatMap((r) => [r.a, r.b]))]
    const span = ar.view[1] - ar.view[0]
    const hit = cuts.every((c) => a.marks.some((m) => Math.abs(m.x - c) < 0.05 * span))
    parts.push({ name: 'Gráfica: marcaste todos los límites / cortes', ok: hit, pts: 1 })
    const top0 = ar.regions[0].top === ar.curves[0].expr ? 0 : 1
    parts.push({ name: 'Gráfica: identificaste la curva de arriba', ok: a.top === top0, pts: 1 })
    const n = numberOf(expr)
    parts.push({ name: 'Área correcta', ok: n !== null && Math.abs(n - ar.value) < 1e-3 * Math.max(1, ar.value), pts: 3 })
  }
  const max = parts.reduce((s, x) => s + x.pts, 0)
  return { total: parts.reduce((s, x) => s + (x.ok ? x.pts : 0), 0), max, parts }
}

export function Exam() {
  const [minutes, setMinutes] = useState(90)
  const [seed, setSeed] = useState<number | null>(null)
  if (seed === null)
    return (
      <div className="page">
        <Row>
          <h1>Modo examen</h1>
          <p className="lead">6 integrales, 3 áreas y 2 volúmenes de sólidos de revolución como en el taller. Sin ver la solución hasta que entregues. En las áreas debes <b>marcar los puntos de corte en la gráfica</b> y elegir qué curva queda arriba.</p>
        </Row>
        <Row rule margin={<b>Antes de empezar</b>}>
          <ul>
            <li>Escribe las respuestas como en tu cuaderno: cada campo tiene un teclado matemático.</li>
            <li>Para integrales: tu respuesta se corrige <b>derivándola</b> (la constante <Tex>{'+C'}</Tex> no hace falta).</li>
            <li>Puedes tener tu Casio al lado. ¡Ensáyala!</li>
          </ul>
          <label className="field">
            Tiempo (minutos)
            <input type="number" min={10} max={240} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} />
          </label>
          <button className="btn btn-primary btn-big" onClick={() => setSeed(Math.floor(Math.random() * 90000) + 1)}>Empezar examen</button>
        </Row>
      </div>
    )
  return <ExamRun seed={seed} minutes={minutes} onExit={() => setSeed(null)} />
}

function ExamRun({ seed, minutes, onExit }: { seed: number; minutes: number; onExit: () => void }) {
  const problems = useMemo(
    () => PLAN.map(([fam, lvls], i) => generate(fam, lvls[(seed + i) % lvls.length], seed + i * 13)),
    [seed],
  )
  const [ans, setAns] = useState<Answer[]>(() => problems.map(() => ({ text: '', marks: [] })))
  const [left, setLeft] = useState(minutes * 60)
  const [submitted, setSubmitted] = useState(false)
  const [cur, setCur] = useState(0)

  useEffect(() => {
    if (submitted) return
    const t = setInterval(() => setLeft((s) => s - 1), 1000)
    return () => clearInterval(t)
  }, [submitted])
  useEffect(() => {
    if (left <= 0) setSubmitted(true)
  }, [left])

  const upd = (i: number, patch: Partial<Answer>) => setAns((a) => a.map((x, k) => (k === i ? { ...x, ...patch } : x)))
  const scores = useMemo(() => (submitted ? problems.map((p, i) => grade(p, ans[i])) : []), [submitted, problems, ans])
  const total = scores.reduce((s, x) => s + x.total, 0)
  const max = scores.reduce((s, x) => s + x.max, 0)
  const grade5 = max ? (total / max) * 5 : 0
  const mm = String(Math.max(0, Math.floor(left / 60))).padStart(2, '0')
  const ss = String(Math.max(0, left % 60)).padStart(2, '0')

  if (submitted)
    return (
      <div className="page">
        <Row>
          <h1>Resultados del examen</h1>
          <p className="exam-grade">
            Nota: <b>{grade5.toFixed(1)} / 5.0</b> <span className="muted">({total} de {max} puntos)</span>
          </p>
        </Row>
        {problems.map((p, i) => (
          <Row
            key={p.id}
            rule
            margin={
              <>
                <h2>Ejercicio {label(i)}</h2>
                <p>{scores[i].total} de {scores[i].max} puntos</p>
              </>
            }
          >
            <Tex block>{p.statement}</Tex>
            <ul className="rubric">
              {scores[i].parts.map((r) => (
                <li key={r.name} className={r.ok ? 'ok' : 'bad'}>
                  <b>{r.ok ? 'Bien:' : 'Falta:'}</b> {r.name} <span className="muted">({r.pts} pt)</span>
                </li>
              ))}
            </ul>
            <details className="nb-details">
              <summary>Ver respuesta y procedimiento</summary>
              <Tex block>{p.answer}</Tex>
              <p className="muted">Tu respuesta: {ans[i].text ? <Tex>{ans[i].text.replace(/\\placeholder\{\}/g, '\\square ')}</Tex> : '(vacía)'}</p>
              <Link className="btn btn-big" to={`/practica/${p.family}/${p.level}?seed=${p.id.split('-')[2]}`}>Abrir paso a paso</Link>
            </details>
          </Row>
        ))}
        <Row>
          <button className="btn btn-primary btn-big" onClick={onExit}>Nuevo examen</button>
        </Row>
      </div>
    )

  const p = problems[cur]
  const a = ans[cur]
  return (
    <div className="page">
      <Row
        margin={
          <>
            <b>Examen</b>
            <p className={`pomo ${left < 300 ? 'zero' : ''}`} role="timer" aria-label={`Quedan ${mm} minutos y ${ss} segundos`}>{mm}:{ss}</p>
          </>
        }
      >
        <div className="exam-nav" role="group" aria-label="Ejercicios">
          {problems.map((_, i) => {
            const done = !!(ans[i].text || ans[i].marks.length)
            return (
              <button key={i} className={`seg-b ${i === cur ? 'on' : ''} ${done ? 'done' : ''}`} aria-current={i === cur} aria-label={`Ejercicio ${label(i)}${done ? ', con respuesta' : ''}`} onClick={() => setCur(i)}>
                {label(i)}
              </button>
            )
          })}
        </div>
        <button className="btn btn-big" onClick={() => { if (confirm('¿Entregar el examen?')) setSubmitted(true) }}>Entregar</button>
      </Row>
      <Row rule margin={<h2>Ejercicio {label(cur)}</h2>}>
        <Tex block>{p.statement}</Tex>
        {p.kind === 'area' && <p className="muted">Encuentre el área de la región comprendida entre las gráficas de las funciones dadas.</p>}
        {p.kind === 'volume' && <Md>{p.task ?? ''}</Md>}
      </Row>
      {p.kind === 'integral' ? (
        <Row>
          <label className="field">
            Método (identifícalo antes de resolver)
            <select value={a.method ?? ''} onChange={(e) => upd(cur, { method: e.target.value === '' ? undefined : Number(e.target.value) })}>
              <option value="">— elige —</option>
              {METHODS.map((m, k) => <option key={k} value={k}>{m}</option>)}
            </select>
          </label>
          <div className="field">
            <span>Resultado <Tex>{'F(x)'}</Tex> (sin la constante)</span>
            <MathField key={cur} label="Resultado F(x)" value={a.text} onChange={(text) => upd(cur, { text })} />
          </div>
        </Row>
      ) : p.kind === 'volume' ? (
        <VolumeExam p={p} a={a} upd={(patch) => upd(cur, patch)} />
      ) : (
        <AreaExam p={p} a={a} upd={(patch) => upd(cur, patch)} />
      )}
      <Row>
        <div className="row tight">
          <button className="btn btn-big" disabled={cur === 0} onClick={() => setCur(cur - 1)}>Anterior</button>
          <button className="btn btn-big" disabled={cur === problems.length - 1} onClick={() => setCur(cur + 1)}>Siguiente</button>
        </div>
      </Row>
    </div>
  )
}

function AreaExam({ p, a, upd }: { p: Problem; a: Answer; upd: (x: Partial<Answer>) => void }) {
  const ar = p.area!
  return (
    <>
      <Row margin={<><b>1. Marca los cortes</b><p>Haz clic en la gráfica en cada punto de corte o límite de integración, sobre el eje X. Usa las curvas dadas. La tolerancia es de un 5 % del ancho.</p></>}>
        <Graph
          curves={ar.curves.map((c) => ({ expr: c.expr, color: c.color }))}
          view={ar.view}
          vline={ar.vline}
          onPick={(x, y) => upd({ marks: [...a.marks, { x, y }] })}
          marks={a.marks}
          height={360}
        />
        <div className="row tight">
          <span className="muted">Marcas: {a.marks.length ? a.marks.map((m) => fmtNum(m.x, 2)).join(' · ') : 'ninguna'}</span>
          <button className="btn-tiny" onClick={() => upd({ marks: a.marks.slice(0, -1) })}>Deshacer</button>
          <button className="btn-tiny" onClick={() => upd({ marks: [] })}>Borrar todas</button>
        </div>
      </Row>
      <Row margin={<><b>2. Curva de arriba</b><p>¿Cuál queda arriba en la primera región?</p></>}>
        <div className="choices">
          {ar.curves.map((c, k) => (
            <label key={k} className={`choice ${a.top === k ? 'on' : ''}`}>
              <input type="radio" name="top" checked={a.top === k} onChange={() => upd({ top: k })} />
              <Md>{`$${c.tex}$`}</Md>
            </label>
          ))}
        </div>
      </Row>
      <Row margin={<><b>3. Área</b><p>Un número o una expresión.</p></>}>
        <MathField key={p.id} label="Área" variable={null} value={a.text} onChange={(text) => upd({ text })} />
      </Row>
    </>
  )
}

function VolumeExam({ p, a, upd }: { p: Problem; a: Answer; upd: (x: Partial<Answer>) => void }) {
  const ar = p.area!
  return (
    <>
      <Row margin={<><b>1. Marca los límites</b><p>Haz clic en la gráfica en los dos límites de integración, sobre el eje X.</p></>}>
        <Graph
          curves={ar.curves.map((c) => ({ expr: c.expr, color: c.color }))}
          view={ar.view}
          vline={ar.vline}
          onPick={(x, y) => upd({ marks: [...a.marks, { x, y }] })}
          marks={a.marks}
          height={360}
        />
        <div className="row tight">
          <span className="muted">Marcas: {a.marks.length ? a.marks.map((m) => fmtNum(m.x, 2)).join(' · ') : 'ninguna'}</span>
          <button className="btn-tiny" onClick={() => upd({ marks: a.marks.slice(0, -1) })}>Deshacer</button>
          <button className="btn-tiny" onClick={() => upd({ marks: [] })}>Borrar todas</button>
        </div>
      </Row>
      <Row margin={<><b>2. Elemento de integración</b><p>¿Qué se forma al girar sobre el eje X?</p></>}>
        <div className="choices">
          {['Disco: $dV=\\pi R^{2}\\,dx$', 'Arandela: $dV=\\pi\\left(R^{2}-r^{2}\\right)dx$'].map((t, k) => (
            <label key={k} className={`choice ${a.top === k ? 'on' : ''}`}>
              <input type="radio" name="elem" checked={a.top === k} onChange={() => upd({ top: k })} />
              <Md>{t}</Md>
            </label>
          ))}
        </div>
      </Row>
      <Row margin={<><b>3. Volumen</b><p>Un número o una expresión.</p></>}>
        <MathField key={p.id} label="Volumen" variable={null} value={a.text} onChange={(text) => upd({ text })} />
      </Row>
    </>
  )
}
