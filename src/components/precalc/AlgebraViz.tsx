/* Ilustraciones de álgebra: el rectángulo que se factoriza y la balanza de las ecuaciones. */
import { useState } from 'react'
import { Inline } from '../Tex'

const sg = (n: number) => (n < 0 ? `-${-n}` : `+${n}`)

/** Rectángulo de lados (x+p) y (x+q): sus cuatro pedazos son x², px, qx y pq. */
export function AreaModel({ p: p0, q: q0 }: { p: number; q: number }) {
  const [p, setP] = useState(p0)
  const [q, setQ] = useState(q0)
  const X = 200, U = 34
  const W = X + q * U, H = X + p * U
  const ox = 70, oy = 40
  const cell = (x: number, y: number, w: number, h: number, fill: string, label: string) =>
    w > 0 && h > 0 ? (
      <g>
        <rect x={ox + x} y={oy + y} width={w} height={h} style={{ fill, stroke: 'var(--text)' }} strokeWidth={1.5} fillOpacity={0.55} />
        <text x={ox + x + w / 2} y={oy + y + h / 2 + 6} textAnchor="middle" className="pc-txt pc-big" fontWeight={700}>{label}</text>
      </g>
    ) : null
  const expanded = `x^{2}${p + q ? `${sg(p + q)}x`.replace(/([+-])1x/, '$1x') : ''}${p * q ? sg(p * q) : ''}`
  return (
    <div className="pc-fig">
      <svg viewBox={`0 0 ${ox + W + 20} ${oy + H + 20}`} role="img" aria-label={`Rectángulo de lados x más ${p} y x más ${q}`}>
        {cell(0, 0, X, X, 'var(--mod-tint)', 'x²')}
        {cell(X, 0, q * U, X, 'var(--ok)', q ? `${q}x` : '')}
        {cell(0, X, X, p * U, 'var(--warn)', p ? `${p}x` : '')}
        {cell(X, X, q * U, p * U, 'var(--tip)', p * q ? `${p * q}` : '')}
        <text x={ox + X / 2} y={oy - 12} textAnchor="middle" className="pc-txt">x</text>
        {q > 0 && <text x={ox + X + (q * U) / 2} y={oy - 12} textAnchor="middle" className="pc-txt">{q}</text>}
        <text x={ox - 14} y={oy + X / 2} textAnchor="end" className="pc-txt">x</text>
        {p > 0 && <text x={ox - 14} y={oy + X + (p * U) / 2 + 5} textAnchor="end" className="pc-txt">{p}</text>}
      </svg>
      <p className="pc-say">
        <Inline>{`$${p ? `(x+${p})` : 'x'}(x+${q})=${p ? expanded : `x^{2}+${q}x`}$`}</Inline>
      </p>
      <div className="pc-sliders">
        <label className="pc-slider">
          Lado vertical: <b>x + {p}</b>
          <input type="range" min={0} max={6} value={p} onChange={(e) => setP(+e.target.value)} />
        </label>
        <label className="pc-slider">
          Lado horizontal: <b>x + {q}</b>
          <input type="range" min={1} max={6} value={q} onChange={(e) => setQ(+e.target.value)} />
        </label>
      </div>
    </div>
  )
}

/** Balanza: ax + b = c, resuelta paso a paso. */
export function Balance({ a, b, c }: { a: number; b: number; c: number }) {
  const [step, setStep] = useState(0)
  const x = (c - b) / a
  const left = step === 0 ? `${a}x+${b}` : step === 1 ? `${a}x` : 'x'
  const right = step === 0 ? `${c}` : step === 1 ? `${c - b}` : `${x}`
  const say = ['Los dos platillos pesan lo mismo.', `Quitamos ${b} de cada lado: sigue en equilibrio.`, `Repartimos cada lado entre ${a}: ya sabemos cuánto vale x.`]
  const boxes = step === 0 ? a : step === 1 ? a : 1
  return (
    <div className="pc-fig">
      <svg viewBox="0 0 640 230" role="img" aria-label={`Balanza: ${left} igual a ${right}`}>
        <polygon points="320,200 296,226 344,226" style={{ fill: 'var(--text)' }} />
        <line x1={320} y1={200} x2={320} y2={70} style={{ stroke: 'var(--text)' }} strokeWidth={5} />
        <line x1={110} y1={70} x2={530} y2={70} style={{ stroke: 'var(--text)' }} strokeWidth={5} />
        <line x1={130} y1={70} x2={130} y2={150} style={{ stroke: 'var(--text)' }} />
        <line x1={510} y1={70} x2={510} y2={150} style={{ stroke: 'var(--text)' }} />
        <path d="M60,150 Q130,185 200,150 Z" style={{ fill: 'var(--border)' }} />
        <path d="M440,150 Q510,185 580,150 Z" style={{ fill: 'var(--border)' }} />
        {Array.from({ length: boxes }, (_, i) => (
          <g key={i}>
            <rect x={70 + i * 30} y={116} width={26} height={30} rx={4} style={{ fill: 'var(--mod-text)' }} />
            <text x={83 + i * 30} y={137} textAnchor="middle" style={{ fill: 'var(--mod-on)' }} fontWeight={700}>x</text>
          </g>
        ))}
        {step === 0 && <text x={80 + boxes * 30} y={140} className="pc-txt pc-big" style={{ fill: 'var(--red)' }} fontWeight={700}>+{b}</text>}
        <text x={510} y={140} textAnchor="middle" className="pc-txt pc-big" fontWeight={700}>{right}</text>
      </svg>
      <p className="pc-say">
        <Inline>{`$${left}=${right}$ — ${say[step]}`}</Inline>
      </p>
      <div className="pc-chips">
        <button className="btn" onClick={() => setStep((step + 1) % 3)}>{step === 0 ? `Quitar ${b} de cada lado` : step === 1 ? `Dividir entre ${a}` : 'Volver a empezar'}</button>
      </div>
    </div>
  )
}
