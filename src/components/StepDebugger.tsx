import type { ReactNode } from 'react'
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { CasioKeys, Step } from '../engine/types'
import { CasioNotes } from './CasioNote'
import { Icon, Lbl } from './Icon'
import { Inline, Md, Tex } from './Tex'
import { speak } from '../speak'

interface Flat {
  n: number
  step: number
  tex: string
  first: boolean
  note?: string
}

// Pantalla angosta (celular, tableta vertical) o baja (celular horizontal): no cabe un panel aparte.
const COMPACT = '(max-width: 900px), (max-height: 500px)'

function useCompact() {
  return useSyncExternalStore(
    (change) => {
      const m = window.matchMedia(COMPACT)
      m.addEventListener('change', change)
      return () => m.removeEventListener('change', change)
    },
    () => window.matchMedia(COMPACT).matches,
    () => false,
  )
}

/** Reduce una fórmula que no cabe en su línea (hasta cierto punto; más allá se desliza). */
function fitLines(root: HTMLElement) {
  const codes = [...root.querySelectorAll<HTMLElement>('.dbg-line .code')]
  for (const c of codes) c.style.fontSize = ''
  const ratios = codes.map((c) => (c.scrollWidth > c.clientWidth + 1 ? c.clientWidth / c.scrollWidth : 1))
  codes.forEach((c, i) => {
    if (ratios[i] < 1) c.style.fontSize = `${Math.max(0.72, ratios[i] - 0.01)}em`
  })
}

/** Desde este ancho, un visor de una columna saca la explicación a un panel a su izquierda. */
const FLOAT_FROM = 780

/** `stacked` usa siempre una columna: cuando comparte la pantalla con otra cosa (el 3D). */
export function StepDebugger({ steps, onSelectLine, onAsk, onProgress, startAt = 0, stacked = false, casio, trail }: { steps: Step[]; onSelectLine?: (n: number, flat: Flat[]) => void; onAsk?: (n: number) => void; onProgress?: (line: number) => void; startAt?: number; stacked?: boolean; /** Ideas para la calculadora, por paso. */ casio?: Record<number, CasioKeys[]>; /** La ruta (ejercicio anterior, variantes, siguiente), en la misma barra; `compact` para la versión angosta. */ trail?: (compact: boolean) => ReactNode }) {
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
  const narrow = useCompact()
  const compact = narrow || stacked
  // Se mide el visor: con el agente abierto o en pantallas normales no hay sitio para el panel.
  const rootRef = useRef<HTMLDivElement>(null)
  const [roomy, setRoomy] = useState(false)
  useLayoutEffect(() => {
    if (!stacked) return
    const watch = new ResizeObserver(([entry]) => setRoomy(entry.contentRect.width >= FLOAT_FROM))
    watch.observe(rootRef.current!)
    return () => watch.disconnect()
  }, [stacked])
  const floating = stacked && roomy && !narrow
  const codeRef = useRef<HTMLDivElement>(null)
  const barRef = useRef<HTMLDivElement>(null)
  const total = flat.length

  useEffect(() => {
    setCur(Math.max(0, Math.min(Number(startAt) || 0, total)))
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
      if (e.ctrlKey || e.altKey || e.metaKey) return // atajos del navegador
      const t = e.target as HTMLElement | null
      if (t?.closest?.('input, textarea, select, math-field, [contenteditable="true"]')) return
      if (e.key === ' ' && t?.closest?.('button, summary, a')) return // la barra espaciadora activa ese control
      if (e.key === 'F10' || e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault()
        next()
      } else if (e.key === 'F11' || e.key === 'ArrowDown') {
        e.preventDefault()
        nextStep()
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        prev()
      } else if (e.key === 'F5' && bps.size > 0) {
        e.preventDefault()
        run()
      }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [next, prev, nextStep, run, bps])

  // Al avanzar, la explicación vuelve a la línea actual.
  useEffect(() => {
    setSel(null)
    onProgress?.(cur)
  }, [cur])

  // La línea actual (y, en pantalla angosta, su explicación) queda a la vista entre las barras.
  useEffect(() => {
    const reveal = () => {
      const line = codeRef.current?.querySelector<HTMLElement>('.dbg-line.current')
      if (!line) return
      const from = line.getBoundingClientRect()
      let top = (document.querySelector('.topbar')?.getBoundingClientRect().bottom ?? 0) + 8
      // Un dibujo fijo encima de las líneas (no al lado) también les quita sitio.
      const stuck = document.querySelector<HTMLElement>('[data-sticky-top]')
      if (stuck && getComputedStyle(stuck).position === 'sticky') {
        const box = stuck.getBoundingClientRect()
        if (box.left < from.right && box.right > from.left) top += box.height
      }
      const bottom = window.innerHeight - (barRef.current?.offsetHeight ?? 0) - 8
      const below = line.nextElementSibling?.classList.contains('dbg-here') ? line.nextElementSibling.getBoundingClientRect().bottom : from.bottom
      if (from.top >= top && below <= bottom) return
      // Si el conjunto no cabe, manda la línea: arriba, con su explicación debajo.
      const delta = from.top < top || below - from.top > bottom - top ? from.top - top : below - bottom
      window.scrollBy(0, delta)
    }
    // Un fotograma después: al abrir en una línea guardada, la app primero sube la página al inicio.
    const frame = requestAnimationFrame(reveal)
    return () => cancelAnimationFrame(frame)
  }, [cur, compact, focus, floating])

  useLayoutEffect(() => {
    const root = codeRef.current
    if (!root) return
    let width = 0
    const observer = new ResizeObserver(() => {
      if (root.clientWidth === width) return
      width = root.clientWidth
      fitLines(root)
    })
    observer.observe(root)
    return () => observer.disconnect()
  }, [])
  useLayoutEffect(() => {
    const root = codeRef.current
    if (!root) return
    fitLines(root)
    void document.fonts?.ready.then(() => fitLines(root))
  }, [cur, focus, steps, compact, floating])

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
  const hasVars = Object.keys(vars).length > 0

  const toggleBp = (n: number) =>
    setBps((s) => {
      const t = new Set(s)
      if (t.has(n)) t.delete(n)
      else t.add(n)
      return t
    })

  const explanation = line && (
    <>
      {line.note && <Md steps>{line.note}</Md>}
      <details key={curStepIdx} open={line.first}>
        <summary>Idea general del paso {curStepIdx + 1}</summary>
        <Md steps>{step.why}</Md>
      </details>
      {step.tip && <div className="note tip"><b>Truco:</b> <Md steps>{step.tip}</Md></div>}
      {step.warn && <div className="note warn"><b>Cuidado:</b> <Md steps>{step.warn}</Md></div>}
      <CasioNotes items={casio?.[curStepIdx]} />
      {onAsk && <button className="btn btn-with-icon" onClick={() => onAsk(line.n)}><Lbl icon="agent">Pregúntale al agente sobre L{line.n}</Lbl></button>}
    </>
  )

  const variables = hasVars && (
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
  )

  const restart = <button className="btn btn-with-icon" onClick={() => setCur(0)} disabled={cur === 0}><Lbl icon="restart">Reiniciar</Lbl></button>
  const jumpStep = <button className="btn btn-with-icon" onClick={nextStep} disabled={cur === total} title="↓ / F11"><Lbl icon="skip">Siguiente paso</Lbl></button>
  const resume = <button className="btn btn-with-icon" onClick={run} disabled={cur === total} title="F5"><Lbl icon="play">Continuar</Lbl></button>
  // En la barra, las acciones secundarias van solo con icono (nombre accesible y tooltip): así cabe la ruta en la misma línea.
  const iconButton = (icon: 'restart' | 'skip' | 'play', label: string, onClick: () => void, disabled: boolean, keys: string) => (
    <button className="btn btn-icon" onClick={onClick} disabled={disabled} aria-label={label} title={`${label} (${keys})`}><Icon name={icon} /></button>
  )
  const options = (
    <>
      <label className="check">
        <input type="checkbox" checked={focus} onChange={(e) => setFocus(e.target.checked)} /> Modo foco (solo el paso actual)
      </label>
      <label className="check">
        <input type="checkbox" checked={inline} onChange={(e) => setInline(e.target.checked)} /> Explicación debajo de cada línea
      </label>
    </>
  )

  return (
    <div ref={rootRef} className={`debugger${compact ? ' compact' : ''}${floating ? ' floating' : ''}`}>
      {floating && (
        <aside className="dbg-float" aria-live="polite" aria-label="Explicación de la línea">
          {line ? (
            <>
              <p className="step-name"><span className="badge">L{line.n}</span> <Inline>{step.title}</Inline></p>
              {explanation}
            </>
          ) : (
            <p className="muted">Pulsa <b>Siguiente línea</b> para empezar. Aquí verás la explicación de cada una.</p>
          )}
        </aside>
      )}
      {compact ? (
        <details className="dbg-more">
          <summary>Más controles</summary>
          <div className="dbg-more-body">
            <div className="dbg-more-buttons">{restart}{jumpStep}{resume}</div>
            {options}
            <p className="muted">Toca el círculo de una línea para que «Continuar» se detenga ahí.</p>
          </div>
        </details>
      ) : (
        <div className="dbg-options">
          {options}
          <span className="muted dbg-keys">Teclado: → ← ↓ (F5 continúa hasta un punto de parada)</span>
        </div>
      )}
      {compact && !floating && cur === 0 && <p className="muted">Pulsa <b>Siguiente línea</b> para empezar. La explicación aparece debajo de cada línea.</p>}
      <div className="dbg-body">
        <div className="dbg-code" ref={codeRef}>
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
                  const here = compact && !floating && shownLine === l.n
                  return (
                    <Fragment key={l.n}>
                      <div
                        className={`dbg-line ${cur === l.n ? 'current' : ''} ${sel === l.n ? 'selected' : ''} ${shown ? '' : 'hidden'}`}
                        onClick={() => {
                          setSel(l.n)
                          onSelectLine?.(l.n, flat)
                        }}
                      >
                        <button className={`bp ${bps.has(l.n) ? 'on' : ''}`} onClick={(e) => { e.stopPropagation(); toggleBp(l.n) }} aria-pressed={bps.has(l.n)} title="Punto de parada: «Continuar» se detiene aquí" aria-label={`Punto de parada en la línea ${l.n}`} />
                        <button type="button" className="dbg-pick" aria-current={cur === l.n ? 'step' : undefined} aria-label={shown ? `Línea ${l.n}: ${speak(l.tex)}` : `Línea ${l.n}, todavía oculta`}>
                          <span className="ln">L{l.n}</span>
                          <span className="arrow" aria-hidden="true" />
                          <span className="code">{shown ? <Tex>{l.tex}</Tex> : <span className="placeholder">· · ·</span>}</span>
                        </button>
                      </div>
                      {here && <div className="dbg-here" aria-live="polite">{explanation}</div>}
                      {inline && !here && shown && l.note && <div className="dbg-note"><Md>{l.note}</Md></div>}
                    </Fragment>
                  )
                })}
              </div>
            )
          })}
        </div>
        {!compact && (
          <div className="dbg-side">
            <div className="panel dbg-explain" aria-live="polite">
              <h2>¿Qué pasa en esta línea?</h2>
              {!line ? <p className="muted">Pulsa <b>Siguiente línea</b> para empezar. Cada línea tiene su propia explicación.</p> : (
                <>
                  <p className="step-name"><span className="badge">L{line.n}</span> <span className="badge badge-alt">Paso {curStepIdx + 1}</span> <Inline>{step.title}</Inline></p>
                  <div className="dbg-focus"><Tex block>{line.tex}</Tex></div>
                  {explanation}
                  <p className="muted">Pulsa cualquier línea visible para ver su explicación. En el chat puedes citarla como @L{line.n}.</p>
                </>
              )}
            </div>
            <div className="panel">
              <h2>Variables</h2>
              {variables || <p className="muted">Aún no hay variables definidas.</p>}
            </div>
          </div>
        )}
      </div>
      {compact && hasVars && (
        <details className="dbg-more">
          <summary>Variables definidas ({Object.keys(vars).length})</summary>
          <div className="dbg-more-body">{variables}</div>
        </details>
      )}
      <div className={`dbg-actions${trail ? ' has-trail' : ''}`} ref={barRef}>
        <div className="dbg-run" role="group" aria-label="Avance del procedimiento">
          {!compact && iconButton('restart', 'Reiniciar', () => setCur(0), cur === 0, 'desde la línea 0')}
          <button className={`btn dbg-prev ${(compact && trail) || narrow ? 'btn-icon' : 'btn-with-icon'}`} onClick={prev} disabled={cur === 0} title="Atrás (←)" aria-label="Atrás">{(compact && trail) || narrow ? <Icon name="prev" /> : <Lbl icon="prev">Atrás</Lbl>}</button>
          <button className="btn btn-primary btn-with-icon dbg-next" onClick={next} disabled={cur === total} title="→ / F10 / Espacio"><span>Siguiente línea</span><Icon name="next" /></button>
          {!compact && iconButton('skip', 'Siguiente paso', nextStep, cur === total, '↓ / F11')}
          {!compact && iconButton('play', 'Continuar hasta un punto de parada', run, cur === total, 'F5')}
          <span className="muted dbg-count" aria-label={`Línea ${cur} de ${total}`}>{compact ? '' : 'Línea '}{cur}/{total}</span>
        </div>
        {trail?.(compact)}
      </div>
    </div>
  )
}
