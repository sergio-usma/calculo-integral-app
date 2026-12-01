/* La gráfica de un ejercicio de Cálculo I y, cuando aplica, la secante que se vuelve tangente. */
import { useMemo, useState } from 'react'
import { fmtNum, fn } from '../engine/util'
import type { Plot } from '../engine/types'
import { Graph } from './Graph'
import type { GraphProps } from './Graph'
import { Inline, Md, Tex } from './Tex'

export function DiffViz({ plot }: { plot: Plot }) {
  return plot.secant ? <Secant secant={plot.secant} /> : <Static plot={plot} />
}

/** Los colores de la identidad (con versión nocturna). */
const INK = { blue: '#1f5fa8', red: '#c0392b', green: 'var(--ok-line)' }

const curvesOf = (plot: Plot): GraphProps['curves'] => plot.curves.map((c) => ({ expr: c.expr, color: INK[c.color], label: c.label || undefined, dashed: c.dashed }))

function Static({ plot }: { plot: Plot }) {
  return (
    <div className="diff-graph">
      <Graph curves={curvesOf(plot)} points={plot.points} view={plot.view} />
      {plot.note && <Md>{plot.note}</Md>}
    </div>
  )
}

function around(f: (x: number) => number, x0: number): [number, number, number, number] {
  const [a, b] = [x0 - 2, x0 + 2.5]
  const ys = Array.from({ length: 61 }, (_, i) => f(a + ((b - a) * i) / 60)).filter(Number.isFinite)
  const lo = Math.min(...ys)
  const hi = Math.max(...ys)
  const pad = Math.max(0.5, (hi - lo) * 0.15)
  return [a, b, lo - pad, hi + pad]
}

/** Posiciones del control: de lejos a muy cerca. */
const H = [2, 1.5, 1, 0.75, 0.5, 0.25, 0.1, 0.05, 0.01, 0.001]

function Secant({ secant }: { secant: NonNullable<Plot['secant']> }) {
  const [i, setI] = useState(0)
  const [tangent, setTangent] = useState(false)
  const f = useMemo(() => fn(secant.f), [secant.f])
  const { x0 } = secant
  const y0 = f(x0)
  // De cerca: lo que importa es P, el punto Q que se acerca y la curva entre los dos.
  const view = useMemo(() => around(f, x0), [f, x0])
  // Si a la derecha la función no existe, el segundo punto se toma a la izquierda.
  const side = Number.isFinite(f(x0 + H[0])) ? 1 : -1
  const h = side * H[i]
  const y1 = f(x0 + h)
  const m = (y1 - y0) / h
  const through = (slope: number) => `(${slope})*(x-(${x0}))+(${y0})`
  const curves: GraphProps['curves'] = [
    { expr: secant.f, color: INK.blue, label: '$y=f(x)$' },
    { expr: through(m), color: INK.red, label: 'secante' },
    ...(tangent ? [{ expr: through(secant.slope), color: INK.green, label: 'tangente', dashed: true }] : []),
  ]
  return (
    <div className="diff-graph secant">
      <Graph curves={curves} points={[{ x: x0, y: y0, label: 'P' }, { x: x0 + h, y: y1, label: 'Q' }]} view={view} />
      <label className="secant-h">
        <span>
          Acerca <Inline>$Q$</Inline> a <Inline>$P$</Inline>
        </span>
        <input type="range" min={0} max={H.length - 1} value={i} onChange={(e) => setI(Number(e.target.value))} aria-valuetext={`h igual a ${h}`} />
      </label>
      <div className="secant-values" role="status">
        <Tex>{`h=${h}`}</Tex>
        <Tex>{`m_{PQ}=\\frac{f(x_{0}+h)-f(x_{0})}{h}\\approx ${fmtNum(m, 4)}`}</Tex>
        {tangent && <Tex>{`f'(${x0})\\approx ${fmtNum(secant.slope, 4)}`}</Tex>}
      </div>
      <button className="btn" aria-pressed={tangent} onClick={() => setTangent(!tangent)}>
        {tangent ? 'Ocultar la tangente' : 'Mostrar la tangente'}
      </button>
      <p className="muted">
        <Inline>La pendiente de la secante se acerca a la de la tangente cuando $h$ tiende a $0$: eso es la derivada.</Inline>
      </p>
    </div>
  )
}
