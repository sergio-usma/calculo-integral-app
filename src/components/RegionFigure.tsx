/* Dibujo plano de la región con su elemento de integración, como se haría a mano: misma escala en los dos ejes. */
import { SETUPS, parabola, slices } from '../engine/finalboss'
import type { Axis, Method, Rect } from '../engine/finalboss'

const U = 100
const X0 = -0.85
const X1 = 3.25
const Y0 = -0.85
const Y1 = 4.9
const sx = (x: number) => (x - X0) * U
const sy = (y: number) => (Y1 - y) * U

/** Posición del elemento con la que el dibujo se lee mejor. */
const FIGURE_AT: Record<Axis, Record<Method, number>> = {
  x: { arandelas: 1.1, capas: 2 },
  y: { arandelas: 2, capas: 1.25 },
}

const curve = Array.from({ length: 81 }, (_, i) => {
  const x = (2 * i) / 80
  return `${sx(x).toFixed(1)},${sy(parabola(x)).toFixed(1)}`
})
const REGION = `M${curve.join('L')}L${sx(2)},${sy(4)}Z`
const PARABOLA = `M${Array.from({ length: 101 }, (_, i) => {
  const x = (2.2 * i) / 100
  return `${sx(x).toFixed(1)},${sy(parabola(x)).toFixed(1)}`
}).join('L')}`

const box = (r: Rect) => ({ x: sx(r.x0), y: sy(r.y1), width: sx(r.x1) - sx(r.x0), height: sy(r.y0) - sy(r.y1) })

/** Medida con topes en los extremos y su nombre al lado. */
function Measure({ from, to, name, dx = 0, dy = 0 }: { from: [number, number]; to: [number, number]; name: string; dx?: number; dy?: number }) {
  const [x1, y1, x2, y2] = [sx(from[0]), sy(from[1]), sx(to[0]), sy(to[1])]
  const len = Math.hypot(x2 - x1, y2 - y1)
  if (len < 4) return null
  const [px, py] = [(-(y2 - y1) / len) * 7, ((x2 - x1) / len) * 7]
  return (
    <g className="fg-measure">
      <path d={`M${x1},${y1}L${x2},${y2}M${x1 - px},${y1 - py}L${x1 + px},${y1 + py}M${x2 - px},${y2 - py}L${x2 + px},${y2 + py}`} />
      <text x={(x1 + x2) / 2 + dx} y={(y1 + y2) / 2 + dy} textAnchor="middle">
        {name}
      </text>
    </g>
  )
}

export function RegionFigure({ axis, method = 'arandelas', element = false, n, label }: { axis?: Axis; method?: Method; element?: boolean; n?: number; label: string }) {
  const s = SETUPS[axis ?? 'x'][method]
  const at = FIGURE_AT[axis ?? 'x'][method]
  const w = 0.16
  const r = s.rect(at - w / 2, at + w / 2)
  const size = s.size(at)
  const midX = (r.x0 + r.x1) / 2
  const midY = (r.y0 + r.y1) / 2
  return (
    <svg className="fg" viewBox={`0 0 ${(X1 - X0) * U} ${(Y1 - Y0) * U}`} role="img" aria-label={label}>
      {[0, 0.5, 1, 1.5, 2, 2.5, 3].map((x) => (
        <line key={`x${x}`} className="fg-grid" x1={sx(x)} x2={sx(x)} y1={0} y2={sy(Y0)} />
      ))}
      {[1, 2, 3, 4].map((y) => (
        <line key={`y${y}`} className="fg-grid" x1={0} x2={sx(X1)} y1={sy(y)} y2={sy(y)} />
      ))}
      <path className="fg-region" d={REGION} />
      {n && slices(s, n).map((q, i) => <rect key={i} className="fg-slice" {...box(q)} />)}

      <line className="fg-axis" x1={0} x2={sx(X1) - 8} y1={sy(0)} y2={sy(0)} />
      <line className="fg-axis" x1={sx(0)} x2={sx(0)} y1={sy(Y0)} y2={8} />
      <text className="fg-name" x={sx(X1) - 16} y={sy(0) - 12}>X</text>
      <text className="fg-name" x={sx(0) + 12} y={20}>Y</text>
      {[1, 2].map((x) => (
        <text key={x} className="fg-tick" x={sx(x) - (x === 2 ? 10 : 0)} y={sy(0) + 24} textAnchor={x === 2 ? 'end' : 'middle'}>{x}</text>
      ))}
      {[1, 2, 3, 4].map((y) => (
        <text key={y} className="fg-tick" x={sx(0) - 12} y={sy(y) + 6} textAnchor="end">{y}</text>
      ))}

      <path className="fg-curve" d={PARABOLA} />
      <line className="fg-top" x1={sx(-0.5)} x2={sx(2.8)} y1={sy(4)} y2={sy(4)} />
      <line className="fg-side" x1={sx(2)} x2={sx(2)} y1={sy(-0.5)} y2={sy(4.55)} />
      <text className="fg-eq fg-eq-top" x={sx(2.15)} y={sy(4) - 12}>y = 4</text>
      <text className="fg-eq fg-eq-side" x={sx(2) + 10} y={sy(4.5)}>x = 2</text>
      <text className="fg-eq fg-eq-curve" x={sx(2.12)} y={sy(0.9)}>y = 4 − x²</text>
      {([[0, 4], [2, 4], [2, 0]] as const).map(([x, y]) => (
        <circle key={`${x}${y}`} className="fg-point" cx={sx(x)} cy={sy(y)} r={6} />
      ))}

      {axis && (
        <g className="fg-spin">
          {axis === 'x' ? (
            <>
              <line x1={0} x2={sx(X1) - 8} y1={sy(0)} y2={sy(0)} />
              {/* Flecha que rodea el eje de giro. */}
              <path d={`M${sx(2.78)},${sy(0.34)}a14,34 0 1 0 14,44`} />
              <path className="fg-head" d={`M${sx(2.78) + 15},${sy(0.34) + 34}l-9,12l15,2z`} />
              <text x={sx(2.5)} y={sy(-0.62)} textAnchor="middle">eje de giro</text>
            </>
          ) : (
            <>
              <line x1={sx(0)} x2={sx(0)} y1={sy(Y0)} y2={8} />
              <path d={`M${sx(0) - 34},${sy(4.5)}a34,14 0 1 0 44,-14`} />
              <path className="fg-head" d={`M${sx(0) + 10},${sy(4.5) - 14}l-14,-6l1,14z`} />
              <text x={sx(0) + 14} y={sy(-0.62)}>eje de giro</text>
            </>
          )}
        </g>
      )}

      {axis && element && (
        <>
          <rect className="fg-element" {...box(r)} />
          {s.variable === 'x' ? (
            <Measure from={[r.x0, r.y1 + 0.18]} to={[r.x1, r.y1 + 0.18]} name="dx" dy={-12} />
          ) : (
            <Measure from={[r.x1 + 0.2, r.y0]} to={[r.x1 + 0.2, r.y1]} name="dy" dx={26} dy={6} />
          )}
          {'R' in size ? (
            axis === 'x' ? (
              <>
                <Measure from={[0.5, 0]} to={[0.5, size.R]} name="R" dx={-18} />
                <Measure from={[r.x1 + 0.18, 0]} to={[r.x1 + 0.18, size.r]} name="r" dx={18} dy={60} />
              </>
            ) : (
              <>
                <Measure from={[0, r.y1 + 0.2]} to={[size.R, r.y1 + 0.2]} name="R" dy={-10} dx={30} />
                <Measure from={[0, r.y0 - 0.2]} to={[size.r, r.y0 - 0.2]} name="r" dy={28} />
              </>
            )
          ) : axis === 'x' ? (
            <>
              <Measure from={[midX, 0]} to={[midX, size.radius]} name="radio" dx={34} dy={50} />
              <Measure from={[r.x0, r.y1 + 0.2]} to={[r.x1, r.y1 + 0.2]} name="h" dy={-10} />
            </>
          ) : (
            <>
              <Measure from={[0, midY - 0.35]} to={[size.radius, midY - 0.35]} name="radio" dy={28} dx={-14} />
              <Measure from={[r.x1 + 0.18, r.y0]} to={[r.x1 + 0.18, r.y1]} name="h" dx={20} dy={6} />
            </>
          )}
        </>
      )}
    </svg>
  )
}
