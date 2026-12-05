/* Curvas de nivel de z = f(x, y) vistas desde arriba, con el nivel del plano de corte resaltado. */
import { useMemo } from 'react'
import { contourSegments, levelsBetween } from '../graph/contours'
import type { Segment } from '../graph/contours'
import { ticks } from '../graph/views'
import { fmtRead } from '../engine/util'

interface Props {
  f: (x: number, y: number) => number
  x: [number, number]
  y: [number, number]
  zRange: [number, number]
  /** Nivel del plano de corte, si está activo. */
  cut: number | null
}

const W = 520

/** De azul (bajo) a rojo (alto), con el mismo recorrido para la leyenda. */
const hue = (t: number) => `hsl(${Math.round(220 - 220 * t)} 65% 45%)`

export function ContourPlot({ f, x, y, zRange, cut }: Props) {
  const [lo, hi] = zRange
  const levels = useMemo(() => levelsBetween(lo, hi, 9), [lo, hi])
  const lines = useMemo(() => levels.map((level) => ({ level, segs: contourSegments(f, x, y, level, 80) })), [f, x, y, levels])
  const highlighted = useMemo<Segment[]>(() => (cut === null ? [] : contourSegments(f, x, y, cut, 110)), [f, x, y, cut])
  const H = Math.round((W * (y[1] - y[0])) / (x[1] - x[0]))
  const height = Math.min(Math.max(H, 200), 760)
  const sx = (v: number) => ((v - x[0]) / (x[1] - x[0])) * W
  const sy = (v: number) => height - ((v - y[0]) / (y[1] - y[0])) * height
  const path = (segs: Segment[]) => segs.map(([a, b, c, d]) => `M${sx(a).toFixed(1)},${sy(b).toFixed(1)}L${sx(c).toFixed(1)},${sy(d).toFixed(1)}`).join('')
  const xt = ticks(x[0], x[1], 5)
  const yt = ticks(y[0], y[1], 5)
  return (
    <div className="contour">
      <svg viewBox={`0 0 ${W} ${height}`} role="img" aria-label="Curvas de nivel de la superficie vistas desde arriba">
        <rect width={W} height={height} className="g-bg" />
        {xt.map((t) => (
          <g key={`x${t}`}>
            <line x1={sx(t)} x2={sx(t)} y1={0} y2={height} className="g-grid" />
            <text x={sx(t)} y={height - 3} className="g-tick" textAnchor="middle">
              {t}
            </text>
          </g>
        ))}
        {yt.map((t) => (
          <g key={`y${t}`}>
            <line x1={0} x2={W} y1={sy(t)} y2={sy(t)} className="g-grid" />
            <text x={3} y={sy(t) - 3} className="g-tick">
              {t}
            </text>
          </g>
        ))}
        {x[0] < 0 && x[1] > 0 && <line x1={sx(0)} x2={sx(0)} y1={0} y2={height} className="g-axis" />}
        {y[0] < 0 && y[1] > 0 && <line x1={0} x2={W} y1={sy(0)} y2={sy(0)} className="g-axis" />}
        {lines.map(({ level, segs }) => (
          <path key={level} d={path(segs)} fill="none" stroke={hue((level - lo) / (hi - lo))} strokeWidth={1.8} />
        ))}
        {highlighted.length > 0 && <path d={path(highlighted)} fill="none" className="contour-cut" strokeWidth={3.4} />}
      </svg>
      <ul className="contour-legend" aria-label="Niveles">
        {levels.map((level) => (
          <li key={level}>
            <i style={{ background: hue((level - lo) / (hi - lo)) }} /> z = {level}
          </li>
        ))}
        {cut !== null && (
          <li>
            <i className="contour-cut-swatch" /> corte z = {fmtRead(cut)}
          </li>
        )}
      </ul>
    </div>
  )
}
