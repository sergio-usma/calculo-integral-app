import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Step } from '../engine/types'
import { Inline, Md, Tex } from './Tex'

interface Flat {
  n: number
  step: number
  tex: string
  first: boolean
  note?: string
}

export function StepDebugger({ steps, onSelectLine, onAsk, onProgress, startAt = 0 }: { steps: Step[]; onSelectLine?: (n: number, flat: Flat[]) => void; onAsk?: (n: number) => void; onProgress?: (line: number) => void; startAt?: number }) {
  const flat = useMemo<Flat[]>(() => {
    const out: Flat[] = []
    steps.forEach((s, si) => s.lines.forEach((tex, li) => out.push({ n: out.length + 1, step: si, tex, first: li === 0, note: s.notes?.[li] })))
    return out
  }, [steps])
  const [cur, setCur] = useState(() => Math.max(0, Math.min(startAt, steps.reduce((n, st) => n + st.lines.length, 0)))) // 0 = no ejecutado; k = líneas 1..k visibles
  const [bps, setBps] = useState<Set<number>>(new Set())
  const [sel, setSel] = useState<number | null>(null)
  const [focus, setFocus] = useState(false)
  const [inline, setInline] = useState(false)
  const codeRef = useRef<HTMLDivElement>(null)
  const total = flat.length

  useEffect(() => {
    setCur(Math.max(0, Math.min(startAt, total)))
    setBps(new Set())
    setSel(null)
  }, [steps]) // eslint-disable-line react-hooks/exhaustive-deps

  const next = useCallback(() => setCur((c) => Math.min(total, c + 1)), [total])
  const prev = useCallback(() => setCur((c) => Math.max(0, c - 1)), [])
  const nextStep = useCallback(() => {
    setCur((c) => {
      const s = c === 0 ? -1 : flat[c - 1].step
      const target = flat.filter((l) => l.step === s + 1).pop()
      return target ? target.n : total
    })
  }, [flat, total])
  const run = useCallback(() => {
    setCur((c) => {
      for (let k = c + 1; k <= total; k++) if (bps.has(k)) return k
      return total
    })
  }, [bps, total])

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT' || (e.target as HTMLElement)?.tagName === 'TEXTAREA') return
      if (e.key === 'F10' || e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault()
        next()
      } else if (e.key === 'F11' || e.key === 'ArrowDown') {
        e.preventDefault()
        nextStep()
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        prev()
      } else if (e.key === 'F5') {
        e.preventDefault()
        run()
      }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [next, prev, nextStep, run])

  // Al avanzar, la explicación vuelve a la línea actual y esa línea se mantiene a la vista.
  useEffect(() => {
    setSel(null)
    onProgress?.(cur)
    if (cur > 0) codeRef.current?.querySelector('.dbg-line.current')?.scrollIntoView({ block: 'nearest' })
  }, [cur])

  // Línea que se explica: la que se pulsó (si ya está visible) o la actual.
  const shownLine = sel !== null && sel <= cur ? sel : cur
  const line = shownLine > 0 ? flat[shownLine - 1] : undefined
  const curStepIdx = line?.step ?? 0
  const step = steps[curStepIdx]
  const vars = useMemo(() => {
    const acc: Record<string, string> = {}
    if (cur === 0) return acc
    for (let i = 0; i <= curStepIdx; i++) Object.assign(acc, steps[i].vars ?? {})
    return acc
  }, [cur, curStepIdx, steps])

  const toggleBp = (n: number) =>
    setBps((s) => {
      const t = new Set(s)
      if (t.has(n)) t.delete(n)
      else t.add(n)
      return t
    })

  return (
    <div className="debugger">
      <div className="dbg-bar">
        <button className="btn" onClick={() => setCur(0)} title="Reiniciar">⏮ Reiniciar</button>
        <button className="btn" onClick={prev} disabled={cur === 0} title="← Atrás">◀ Atrás</button>
        <button className="btn btn-primary" onClick={next} disabled={cur === total} title="→ / F10 / Espacio">▶ Siguiente línea</button>
        <button className="btn" onClick={nextStep} disabled={cur === total} title="↓ / F11">⤓ Siguiente paso</button>
        <button className="btn" onClick={run} disabled={cur === total} title="F5">⏩ Continuar</button>
        <label className="check">
          <input type="checkbox" checked={focus} onChange={(e) => setFocus(e.target.checked)} /> Modo foco (solo el paso actual)
        </label>
        <label className="check">
          <input type="checkbox" checked={inline} onChange={(e) => setInline(e.target.checked)} /> Explicación debajo de cada línea
        </label>
        <span className="muted">
          Línea {cur}/{total} · atajos: → ← ↓ F5
        </span>
      </div>
      <div className="dbg-body">
        <div className="dbg-code" role="list" ref={codeRef}>
          {steps.map((s, si) => {
            const lines = flat.filter((l) => l.step === si)
            const started = cur >= lines[0].n
            if (focus && si !== curStepIdx) return null
            return (
              <div key={si} className={`dbg-step ${si === curStepIdx && cur > 0 ? 'active' : ''} ${!started ? 'future' : ''}`}>
                <div className="dbg-step-title">
                  <span className="badge">Paso {si + 1}</span> <Inline>{s.title}</Inline>
                </div>
                {lines.map((l) => {
                  const shown = cur >= l.n
                  return (
                    <Fragment key={l.n}>
                    <div
                      role="listitem"
                      className={`dbg-line ${cur === l.n ? 'current' : ''} ${sel === l.n ? 'selected' : ''} ${shown ? '' : 'hidden'}`}
                      onClick={() => {
                        setSel(l.n)
                        onSelectLine?.(l.n, flat)
                      }}
                    >
                      <button className={`bp ${bps.has(l.n) ? 'on' : ''}`} onClick={(e) => { e.stopPropagation(); toggleBp(l.n) }} title="Punto de parada (breakpoint)" aria-label={`Punto de parada en la línea ${l.n}`} />
                      <span className="ln">L{l.n}</span>
                      <span className="arrow">{cur === l.n ? '▶' : ''}</span>
                      <span className="code">{shown ? <Tex>{l.tex}</Tex> : <span className="placeholder">· · ·</span>}</span>
                    </div>
                    {inline && shown && l.note && <div className="dbg-note"><Md>{l.note}</Md></div>}
                    </Fragment>
                  )
                })}
              </div>
            )
          })}
        </div>
        <aside className="dbg-side">
          <div className="panel dbg-explain" aria-live="polite">
            <h4>¿Qué pasa en esta línea?</h4>
            {!line ? <p className="muted">Pulsa <b>▶ Siguiente línea</b> para empezar. Cada línea tiene su propia explicación.</p> : (
              <>
                <p className="step-name"><span className="badge">L{line.n}</span> <span className="badge badge-alt">Paso {curStepIdx + 1}</span> <Inline>{step.title}</Inline></p>
                <div className="dbg-focus"><Tex block>{line.tex}</Tex></div>
                {line.note && <Md>{line.note}</Md>}
                <details key={curStepIdx} open={line.first}>
                  <summary>Idea general del paso {curStepIdx + 1}</summary>
                  <Md>{step.why}</Md>
                </details>
                {step.tip && <div className="note tip"><b>💡 Truco:</b> <Md>{step.tip}</Md></div>}
                {step.warn && <div className="note warn"><b>⚠ Cuidado:</b> <Md>{step.warn}</Md></div>}
                {onAsk && <button className="btn" onClick={() => onAsk(line.n)}>🤖 Pregúntale al agente sobre L{line.n}</button>}
                <p className="muted">Pulsa cualquier línea visible para ver su explicación. En el chat puedes citarla como @L{line.n}.</p>
              </>
            )}
          </div>
          <div className="panel">
            <h4>Variables</h4>
            {Object.keys(vars).length === 0 ? <p className="muted">Aún no hay variables definidas.</p> : (
              <table className="vars">
                <tbody>
                  {Object.entries(vars).map(([k, v]) => (
                    <tr key={k}>
                      <td><Tex>{k.replace(/_/g, '\\_')}</Tex></td>
                      <td>=</td>
                      <td><Tex>{v}</Tex></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}
