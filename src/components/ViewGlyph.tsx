/* El dibujo de una vista: un cubo con los ejes x, y, z, proyectado con la misma dirección de cámara que usa el escenario
   (`viewDirection`). Así el icono muestra lo que de verdad se verá: qué caras quedan al frente y hacia dónde apunta cada eje. */
import { viewDirection } from '../graph/views'
import type { ViewId } from '../graph/views'

type V3 = [number, number, number]

const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const norm = (a: V3): V3 => {
  const l = Math.hypot(...a) || 1
  return [a[0] / l, a[1] / l, a[2] / l]
}

/** Las seis caras del cubo [-1, 1]³: normal, cuatro esquinas en orden y su tono. Las caras +x (azul) y +z (tinta)
    tienen color propio: según la vista quedan a un lado u otro, y así las cuatro isométricas no se confunden. */
const FACES: { n: V3; corners: V3[]; tone: 'top' | 'px' | 'pz' | 'back' }[] = [
  { n: [0, 1, 0], corners: [[-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1]], tone: 'top' },
  { n: [0, -1, 0], corners: [[-1, -1, -1], [-1, -1, 1], [1, -1, 1], [1, -1, -1]], tone: 'back' },
  { n: [1, 0, 0], corners: [[1, -1, -1], [1, -1, 1], [1, 1, 1], [1, 1, -1]], tone: 'px' },
  { n: [-1, 0, 0], corners: [[-1, -1, -1], [-1, 1, -1], [-1, 1, 1], [-1, -1, 1]], tone: 'back' },
  { n: [0, 0, 1], corners: [[-1, -1, 1], [-1, 1, 1], [1, 1, 1], [1, -1, 1]], tone: 'pz' },
  { n: [0, 0, -1], corners: [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1]], tone: 'back' },
]

const AXES: { dir: V3; name: string }[] = [
  { dir: [1, 0, 0], name: 'x' },
  { dir: [0, 1, 0], name: 'y' },
  { dir: [0, 0, 1], name: 'z' },
]

const W = 76
const H = 62
const S = 12 // medio lado del cubo en el dibujo (con los ejes y sus letras cabe en el marco)

/** Proyección ortográfica con la base de la cámara de three.js: z hacia quien mira, x a la derecha, arriba es +y. */
function camera(view: ViewId) {
  const z = norm(viewDirection(view) as V3)
  const x = norm(cross([0, 1, 0], z))
  const y = cross(z, x)
  const at = (p: V3): [number, number] => [W / 2 + dot(p, x) * S, H / 2 - dot(p, y) * S]
  return { z, at }
}

export function ViewGlyph({ view }: { view: ViewId }) {
  const { z, at } = camera(view)
  const pt = (p: V3) => at(p).map((c) => c.toFixed(1)).join(',')
  // Las caras que miran hacia la cámara, de la más inclinada a la más de frente (la de frente se pinta encima).
  const shown = FACES.filter((f) => dot(f.n, z) > 0.02).sort((a, b) => dot(a.n, z) - dot(b.n, z))
  return (
    <svg className="view-glyph" viewBox={`0 0 ${W} ${H}`} width={W} height={H} aria-hidden="true">
      {/* Los ejes que salen por detrás del cubo van primero (punteados): el cubo los tapa en parte. */}
      {AXES.filter((a) => dot(a.dir, z) < -0.02).map((a) => (
        <Axis key={a.name} a={a} at={at} hidden />
      ))}
      {shown.map((f, i) => (
        <polygon key={i} points={f.corners.map(pt).join(' ')} className={`vg-face vg-${f.tone}`} />
      ))}
      {AXES.filter((a) => dot(a.dir, z) >= -0.02).map((a) => (
        <Axis key={a.name} a={a} at={at} toward={dot(a.dir, z) > 0.98} />
      ))}
    </svg>
  )
}

/** Un eje desde la cara del cubo hasta afuera, con su letra. Si apunta a quien mira, es un punto en un círculo (⊙). */
function Axis({ a, at, hidden, toward }: { a: { dir: V3; name: string }; at: (p: V3) => [number, number]; hidden?: boolean; toward?: boolean }) {
  const from = at(a.dir)
  const to = at([a.dir[0] * 1.8, a.dir[1] * 1.8, a.dir[2] * 1.8])
  const label = at([a.dir[0] * 2.25, a.dir[1] * 2.25, a.dir[2] * 2.25])
  if (toward) {
    return (
      <g className="vg-axis">
        <circle cx={from[0]} cy={from[1]} r={3.6} className="vg-toward" />
        <circle cx={from[0]} cy={from[1]} r={0.9} className="vg-dot" />
        <text x={from[0] + 7} y={from[1] - 6} className="vg-label">
          {a.name}
        </text>
      </g>
    )
  }
  return (
    <g className={hidden ? 'vg-axis is-hidden' : 'vg-axis'}>
      <line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} />
      <text x={label[0]} y={label[1]} className="vg-label" textAnchor="middle" dominantBaseline="central">
        {a.name}
      </text>
    </g>
  )
}
