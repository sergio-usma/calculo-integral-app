import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { LATEX_HINT, useAgent } from '../agent/AgentContext'
import { pythonFor } from '../engine/python'
import { exerciseCode, markMastery, markSeen, saveLast } from '../progress'
import { Solve } from './Solve'
import { levelLabel } from '../engine/types'
import type { Problem } from '../engine/types'
import { CompanionToggle } from './CasioNote'
import { Icon, Lbl } from './Icon'
import type { IconName } from './Icon'
import { casioByStep } from '../engine/casioPlacement'
import { PathTrail } from './PathTrail'
import type { Trail } from './PathTrail'
import { PythonView } from './PythonView'
import { Row } from './Sheet'
import { parseLine } from '../params'
import { StepDebugger } from './StepDebugger'
import { Inline, Md, Tex } from './Tex'
import { DiffViz } from './DiffViz'
import { AreaViz, IntegralViz, VolumeViz } from './Viz'

const TABS = ['steps', 'graph', 'py', 'result'] as const
type Tab = (typeof TABS)[number]

export function ProblemView({ p, label, trail }: { p: Problem; label?: string; /** La ruta del ejercicio: va en la barra del visor. */ trail?: Trail }) {
  const [sp, setSp] = useSearchParams()
  const attempting = sp.get('intento') === '1'
  const [tab, setTab] = useState<Tab>(() => TABS.find((t) => t === sp.get('tab')) ?? 'steps')
  const [hint, setHint] = useState(0)
  const [showAns, setShowAns] = useState(false)
  const agent = useAgent()
  const mathLines = useMemo(() => p.steps.flatMap((s) => s.lines), [p])
  const { setProblem, selectRef } = agent
  useEffect(() => {
    if (attempting) return // en modo intento el contexto del agente lo pone Solve
    setProblem({ id: p.id, title: p.title, statement: p.statement, method: p.method, mathLines, pyLines: pythonFor(p).full.split('\n') })
    selectRef(null)
    return () => setProblem(null)
  }, [p, mathLines, setProblem, selectRef, attempting])
  const record = (line: number) => {
    if (line === 0) return
    const [, , seed] = p.id.split('-')
    saveLast({ kind: 'problem', family: p.family, level: p.level, seed: Number(seed), line, total: mathLines.length })
    markMastery(exerciseCode(p.family, p.level), 'visto')
    markSeen(p.id)
  }
  const setAttempt = (on: boolean) =>
    setSp((q) => {
      if (on) q.set('intento', '1')
      else q.delete('intento')
      return q
    }, { replace: true })
  const graphable = !p.diff || !!p.plot
  const casioAt = useMemo(() => casioByStep(p.casio), [p])
  const ICONS: Record<Tab, IconName> = { steps: 'steps', graph: 'graph', py: 'code', result: 'result' }
  const tabs: [Tab, string][] = [
    ['steps', 'Paso a paso'],
    ...(graphable ? ([['graph', 'Gráfica']] as [Tab, string][]) : []),
    ['py', 'Python'],
    ['result', 'Resultado y pistas'],
  ]
  return (
    <section className="notebook">
      <Row
        rule
        margin={
          <>
            <b>{label ? exerciseCode(p.family, p.level) : p.id}</b>
            <p>{levelLabel(p.family, p.level)}</p>
          </>
        }
      >
          <Tex block>{p.kind === 'integral' ? p.statement + '\\,' : p.statement}</Tex>
          {p.kind === 'area' && <p className="muted">Encuentra el área de la región comprendida entre las gráficas de las funciones dadas.</p>}
          {p.kind === 'volume' && <Md>{p.task ?? 'Halla el volumen del sólido que se forma al hacer girar sobre el eje X la región plana limitada por las gráficas dadas.'}</Md>}
          {p.kind === 'diff' && <Md>{p.task!}</Md>}
      </Row>
      {attempting ? (
        <>
          <Solve p={p} onSolution={() => setAttempt(false)} />
          {/* Mientras se intenta, la barra de abajo es la de «Comprobar»: la ruta va al final, sin fijarse. */}
          {trail && <div className="path-nav"><PathTrail {...trail} compact={false} /></div>}
        </>
      ) : (
        <>
      <Row>
        <button className="btn btn-big btn-with-icon" onClick={() => setAttempt(true)}>
          <Lbl icon="pencil">Lo intento en papel</Lbl>
        </button>
      </Row>
      <Row margin={<><b>Método</b><p>{p.method}</p></>}>
        <Md>{p.methodWhy}</Md>
      </Row>
      {p.review && (
        <Row margin={<b>Antes de entregar</b>}>
          <details className="nb-details">
            <summary>Lista de verificación y errores frecuentes</summary>
            <h3>Comprueba que</h3>
            <ul>
              {p.review.steps.map((t) => (
                <li key={t}><Inline>{t}</Inline></li>
              ))}
            </ul>
            <h3>Dónde se falla</h3>
            <ul>
              {p.review.risks.map((t) => (
                <li key={t}><Inline>{t}</Inline></li>
              ))}
            </ul>
          </details>
        </Row>
      )}
      <nav className="tabs" aria-label="Vista del ejercicio">
        {tabs.map(([k, t]) => (
          <button key={k} aria-pressed={tab === k} className={tab === k ? 'tab on' : 'tab'} onClick={() => setTab(k)}>
            <Icon name={ICONS[k]} size={18} />
            <span>{t}</span>
          </button>
        ))}
        <CompanionToggle />
      </nav>
      {tab === 'steps' && <StepDebugger trail={trail && ((compact) => <PathTrail {...trail} compact={compact} />)} casio={casioAt} onProgress={record} steps={p.steps} startAt={parseLine(sp.get('line'))} onSelectLine={(n, flat) => agent.selectRef({ kind: 'L', n, text: flat[n - 1].tex })} onAsk={(n) => void agent.send(`Explícame con detalle la línea @L${n}: qué hace, por qué es válida y qué álgebra hay escondida.` + LATEX_HINT, undefined, { action: 'Explica esta línea' })} />}
      {tab === 'graph' && graphable && (p.plot ? <DiffViz key={p.id} plot={p.plot} /> : p.kind === 'volume' ? <VolumeViz key={p.id} p={p} /> : p.kind === 'area' ? <AreaViz key={p.id} p={p} /> : <IntegralViz key={p.id} p={p} />)}
      {tab === 'py' && <PythonView p={p} />}
      {tab === 'result' && (
        <div>
          <div className="panel">
            <h3>¿Atascado? Pide una pista sin ver la solución</h3>
            {p.hints.slice(0, hint).map((h, i) => (
              <div key={i} className="note tip">
                <b>Pista {i + 1}:</b> <Md>{h}</Md>
              </div>
            ))}
            {hint < p.hints.length ? (
              <button className="btn btn-with-icon" onClick={() => { markSeen(p.id); setHint(hint + 1) }}>
                <Lbl icon="hint">Pista {hint + 1} de {p.hints.length}</Lbl>
              </button>
            ) : (
              <p className="muted">Ya no hay más pistas: ¡revisa el paso a paso!</p>
            )}
          </div>
          <div className="panel">
            <h3>Respuesta</h3>
              {showAns ? (
                <Tex block>{p.answer}</Tex>
              ) : (
                <button className="btn btn-primary btn-with-icon" onClick={() => { markSeen(p.id); setShowAns(true) }}>
                  <Lbl icon="solution">Mostrar la respuesta final</Lbl>
                </button>
              )}
          </div>
          {showAns && (
            <div className="panel ok">
              <h3>{p.diff ? 'Comprobación' : 'Verificación (derivar la respuesta y comprobar)'}</h3>
              {p.verification.map((v, i) => (
                <Tex key={i} block>
                  {v}
                </Tex>
              ))}
            </div>
          )}
        </div>
      )}
      {/* En las otras pestañas, la misma barra fija, solo con la ruta. */}
      {tab !== 'steps' && trail && <div className="dbg-actions has-trail trail-only"><PathTrail {...trail} compact={false} /></div>}
        </>
      )}
    </section>
  )
}
