// Números de los puntos marcados: nunca se pisan ni se salen del dibujo.
import { describe, expect, it } from 'vitest'
import { placeLabels } from './graph/labels'

const W = 900
const H = 600
const fs = 11
const r = 5
const gap = 3

describe('números de los puntos', () => {
  it('uno suelto va arriba a la derecha', () => {
    const [s] = placeLabels([{ x: 300, y: 300 }], W, H, fs, r, gap)
    expect(s).not.toBeNull()
    expect(s!.anchor).toBe('start')
    expect(s!.x).toBeGreaterThan(300)
    expect(s!.y).toBeLessThan(300)
  })

  it('junto al borde derecho, el número va a la izquierda', () => {
    const [s] = placeLabels([{ x: W - 4, y: 300 }], W, H, fs, r, gap)
    expect(s!.anchor).toBe('end')
    expect(s!.x).toBeLessThan(W - 4)
  })

  it('dos puntos casi en el mismo sitio: el segundo cambia de lado o se omite', () => {
    const [a, b] = placeLabels([{ x: 300, y: 300 }, { x: 302, y: 301 }], W, H, fs, r, gap)
    expect(a).not.toBeNull()
    if (b) expect(b.x !== a!.x || b.y !== a!.y || b.anchor !== a!.anchor).toBe(true)
  })

  it('un racimo apretado: los números que quedan no se cruzan', () => {
    const marks = Array.from({ length: 12 }, (_, i) => ({ x: 300 + (i % 4) * 6, y: 300 + Math.floor(i / 4) * 6 }))
    const spots = placeLabels(marks, W, H, fs, r, gap)
    const boxes = spots
      .map((s, i) => s && { x0: s.anchor === 'start' ? s.x : s.x - String(i + 1).length * 0.62 * fs, y0: s.y - fs, w: String(i + 1).length * 0.62 * fs, h: fs })
      .filter(Boolean) as { x0: number; y0: number; w: number; h: number }[]
    for (let i = 0; i < boxes.length; i++)
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i]
        const b = boxes[j]
        expect(a.x0 < b.x0 + b.w && b.x0 < a.x0 + a.w && a.y0 < b.y0 + b.h && b.y0 < a.y0 + a.h).toBe(false)
      }
    expect(spots.some((s) => s === null)).toBe(true)
  })
})
