/* Qué significa cada color del 3D. */
import { SURFACES } from '../engine/finalboss'
import type { Axis } from '../engine/finalboss'
import { DEPTH } from '../solid/scene'
import type { ColorMode } from '../solid/scene'

export function SolidLegend({ axis, colors }: { axis: Axis; colors: ColorMode }) {
  if (colors === 'uno') return null
  if (colors === 'fondo')
    return (
      <p className="fb-legend">
        <span>Cerca del eje</span>
        <i className="fb-ramp" style={{ background: `linear-gradient(90deg, ${DEPTH.join(', ')})` }} />
        <span>Lejos del eje</span>
      </p>
    )
  return (
    <ul className="fb-legend">
      {SURFACES[axis].map(([source, text]) => (
        <li key={source}>
          <i className={`fb-dot fb-dot-${source}`} />
          {text}
        </li>
      ))}
    </ul>
  )
}
