/* Ilustraciones de funciones y triángulos: la máquina de composición y el triángulo cualquiera. */
import { useState } from 'react'
import { Inline } from '../Tex'

const f = (x: number) => 2 * x + 1
const g = (x: number) => x * x

/** x entra a una máquina, lo que sale entra a la otra. Se puede cambiar el orden para ver que no da lo mismo. */
export function Machine() {
  const [x, setX] = useState(2)
  const [fg, setFg] = useState(true)
  const first = fg ? { name: 'g', rule: 'x^{2}', fn: g } : { name: 'f', rule: '2x+1', fn: f }
  const second = fg ? { name: 'f', rule: '2x+1', fn: f } : { name: 'g', rule: 'x^{2}', fn: g }
  const mid = first.fn(x)
  const out = second.fn(mid)
  return (
    <div className="pc-fig">
      <div className="pc-machine" aria-live="polite">
        <span className="pc-ball">{x}</span>
        <span className="pc-arrow" aria-hidden="true">→</span>
        <span className="pc-box">
          <b>{first.name}</b>
          <Inline>{`$${first.rule}$`}</Inline>
        </span>
        <span className="pc-arrow" aria-hidden="true">→</span>
        <span className="pc-ball">{mid}</span>
        <span className="pc-arrow" aria-hidden="true">→</span>
        <span className="pc-box">
          <b>{second.name}</b>
          <Inline>{`$${second.rule}$`}</Inline>
        </span>
        <span className="pc-arrow" aria-hidden="true">→</span>
        <span className="pc-ball is-out">{out}</span>
      </div>
      <p className="pc-say">
        <Inline>{`$(${second.name}\\circ ${first.name})(${x})=${second.name}(${first.name}(${x}))=${second.name}(${mid})=${out}$`}</Inline>
      </p>
      <div className="pc-chips">
        <button className="btn" onClick={() => setFg(!fg)}>Cambiar el orden de las máquinas</button>
      </div>
      <label className="pc-slider">
        Número que entra: <b>x = {x}</b>
        <input type="range" min={-3} max={4} step={1} value={x} onChange={(e) => setX(+e.target.value)} />
      </label>
    </div>
  )
}

const fmt = (v: number) => String(Math.round(v * 100) / 100)
const deg = (rad: number) => (rad * 180) / Math.PI

/** Lados a y b con el ángulo C entre ellos: el tercer lado sale de la ley de cosenos. */
export function Oblique() {
  const [a, setA] = useState(5)
  const [b, setB] = useState(7)
  const [C, setC] = useState(60)
  const t = (C * Math.PI) / 180
  const c = Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(t))
  const A = deg(Math.acos((b * b + c * c - a * a) / (2 * b * c)))
  const B = 180 - C - A
  // Vértice C en el origen; CA sobre el eje horizontal; CB con el ángulo C.
  const pts = { C: [0, 0], A: [b, 0], B: [a * Math.cos(t), a * Math.sin(t)] }
  const xs = [0, b, pts.B[0]], ys = [0, pts.B[1]]
  const minX = Math.min(...xs), maxX = Math.max(...xs), maxY = Math.max(...ys)
  const W = 460, H = 280, pad = 40
  const k = Math.min((W - 2 * pad) / (maxX - minX), (H - 2 * pad) / maxY)
  const P = (p: number[]) => [pad + (p[0] - minX) * k, H - pad - p[1] * k]
  const [cx, cy] = P(pts.C), [axx, ayy] = P(pts.A), [bx, by] = P(pts.B)
  const mid = (p: number[], q: number[]) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]
  const [mab, mab2] = mid([axx, ayy], [bx, by]), [mcb, mcb2] = mid([cx, cy], [bx, by]), [mca, mca2] = mid([cx, cy], [axx, ayy])
  return (
    <div className="pc-fig">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Triángulo con lados ${a}, ${b} y ángulo de ${C} grados entre ellos`}>
        <polygon points={`${cx},${cy} ${axx},${ayy} ${bx},${by}`} style={{ fill: 'var(--ok)', stroke: 'var(--text)' }} strokeWidth={2} />
        <line x1={axx} y1={ayy} x2={bx} y2={by} style={{ stroke: 'var(--red)' }} strokeWidth={5} />
        <text x={mab + 10} y={mab2 - 6} className="pc-txt" style={{ fill: 'var(--red)' }} fontWeight={700}>c ≈ {fmt(c)}</text>
        <text x={mcb - 14} y={mcb2} textAnchor="end" className="pc-txt" fontWeight={700}>a = {a}</text>
        <text x={mca} y={mca2 + 22} textAnchor="middle" className="pc-txt" fontWeight={700}>b = {b}</text>
        <text x={cx - 6} y={cy + 20} textAnchor="end" className="pc-small">C = {C}°</text>
        <text x={axx + 6} y={ayy + 20} className="pc-small">A ≈ {fmt(A)}°</text>
        <text x={bx} y={by - 12} textAnchor="middle" className="pc-small">B ≈ {fmt(B)}°</text>
      </svg>
      <p className="pc-say">
        <Inline>{`$c^{2}=${a}^{2}+${b}^{2}-2(${a})(${b})\\cos${C}^{\\circ}\\approx${fmt(c * c)}$, así que $c\\approx${fmt(c)}$.`}</Inline>
      </p>
      <p className="pc-say">
        <Inline>{`Ley de senos: $\\frac{a}{\\sin A}\\approx${fmt(a / Math.sin((A * Math.PI) / 180))}$, $\\frac{b}{\\sin B}\\approx${fmt(b / Math.sin((B * Math.PI) / 180))}$, $\\frac{c}{\\sin C}\\approx${fmt(c / Math.sin(t))}$: las tres son iguales.`}</Inline>
      </p>
      <div className="pc-sliders">
        <label className="pc-slider">
          Lado <b>a = {a}</b>
          <input type="range" min={2} max={9} step={1} value={a} onChange={(e) => setA(+e.target.value)} />
        </label>
        <label className="pc-slider">
          Lado <b>b = {b}</b>
          <input type="range" min={2} max={9} step={1} value={b} onChange={(e) => setB(+e.target.value)} />
        </label>
        <label className="pc-slider">
          Ángulo <b>C = {C}°</b>
          <input type="range" min={20} max={160} step={5} value={C} onChange={(e) => setC(+e.target.value)} />
        </label>
      </div>
    </div>
  )
}
