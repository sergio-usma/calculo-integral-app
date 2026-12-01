import { describe, expect, it } from 'vitest'
import { casioByStep, placeCasio } from './engine/casioPlacement'
import { ALL_FAMILIES, LEVELS, generate } from './engine'
import { parseCompanion } from './companion'

describe('la Casio dentro de los pasos', () => {
  it('la preparación va al inicio, explorar al principio y verificar al final', () => {
    const placed = placeCasio(
      [
        { title: 'Preparar la calculadora', keys: [] },
        { title: 'Encontrar un punto de corte con SOLVE', keys: [] },
        { title: 'Comprobar el área total', keys: [] },
      ],
      4,
    )
    expect(placed.map((c) => c.step)).toEqual([0, 1, 3])
  })

  it('un solo paso lo recibe todo; un paso fijado se respeta pero no se sale', () => {
    expect(placeCasio([{ title: 'Preparar la calculadora', keys: [] }, { title: 'Comprobar', keys: [] }], 1).map((c) => c.step)).toEqual([0, 0])
    expect(placeCasio([{ title: 'x', keys: [], step: 9 }], 3)[0].step).toBe(2)
  })

  it('en todos los ejercicios cada nota cae en un paso que existe', () => {
    for (const f of ALL_FAMILIES)
      for (const l of LEVELS) {
        const p = generate(f, l, 3)
        for (const c of p.casio) {
          expect(c.step, `${p.id} · ${c.title}`).toBeGreaterThanOrEqual(0)
          expect(c.step, `${p.id} · ${c.title}`).toBeLessThan(p.steps.length)
        }
        expect(p.casio[0].step).toBe(0)
      }
  })

  it('agrupa por paso', () => {
    expect(casioByStep([{ title: 'a', keys: [], step: 0 }, { title: 'b', keys: [], step: 2 }, { title: 'c', keys: [], step: 2 }])).toEqual({
      0: [{ title: 'a', keys: [], step: 0 }],
      2: [{ title: 'b', keys: [], step: 2 }, { title: 'c', keys: [], step: 2 }],
    })
  })

  it('el modo acompañante empieza apagado', () => {
    expect(parseCompanion(null)).toBe(false)
    expect(parseCompanion('0')).toBe(false)
    expect(parseCompanion('1')).toBe(true)
  })
})
