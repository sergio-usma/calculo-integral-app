/* Números sin pantalla: integrales, raíces, cortes entre curvas y áreas. */

export type F1 = (x: number) => number

/** Simpson adaptativo en un tramo con valores finitos en los extremos. */
function go(f: F1, l: number, r: number, fl: number, fmid: number, fr: number, whole: number, eps: number, depth: number): number {
  const mid = (l + r) / 2
  const flm = f((l + mid) / 2)
  const frm = f((mid + r) / 2)
  const left = ((mid - l) / 6) * (fl + 4 * flm + fmid)
  const right = ((r - mid) / 6) * (fmid + 4 * frm + fr)
  if (!Number.isFinite(left + right)) return NaN
  if (depth <= 0 || Math.abs(left + right - whole) <= 15 * eps) return left + right + (left + right - whole) / 15
  return go(f, l, mid, fl, flm, fmid, left, eps / 2, depth - 1) + go(f, mid, r, fmid, frm, fr, right, eps / 2, depth - 1)
}

/** Integral de f entre a y b (adaptativa: afina solo donde la función cambia rápido). */
export function integral(f: F1, a: number, b: number, tol = 1e-10, depth = 0): number {
  if (a === b) return 0
  if (a > b) return -integral(f, b, a, tol, depth)
  const fa = f(a)
  const fb = f(b)
  if (!Number.isFinite(fa) || !Number.isFinite(fb)) {
    // Un extremo sin valor (1/√x en 0): se acerca por tramos que se achican a la mitad cada vez,
    // así la parte que cae en el extremo es diminuta y la integral convergente no se pierde.
    // Dos niveles bastan para un extremo singular o los dos; más allá la función no existe en todo un tramo
    // (√x con límites negativos) y seguir partiendo no termina nunca: no hay integral.
    if (depth >= 2) return NaN
    const w = b - a
    let total = 0
    const towardB = Number.isFinite(fa)
    for (let k = 0; k < 60 && !Number.isNaN(total); k++) {
      const near = towardB ? b - w / 2 ** (k + 1) : a + w / 2 ** (k + 1)
      // El tramo ya no se distingue del extremo (redondeo): lo que falta es despreciable.
      if (near === (towardB ? b : a)) break
      total += towardB ? integral(f, b - w / 2 ** k, near, tol, depth + 1) : integral(f, near, a + w / 2 ** k, tol, depth + 1)
    }
    return total
  }
  // Se parte en varios tramos primero: una función que solo se ve en un trocito no engaña al primer criterio.
  const parts = 16
  let total = 0
  for (let i = 0; i < parts; i++) {
    const l = a + ((b - a) * i) / parts
    const r = a + ((b - a) * (i + 1)) / parts
    const fl = i === 0 ? fa : f(l)
    const fr = i === parts - 1 ? fb : f(r)
    const fmid = f((l + r) / 2)
    const s = ((r - l) / 6) * (fl + 4 * fmid + fr)
    total += go(f, l, r, fl, fmid, fr, s, tol / parts, 18)
  }
  return total
}

/**
 * Ceros de f en [a, b]: cambios de signo en una rejilla, afinados por bisección. No ve las tangencias (raíz doble).
 * Una racha de muestras exactamente en 0 es UNA raíz (la de su inicio); si la función es 0 en buena parte del tramo
 * (dos curvas iguales: f − f), no hay cortes que mostrar y devuelve [] (antes salían miles).
 */
export function roots(f: F1, a: number, b: number, samples = 2400): number[] {
  const out: number[] = []
  const step = (b - a) / samples
  let x0 = a
  let y0 = f(x0)
  let zeros = 0
  let prevZero = false
  for (let i = 1; i <= samples; i++) {
    const x1 = a + step * i
    const y1 = f(x1)
    if (y0 === 0) {
      zeros++
      if (!prevZero) out.push(x0)
    } else if (Number.isFinite(y0) && Number.isFinite(y1) && y0 * y1 < 0) {
      let lo = x0
      let hi = x1
      let flo = y0
      for (let k = 0; k < 80; k++) {
        const mid = (lo + hi) / 2
        const fm = f(mid)
        if (!Number.isFinite(fm)) break
        if (flo * fm <= 0) hi = mid
        else {
          lo = mid
          flo = fm
        }
      }
      const root = (lo + hi) / 2
      // Un salto (1/x en 0) también cambia de signo: solo cuenta si ahí el valor es pequeño.
      if (Math.abs(f(root)) < 1e-6 * Math.max(1, Math.abs(y0), Math.abs(y1))) out.push(root)
    } else if (Number.isFinite(y0) !== Number.isFinite(y1)) {
      // Borde del dominio (√x en 0): se busca el borde y cuenta como corte si ahí la función llega a 0.
      let inside = Number.isFinite(y0) ? x0 : x1
      let outside = Number.isFinite(y0) ? x1 : x0
      for (let k = 0; k < 80; k++) {
        const mid = (inside + outside) / 2
        if (Number.isFinite(f(mid))) inside = mid
        else outside = mid
      }
      const edge = Math.abs(inside) < 1e-9 ? 0 : inside
      const fe = f(edge)
      if (Number.isFinite(fe) && Math.abs(fe) < 1e-6 * Math.max(1, Math.abs(Number.isFinite(y0) ? y0 : y1)) && !(out.length && Math.abs(out[out.length - 1] - edge) < 1e-9)) out.push(edge)
    }
    prevZero = y0 === 0
    x0 = x1
    y0 = y1
  }
  if (y0 === 0) {
    zeros++
    if (!prevZero) out.push(x0)
  }
  if (zeros > (samples + 1) * 0.05) return []
  return out.filter((r, i) => i === 0 || Math.abs(r - out[i - 1]) > 1e-9)
}

/** Puntos de corte de dos curvas en [a, b]. */
export const intersections = (f: F1, g: F1, a: number, b: number) => roots((x) => f(x) - g(x), a, b)

/** Área entre dos curvas: integra el valor absoluto de la diferencia, partiendo en cada cruce. */
export function areaBetween(f: F1, g: F1, a: number, b: number): number {
  const cuts = [a, ...intersections(f, g, a, b).filter((x) => x > a && x < b), b]
  let total = 0
  for (let i = 0; i < cuts.length - 1; i++) {
    const mid = (cuts[i] + cuts[i + 1]) / 2
    const sign = f(mid) >= g(mid) ? 1 : -1
    total += integral((x) => sign * (f(x) - g(x)), cuts[i], cuts[i + 1])
  }
  return total
}

/** Mínimo y máximo de f en [a, b] (muestreo fino): sirve para elegir una ventana. */
export function range(f: F1, a: number, b: number, samples = 400): [number, number] | null {
  let lo = Infinity
  let hi = -Infinity
  for (let i = 0; i <= samples; i++) {
    const y = f(a + ((b - a) * i) / samples)
    if (Number.isFinite(y)) {
      lo = Math.min(lo, y)
      hi = Math.max(hi, y)
    }
  }
  return Number.isFinite(lo) ? [lo, hi] : null
}
