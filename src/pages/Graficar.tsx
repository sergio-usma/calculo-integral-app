import { useMemo, useState } from 'react'
import { Graph } from '../components/Graph'
import { GraphInputs } from '../components/GraphInputs'
import type { InputRow } from '../components/GraphInputs'
import { Icon } from '../components/Icon'
import { Row } from '../components/Sheet'
import { Tex } from '../components/Tex'
import { fmtNum } from '../engine/util'
import { numberFrom } from '../graph/expressions'
import { areaBetween, intersections } from '../graph/numeric'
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

type Mode = 'plano' | 'solido' | 'superficie' | 'parametricas'
const MODES: [Mode, string][] = [
  ['plano', 'Plano'],
  ['solido', 'Sólido de revolución'],
  ['superficie', 'Superficie z = f(x, y)'],
  ['parametricas', 'Paramétricas'],
]

export function Graficar() {
  const [mode, setMode] = useState<Mode>('plano')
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
      </Row>
      {mode === 'plano' ? <PlaneMode /> : mode === 'solido' ? <SolidMode /> : mode === 'superficie' ? <SurfaceMode /> : <ParametricMode />}
    </div>
  )
}

function PlaneMode() {
  const [entries, setEntries] = useState<Entry[]>(START)
  const nextId = useState({ current: 3 })[0]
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
  const [top, setTop] = useState(1)
  const [bottom, setBottom] = useState(0) // 0 es el eje X
  const [from, setFrom] = useState('0')
  const [to, setTo] = useState('1')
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
    </>
  )
}
