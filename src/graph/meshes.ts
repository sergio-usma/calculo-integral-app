/* Mallas para el escenario 3D de «Graficar». Los números vienen en el sistema de las matemáticas (z hacia arriba);
   `toScene` los lleva al del dibujo (y hacia arriba). El sólido de revolución ya se calcula en el plano x–y del dibujo. */
import { caps, merge, sweep } from '../solid/meshes'
import type { Mesh, Point } from '../solid/meshes'
import { axisLine } from './revolution'
import type { AxisSpec, Region } from './revolution'

export type { Mesh, Point }
export type Vec = [number, number, number]

/** Del sistema de las matemáticas (x, y, z con z arriba) al del dibujo (y arriba). */
export const toScene = (x: number, y: number, z: number): Vec => [x, z, -y]

export interface Bounds {
  min: Vec
  max: Vec
}

export function boundsOf(positions: number[]): Bounds | null {
  if (!positions.length) return null
  const min: Vec = [Infinity, Infinity, Infinity]
  const max: Vec = [-Infinity, -Infinity, -Infinity]
  for (let i = 0; i < positions.length; i += 3)
    for (let k = 0; k < 3; k++) {
      min[k] = Math.min(min[k], positions[i + k])
      max[k] = Math.max(max[k], positions[i + k])
    }
  return { min, max }
}

// ------------------------------------------------------------------ sólido de revolución

const STEPS = 96

/** El contorno cerrado de la región, en el plano x–y, sin repetir el primer punto. */
export function outline(region: Region): Point[] {
  const { variable, from, to } = region
  const at = (t: number): [number, number] => {
    const a = region.hi(t)
    const b = region.lo(t)
    return [Math.max(a, b), Math.min(a, b)]
  }
  const ts = Array.from({ length: STEPS + 1 }, (_, i) => from + ((to - from) * i) / STEPS)
  const upper = ts.map((t): Point => (variable === 'x' ? [t, at(t)[0]] : [at(t)[0], t]))
  const lower = ts.map((t): Point => (variable === 'x' ? [t, at(t)[1]] : [at(t)[1], t])).reverse()
  const points = [...upper, ...lower]
  // Si las curvas se tocan en un extremo, el punto repetido sobra.
  return points.filter((p, i) => i === 0 || Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]) > 1e-9)
}

/** Lleva un punto del plano a un sistema donde el eje de giro es el eje X (horizontal) o el eje Y (vertical). */
const toAxis = (p: Point, horizontal: boolean, c: number): Point => (horizontal ? [p[0], p[1] - c] : [p[0] - c, p[1]])

/** Superficie completa del sólido (las caras de cada tramo y, si el giro no es completo, las dos tapas). */
export function solidMesh(region: Region, axisSpec: AxisSpec, angle: number): Mesh {
  const { horizontal, c } = axisLine(axisSpec)
  const frame = horizontal ? 'x' : 'y'
  const shape = outline(region).map((p) => toAxis(p, horizontal, c))
  const sides = shape.map((p, i) => sweep([p, shape[(i + 1) % shape.length]], frame, angle, 72))
  const mesh = merge([...sides, caps(shape, frame, angle)])
  // De vuelta a donde está el eje de verdad.
  for (let i = 0; i < mesh.positions.length; i += 3) mesh.positions[i + (horizontal ? 1 : 0)] += c
  return mesh
}

// ------------------------------------------------------------------ superficies

export interface SurfaceMesh extends Mesh {
  /** Rango de alturas (z) de lo que se dibujó. */
  zRange: [number, number] | null
  /** Cuántas casillas de la rejilla tienen valor. */
  cells: number
}

/** z = f(x, y) sobre un rectángulo. Donde no hay valor (o es enorme) queda un hueco. */
export function surfaceMesh(f: (x: number, y: number) => number, [x0, x1]: [number, number], [y0, y1]: [number, number], nx = 96, ny = 96, clip = 1e4): SurfaceMesh {
  const positions: number[] = []
  const zs: number[] = []
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const x = x0 + ((x1 - x0) * i) / nx
      const y = y0 + ((y1 - y0) * j) / ny
      const z = f(x, y)
      const ok = Number.isFinite(z) && Math.abs(z) <= clip
      zs.push(ok ? z : NaN)
      positions.push(...toScene(x, y, ok ? z : 0))
    }
  const indices: number[] = []
  let cells = 0
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i
      const b = a + 1
      const c = a + nx + 1
      const d = c + 1
      if (![a, b, c, d].every((k) => Number.isFinite(zs[k]))) continue
      indices.push(a, c, b, b, c, d)
      cells++
    }
  const valid = zs.filter(Number.isFinite)
  return { positions, indices, cells, zRange: valid.length ? [Math.min(...valid), Math.max(...valid)] : null }
}

/** Superficie paramétrica (x(u,v), y(u,v), z(u,v)). */
export function parametricSurfaceMesh(
  p: (u: number, v: number) => Vec, [u0, u1]: [number, number], [v0, v1]: [number, number], nu = 96, nv = 96, clip = 1e4,
): SurfaceMesh {
  const positions: number[] = []
  const ok: boolean[] = []
  const zs: number[] = []
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const [x, y, z] = p(u0 + ((u1 - u0) * i) / nu, v0 + ((v1 - v0) * j) / nv)
      const good = [x, y, z].every((q) => Number.isFinite(q) && Math.abs(q) <= clip)
      ok.push(good)
      if (good) zs.push(z)
      positions.push(...(good ? toScene(x, y, z) : [0, 0, 0]))
    }
  const indices: number[] = []
  let cells = 0
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i
      const b = a + 1
      const c = a + nu + 1
      const d = c + 1
      if (!(ok[a] && ok[b] && ok[c] && ok[d])) continue
      indices.push(a, c, b, b, c, d)
      cells++
    }
  return { positions, indices, cells, zRange: zs.length ? [Math.min(...zs), Math.max(...zs)] : null }
}

/** Una curva (x(t), y(t), z(t)) como lista de puntos; los saltos sin valor la parten en tramos. */
export function curvePoints(p: (t: number) => Vec, [t0, t1]: [number, number], n = 600, clip = 1e4): Vec[][] {
  const runs: Vec[][] = []
  let run: Vec[] = []
  for (let i = 0; i <= n; i++) {
    const [x, y, z] = p(t0 + ((t1 - t0) * i) / n)
    if ([x, y, z].every((q) => Number.isFinite(q) && Math.abs(q) <= clip)) run.push(toScene(x, y, z))
    else if (run.length) {
      runs.push(run)
      run = []
    }
  }
  if (run.length) runs.push(run)
  return runs.filter((r) => r.length > 1)
}
