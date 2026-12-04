import { useMemo, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useGraphAgent } from '../components/graph-agent'
import { Graph } from '../components/Graph'
import type { GraphHandle } from '../components/Graph'
import { ZoomCorner2D } from '../components/StageKit'
import { GraphInputs } from '../components/GraphInputs'
import type { InputRow } from '../components/GraphInputs'
import { Icon, IconButton } from '../components/Icon'
import type { IconName } from '../components/Icon'
import { ElementsSelector, ToolMenu, Tools, Workspace, WsSection } from '../components/Workspace'
import { Tex } from '../components/Tex'
import { paint } from '../components/paint'
import { fmtNum } from '../engine/util'
import { numberFrom } from '../graph/expressions'
import { areaBetween, intersections } from '../graph/numeric'
import { MODES as MODE_IDS, decodeShare, encodeShare, isMode, seed, snapshot, useField } from '../graph/persist'
import type { Mode } from '../graph/persist'
import { ParametricMode } from './GraficarParametric'
import { SolidMode } from './GraficarSolid'
import { SurfaceMode } from './GraficarSurface'
import { COLORS, DEFAULT_VIEW, autoView, compileRow, cutPairs, evaluator, limitFor, limitText, pointsOfInterest, riemannStrips, shown, stepped } from '../graph/plane'
import type { View } from '../graph/plane'

interface Entry {
  id: number
  latex: string
  color: string
  visible: boolean
}

const START: Entry[] = [
  { id: 1, latex: 'f(x)=x^{2}', color: COLORS[0], visible: true },
  { id: 2, latex: 'g(x)=\\sqrt{x}', color: COLORS[1], visible: true },
]

/** Nombres de las funciones del plano, en orden: cada fila nueva toma el siguiente libre. */
const NAMES = ['f', 'g', 'h', 'p', 'q', 'r', 's', 'k', 'm', 'n']
/** El nombre que ya trae una fila («g» en «g(x)=…»), o null. */
const nameOf = (latex: string) => latex.match(/^\s*([a-zA-Z])\s*(?:\\left)?\(/)?.[1] ?? null

const num = (v: number) => fmtNum(v, 4)
/** Las coordenadas de los puntos: 2 decimales bastan para ubicarlos y ocupan menos. */
const num2 = (v: number) => {
  const t = fmtNum(v, 2)
  // −0,001 redondea a «-0»: se escribe 0.
  return t === '-0' ? '0' : t
}

/** Cada modo: rótulo corto (siempre visible, bajo el icono) y nombre completo (el que se oye). */
const MODES: [Mode, string, string, IconName][] = [
  ['plano', 'Plano', 'Plano: funciones y área', 'graph'],
  ['solido', 'Sólido', 'Sólido de revolución', 'revolve'],
  ['superficie', 'Superficie', 'Superficie z = f(x, y)', 'surface'],
  ['parametricas', 'Paramétricas', 'Curvas y superficies paramétricas', 'route'],
]

const parseEntries = (raw: string): Entry[] => {
  try {
    const list = JSON.parse(raw)
    const ok = Array.isArray(list) && list.length > 0 && list.every((e) => e && typeof e.id === 'number' && typeof e.latex === 'string' && typeof e.color === 'string' && typeof e.visible === 'boolean')
    return ok ? (list as Entry[]) : START
  } catch {
    return START
  }
}

export function Graficar() {
  const [params] = useSearchParams()
  // Un enlace compartido trae el modo y lo escrito: se aplica una sola vez, antes de que los modos lean lo guardado.
  useState(() => {
    const wanted = params.get('modo')
    if (!isMode(wanted)) return null
    const shared = decodeShare(params.get('d'))
    if (shared) seed(wanted, shared)
    seed('graficar', { modo: wanted })
    return null
  })
  const [saved, setMode] = useField<string>('graficar', 'modo', 'plano')
  const mode: Mode = MODE_IDS.includes(saved as Mode) ? (saved as Mode) : 'plano'
  const [copied, setCopied] = useState(false)
  const share = async () => {
    const link = `${location.origin}${location.pathname}#/graficar?modo=${mode}&d=${encodeShare(snapshot(mode))}`
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch {
      window.prompt('Copia este enlace:', link)
    }
  }
  // Pestañas con el teclado: las flechas (e Inicio / Fin) mueven el foco y Enter o Espacio abren el modo, porque cambiar
  // de modo monta un dibujo entero.
  const tabKeys = (e: KeyboardEvent<HTMLDivElement>) => {
    const list = [...e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')]
    const at = list.indexOf(document.activeElement as HTMLButtonElement)
    if (at < 0) return
    const next = e.key === 'ArrowRight' ? (at + 1) % list.length : e.key === 'ArrowLeft' ? (at - 1 + list.length) % list.length : e.key === 'Home' ? 0 : e.key === 'End' ? list.length - 1 : -1
    if (next < 0) return
    e.preventDefault()
    list[next].focus()
  }
  return (
    <div className="page graficar">
      <div className="gh">
        <h1>Graficar</h1>
        <button type="button" className="btn btn-with-icon gh-share" aria-live="polite" onClick={() => void share()}>
          <Icon name={copied ? 'check' : 'share'} />
          <span>{copied ? 'Enlace copiado' : 'Compartir'}</span>
        </button>
        <div className="gtabs" role="tablist" aria-label="Qué quieres graficar" onKeyDown={tabKeys}>
          {MODES.map(([id, short, full, icon]) => (
            <button key={id} id={`gtab-${id}`} type="button" role="tab" aria-selected={mode === id} aria-controls="graficar-modo" aria-label={full} title={full} tabIndex={mode === id ? 0 : -1} className="gtab" onClick={() => setMode(id)}>
              <Icon name={icon} size={26} />
              <span>{short}</span>
            </button>
          ))}
        </div>
      </div>
      <div id="graficar-modo" role="tabpanel" aria-labelledby={`gtab-${mode}`}>
        {mode === 'plano' ? <PlaneMode /> : mode === 'solido' ? <SolidMode /> : mode === 'superficie' ? <SurfaceMode /> : <ParametricMode />}
      </div>
    </div>
  )
}

/** Qué se corta en un punto, en palabras (para el lector de pantalla y el globo) y en notación (lo que se ve). */
type Meet = { kind: string; of: string[]; onAxis?: boolean }
/** Un límite para mostrar: con 2 decimales si es un número simple; una expresión (pi/2) se deja tal cual. */
const shortLimit = (text: string) => {
  const t = text.trim().replace(/,/g, '.')
  return /^-?\d+(\.\d+)?$/.test(t) ? num2(Number(t)) : text
}

/** La letra de la curva k (1, 2…): la que trae su fila o la que le toca en orden. */
const letterOf = (latex: string | undefined, k: number) => nameOf(latex ?? '') ?? NAMES[k - 1] ?? `y_{${k}}`
const meet = (p: Meet) =>
  p.kind === 'corte' ? `Corte de ${p.of.join(' y ')}${p.onAxis ? ', también sobre un eje' : ''}` : p.kind === 'eje y' ? `Corte de ${p.of.join(' y ')} con ${p.onAxis ? 'los dos ejes' : 'el eje Y'}` : `Corte de ${p.of.join(' y ')} con el eje X`

function PlaneMode() {
  const gr = useRef<GraphHandle>(null)
  const [rawEntries, setRawEntries] = useField<string>('plano', 'entries', JSON.stringify(START))
  const entries = useMemo(() => parseEntries(rawEntries), [rawEntries])
  const setEntries = (update: Entry[] | ((list: Entry[]) => Entry[])) => setRawEntries(JSON.stringify(typeof update === 'function' ? update(entries) : update))
  const nextId = useState(() => ({ current: Math.max(2, ...entries.map((e) => e.id)) + 1 }))[0]
  const curves = useMemo(() => entries.map((e) => compileRow(e.id, e.latex, e.color, e.visible)), [entries])
  const [fitted, setFitted] = useState<View>(() => autoView(curves))
  // La ventana que se ve (con el arrastre y el zoom), para calcular los puntos solo de lo visible.
  const [seen, setSeen] = useState<View>(fitted)

  const plotted = useMemo(
    () =>
      curves
        .filter((c) => c.visible && c.result.ok)
        .map((c) => ({ expr: c.result.ok ? c.result.expr : '', color: c.color, label: `$${shown(c.latex, c.kind)}$`, inverse: c.kind === 'inv' })),
    [curves],
  )
  const points = useMemo(() => pointsOfInterest(curves, seen), [curves, seen])

  // Área entre dos curvas y = f(x), o entre una y el eje X.
  const funs = curves.map((c, i) => ({ c, n: i + 1 })).filter(({ c }) => c.kind === 'fun' && c.result.ok)
  const [top, setTop] = useField<number>('plano', 'top', 1)
  const [bottom, setBottom] = useField<number>('plano', 'bottom', 0) // 0 es el eje X
  const [from, setFrom] = useField<string>('plano', 'from', '0')
  const [to, setTo] = useField<string>('plano', 'to', '1')
  const [showArea, setShowArea] = useField<boolean>('plano', 'show', true)
  // Los rectángulos de la suma de Riemann bajo el área: cuántos y si se ven.
  const [n, setN] = useField<number>('plano', 'n', 8)
  const [showRects, setShowRects] = useField<boolean>('plano', 'rects', false)
  const fTop = funs.find((q) => q.n === top) ?? funs[0]
  const fBottom = bottom === 0 ? null : (funs.find((q) => q.n === bottom) ?? null)
  const a = numberFrom(from)
  const b = numberFrom(to)
  // Qué límite se está escribiendo: ese muestra su texto completo; el otro, 2 decimales.
  const [editing, setEditing] = useState<'a' | 'b' | null>(null)
  const areaProblem = !fTop ? 'Escribe al menos una función y = f(x).' : a === null || b === null ? 'Escribe los dos límites como números (por ejemplo 0, 2 o pi/2).' : !(b > a) ? 'El límite de arriba debe ser mayor que el de abajo.' : null
  const area = useMemo(() => {
    if (areaProblem || !fTop || a === null || b === null) return null
    const f = evaluator(fTop.c)!
    const g = fBottom ? evaluator(fBottom.c)! : () => 0
    const value = areaBetween(f, g, a, b)
    return Number.isFinite(value) ? value : null
  }, [areaProblem, fTop, fBottom, a, b])
  const region = useMemo(() => {
    if (!showArea || areaProblem || area === null || !fTop || !fTop.c.result.ok || a === null || b === null) return []
    return [{ a, b, top: fTop.c.result.expr, bottom: fBottom && fBottom.c.result.ok ? fBottom.c.result.expr : '0', color: '#f5b7b1', label: `A = ${num(area)}` }]
  }, [showArea, areaProblem, area, fTop, fBottom, a, b])

  // A lo sumo 80 rectángulos: se calcula en cada dibujo, sin memorizar.
  const riemann = region.length && area !== null && fTop && a !== null && b !== null ? riemannStrips(evaluator(fTop.c)!, fBottom ? evaluator(fBottom.c)! : () => 0, a, b, n) : null

  // Los cortes de las dos curvas del área en lo que se ve: el asa se pega a ellos y cada tramo se puede elegir.
  const cuts = useMemo(() => {
    if (!fTop) return []
    const g = fBottom ? evaluator(fBottom.c)! : () => 0
    return intersections(evaluator(fTop.c)!, g, seen[0], seen[1])
  }, [fTop, fBottom, seen])
  const pairs = cutPairs(cuts)
  const setLimits = (p: number, q: number) => {
    setFrom(limitText(Math.min(p, q)))
    setTo(limitText(Math.max(p, q)))
    setShowArea(true)
  }
  // Mover un límite con el asa, el toque o los botones: si pasa al otro, se intercambian (a queda siempre a la izquierda).
  const moveLimit = (which: 'a' | 'b', x: number) => {
    const other = which === 'a' ? b : a
    if (other === null) (which === 'a' ? setFrom : setTo)(limitText(x))
    else setLimits(x, other)
  }
  // El paso de − / +: la décima parte del ancho que se ve, redondeada (1, 2 o 5 por una potencia de 10).
  const step = useMemo(() => {
    const raw = (seen[1] - seen[0]) / 20
    const p = Math.pow(10, Math.floor(Math.log10(raw)))
    const m = raw / p
    return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p
  }, [seen])

  useGraphAgent({
    id: 'graficar-plano',
    title: 'Graficar: plano',
    statement: plotted.length ? plotted.map((c) => c.label.replace(/^\$|\$$/g, '')).join(',\\quad ') : 'y=f(x)',
    method: 'Gráfica de funciones en el plano',
    lines: [],
    extra: `LA PERSONA ESTÁ EN LA CALCULADORA «GRAFICAR», modo plano. ${points.length ? `Puntos visibles: ${points.slice(0, 8).map((p) => `(${num(p.x)}, ${num(p.y)})`).join('; ')}.` : 'No hay cortes visibles.'}${area !== null ? ` Área calculada: ${num(area)}.` : ''}`,
  })

  // Cada fila tiene su nombre: el que ya trae o el siguiente libre. La tecla ofrece «f(x)=» y «f(y)=» (x en función de y).
  const taken = new Set(entries.map((e) => nameOf(e.latex)))
  const free = NAMES.filter((n) => !taken.has(n))
  const rows: InputRow[] = entries.map((e, i) => {
    const c = curves[i]
    const name = nameOf(e.latex) ?? free.shift() ?? 'f'
    return {
      leads: [`${name}(x)=`, `${name}(y)=`],
      id: e.id,
      latex: e.latex,
      color: e.color,
      visible: e.visible,
      label: `Función ${i + 1}`,
      error: !e.latex.trim() || c.result.ok ? undefined : c.result.error,
      hint: c.kind === 'inv' && c.result.ok ? 'x en función de y: no cuenta para los cortes ni el área.' : undefined,
    }
  })
  const edit = (id: number, change: Partial<Entry>) => setEntries((list) => list.map((e) => (e.id === id ? { ...e, ...change } : e)))
  // La proporción real del dibujo: con ella, la vista inicial encuadra los cortes sin deformarse.
  const aspect = useRef<number | undefined>(undefined)
  const fit = () => {
    const v = autoView(curves, aspect.current)
    setFitted(v)
    setSeen(v)
  }
  const onAspect = (a: number) => {
    if (aspect.current && Math.abs(a - aspect.current) / aspect.current < 0.04) return
    aspect.current = a
    // Solo si la persona no ha movido ni acercado la vista.
    if (seen.join() === fitted.join()) fit()
  }

  const tools = (
    <Tools
      corner={<ZoomCorner2D graph={gr} onFit={fit} />}
      strip={
        riemann && area !== null ? (
          <ElementsSelector
            n={n}
            onN={(v) => {
              setN(v)
              setShowRects(true)
            }}
            shown={showRects}
            onShown={setShowRects}
            many={n === 1 ? 'rectángulo' : 'rectángulos'}
            icon="bars"
            sum={riemann.sum}
            exact={area}
            exactLabel="Área exacta"
            fmt={num}
          />
        ) : undefined
      }
      lead={
        <>
          <ToolMenu size="sm" icon="pin" label="Puntos de corte" badge={points.length || undefined} title="Puntos" >
            {points.length ? (
              <ol className="gp-points">
                {points.map((p, i) => (
                  <li key={i} data-tip={meet({ ...p, of: p.of.map((k) => letterOf(curves[k - 1]?.latex, k)) })}>
                    {/* La ficha: el punto con 2 decimales y las asas a y b. Qué se corta va en el globo y para el lector de pantalla. */}
                    <Tex>{`P_{${i + 1}}(${num2(p.x)},\ ${num2(p.y)})`}</Tex>
                    <span className="visually-hidden">{meet({ ...p, of: p.of.map((k) => letterOf(curves[k - 1]?.latex, k)) })}</span>
                    {fTop && (
                      <span className="gp-use">
                        {(['a', 'b'] as const).map((w) => (
                          <button key={w} type="button" className="gp-handle" aria-label={`Usar x = ${num2(p.x)} como ${w}`} data-tip={`Usar como ${w}`} onClick={() => moveLimit(w, p.x)}>
                            <i>{w}</i>
                          </button>
                        ))}
                      </span>
                    )}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="muted">No hay cortes dentro de la ventana. Acércate, aléjate o ajusta la vista.</p>
            )}
          </ToolMenu>
          <ToolMenu size="sm" icon="integral" label="Área entre curvas" pressed={region.length > 0} title="Área entre curvas" show={{ on: showArea, onChange: setShowArea, label: showArea ? 'Ocultar el área' : 'Mostrar el área' }}>
            {/* Fila 1: qué curva va arriba y cuál abajo, por su letra y su color (la fórmula ya está en la leyenda), y ⇅. */}
            <div className="gp-pick">
              <fieldset className="gp-curves" aria-label="Arriba">
                <span className="gp-dir" data-tip="Arriba">
                  <Icon name="up" size={18} />
                </span>
                {funs.map(({ n, c }) => (
                  <button key={n} type="button" className="gp-curve" aria-pressed={fTop?.n === n} aria-label={`Arriba: ${letterOf(c.latex, n)}`} data-tip={`Arriba: ${letterOf(c.latex, n)}`} onClick={() => setTop(n)}>
                    <i style={{ background: paint(c.color) }} aria-hidden="true" />
                    <Tex>{letterOf(c.latex, n)}</Tex>
                  </button>
                ))}
              </fieldset>
              <fieldset className="gp-curves" aria-label="Abajo">
                <span className="gp-dir" data-tip="Abajo">
                  <Icon name="down" size={18} />
                </span>
                <button type="button" className="gp-curve" aria-pressed={!fBottom} aria-label="Abajo: el eje X" data-tip="Abajo: el eje X" onClick={() => setBottom(0)}>
                  <i className="gp-axis" aria-hidden="true" />
                  <Tex>{'y=0'}</Tex>
                </button>
                {funs
                  .filter(({ n }) => n !== fTop?.n)
                  .map(({ n, c }) => (
                    <button key={n} type="button" className="gp-curve" aria-pressed={fBottom?.n === n} aria-label={`Abajo: ${letterOf(c.latex, n)}`} data-tip={`Abajo: ${letterOf(c.latex, n)}`} onClick={() => setBottom(n)}>
                      <i style={{ background: paint(c.color) }} aria-hidden="true" />
                      <Tex>{letterOf(c.latex, n)}</Tex>
                    </button>
                  ))}
              </fieldset>
              <button
                type="button"
                className="pop-icon"
                aria-label="Intercambiar arriba y abajo"
                data-tip="Intercambiar arriba y abajo"
                disabled={!fTop || !fBottom}
                onClick={() => {
                  if (!fTop || !fBottom) return
                  setTop(fBottom.n)
                  setBottom(fTop.n)
                }}
              >
                <Icon name="swap" size={22} />
              </button>
            </div>
            {/* Fila 2: los límites a y b y, al lado, los tramos entre cortes que los fijan de un toque. */}
            <div className="gp-range">
              {(['a', 'b'] as const).map((which) => {
                const value = which === 'a' ? a : b
                const text = which === 'a' ? from : to
                const set = which === 'a' ? setFrom : setTo
                return (
                  <div key={which} className="gp-limit">
                    <label htmlFor={`gp-${which}`} className="gp-handle" data-tip={which === 'a' ? 'Desde x =' : 'Hasta x ='}>
                      <i>{which}</i>
                      <span className="visually-hidden">{which === 'a' ? 'Desde' : 'Hasta'} x =</span>
                    </label>
                    <div className="gp-stepper">
                      <IconButton icon="minus" label={`Bajar ${which} en ${num(step)}`} onClick={() => value !== null && moveLimit(which, stepped(value, step, -1))} />
                      {/* Se muestra con 2 decimales; al editar, el valor completo (el guardado no se redondea). */}
                      <input
                        id={`gp-${which}`}
                        value={editing === which ? text : shortLimit(text)}
                        onFocus={() => setEditing(which)}
                        onBlur={() => setEditing(null)}
                        onChange={(e) => set(e.target.value)}
                        inputMode="decimal"
                      />
                      <IconButton icon="plus" label={`Subir ${which} en ${num(step)}`} onClick={() => value !== null && moveLimit(which, stepped(value, step, 1))} />
                    </div>
                  </div>
                )
              })}
              {pairs.length ? (
                <div className="gp-pairs" role="group" aria-label="Entre dos cortes">
                  <span className="gp-pairs-mark" data-tip="Entre dos cortes">
                    <Icon name="pin" size={18} />
                  </span>
                  {pairs.map(([p, q]) => (
                    <button key={`${p}-${q}`} type="button" className="btn btn-sm" aria-label={`De ${num2(p)} a ${num2(q)}`} aria-pressed={a !== null && b !== null && Math.abs(a - p) < 1e-6 && Math.abs(b - q) < 1e-6} onClick={() => setLimits(p, q)}>
                      [{num2(p)}, {num2(q)}]
                    </button>
                  ))}
                </div>
              ) : (
                <p className="muted gp-note">No se cortan dos veces aquí: aleja la vista.</p>
              )}
            </div>
            {/* El área ya se lee en el dibujo y en la leyenda: aquí solo un problema, si lo hay, y el anuncio para el lector de pantalla. */}
            {areaProblem || area === null ? (
              <p className="muted gp-note" role="status">
                {areaProblem ?? 'Con estas funciones no se pudo calcular el área en ese intervalo.'}
              </p>
            ) : (
              <p className="visually-hidden" role="status">
                Área: {num(area)}
              </p>
            )}
          </ToolMenu>
        </>
      }
    />
  )

  return (
    <Workspace
      match
      tools={tools}
      stage={
        <Graph
          fill
          bare
          handle={gr}
          curves={plotted}
          view={fitted ?? DEFAULT_VIEW}
          regions={region}
          rects={showRects && riemann ? riemann.strips : undefined}
          marks={points.map((p) => ({ x: p.x, y: p.y }))}
          onMark={fTop ? (i) => moveLimit(limitFor(points[i].x, a, b), points[i].x) : undefined}
          limits={region.length && a !== null && b !== null ? { a, b, snap: [...cuts, ...points.map((p) => p.x), 0], onMove: moveLimit } : undefined}
          onView={setSeen}
          onAspect={onAspect}
        />
      }
    >
      <WsSection
        title="Funciones"
        hint="Toca una fila para escribir en ella; el teclado es de todas."
        action={
          <IconButton
            icon="fnAdd"
            className="btn ws-add"
            label="Añadir otra función"
            onClick={() => {
              const id = nextId.current++
              setEntries((list) => [...list, { id, latex: '', color: COLORS[(id - 1) % COLORS.length], visible: true }])
            }}
          />
        }
      >
        <GraphInputs
          rows={rows}
          vars={['x', 'y']}
          onLatex={(id, latex) => edit(id, { latex })}
          onToggle={(id) => edit(id, { visible: !entries.find((e) => e.id === id)!.visible })}
          onRemove={(id) => setEntries((list) => list.filter((e) => e.id !== id))}
        />
      </WsSection>
    </Workspace>
  )
}
