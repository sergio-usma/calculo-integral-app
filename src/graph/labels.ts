// Dónde va el número de cada punto marcado del dibujo, sin pisar a otro número, a otra marca ni salirse del dibujo.

export interface LabelSpot {
  /** Esquina del texto: x (inicio o fin, según `anchor`) y la línea base. */
  x: number
  y: number
  anchor: 'start' | 'end'
}

interface Box {
  x0: number
  y0: number
  x1: number
  y1: number
}

const hits = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1

/**
 * Para cada marca (en unidades del dibujo), la posición de su número o `null` si no cabe en ningún lado.
 * Se prueban, en orden, arriba a la derecha, abajo a la derecha, arriba a la izquierda y abajo a la izquierda.
 * `fs` es el alto de la letra, `r` el radio de la marca y `gap` la separación, todo en unidades del dibujo.
 */
export function placeLabels(marks: { x: number; y: number }[], W: number, H: number, fs: number, r: number, gap: number): (LabelSpot | null)[] {
  const placed: Box[] = []
  const dots: Box[] = marks.map((m) => ({ x0: m.x - r, y0: m.y - r, x1: m.x + r, y1: m.y + r }))
  return marks.map((m, i) => {
    const w = String(i + 1).length * 0.62 * fs + gap
    const off = r + gap * 0.5
    const tries: [number, number, 'start' | 'end'][] = [
      [1, -1, 'start'],
      [1, 1, 'start'],
      [-1, -1, 'end'],
      [-1, 1, 'end'],
    ]
    for (const [dx, dy, anchor] of tries) {
      const left = dx > 0 ? m.x + off : m.x - off - w
      const top = dy < 0 ? m.y - off - fs : m.y + off
      const box = { x0: left, y0: top, x1: left + w, y1: top + fs }
      if (box.x0 < 0 || box.y0 < 0 || box.x1 > W || box.y1 > H) continue
      if (placed.some((b) => hits(b, box))) continue
      if (dots.some((d, j) => j !== i && hits(d, box))) continue
      placed.push(box)
      // Línea base: un poco por encima del borde inferior de la caja (las cifras no tienen descendentes).
      return { x: dx > 0 ? m.x + off : m.x - off, y: top + fs * 0.85, anchor }
    }
    return null
  })
}
