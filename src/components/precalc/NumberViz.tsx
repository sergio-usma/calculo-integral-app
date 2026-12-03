/* Ilustraciones de números: recta numérica, conjuntos, barras de fracciones, árbol de factores y valor posicional. */
import { useMemo, useState } from 'react'
import { Inline } from '../Tex'

const INK = { stroke: 'var(--text)' }
const BLUE = 'var(--mod-text)'
const RED = 'var(--red)'
const GREEN = 'var(--ok-line)'

// ---------------------------------------------------------------- recta numérica

export function NumberLine({ from, to, marks = [], ranges = [], slider }: { from: number; to: number; marks?: { at: number; label?: string; open?: boolean }[]; ranges?: { a: number | null; b: number | null; openA?: boolean; openB?: boolean }[]; slider?: boolean }) {
  const [x, setX] = useState(marks[0]?.at ?? Math.round((from + to) / 2))
  const W = 640, H = 96, pad = 30
  const sx = (v: number) => pad + ((v - from) / (to - from)) * (W - 2 * pad)
  const y = 50
  const ticks = []
  for (let v = Math.ceil(from); v <= to; v++) ticks.push(v)
  return (
    <div className="pc-fig">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Recta numérica de ${from} a ${to}`}>
        <line x1={8} x2={W - 8} y1={y} y2={y} style={INK} strokeWidth={2} markerEnd="url(#pc-arrow)" markerStart="url(#pc-arrow)" />
        <defs>
          <marker id="pc-arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" style={{ fill: 'var(--text)' }} />
          </marker>
        </defs>
        {ticks.map((v) => (
          <g key={v}>
            <line x1={sx(v)} x2={sx(v)} y1={y - 6} y2={y + 6} style={INK} strokeWidth={v === 0 ? 2.5 : 1} />
            <text x={sx(v)} y={y + 24} textAnchor="middle" className="pc-txt" fontWeight={v === 0 ? 700 : 400}>{v}</text>
          </g>
        ))}
        {ranges.map((r, i) => {
          const a = r.a === null ? 8 : sx(r.a)
          const b = r.b === null ? W - 8 : sx(r.b)
          return (
            <g key={i}>
              <line x1={a} x2={b} y1={y} y2={y} style={{ stroke: BLUE }} strokeWidth={7} strokeLinecap="round" opacity={0.85} />
              {r.a !== null && <circle cx={a} cy={y} r={7} style={{ stroke: BLUE, fill: r.openA ? 'var(--card)' : BLUE }} strokeWidth={3} />}
              {r.b !== null && <circle cx={b} cy={y} r={7} style={{ stroke: BLUE, fill: r.openB ? 'var(--card)' : BLUE }} strokeWidth={3} />}
            </g>
          )
        })}
        {marks.map((m, i) => (
          <g key={i}>
            <circle cx={sx(m.at)} cy={y} r={6} style={{ fill: m.open ? 'var(--card)' : RED, stroke: RED }} strokeWidth={2.5} />
            {m.label && <text x={sx(m.at)} y={y - 14} textAnchor="middle" className="pc-txt" style={{ fill: RED }} fontWeight={700}>{m.label}</text>}
          </g>
        ))}
        {slider && (
          <g>
            <line x1={sx(0)} x2={sx(x)} y1={y - 22} y2={y - 22} style={{ stroke: GREEN }} strokeWidth={4} />
            <circle cx={sx(x)} cy={y} r={8} style={{ fill: GREEN }} />
            <text x={(sx(0) + sx(x)) / 2} y={y - 30} textAnchor="middle" className="pc-txt" style={{ fill: GREEN }} fontWeight={700}>
              distancia {Math.abs(x)}
            </text>
          </g>
        )}
      </svg>
      {slider && (
        <label className="pc-slider">
          Mueve el punto: <b>x = {x}</b>, <span>|x| = {Math.abs(x)}</span>
          <input type="range" min={Math.ceil(from)} max={Math.floor(to)} step={1} value={x} onChange={(e) => setX(+e.target.value)} />
        </label>
      )}
    </div>
  )
}

// ---------------------------------------------------------------- conjuntos

const SAMPLES: { tex: string; label: string; in: ('N' | 'Z' | 'Q' | 'I' | 'R')[] }[] = [
  { tex: '3', label: '3', in: ['N', 'Z', 'Q', 'R'] },
  { tex: '0', label: '0', in: ['Z', 'Q', 'R'] },
  { tex: '-2', label: '-2', in: ['Z', 'Q', 'R'] },
  { tex: '\\frac12', label: '1/2', in: ['Q', 'R'] },
  { tex: '0.\\overline{3}', label: '0.333…', in: ['Q', 'R'] },
  { tex: '\\sqrt2', label: '√2', in: ['I', 'R'] },
  { tex: '\\pi', label: 'π', in: ['I', 'R'] },
]
const FAMILY: Record<string, string> = { N: 'natural', Z: 'entero', Q: 'racional', I: 'irracional', R: 'real' }

export function SetsDiagram({ mode }: { mode: 'numbers' | 'venn' }) {
  return mode === 'numbers' ? <NumberSets /> : <Venn />
}

function NumberSets() {
  const [pick, setPick] = useState(0)
  const s = SAMPLES[pick]
  const on = (k: 'N' | 'Z' | 'Q' | 'I' | 'R') => s.in.includes(k)
  const box = (k: 'N' | 'Z' | 'Q' | 'I' | 'R', x: number, y: number, w: number, h: number, name: string) => (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={22} style={{ fill: on(k) ? 'var(--mod-tint)' : 'transparent', stroke: on(k) ? BLUE : 'var(--border)' }} strokeWidth={on(k) ? 3 : 1.5} fillOpacity={0.55} />
      <text x={x + 12} y={y + 24} className="pc-txt pc-big" fontWeight={700}>{name}</text>
    </g>
  )
  return (
    <div className="pc-fig">
      <svg viewBox="0 0 640 300" role="img" aria-label={`El número ${s.label} es ${s.in.map((k) => FAMILY[k]).join(', ')}`}>
        {box('R', 6, 6, 628, 288, 'ℝ  reales')}
        {box('Q', 22, 40, 380, 240, 'ℚ  racionales')}
        {box('Z', 40, 76, 260, 190, 'ℤ  enteros')}
        {box('N', 58, 112, 150, 140, 'ℕ  naturales')}
        {box('I', 420, 40, 196, 240, '𝕀  irracionales')}
        <text x={120} y={200} textAnchor="middle" className="pc-txt">1, 2, 3…</text>
        <text x={250} y={180} textAnchor="middle" className="pc-txt">0, −1, −2…</text>
        <text x={350} y={150} textAnchor="middle" className="pc-txt">½, 0.25</text>
        <text x={518} y={170} textAnchor="middle" className="pc-txt">√2, π, e</text>
      </svg>
      <div className="pc-chips" role="group" aria-label="Elige un número">
        {SAMPLES.map((x, i) => (
          <button key={x.label} className={`chip${i === pick ? ' is-on' : ''}`} aria-pressed={i === pick} onClick={() => setPick(i)}>
            <Inline>{`$${x.tex}$`}</Inline>
          </button>
        ))}
      </div>
      <p className="pc-say">
        <Inline>{`$${s.tex}$ es ${s.in.map((k) => FAMILY[k]).join(', ')}.`}</Inline>
      </p>
    </div>
  )
}

function Venn() {
  const [op, setOp] = useState<'union' | 'inter' | 'diff'>('union')
  const A = [1, 2, 3, 4]
  const B = [3, 4, 5]
  const res = op === 'union' ? [1, 2, 3, 4, 5] : op === 'inter' ? [3, 4] : [1, 2]
  const fillA = op !== 'inter' ? 'var(--mod-tint)' : 'transparent'
  const fillB = op === 'union' ? 'var(--mod-tint)' : 'transparent'
  return (
    <div className="pc-fig">
      <svg viewBox="0 0 640 260" role="img" aria-label={`Diagrama de Venn: ${op === 'union' ? 'unión' : op === 'inter' ? 'intersección' : 'diferencia'}`}>
        <defs>
          <clipPath id="pc-clipA">
            <circle cx={260} cy={130} r={110} />
          </clipPath>
        </defs>
        <circle cx={260} cy={130} r={110} style={{ fill: fillA, stroke: BLUE }} strokeWidth={3} fillOpacity={0.8} />
        <circle cx={380} cy={130} r={110} style={{ fill: fillB, stroke: RED }} strokeWidth={3} fillOpacity={0.8} />
        {op === 'diff' && <circle cx={380} cy={130} r={110} style={{ fill: 'var(--card)' }} clipPath="url(#pc-clipA)" />}
        {op === 'inter' && <circle cx={380} cy={130} r={110} style={{ fill: 'var(--mod-tint)' }} clipPath="url(#pc-clipA)" />}
        <circle cx={260} cy={130} r={110} style={{ fill: 'none', stroke: BLUE }} strokeWidth={3} />
        <circle cx={380} cy={130} r={110} style={{ fill: 'none', stroke: RED }} strokeWidth={3} />
        <text x={180} y={34} className="pc-txt pc-big" style={{ fill: BLUE }} fontWeight={700}>A</text>
        <text x={450} y={34} className="pc-txt pc-big" style={{ fill: RED }} fontWeight={700}>B</text>
        <text x={205} y={120} className="pc-txt pc-big">1</text>
        <text x={215} y={165} className="pc-txt pc-big">2</text>
        <text x={315} y={120} className="pc-txt pc-big">3</text>
        <text x={315} y={165} className="pc-txt pc-big">4</text>
        <text x={420} y={140} className="pc-txt pc-big">5</text>
      </svg>
      <div className="pc-chips" role="group" aria-label="Operación">
        {(
          [
            ['union', 'A\\cup B'],
            ['inter', 'A\\cap B'],
            ['diff', 'A\\setminus B'],
          ] as const
        ).map(([k, tex]) => (
          <button key={k} className={`chip${op === k ? ' is-on' : ''}`} aria-pressed={op === k} onClick={() => setOp(k)}>
            <Inline>{`$${tex}$`}</Inline>
          </button>
        ))}
      </div>
      <p className="pc-say">
        <Inline>{`$A=\\{${A.join(',')}\\}$, $B=\\{${B.join(',')}\\}$: el resultado es $\\{${res.join(',')}\\}$.`}</Inline>
      </p>
    </div>
  )
}

// ---------------------------------------------------------------- barras de fracciones

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a))

function Bar({ n, d, y, color, label, W = 520 }: { n: number; d: number; y: number; color: string; label: string; W?: number }) {
  const x0 = 100
  const w = W / d
  return (
    <g>
      <text x={x0 - 12} y={y + 22} textAnchor="end" className="pc-txt pc-big">{label}</text>
      {Array.from({ length: d }, (_, i) => (
        <rect key={i} x={x0 + i * w} y={y} width={w} height={32} style={{ fill: i < n ? color : 'var(--card)', stroke: 'var(--text)' }} strokeWidth={1.2} fillOpacity={i < n ? 0.75 : 1} />
      ))}
    </g>
  )
}

export function FractionBars({ a, b, op }: { a: [number, number]; b: [number, number]; op: '+' | '-' }) {
  const [step, setStep] = useState(0)
  const m = (a[1] * b[1]) / gcd(a[1], b[1])
  const A = a[0] * (m / a[1])
  const B = b[0] * (m / b[1])
  const R = op === '+' ? A + B : A - B
  const g = gcd(R, m)
  return (
    <div className="pc-fig">
      <svg viewBox={`0 0 640 ${step > 1 ? 210 : 110}`} role="img" aria-label={`Fracciones ${a[0]}/${a[1]} y ${b[0]}/${b[1]} con denominador común ${m}`}>
        <Bar n={step ? A : a[0]} d={step ? m : a[1]} y={14} color={BLUE} label={step ? `${A}/${m}` : `${a[0]}/${a[1]}`} />
        <Bar n={step ? B : b[0]} d={step ? m : b[1]} y={64} color={RED} label={step ? `${B}/${m}` : `${b[0]}/${b[1]}`} />
        {step > 1 && <Bar n={R} d={m} y={130} color={GREEN} label={`${R}/${m}`} />}
        {step > 1 && <text x={100} y={194} className="pc-txt">{`${op === '+' ? 'Suma' : 'Resta'}: ${A} ${op} ${B} = ${R} pedazos de 1/${m}`}{g > 1 ? `  (= ${R / g}/${m / g})` : ''}</text>}
      </svg>
      <div className="pc-chips">
        <button className="btn" onClick={() => setStep((step + 1) % 3)}>
          {step === 0 ? `Partir las dos en ${m} pedazos (MCM)` : step === 1 ? `${op === '+' ? 'Sumar' : 'Restar'} los pedazos` : 'Volver a empezar'}
        </button>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- árbol de factores

interface Node {
  n: number
  kids?: [Node, Node]
}
function tree(n: number): Node {
  for (let p = 2; p * p <= n; p++) if (n % p === 0) return { n, kids: [{ n: p }, tree(n / p)] }
  return { n }
}
const leaves = (t: Node): number[] => (t.kids ? [...leaves(t.kids[0]), ...leaves(t.kids[1])] : [t.n])
const powers = (n: number) => {
  const m = new Map<number, number>()
  for (const p of leaves(tree(n))) m.set(p, (m.get(p) ?? 0) + 1)
  return m
}
const powTex = (m: Map<number, number>) => [...m].map(([p, k]) => (k > 1 ? `${p}^{${k}}` : `${p}`)).join('\\cdot ')

function TreeView({ t }: { t: Node }) {
  return (
    <div className="pc-tree">
      <span className={`pc-node${t.kids ? '' : ' is-prime'}`}>{t.n}</span>
      {t.kids && (
        <div className="pc-kids">
          <TreeView t={t.kids[0]} />
          <TreeView t={t.kids[1]} />
        </div>
      )}
    </div>
  )
}

export function FactorTree({ n, m }: { n: number; m?: number }) {
  const [a, setA] = useState(n)
  const [b] = useState(m)
  const ta = useMemo(() => tree(a), [a])
  const pa = powers(a)
  const both = b ? powers(b) : null
  let gcdTex = '', lcmTex = ''
  if (both) {
    const keys = [...new Set([...pa.keys(), ...both.keys()])].sort((x, y) => x - y)
    const g = new Map<number, number>(), l = new Map<number, number>()
    for (const p of keys) {
      const k1 = pa.get(p) ?? 0, k2 = both.get(p) ?? 0
      if (Math.min(k1, k2)) g.set(p, Math.min(k1, k2))
      l.set(p, Math.max(k1, k2))
    }
    const val = (mm: Map<number, number>) => [...mm].reduce((s, [p, k]) => s * p ** k, 1)
    gcdTex = `\\text{MCD}=${powTex(g) || '1'}=${val(g)}`
    lcmTex = `\\text{MCM}=${powTex(l)}=${val(l)}`
  }
  return (
    <div className="pc-fig">
      <div className="pc-trees">
        <TreeView t={ta} />
        {b && <TreeView t={tree(b)} />}
      </div>
      <p className="pc-say">
        <Inline>{`$${a}=${powTex(pa)}$${b ? ` y $${b}=${powTex(both!)}$` : ''}`}</Inline>
      </p>
      {b && (
        <p className="pc-say">
          <Inline>{`$${gcdTex}$ (comunes, exponente menor) · $${lcmTex}$ (todos, exponente mayor)`}</Inline>
        </p>
      )}
      {!b && (
        <label className="pc-slider">
          Prueba otro número:
          <input type="number" min={2} max={10000} value={a} onChange={(e) => setA(Math.max(2, Math.min(10000, Math.floor(+e.target.value) || 2)))} />
        </label>
      )}
    </div>
  )
}

// ---------------------------------------------------------------- valor posicional

const PLACES = ['unidades', 'decenas', 'centenas', 'miles', 'decenas de mil', 'centenas de mil']

export function PlaceValue({ n }: { n: number }) {
  const [v, setV] = useState(n)
  const digits = String(v).split('').map(Number)
  const k = digits.length
  return (
    <div className="pc-fig">
      <table className="pc-table pc-place">
        <thead>
          <tr>{digits.map((_, i) => <th key={i}>{PLACES[k - 1 - i]}</th>)}</tr>
        </thead>
        <tbody>
          <tr className="pc-digits">{digits.map((d, i) => <td key={i}>{d}</td>)}</tr>
          <tr>{digits.map((d, i) => <td key={i}><Inline>{`$${d}\\cdot10^{${k - 1 - i}}$`}</Inline></td>)}</tr>
          <tr>{digits.map((d, i) => <td key={i}>{(d * 10 ** (k - 1 - i)).toLocaleString('es')}</td>)}</tr>
        </tbody>
      </table>
      <p className="pc-say">
        <Inline>{`$${v}=${digits.map((d, i) => d * 10 ** (k - 1 - i)).filter(Boolean).join('+')}$`}</Inline>
      </p>
      <label className="pc-slider">
        Escribe otro número:
        <input type="number" min={1} max={999999} value={v} onChange={(e) => setV(Math.max(1, Math.min(999999, Math.floor(+e.target.value) || 1)))} />
      </label>
    </div>
  )
}

