/* Curvas de nivel de z = f(x, y): los puntos donde la altura vale lo mismo. Cuadrícula de cuadrados («marching squares»)
   con interpolación lineal en cada lado. */

export type Segment = [x0: number, y0: number, x1: number, y1: number]

export function contourSegments(f: (x: number, y: number) => number, [x0, x1]: [number, number], [y0, y1]: [number, number], level: number, n = 90): Segment[] {
  const out: Segment[] = []
  const dx = (x1 - x0) / n
  const dy = (y1 - y0) / n
  // Valores de la rejilla, calculados una sola vez.
  const grid: number[][] = []
  for (let j = 0; j <= n; j++) {
    const row: number[] = []
    for (let i = 0; i <= n; i++) row.push(f(x0 + dx * i, y0 + dy * j))
    grid.push(row)
  }
  const cross = (xa: number, ya: number, va: number, xb: number, yb: number, vb: number): [number, number] | null => {
    if ((va - level) * (vb - level) > 0) return null
    if (va === vb) return null
    const t = (level - va) / (vb - va)
    return [xa + (xb - xa) * t, ya + (yb - ya) * t]
  }
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const a = grid[j][i]
      const b = grid[j][i + 1]
      const c = grid[j + 1][i + 1]
      const d = grid[j + 1][i]
      if (![a, b, c, d].every(Number.isFinite)) continue
      const xa = x0 + dx * i
      const ya = y0 + dy * j
      const xb = xa + dx
      const yb = ya + dy
      // Lados: abajo (a–b), derecha (b–c), arriba (d–c), izquierda (a–d).
      const e0 = cross(xa, ya, a, xb, ya, b)
      const e1 = cross(xb, ya, b, xb, yb, c)
      const e2 = cross(xa, yb, d, xb, yb, c)
      const e3 = cross(xa, ya, a, xa, yb, d)
      const pts = [e0, e1, e2, e3].filter((p): p is [number, number] => p !== null)
      if (pts.length === 2) out.push([pts[0][0], pts[0][1], pts[1][0], pts[1][1]])
      else if (pts.length === 4) {
        // Caso ambiguo: el valor del centro decide cómo se unen.
        const centre = (a + b + c + d) / 4
        const pairs: [[number, number], [number, number]][] = (centre - level) * (a - level) > 0 ? [[e0!, e3!], [e1!, e2!]] : [[e0!, e1!], [e2!, e3!]]
        for (const [p, q] of pairs) out.push([p[0], p[1], q[0], q[1]])
      }
    }
  return out
}

/** Valores de nivel «redondos» entre el mínimo y el máximo (sin los extremos). */
export function levelsBetween(lo: number, hi: number, count = 8): number[] {
  if (!(hi - lo > 1e-12)) return []
  const raw = (hi - lo) / (count + 1)
  const p = 10 ** Math.floor(Math.log10(raw))
  const m = raw / p
  const step = (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p
  const out: number[] = []
  for (let v = Math.ceil(lo / step) * step; v < hi - step * 0.01; v += step) if (v > lo + step * 0.01) out.push(Number(v.toFixed(10)))
  return out
}
