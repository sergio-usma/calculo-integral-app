import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { GeoGebraBox } from '../components/GeoGebraBox'
import { useGraphAgent } from '../components/graph-agent'
import { Graph } from '../components/Graph'
import { GraphInputs } from '../components/GraphInputs'
import type { InputRow } from '../components/GraphInputs'
import { Icon } from '../components/Icon'
import { Row } from '../components/Sheet'
import { Tex } from '../components/Tex'
import { fmtNum } from '../engine/util'
import { numberFrom } from '../graph/expressions'
import { planeCommands } from '../graph/geogebra'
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
  { id: 1, latex: 'x^{2}', color: COLORS[0], visible: true },
  { id: 2, latex: '\\sqrt{x}', color: COLORS[1], visible: true },
]

const num = (v: number) => fmtNum(v, 4)

const MODES: [Mode, string][] = [
  ['plano', 'Plano'],
  ['solido', 'Sólido de revolución'],
  ['superficie', 'Superficie z = f(x, y)'],
  ['parametricas', 'Paramétricas'],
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
      <Row>
        <h1>Graficar</h1>
        <p className="lead">
          Dibuja y calcula lo que escribas. En el plano, funciones <Tex>{'y=f(x)'}</Tex> o <Tex>{'x=g(y)'}</Tex>; en 3D, sólidos de revolución, superficies y curvas paramétricas, con sus vistas.
        </p>
        <div className="seg" role="group" aria-label="Qué quieres graficar">
          {MODES.map(([id, text]) => (
            <button key={id} type="button" className={mode === id ? 'seg-b on' : 'seg-b'} aria-pressed={mode === id} onClick={() => setMode(id)}>
              {text}
            </button>
          ))}
        </div>
        <button type="button" className="btn btn-with-icon gs-share" onClick={() => void share()}>
          <Icon name="copy" />
          <span>{copied ? 'Enlace copiado' : 'Copiar un enlace a esta gráfica'}</span>
        </button>
      </Row>
      {mode === 'plano' ? <PlaneMode /> : mode === 'solido' ? <SolidMode /> : mode === 'superficie' ? <SurfaceMode /> : <ParametricMode />}
    </div>
  )
}

function PlaneMode() {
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

  const rows: InputRow[] = entries.map((e, i) => {
    const c = curves[i]
    return {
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
  const fit = () => {
    const v = autoView(curves)
    setFitted(v)
    setSeen(v)
  }

  return (
    <>
      <Row rule margin={<><h2>Funciones</h2><p>Toca una fila para escribir en ella; el teclado de abajo es de todas.</p></>}>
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
      </Row>
      <Row rule margin={<><h2>Gráfica</h2><p>Arrastra para mover, rueda o botones para acercar.</p></>}>
        <Graph
          curves={plotted}
          view={fitted ?? DEFAULT_VIEW}
          regions={region}
          marks={points.map((p) => ({ x: p.x, y: p.y }))}
          onView={setSeen}
        />
        <button type="button" className="btn btn-with-icon" onClick={fit}>
          <Icon name="graph" />
          <span>Ajustar la vista a las funciones</span>
        </button>
      </Row>
      <Row rule margin={<><h2>Puntos</h2><p>Cortes con los ejes y entre curvas dentro de la ventana.</p></>}>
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
      </Row>
      <Row rule margin={<><h2>Área</h2><p>Entre una función y otra, o entre una y el eje X, de un límite a otro.</p></>}>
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
          <button type="button" className="btn" onClick={between}>
            Entre los cortes
          </button>
        </div>
        <p className="calc" role="status">
          {areaProblem ?? (area === null ? 'Con estas funciones no se pudo calcular el área en ese intervalo.' : (
            <>
              Área: <b>{num(area)}</b>
            </>
          ))}
        </p>
      </Row>
      {plotted.length > 0 && (
        <Row rule margin={<h2>GeoGebra</h2>}>
          <GeoGebraBox commands={planeCommands(plotted.map((c) => ({ inverse: c.inverse, expr: c.expr })))} />
        </Row>
      )}
    </>
  )
}

