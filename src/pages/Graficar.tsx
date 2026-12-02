import { useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useGraphAgent } from '../components/graph-agent'
import { Graph } from '../components/Graph'
import type { GraphHandle } from '../components/Graph'
import { ZoomCorner2D } from '../components/StageKit'
import { GraphInputs } from '../components/GraphInputs'
import type { InputRow } from '../components/GraphInputs'
import { Icon, IconButton } from '../components/Icon'
import type { IconName } from '../components/Icon'
import { ToolMenu, Tools, Workspace, WsSection } from '../components/Workspace'
import { Tex } from '../components/Tex'
import { fmtNum } from '../engine/util'
import { numberFrom } from '../graph/expressions'
import { areaBetween, intersections } from '../graph/numeric'
import { MODES as MODE_IDS, decodeShare, encodeShare, isMode, seed, snapshot, useField } from '../graph/persist'
import type { Mode } from '../graph/persist'
import { ParametricMode } from './GraficarParametric'
import { SolidMode } from './GraficarSolid'
import { SurfaceMode } from './GraficarSurface'
import { COLORS, DEFAULT_VIEW, autoView, compileRow, evaluator, pointsOfInterest, shown } from '../graph/plane'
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

const MODES: [Mode, string, IconName][] = [
  ['plano', 'Plano', 'graph'],
  ['solido', 'Sólido de revolución', 'cube'],
  ['superficie', 'Superficie', 'layers'],
  ['parametricas', 'Paramétricas', 'route'],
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
  return (
    <div className="page graficar">
      <div className="gh">
        <h1>Graficar</h1>
        <div className="gtabs" role="tablist" aria-label="Qué quieres graficar">
          {MODES.map(([id, text, icon]) => (
            <button key={id} type="button" role="tab" aria-selected={mode === id} className="gtab" onClick={() => setMode(id)}>
              <Icon name={icon} size={18} />
              <span>{text}</span>
            </button>
          ))}
        </div>
        <IconButton icon="copy" label={copied ? 'Enlace copiado' : 'Copiar un enlace a esta gráfica'} onClick={() => void share()} />
      </div>
      {mode === 'plano' ? <PlaneMode /> : mode === 'solido' ? <SolidMode /> : mode === 'superficie' ? <SurfaceMode /> : <ParametricMode />}
    </div>
  )
}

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
  const fTop = funs.find((q) => q.n === top) ?? funs[0]
  const fBottom = bottom === 0 ? null : (funs.find((q) => q.n === bottom) ?? null)
  const a = numberFrom(from)
  const b = numberFrom(to)
  const areaProblem = !fTop ? 'Escribe al menos una función y = f(x).' : a === null || b === null ? 'Escribe los dos límites como números (por ejemplo 0, 2 o pi/2).' : !(b > a) ? 'El límite de arriba debe ser mayor que el de abajo.' : null
  const area = useMemo(() => {
    if (areaProblem || !fTop || a === null || b === null) return null
    const f = evaluator(fTop.c)!
    const g = fBottom ? evaluator(fBottom.c)! : () => 0
    const value = areaBetween(f, g, a, b)
    return Number.isFinite(value) ? value : null
  }, [areaProblem, fTop, fBottom, a, b])
  const region = useMemo(() => {
    if (areaProblem || area === null || !fTop || !fTop.c.result.ok || a === null || b === null) return []
    return [{ a, b, top: fTop.c.result.expr, bottom: fBottom && fBottom.c.result.ok ? fBottom.c.result.expr : '0', color: '#f5b7b1' }]
  }, [areaProblem, area, fTop, fBottom, a, b])

  const between = () => {
    if (!fTop) return
    const g = fBottom ? evaluator(fBottom.c)! : () => 0
    const cuts = intersections(evaluator(fTop.c)!, g, seen[0], seen[1])
    if (cuts.length >= 2) {
      setFrom(String(Number(cuts[0].toFixed(6))))
      setTo(String(Number(cuts[cuts.length - 1].toFixed(6))))
    }
  }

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
      dock={
        <>
          <ToolMenu icon="pin" label="Puntos de corte" caption="Puntos" badge={points.length || undefined} title="Puntos" >
            {points.length ? (
              <ol className="gp-points">
                {points.map((p, i) => (
                  <li key={i}>
                    <Tex>{`P_{${i + 1}}=\\left(${num(p.x)},\\ ${num(p.y)}\\right)`}</Tex>
                    <span className="muted">
                      {p.kind === 'corte' ? `Corte de las funciones ${p.of.join(' y ')}${p.onAxis ? ', también sobre un eje' : ''}` : p.kind === 'eje y' ? `Corte de la función ${p.of.join(' y ')} con ${p.onAxis ? 'los dos ejes' : 'el eje Y'}` : `Corte de la función ${p.of.join(' y ')} con el eje X`}
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="muted">No hay cortes dentro de la ventana. Acércate, aléjate o ajusta la vista.</p>
            )}
          </ToolMenu>
          <ToolMenu icon="integral" label="Área entre curvas" caption="Área" pressed={region.length > 0} title="Área">
            <div className="gp-area">
              <label>
                Arriba
                <select value={fTop?.n ?? ''} onChange={(e) => setTop(Number(e.target.value))}>
                  {funs.map(({ n }) => (
                    <option key={n} value={n}>
                      Función {n}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Abajo
                <select value={fBottom?.n ?? 0} onChange={(e) => setBottom(Number(e.target.value))}>
                  <option value={0}>El eje X</option>
                  {funs.map(({ n }) => (
                    <option key={n} value={n}>
                      Función {n}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Desde x =
                <input value={from} onChange={(e) => setFrom(e.target.value)} inputMode="decimal" />
              </label>
              <label>
                Hasta x =
                <input value={to} onChange={(e) => setTo(e.target.value)} inputMode="decimal" />
              </label>
            </div>
            <button type="button" className="btn" onClick={between}>
              Entre los cortes
            </button>
            {areaProblem || area === null ? (
              <p className="muted" role="status">
                {areaProblem ?? 'Con estas funciones no se pudo calcular el área en ese intervalo.'}
              </p>
            ) : (
              <p className="res-value" role="status">
                <span className="muted res-label">Área </span>
                {num(area)}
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
      stage={<Graph fill bare handle={gr} curves={plotted} view={fitted ?? DEFAULT_VIEW} regions={region} marks={points.map((p) => ({ x: p.x, y: p.y }))} onView={setSeen} onAspect={onAspect} />}
    >
      <WsSection title="Funciones" hint="Toca una fila para escribir en ella; el teclado es de todas.">
        <GraphInputs
          rows={rows}
          vars={['x', 'y']}
          onLatex={(id, latex) => edit(id, { latex })}
          onToggle={(id) => edit(id, { visible: !entries.find((e) => e.id === id)!.visible })}
          onRemove={(id) => setEntries((list) => list.filter((e) => e.id !== id))}
          onAdd={() => {
            const id = nextId.current++
            setEntries((list) => [...list, { id, latex: '', color: COLORS[(id - 1) % COLORS.length], visible: true }])
          }}
          addLabel="Añadir otra función"
        />
      </WsSection>
    </Workspace>
  )
}
