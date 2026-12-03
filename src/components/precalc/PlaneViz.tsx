/* Ilustraciones del plano: cuadrantes, pendiente, cortes, distancia, círculo unitario, triángulo y escalera de logaritmos. */
import { useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { Inline } from '../Tex'

const BLUE = 'var(--mod-text)'
const RED = 'var(--red)'
const GREEN = 'var(--ok-line)'
const GOLD = 'var(--tip-line)'
const fmt = (v: number) => String(Math.round(v * 100) / 100)

/** Un plano de -R a R con cuadrícula; devuelve las conversiones a coordenadas de pantalla. */
function useAxes(R: number, S = 360) {
  const k = S / (2 * R)
  return { S, R, sx: (x: number) => S / 2 + x * k, sy: (y: number) => S / 2 - y * k, fx: (px: number) => (px - S / 2) / k, fy: (py: number) => (S / 2 - py) / k }
}

function Axes({ R, S, sx, sy }: { R: number; S: number; sx: (x: number) => number; sy: (y: number) => number }) {
  const ticks = []
  for (let v = -R; v <= R; v++) ticks.push(v)
  return (
    <g>
      {ticks.map((v) => (
        <g key={v}>
          <line x1={sx(v)} x2={sx(v)} y1={0} y2={S} style={{ stroke: 'var(--border)' }} />
          <line y1={sy(v)} y2={sy(v)} x1={0} x2={S} style={{ stroke: 'var(--border)' }} />
        </g>
      ))}
      <line x1={0} x2={S} y1={sy(0)} y2={sy(0)} style={{ stroke: 'var(--text)' }} strokeWidth={1.6} />
      <line y1={0} y2={S} x1={sx(0)} x2={sx(0)} style={{ stroke: 'var(--text)' }} strokeWidth={1.6} />
      {ticks.filter((v) => v && v % 2 === 0).map((v) => (
        <g key={`t${v}`}>
          <text x={sx(v)} y={sy(0) + 16} textAnchor="middle" className="pc-small">{v}</text>
          <text x={sx(0) - 6} y={sy(v) + 4} textAnchor="end" className="pc-small">{v}</text>
        </g>
      ))}
      <text x={S - 10} y={sy(0) - 8} className="pc-txt" fontWeight={700}>x</text>
      <text x={sx(0) + 8} y={14} className="pc-txt" fontWeight={700}>y</text>
    </g>
  )
}

const QUAD = (x: number, y: number) => (x === 0 || y === 0 ? 'sobre un eje' : x > 0 ? (y > 0 ? 'cuadrante I (+, +)' : 'cuadrante IV (+, −)') : y > 0 ? 'cuadrante II (−, +)' : 'cuadrante III (−, −)')

export function Plane({ mode, m: m0 = 2, b: b0 = 1 }: { mode: 'quadrants' | 'slope' | 'intercepts' | 'distance'; m?: number; b?: number }) {
  const A = useAxes(8)
  const { S, sx, sy, fx, fy } = A
  const [pt, setPt] = useState({ x: 3, y: 2 })
  const [m, setM] = useState(m0)
  const [b, setB] = useState(b0)
  const svg = useRef<SVGSVGElement>(null)
  const pick = (e: PointerEvent<SVGSVGElement>) => {
    if (mode !== 'quadrants' || !svg.current) return
    const r = svg.current.getBoundingClientRect()
    setPt({ x: Math.round(fx(((e.clientX - r.left) / r.width) * S)), y: Math.round(fy(((e.clientY - r.top) / r.height) * S)) })
  }
  const line = (mm: number, bb: number, color: string) => <line x1={sx(-8)} y1={sy(-8 * mm + bb)} x2={sx(8)} y2={sy(8 * mm + bb)} style={{ stroke: color }} strokeWidth={3} />
  let body = null, say = ''
  if (mode === 'quadrants') {
    body = (
      <>
        {[['I', 4, 4], ['II', -4, 4], ['III', -4, -4], ['IV', 4, -4]].map(([q, x, y]) => (
          <text key={q as string} x={sx(x as number)} y={sy(y as number)} textAnchor="middle" className="pc-quad">{q}</text>
        ))}
        <line x1={sx(0)} y1={sy(pt.y)} x2={sx(pt.x)} y2={sy(pt.y)} style={{ stroke: BLUE }} strokeDasharray="5 4" strokeWidth={2} />
        <line x1={sx(pt.x)} y1={sy(0)} x2={sx(pt.x)} y2={sy(pt.y)} style={{ stroke: RED }} strokeDasharray="5 4" strokeWidth={2} />
        <circle cx={sx(pt.x)} cy={sy(pt.y)} r={7} style={{ fill: GREEN }} />
        <text x={sx(pt.x) + 10} y={sy(pt.y) - 10} className="pc-txt" fontWeight={700}>({pt.x}, {pt.y})</text>
      </>
    )
    say = `Punto $(${pt.x},${pt.y})$: ${pt.x >= 0 ? pt.x : `$${pt.x}$`} en horizontal y ${pt.y >= 0 ? pt.y : `$${pt.y}$`} en vertical, en el ${QUAD(pt.x, pt.y)}.`
  } else if (mode === 'slope') {
    const x0 = 1
    body = (
      <>
        {line(m, b, BLUE)}
        <line x1={sx(x0)} y1={sy(m * x0 + b)} x2={sx(x0 + 1)} y2={sy(m * x0 + b)} style={{ stroke: GREEN }} strokeWidth={4} />
        <line x1={sx(x0 + 1)} y1={sy(m * x0 + b)} x2={sx(x0 + 1)} y2={sy(m * (x0 + 1) + b)} style={{ stroke: RED }} strokeWidth={4} />
        <text x={sx(x0 + 0.5)} y={sy(m * x0 + b) + (m >= 0 ? 18 : -8)} textAnchor="middle" className="pc-small" style={{ fill: GREEN }}>avanza 1</text>
        <text x={sx(x0 + 1) + 8} y={sy(m * x0 + b + m / 2)} className="pc-small" style={{ fill: RED }}>{m >= 0 ? `sube ${fmt(m)}` : `baja ${fmt(-m)}`}</text>
        <circle cx={sx(0)} cy={sy(b)} r={6} style={{ fill: GOLD }} />
      </>
    )
    say = `$y=${fmt(m)}x${b >= 0 ? '+' : ''}${fmt(b)}$: por cada paso a la derecha ${m > 0 ? 'sube' : m < 0 ? 'baja' : 'no cambia'}${m ? ` $${fmt(Math.abs(m))}$` : ''}; corta el eje $y$ en $${fmt(b)}$.`
  } else if (mode === 'intercepts') {
    const xi = m ? -b / m : NaN
    body = (
      <>
        {line(m, b, BLUE)}
        <circle cx={sx(0)} cy={sy(b)} r={7} style={{ fill: GOLD }} />
        <text x={sx(0) + 10} y={sy(b) + 18} className="pc-txt" style={{ fill: GOLD }} fontWeight={700}>(0, {fmt(b)})</text>
        {Number.isFinite(xi) && Math.abs(xi) <= 8 && (
          <>
            <circle cx={sx(xi)} cy={sy(0)} r={7} style={{ fill: RED }} />
            <text x={sx(xi) + 8} y={sy(0) - 10} className="pc-txt" style={{ fill: RED }} fontWeight={700}>({fmt(xi)}, 0)</text>
          </>
        )}
      </>
    )
    say = `Corte con el eje $y$ ($x=0$): $(0,${fmt(b)})$.` + (Number.isFinite(xi) ? ` Corte con el eje $x$ ($y=0$): $(${fmt(xi)},0)$.` : ' Es horizontal: no corta el eje $x$ (salvo que sea el eje).')
  } else {
    const P = { x: 1, y: 1 }, Q = { x: 4, y: 5 }
    body = (
      <>
        <line x1={sx(P.x)} y1={sy(P.y)} x2={sx(Q.x)} y2={sy(P.y)} style={{ stroke: GREEN }} strokeWidth={4} />
        <line x1={sx(Q.x)} y1={sy(P.y)} x2={sx(Q.x)} y2={sy(Q.y)} style={{ stroke: RED }} strokeWidth={4} />
        <line x1={sx(P.x)} y1={sy(P.y)} x2={sx(Q.x)} y2={sy(Q.y)} style={{ stroke: BLUE }} strokeWidth={4} />
        <text x={sx(2.5)} y={sy(P.y) + 18} textAnchor="middle" className="pc-small" style={{ fill: GREEN }}>3</text>
        <text x={sx(Q.x) + 8} y={sy(3)} className="pc-small" style={{ fill: RED }}>4</text>
        <text x={sx(2.2)} y={sy(3.6)} className="pc-txt" style={{ fill: BLUE }} fontWeight={700}>d = 5</text>
        <circle cx={sx(P.x)} cy={sy(P.y)} r={6} style={{ fill: 'var(--text)' }} />
        <circle cx={sx(Q.x)} cy={sy(Q.y)} r={6} style={{ fill: 'var(--text)' }} />
        <circle cx={sx(2.5)} cy={sy(3)} r={5} style={{ fill: GOLD }} />
        <text x={sx(2.5) - 10} y={sy(3) - 8} textAnchor="end" className="pc-small" style={{ fill: GOLD }}>M</text>
      </>
    )
    say = 'Catetos $3$ y $4$; hipotenusa $\\sqrt{3^{2}+4^{2}}=5$. El punto medio es $M=(2.5,\\,3)$.'
  }
  return (
    <div className="pc-fig">
      <svg ref={svg} viewBox={`0 0 ${S} ${S}`} className={`pc-plane${mode === 'quadrants' ? ' is-pick' : ''}`} onPointerDown={pick} role="img" aria-label="Plano cartesiano">
        <Axes {...A} />
        {body}
      </svg>
      <p className="pc-say"><Inline>{say}</Inline></p>
      {(mode === 'slope' || mode === 'intercepts') && (
        <div className="pc-sliders">
          <label className="pc-slider">
            Pendiente <b>m = {fmt(m)}</b>
            <input type="range" min={-4} max={4} step={0.5} value={m} onChange={(e) => setM(+e.target.value)} />
          </label>
          <label className="pc-slider">
            Corte <b>b = {fmt(b)}</b>
            <input type="range" min={-6} max={6} step={1} value={b} onChange={(e) => setB(+e.target.value)} />
          </label>
        </div>
      )}
      {mode === 'quadrants' && <p className="muted pc-hint">Toca cualquier lugar del plano.</p>}
    </div>
  )
}

// ---------------------------------------------------------------- círculo unitario

const NICE: Record<number, string> = { 0: '0', 30: '\\frac{\\pi}{6}', 45: '\\frac{\\pi}{4}', 60: '\\frac{\\pi}{3}', 90: '\\frac{\\pi}{2}', 120: '\\frac{2\\pi}{3}', 135: '\\frac{3\\pi}{4}', 150: '\\frac{5\\pi}{6}', 180: '\\pi', 210: '\\frac{7\\pi}{6}', 225: '\\frac{5\\pi}{4}', 240: '\\frac{4\\pi}{3}', 270: '\\frac{3\\pi}{2}', 300: '\\frac{5\\pi}{3}', 315: '\\frac{7\\pi}{4}', 330: '\\frac{11\\pi}{6}', 360: '2\\pi' }
const EXACT: Record<number, [string, string]> = {
  0: ['0', '1'], 30: ['\\frac12', '\\frac{\\sqrt3}{2}'], 45: ['\\frac{\\sqrt2}{2}', '\\frac{\\sqrt2}{2}'], 60: ['\\frac{\\sqrt3}{2}', '\\frac12'], 90: ['1', '0'],
}

export function UnitCircle() {
  const [deg, setDeg] = useState(30)
  const svg = useRef<SVGSVGElement>(null)
  const drag = useRef(false)
  const S = 360, c = S / 2, R = 140
  const t = (deg * Math.PI) / 180
  const px = c + R * Math.cos(t), py = c - R * Math.sin(t)
  const move = (e: PointerEvent<SVGSVGElement>) => {
    if (!drag.current || !svg.current) return
    const r = svg.current.getBoundingClientRect()
    const x = ((e.clientX - r.left) / r.width) * S - c, y = c - ((e.clientY - r.top) / r.height) * S
    let d = (Math.atan2(y, x) * 180) / Math.PI
    if (d < 0) d += 360
    const snap = Object.keys(NICE).map(Number).find((a) => Math.abs(a - d) < 4)
    setDeg(snap ?? Math.round(d))
  }
  // Ángulo de referencia (entre 0 y 90) y el signo que pone el cuadrante.
  const r180 = deg % 180
  const ex = EXACT[r180 > 90 ? 180 - r180 : r180]
  const exact = (v: number, abs: string) => (Math.abs(v) < 1e-9 ? '0' : `${v < 0 ? '-' : ''}${abs}`)
  const sinT = ex ? exact(Math.sin(t), ex[0]) : fmt(Math.sin(t))
  const cosT = ex ? exact(Math.cos(t), ex[1]) : fmt(Math.cos(t))
  return (
    <div className="pc-fig">
      <svg ref={svg} viewBox={`0 0 ${S} ${S}`} className="pc-plane is-drag" role="img" aria-label={`Círculo unitario con ángulo de ${deg} grados`}
        onPointerDown={(e) => { drag.current = true; e.currentTarget.setPointerCapture(e.pointerId); move(e) }} onPointerMove={move} onPointerUp={() => (drag.current = false)}>
        <line x1={10} x2={S - 10} y1={c} y2={c} style={{ stroke: 'var(--text)' }} />
        <line y1={10} y2={S - 10} x1={c} x2={c} style={{ stroke: 'var(--text)' }} />
        <circle cx={c} cy={c} r={R} style={{ fill: 'none', stroke: 'var(--border)' }} strokeWidth={2} />
        {Object.keys(NICE).map(Number).filter((a) => a < 360).map((a) => (
          <circle key={a} cx={c + R * Math.cos((a * Math.PI) / 180)} cy={c - R * Math.sin((a * Math.PI) / 180)} r={3} style={{ fill: 'var(--text-muted)' }} />
        ))}
        <path d={`M ${c + 30} ${c} A 30 30 0 ${deg > 180 ? 1 : 0} 0 ${c + 30 * Math.cos(t)} ${c - 30 * Math.sin(t)}`} style={{ fill: 'none', stroke: GOLD }} strokeWidth={3} />
        <line x1={c} y1={c} x2={px} y2={py} style={{ stroke: 'var(--text)' }} strokeWidth={2} />
        <line x1={c} y1={c} x2={px} y2={c} style={{ stroke: BLUE }} strokeWidth={5} />
        <line x1={px} y1={c} x2={px} y2={py} style={{ stroke: RED }} strokeWidth={5} />
        <circle cx={px} cy={py} r={10} style={{ fill: GREEN }} />
        <text x={(c + px) / 2} y={c + (Math.sin(t) >= 0 ? 20 : -10)} textAnchor="middle" className="pc-small" style={{ fill: BLUE }}>cos</text>
        <text x={px + (Math.cos(t) >= 0 ? 8 : -8)} y={(c + py) / 2} textAnchor={Math.cos(t) >= 0 ? 'start' : 'end'} className="pc-small" style={{ fill: RED }}>sen</text>
        <text x={8} y={18} className="pc-small pc-muted">II: sen +</text>
        <text x={S - 8} y={18} textAnchor="end" className="pc-small pc-muted">I: todas +</text>
        <text x={8} y={S - 8} className="pc-small pc-muted">III: tan +</text>
        <text x={S - 8} y={S - 8} textAnchor="end" className="pc-small pc-muted">IV: cos +</text>
      </svg>
      <p className="pc-say">
        <Inline>{`$\\theta=${deg}^{\\circ}${NICE[deg] ? `=${NICE[deg]}` : `\\approx${fmt(t)}`}\\ \\text{rad}$ · $\\cos\\theta=${cosT}$ · $\\sin\\theta=${sinT}$`}</Inline>
      </p>
      <label className="pc-slider">
        Ángulo: <b>{deg}°</b> (arrastra el punto verde o usa la barra)
        <input type="range" min={0} max={360} step={15} value={deg} onChange={(e) => setDeg(+e.target.value)} />
      </label>
    </div>
  )
}

// ---------------------------------------------------------------- triángulo rectángulo

export function RightTriangle() {
  const [at, setAt] = useState<'A' | 'B'>('A')
  const P = { x: 60, y: 260 }, Q = { x: 380, y: 260 }, T = { x: 380, y: 20 }
  const opp = at === 'A' ? 'vertical' : 'horizontal'
  return (
    <div className="pc-fig">
      <svg viewBox="0 0 460 300" role="img" aria-label={`Triángulo rectángulo 3, 4, 5 visto desde el ángulo ${at}`}>
        <polygon points={`${P.x},${P.y} ${Q.x},${Q.y} ${T.x},${T.y}`} style={{ fill: 'var(--ok)', stroke: 'var(--text)' }} strokeWidth={2} />
        <rect x={Q.x - 18} y={Q.y - 18} width={18} height={18} style={{ fill: 'none', stroke: 'var(--text)' }} />
        <line x1={P.x} y1={P.y} x2={Q.x} y2={Q.y} style={{ stroke: opp === 'horizontal' ? RED : BLUE }} strokeWidth={6} />
        <line x1={Q.x} y1={Q.y} x2={T.x} y2={T.y} style={{ stroke: opp === 'vertical' ? RED : BLUE }} strokeWidth={6} />
        <line x1={P.x} y1={P.y} x2={T.x} y2={T.y} style={{ stroke: GREEN }} strokeWidth={6} />
        <text x={(P.x + Q.x) / 2} y={P.y + 26} textAnchor="middle" className="pc-txt" style={{ fill: opp === 'horizontal' ? RED : BLUE }} fontWeight={700}>4 · {opp === 'horizontal' ? 'opuesto' : 'adyacente'}</text>
        <text x={Q.x + 10} y={(Q.y + T.y) / 2} className="pc-txt" style={{ fill: opp === 'vertical' ? RED : BLUE }} fontWeight={700}>3</text>
        <text x={Q.x + 10} y={(Q.y + T.y) / 2 + 20} className="pc-small" style={{ fill: opp === 'vertical' ? RED : BLUE }}>{opp === 'vertical' ? 'opuesto' : 'adyacente'}</text>
        <text x={(P.x + T.x) / 2 - 20} y={(P.y + T.y) / 2 - 10} textAnchor="end" className="pc-txt" style={{ fill: GREEN }} fontWeight={700}>5 · hipotenusa</text>
        <circle cx={at === 'A' ? P.x : T.x} cy={at === 'A' ? P.y : T.y} r={14} style={{ fill: 'var(--mod-tint)', stroke: GOLD }} strokeWidth={3} />
        <text x={P.x + 26} y={P.y - 8} className="pc-txt" fontWeight={700}>A</text>
        <text x={T.x - 26} y={T.y + 30} className="pc-txt" fontWeight={700}>B</text>
      </svg>
      <div className="pc-chips" role="group" aria-label="Ángulo">
        {(['A', 'B'] as const).map((k) => (
          <button key={k} className={`chip${at === k ? ' is-on' : ''}`} aria-pressed={at === k} onClick={() => setAt(k)}>Mirar desde {k}</button>
        ))}
      </div>
      <p className="pc-say">
        <Inline>{at === 'A' ? '$\\sin A=\\frac{3}{5}$ · $\\cos A=\\frac{4}{5}$ · $\\tan A=\\frac{3}{4}$' : '$\\sin B=\\frac{4}{5}$ · $\\cos B=\\frac{3}{5}$ · $\\tan B=\\frac{4}{3}$'}</Inline>
      </p>
    </div>
  )
}

// ---------------------------------------------------------------- escalera de logaritmos

export function LogLadder({ base }: { base: number }) {
  const [k, setK] = useState(3)
  const rows = Array.from({ length: 7 }, (_, i) => i)
  return (
    <div className="pc-fig">
      <div className="pc-ladder" role="group" aria-label={`Potencias de ${base}`}>
        {rows.reverse().map((i) => (
          <button key={i} className={`pc-step${i <= k ? ' is-on' : ''}${i === k ? ' is-top' : ''}`} onClick={() => setK(i)} style={{ marginLeft: `${i * 6}%` }}>
            <Inline>{`$${base}^{${i}}=${base ** i}$`}</Inline>
          </button>
        ))}
      </div>
      <p className="pc-say">
        <Inline>{`Subiste $${k}$ escalones multiplicando por $${base}$: $${base}^{${k}}=${base ** k}$, así que $\\log_{${base}}${base ** k}=${k}$.`}</Inline>
      </p>
    </div>
  )
}
