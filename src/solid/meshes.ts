/* Geometría de revolución, sin dependencias de pantalla. El contorno plano se describe por tramos (cada uno,
   una curva o un lado): al girar, cada tramo barre su propia superficie, lisa por dentro y con arista entre tramos. */
import { ShapeUtils, Vector2 } from 'three'
import type { Axis } from '../engine/finalboss'

export interface Mesh {
  positions: number[]
  indices: number[]
}

export type Point = [number, number]

/** El punto (x, y) del plano después de girar θ alrededor del eje.
    El giro va hacia el fondo: así, a medio camino, lo que falta queda de cara a quien mira. */
export function rotate([x, y]: Point, axis: Axis, theta: number): [number, number, number] {
  return axis === 'x' ? [x, y * Math.cos(theta), -y * Math.sin(theta)] : [x * Math.cos(theta), y, -x * Math.sin(theta)]
}

/** Distancia de un punto del plano al eje de giro. */
export const radiusOf = ([x, y]: Point, axis: Axis) => Math.abs(axis === 'x' ? y : x)

const isFull = (angle: number) => angle >= 2 * Math.PI - 1e-6

/** Superficie que barre un tramo abierto al girar: una sola rejilla, así la luz la recorre sin facetas. */
export function sweep(path: Point[], axis: Axis, angle: number, segments = 96): Mesh {
  const total = isFull(angle) ? 2 * Math.PI : Math.max(0, angle)
  const steps = Math.max(1, Math.ceil((segments * total) / (2 * Math.PI)))
  const positions: number[] = []
  const indices: number[] = []
  const n = path.length
  for (let s = 0; s <= steps; s++) {
    const theta = (total * s) / steps
    for (const p of path) positions.push(...rotate(p, axis, theta))
  }
  for (let s = 0; s < steps; s++) {
    for (let k = 0; k < n - 1; k++) {
      const a = s * n + k
      const b = a + n
      indices.push(a, a + 1, b + 1, a, b + 1, b)
    }
  }
  return { positions, indices }
}

/** Las dos caras planas que quedan a la vista cuando el giro está incompleto. */
export function caps(outline: Point[], axis: Axis, angle: number): Mesh {
  const positions: number[] = []
  const indices: number[] = []
  if (isFull(angle) || angle <= 0) return { positions, indices }
  const faces = ShapeUtils.triangulateShape(outline.map(([x, y]) => new Vector2(x, y)), [])
  for (const [theta, flip] of [[0, true], [angle, false]] as const) {
    const base = positions.length / 3
    for (const p of outline) positions.push(...rotate(p, axis, theta))
    for (const [a, b, c] of faces) indices.push(base + a, base + (flip ? c : b), base + (flip ? b : c))
  }
  return { positions, indices }
}

/** Contorno cerrado a partir de sus tramos (el final de cada uno es el principio del siguiente). */
export const outlineOf = (paths: Point[][]): Point[] => paths.flatMap((p) => p.slice(0, -1))

export function merge(meshes: Mesh[]): Mesh {
  const positions: number[] = []
  const indices: number[] = []
  for (const m of meshes) {
    const base = positions.length / 3
    for (const v of m.positions) positions.push(v)
    for (const i of m.indices) indices.push(base + i)
  }
  return { positions, indices }
}

/** Superficie completa de un contorno cerrado; si no es la vuelta completa, lleva las dos tapas. */
export function revolve(outline: Point[], axis: Axis, angle: number, segments = 72): Mesh {
  const sides = outline.map((p, i) => sweep([p, outline[(i + 1) % outline.length]], axis, angle, segments))
  return merge([...sides, caps(outline, axis, angle)])
}

/** Volumen encerrado por una malla cerrada (teorema de la divergencia). Sirve para comprobar la geometría. */
export function meshVolume({ positions: p, indices }: Mesh): number {
  let v = 0
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = [indices[i] * 3, indices[i + 1] * 3, indices[i + 2] * 3]
    v +=
      p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) -
      p[a + 1] * (p[b] * p[c + 2] - p[b + 2] * p[c]) +
      p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c])
  }
  return Math.abs(v) / 6
}
