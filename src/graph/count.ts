/* La escala del deslizador de elementos de integración: logarítmica, para que 1–16 tenga tanto recorrido como 16–80,
   con topes suaves en las cantidades de siempre. Pura, sin pantalla. */

/** Recorrido del deslizador: 0…SPAN. */
export const SPAN = 1000
/** Las cantidades donde el pulgar se pega (antes eran botones de un toque). */
export const STOPS = [1, 4, 8, 16, 32, 64]
/** A cuánto recorrido de un tope el pulgar se pega a él (1,5 %): suave, no esconde los vecinos (7 y 9 se alcanzan). */
const PULL = 15

/** Posición en el recorrido de una cantidad n (1…max). */
export function toT(n: number, max: number): number {
  if (max <= 1) return 0
  return Math.round((SPAN * Math.log(Math.max(1, n))) / Math.log(max))
}

/** Cantidad para una posición del recorrido, con los topes. */
export function toN(t: number, max: number): number {
  if (max <= 1) return 1
  for (const s of STOPS) if (s <= max && Math.abs(t - toT(s, max)) <= PULL) return s
  const n = Math.round(Math.exp((Math.max(0, Math.min(SPAN, t)) / SPAN) * Math.log(max)))
  return Math.min(max, Math.max(1, n))
}

/** El tope siguiente (dir 1) o anterior (dir −1) a n; los extremos 1 y max cuentan como topes. */
export function nextStop(n: number, max: number, dir: 1 | -1): number {
  const all = [...new Set([1, ...STOPS.filter((s) => s < max), max])]
  return dir > 0 ? (all.find((s) => s > n) ?? max) : ([...all].reverse().find((s) => s < n) ?? 1)
}
