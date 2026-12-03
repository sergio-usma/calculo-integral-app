/* Gráfica fija en SVG, descrita con datos: sirve igual en pantalla y en papel (vectorial, nítida a
   cualquier tamaño). Corta la curva en las asíntotas en vez de unir los dos lados con una raya. */
import { useId } from 'react'
import type { AreaInfo, Plot } from '../engine/types'
import { fn } from '../engine/util'

export interface PlotCurve {
  /** Expresión mathjs en x. */
  expr: string
  color: string
  dashed?: boolean
  /** Rótulo en LaTeX para la leyenda. */
  label?: string
  /** Solo se dibuja en este tramo. */
  domain?: [number, number]
}

export interface PlotSpec {
  view: [x0: number, x1: number, y0: number, y1: number]
  curves: PlotCurve[]
  /** Región sombreada entre dos curvas. */
  regions?: { a: number; b: number; top: string; bottom: string; color?: string }[]
  points?: { x: number; y: number; label?: string; open?: boolean }[]
  /** Rectas verticales (asíntotas, x = a). */
  vlines?: { x: number; label?: string; color?: string; dashed?: boolean }[]
  note?: string
}

/** Unidades del dibujo por milímetro de papel: con 18 unidades, los números miden 10 pt impresos. */
const PER_MM = 5
const PAD = { l: 46, r: 16, t: 14, b: 34 }

/** Paso «redondo» para las marcas de los ejes. */
export function niceStep(range: number, target = 8): number {
  const raw = range / target
  const p = 10 ** Math.floor(Math.log10(raw))
  const m = raw / p
  return (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * p
}

const ticks = (a: number, b: number, target: number) => {
  const s = niceStep(b - a, target)
  const out: number[] = []
  for (let v = Math.ceil(a / s) * s; v <= b + 1e-9; v += s) out.push(Math.round(v / s) * s)
  return out
}

const fmt = (v: number) => (Math.abs(v) < 1e-9 ? '0' : String(Number(v.toFixed(2))).replace('-', '−'))

/** Trazos de una curva: se corta donde no está definida o donde salta (asíntota). */
export function tracePaths(f: (x: number) => number, x0: number, x1: number, y0: number, y1: number, n = 480): [number, number][][] {
  const span = y1 - y0
  const lo = y0 - 2 * span
  const hi = y1 + 2 * span
  const paths: [number, number][][] = []
  let cur: [number, number][] = []
  let prev: number | null = null
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n
    let y: number
    try {
      y = f(x)
    } catch {
      y = NaN
    }
    const ok = Number.isFinite(y)
    const jump = ok && prev !== null && Math.abs(y - prev) > span * 1.5
    if (!ok || jump) {
      if (cur.length > 1) paths.push(cur)
      cur = []
    }
    if (ok) cur.push([x, Math.max(lo, Math.min(hi, y))])
    prev = ok ? y : null
  }
  if (cur.length > 1) paths.push(cur)
  return paths
}

const safe = (expr: string) => {
  try {
    return fn(expr)
  } catch {
    return () => NaN
  }
}

/** `widthMm` es el ancho impreso: de él dependen las unidades del dibujo, para que la letra nunca baje de 10 pt. */
export function PlotSvg({ spec, label, widthMm = 120 }: { spec: PlotSpec; label: string; widthMm?: number }) {
  const W = Math.round(widthMm * PER_MM)
  const [x0, x1, y0, y1] = spec.view
  // Alto según la ventana, sin deformar demasiado: entre 45 % y 72 % del ancho (una gráfica no se queda sola en una hoja).
  const ratio = Math.max(0.45, Math.min(0.72, (y1 - y0) / (x1 - x0)))
  const H = Math.round(W * ratio)
  const sx = (x: number) => PAD.l + ((x - x0) / (x1 - x0)) * (W - PAD.l - PAD.r)
  const sy = (y: number) => H - PAD.b - ((y - y0) / (y1 - y0)) * (H - PAD.t - PAD.b)
  const id = `pl${useId().replace(/[^\w-]/g, '')}`
  const d = (pts: [number, number][]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${sx(x).toFixed(1)} ${sy(y).toFixed(1)}`).join('')
  const xt = ticks(x0, x1, Math.max(4, Math.round(widthMm / 15)))
  const yt = ticks(y0, y1, Math.max(4, Math.round((widthMm * ratio) / 15)))
  const ax = Math.max(x0, Math.min(x1, 0))
  const ay = Math.max(y0, Math.min(y1, 0))
  const regions = (spec.regions ?? []).map((r) => {
    const top = safe(r.top)
    const bot = safe(r.bottom)
    const n = 120
    const up: [number, number][] = []
    const down: [number, number][] = []
    for (let i = 0; i <= n; i++) {
      const x = r.a + ((r.b - r.a) * i) / n
      up.push([x, top(x)])
      down.push([x, bot(x)])
    }
    return { d: d([...up, ...down.reverse()].filter(([, y]) => Number.isFinite(y))) + 'Z', color: r.color }
  })
  return (
    <svg className="pl" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} style={{ ['--pl-w' as string]: `${widthMm}mm` }}>
      <defs>
        <clipPath id={id}>
          <rect x={PAD.l} y={PAD.t} width={W - PAD.l - PAD.r} height={H - PAD.t - PAD.b} />
        </clipPath>
      </defs>
      {xt.map((x) => <line key={`gx${x}`} className="pl-grid" x1={sx(x)} x2={sx(x)} y1={PAD.t} y2={H - PAD.b} />)}
      {yt.map((y) => <line key={`gy${y}`} className="pl-grid" x1={PAD.l} x2={W - PAD.r} y1={sy(y)} y2={sy(y)} />)}
      <g clipPath={`url(#${id})`}>
        {regions.map((r, i) => <path key={i} className="pl-region" d={r.d} style={r.color ? { fill: r.color } : undefined} />)}
        {(spec.vlines ?? []).map((v) => (
          <line key={`v${v.x}`} className="pl-vline" x1={sx(v.x)} x2={sx(v.x)} y1={PAD.t} y2={H - PAD.b} style={v.color ? { stroke: v.color } : undefined} strokeDasharray={v.dashed === false ? undefined : '7 6'} />
        ))}
        {spec.curves.map((c, i) => {
          const [a, b] = c.domain ?? [x0, x1]
          return tracePaths(safe(c.expr), Math.max(a, x0), Math.min(b, x1), y0, y1).map((pts, k) => (
            <path key={`${i}-${k}`} className="pl-curve" d={d(pts)} style={{ stroke: c.color }} strokeDasharray={c.dashed ? '9 7' : undefined} />
          ))
        })}
      </g>
      <line className="pl-axis" x1={PAD.l} x2={W - PAD.r} y1={sy(ay)} y2={sy(ay)} />
      <line className="pl-axis" x1={sx(ax)} x2={sx(ax)} y1={PAD.t} y2={H - PAD.b} />
      {xt.map((x) => (
        <text key={`tx${x}`} className="pl-tick" x={sx(x)} y={H - PAD.b + 24} textAnchor="middle">{fmt(x)}</text>
      ))}
      {yt.map((y) => (
        <text key={`ty${y}`} className="pl-tick" x={PAD.l - 7} y={sy(y) + 6} textAnchor="end">{fmt(y)}</text>
      ))}
      {(spec.vlines ?? []).filter((v) => v.label).map((v) => (
        <text key={`vl${v.x}`} className="pl-label" x={sx(v.x) + 6} y={PAD.t + 20}>{v.label}</text>
      ))}
      {(spec.points ?? []).filter((p) => p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1).map((p) => (
        <g key={`p${p.x},${p.y}`}>
          <circle className={p.open ? 'pl-point pl-open' : 'pl-point'} cx={sx(p.x)} cy={sy(p.y)} r={6} />
          {p.label && <text className="pl-label" x={sx(p.x) + (sx(p.x) > W - 120 ? -9 : 9)} y={sy(p.y) + (sy(p.y) < PAD.t + 24 ? 20 : -9)} textAnchor={sx(p.x) > W - 120 ? 'end' : 'start'}>{p.label}</text>}
        </g>
      ))}
    </svg>
  )
}

// ---------------------------------------------------------------- de los datos de cada ejercicio

const INK: Record<Plot['curves'][number]['color'], string> = { blue: '#1f5fa8', red: '#c0392b', green: '#2c6e3f' }

export const plotFromPlot = (p: Plot): PlotSpec => ({
  view: p.view,
  curves: p.curves.map((c) => ({ expr: c.expr, color: INK[c.color], dashed: c.dashed, label: c.label?.replace(/^\$|\$$/g, '') })),
  points: p.points?.map((q) => ({ x: q.x, y: q.y, label: q.label })),
  note: p.note,
})

export const plotFromArea = (a: AreaInfo): PlotSpec => ({
  view: a.view,
  curves: a.curves.map((c) => ({ expr: c.expr, color: c.color, label: c.tex })),
  regions: a.regions.map((r) => ({ a: r.a, b: r.b, top: r.top, bottom: r.bottom, color: r.color })),
  points: a.points.map((q) => ({ x: q.x, y: q.y, label: q.label })),
  vlines: a.vline !== undefined ? [{ x: a.vline, dashed: true }] : undefined,
  note: a.note,
})
