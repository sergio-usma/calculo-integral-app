/* Dibuja la ilustración de una lección de Pre-cálculo según su forma. */
import { useMemo, useState } from 'react'
import type { Visual } from '../../engine/algebra'
import { Graph } from '../Graph'
import { Inline, Md } from '../Tex'
import { AreaModel, Balance } from './AlgebraViz'
import { Machine, Oblique } from './MoreViz'
import { FactorTree, FractionBars, NumberLine, PlaceValue, SetsDiagram } from './NumberViz'
import { LogLadder, Plane, RightTriangle, UnitCircle } from './PlaneViz'

const PALETTE = ['#1f5fa8', '#c0392b', '#2c6e3f', '#8a6100']
const fmt = (v: number) => String(Math.round(v * 1000) / 1000)

export function VisualView({ v }: { v: Visual }) {
  return (
    <figure className="pc-visual">
      <Body v={v} />
      <figcaption>
        <Md>{v.caption}</Md>
      </figcaption>
    </figure>
  )
}

function Body({ v }: { v: Visual }) {
  switch (v.kind) {
    case 'numberLine':
      return <NumberLine from={v.from} to={v.to} marks={v.marks} ranges={v.ranges} slider={v.slider} />
    case 'sets':
      return <SetsDiagram mode={v.mode} />
    case 'fractionBars':
      return <FractionBars a={v.a} b={v.b} op={v.op} />
    case 'factorTree':
      return <FactorTree n={v.n} m={v.m} />
    case 'placeValue':
      return <PlaceValue n={v.n} />
    case 'areaModel':
      return <AreaModel p={v.p} q={v.q} />
    case 'balance':
      return <Balance a={v.a} b={v.b} c={v.c} />
    case 'plane':
      return <Plane mode={v.mode} m={v.m} b={v.b} />
    case 'transform':
      return <Transform base={v.base} />
    case 'graph':
      return (
        <div className="pc-fig">
          <Graph height={320} view={v.view} points={v.points} curves={v.curves.map((c, i) => ({ expr: c.expr, label: c.label, color: PALETTE[i % PALETTE.length], dashed: c.expr === 'x' }))} />
        </div>
      )
    case 'unitCircle':
      return <UnitCircle />
    case 'triangle':
      return <RightTriangle />
    case 'logLadder':
      return <LogLadder base={v.base} />
    case 'approach':
      return <Approach mode={v.mode} />
    case 'machine':
      return <Machine />
    case 'oblique':
      return <Oblique />
    case 'table':
      return (
        <div className="pc-fig pc-scroll">
          <table className="pc-table">
            <thead>
              <tr>{v.head.map((h, i) => <th key={i}><Inline>{h}</Inline></th>)}</tr>
            </thead>
            <tbody>
              {v.rows.map((row, i) => (
                <tr key={i}>{row.map((c, j) => <td key={j}><Inline>{c}</Inline></td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      )
  }
}

function Legend({ items }: { items: string[] }) {
  return (
    <ul className="pc-legend">
      {items.map((t, i) => (
        <li key={i}>
          <span className="pc-swatch" style={{ background: PALETTE[i % PALETTE.length] }} />
          {t}
        </li>
      ))}
    </ul>
  )
}

// ---------------------------------------------------------------- transformaciones

const BASES = {
  'x^2': { f: (a: string) => `(${a})^2`, tex: (u: string) => (u === 'x' ? 'x^{2}' : `(${u})^{2}`), view: [-8, 8, -8, 10] },
  sqrt: { f: (a: string) => `sqrt(${a})`, tex: (u: string) => `\\sqrt{${u}}`, view: [-6, 10, -6, 8] },
  abs: { f: (a: string) => `abs(${a})`, tex: (u: string) => `|${u}|`, view: [-8, 8, -6, 8] },
  recip: { f: (a: string) => `1/(${a})`, tex: (u: string) => `\\frac{1}{${u}}`, view: [-8, 8, -8, 8] },
  exp: { f: (a: string) => `exp(${a})`, tex: (u: string) => `e^{${u}}`, view: [-6, 6, -4, 10] },
  sin: { f: (a: string) => `sin(${a})`, tex: (u: string) => (u === 'x' ? '\\sin x' : `\\sin(${u})`), view: [-7, 7, -5, 5] },
} as const

function Transform({ base }: { base: keyof typeof BASES }) {
  const B = BASES[base]
  const [a, setA] = useState(1)
  const [h, setH] = useState(0)
  const [k, setK] = useState(0)
  const expr = `${a}*${B.f(`x-(${h})`)}+(${k})`
  const inner = h === 0 ? 'x' : h > 0 ? `x-${h}` : `x+${-h}`
  const shown = B.tex(inner)
  const tex = `y=${a === 1 ? '' : a === -1 ? '-' : a}${shown}${k === 0 ? '' : k > 0 ? `+${k}` : k}`
  const moves = [h > 0 ? `$${h}$ a la derecha` : h < 0 ? `$${-h}$ a la izquierda` : '', k > 0 ? `$${k}$ arriba` : k < 0 ? `$${-k}$ abajo` : '', a < 0 ? 'reflejada (de cabeza)' : '', Math.abs(a) > 1 ? 'estirada' : Math.abs(a) < 1 && a !== 0 ? 'aplastada' : ''].filter(Boolean)
  return (
    <div className="pc-fig">
      <Graph height={340} view={[...B.view] as [number, number, number, number]} curves={[{ expr: `${B.f('x')}`, color: '#8a8f99', dashed: true, label: 'original' }, { expr, color: PALETTE[0], label: 'movida' }]} />
      <p className="pc-say">
        <Inline>{`$${tex}$ — ${moves.length ? moves.join(', ') : 'sin cambios'} (la punteada es $y=${B.tex('x')}$).`}</Inline>
      </p>
      <div className="pc-sliders">
        <label className="pc-slider">
          <span>Estirar o reflejar: <b>a = {a}</b></span>
          <input type="range" min={-3} max={3} step={0.5} value={a} onChange={(e) => setA(+e.target.value || 0.5)} />
        </label>
        <label className="pc-slider">
          <span>Horizontal: <b>h = {h}</b></span>
          <input type="range" min={-5} max={5} step={1} value={h} onChange={(e) => setH(+e.target.value)} />
        </label>
        <label className="pc-slider">
          <span>Vertical: <b>k = {k}</b></span>
          <input type="range" min={-5} max={5} step={1} value={k} onChange={(e) => setK(+e.target.value)} />
        </label>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- límite, secante y área

const STEPS = [1, 0.5, 0.1, 0.01, 0.001]

function Approach({ mode }: { mode: 'limit' | 'secant' | 'area' }) {
  const [i, setI] = useState(0)
  const [n, setN] = useState(4)
  const d = STEPS[i]
  const rects = useMemo(() => Array.from({ length: n }, (_, j) => {
    const w = 2 / n, x1 = (j + 1) * w
    return { x0: j * w, x1, y0: 0, y1: x1 * x1 }
  }), [n])
  if (mode === 'area') {
    const sum = rects.reduce((s, r) => s + (r.x1 - r.x0) * r.y1, 0)
    return (
      <div className="pc-fig">
        <Graph height={320} view={[-0.5, 2.5, -0.5, 4.5]} curves={[{ expr: 'x^2', color: PALETTE[0] }]} rects={rects} />
        <p className="pc-say"><Inline>{`$n=${n}$ rectángulos: suma $\\approx${fmt(sum)}$. El área exacta es $\\frac83\\approx2.667$.`}</Inline></p>
        <label className="pc-slider">
          Número de rectángulos: <b>{n}</b>
          <input type="range" min={1} max={64} step={1} value={n} onChange={(e) => setN(+e.target.value)} />
        </label>
      </div>
    )
  }
  if (mode === 'secant') {
    const a = 1, m = ((a + d) ** 2 - a * a) / d
    return (
      <div className="pc-fig">
        <Graph height={320} view={[-1, 3.5, -1, 6]} curves={[{ expr: 'x^2', color: PALETTE[0] }, { expr: `${m}*(x-1)+1`, color: PALETTE[1] }, { expr: '2*(x-1)+1', color: PALETTE[2], dashed: true }]} points={[{ x: 1, y: 1, label: 'P' }, { x: 1 + d, y: (1 + d) ** 2, label: 'Q' }]} />
        <Legend items={['y = x²', 'secante por P y Q', 'tangente en P']} />
        <p className="pc-say"><Inline>{`$h=${d}$: pendiente de la secante $=\\frac{(1+h)^{2}-1}{h}=${fmt(m)}$. Se acerca a $2$, la pendiente de la tangente.`}</Inline></p>
        <label className="pc-slider">
          Acerca Q a P: <b>h = {d}</b>
          <input type="range" min={0} max={STEPS.length - 1} step={1} value={i} onChange={(e) => setI(+e.target.value)} />
        </label>
      </div>
    )
  }
  const f = (x: number) => x + 2
  return (
    <div className="pc-fig">
      <Graph height={300} view={[-1, 5, -1, 7]} curves={[{ expr: '(x^2-4)/(x-2)', color: PALETTE[0] }]} points={[{ x: 2 - d, y: f(2 - d), label: '' }, { x: 2 + d, y: f(2 + d), label: '' }, { x: 2, y: 4, label: 'hueco (2, 4)' }]} />
      <table className="pc-table">
        <thead>
          <tr><th>x por la izquierda</th><th>f(x)</th><th>x por la derecha</th><th>f(x)</th></tr>
        </thead>
        <tbody>
          {STEPS.slice(0, i + 1).map((s) => (
            <tr key={s}><td>{fmt(2 - s)}</td><td>{fmt(f(2 - s))}</td><td>{fmt(2 + s)}</td><td>{fmt(f(2 + s))}</td></tr>
          ))}
        </tbody>
      </table>
      <label className="pc-slider">
        Acércate a 2: <b>distancia {d}</b>
        <input type="range" min={0} max={STEPS.length - 1} step={1} value={i} onChange={(e) => setI(+e.target.value)} />
      </label>
    </div>
  )
}
