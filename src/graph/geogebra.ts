/* Los mismos dibujos como órdenes de GeoGebra (en inglés, como pide su API), para pegarlas en geogebra.org/3d. */

/** Una expresión de mathjs en la sintaxis de GeoGebra. */
export const ggb = (expr: string) =>
  expr
    .replace(/\blog\(/g, 'ln(')
    .replace(/\bsign\(/g, 'sgn(')
    .replace(/\s+/g, '')

export function planeCommands(curves: { inverse: boolean; expr: string }[]): string[] {
  return curves.map((c, i) => (c.inverse ? `c${i + 1}: x = ${ggb(c.expr.replace(/\by\b/g, 'y'))}` : `f${i + 1}(x) = ${ggb(c.expr)}`))
}

export interface SolidInput {
  /** Variable de integración: x (franjas verticales) o y (horizontales). */
  variable: 'x' | 'y'
  top: string
  bottom: string
  from: string
  to: string
  /** Eje de giro: horizontal (y = c) o vertical (x = c). */
  axis: { horizontal: boolean; c: number }
}

/** Una curva (X(u), Y(u)) girada alrededor del eje: es la superficie que ella genera. */
function revolved(X: string, Y: string, { horizontal, c }: SolidInput['axis'], u: string, from: string, to: string): string {
  const k = c === 0 ? '' : `${c}`
  if (horizontal) {
    const r = c === 0 ? `(${Y})` : `((${Y})-${k})`
    return `Surface(${X}, ${k ? `${k}+` : ''}${r}*cos(v), -${r}*sin(v), ${u}, ${from}, ${to}, v, 0, 2pi)`
  }
  const r = c === 0 ? `(${X})` : `((${X})-${k})`
  return `Surface(${k ? `${k}+` : ''}${r}*cos(v), ${Y}, -${r}*sin(v), ${u}, ${from}, ${to}, v, 0, 2pi)`
}

export function solidCommands(s: SolidInput): string[] {
  const top = ggb(s.top)
  const bottom = ggb(s.bottom || '0')
  const pair = (f: string): [string, string] => (s.variable === 'x' ? ['u', f.replace(/\bx\b/g, 'u')] : [f.replace(/\by\b/g, 'u'), 'u'])
  const [tx, ty] = pair(top)
  const [bx, by] = pair(bottom)
  const plane = s.variable === 'x' ? ['Curve(u, ' + ty + ', u, ' + s.from + ', ' + s.to + ')', 'Curve(u, ' + by + ', u, ' + s.from + ', ' + s.to + ')'] : ['Curve(' + tx + ', u, u, ' + s.from + ', ' + s.to + ')', 'Curve(' + bx + ', u, u, ' + s.from + ', ' + s.to + ')']
  return [
    `top = ${plane[0]}`,
    `bottom = ${plane[1]}`,
    `outer = ${revolved(tx, ty, s.axis, 'u', s.from, s.to)}`,
    `inner = ${revolved(bx, by, s.axis, 'u', s.from, s.to)}`,
  ]
}

export const surfaceCommands = (expr: string): string[] => [`f(x, y) = ${ggb(expr)}`]

export function parametricCommands(kind: 'curva' | 'superficie', x: string, y: string, z: string, ranges: string[]): string[] {
  const [X, Y, Z] = [x, y, z].map((e) => ggb(e || '0'))
  return kind === 'curva'
    ? [`c = Curve(${X}, ${Y}, ${Z}, t, ${ranges[0]}, ${ranges[1]})`]
    : [`s = Surface(${X}, ${Y}, ${Z}, u, ${ranges[0]}, ${ranges[1]}, v, ${ranges[2]}, ${ranges[3]})`]
}
