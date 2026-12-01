import { describe, expect, it } from 'vitest'
import { FAMILY_LIST } from './courses'
import { LESSONS } from './engine/algebra'
import { PATH, followingItem, isDone, itemHref, itemState, itemTitle, nextItem, precedingItem, unitProgress, unitsOf } from './path'
import type { PathItem } from './path'

const flat = PATH.flatMap((u) => u.items)
const key = (i: PathItem) => `${i.kind}:${i.id}`

describe('la ruta de aprendizaje', () => {
  it('incluye cada lección y cada ejercicio una sola vez', () => {
    const keys = flat.map(key)
    expect(new Set(keys).size).toBe(keys.length)
    for (const l of LESSONS) expect(keys, l.id).toContain(`lesson:${l.id}`)
    for (const f of FAMILY_LIST) expect(keys, String(f.id)).toContain(`family:${f.id}`)
    expect(flat).toHaveLength(LESSONS.length + FAMILY_LIST.length)
  })

  it('cada unidad tiene contenido de su propio módulo y en el orden del registro', () => {
    for (const u of PATH) {
      expect(u.items.length, u.id).toBeGreaterThan(0)
      for (const i of u.items) if (i.kind === 'family') expect(FAMILY_LIST.find((f) => f.id === i.id)!.module, `${u.id}:${i.id}`).toBe(u.module)
    }
    // Los ejercicios siguen el orden de estudio del registro.
    for (const m of ['fundamentos', 'calculo-1', 'calculo-2'] as const) {
      const inList = FAMILY_LIST.filter((f) => f.module === m).map((f) => f.id)
      const inPath = unitsOf(m).flatMap((u) => u.items.filter((i) => i.kind === 'family').map((i) => i.id as number))
      expect(inPath, m).toEqual(inList)
    }
    // Fundamentos va antes de Cálculo I, y este antes de Cálculo II.
    const order = ['fundamentos', 'calculo-1', 'calculo-2']
    expect(PATH.map((u) => order.indexOf(u.module))).toEqual([...PATH.map((u) => order.indexOf(u.module))].sort())
    expect(unitsOf('calculo-1').map((u) => u.id)).toEqual(['limites', 'derivada', 'reglas', 'aplicaciones'])
    expect(unitsOf('calculo-2').map((u) => u.id)).toEqual(['integral', 'tecnicas', 'impropias', 'areas', 'volumenes', 'aplicaciones-integral', 'parcial'])
  })

  it('cada ítem tiene título y dirección', () => {
    for (const i of flat) {
      expect(itemTitle(i).length, key(i)).toBeGreaterThan(2)
      expect(itemHref(i).startsWith('/'), key(i)).toBe(true)
    }
  })
})

describe('el avance en la ruta', () => {
  const first = flat[0]
  const family: PathItem = { kind: 'family', id: 101 }

  it('sin nada hecho, lo siguiente es el primer ítem', () => {
    expect(nextItem({}, {})?.item).toEqual(first)
    expect(unitProgress(PATH[0], {}, {})).toMatchObject({ done: 0, started: false, complete: false })
  })

  it('una lección cuenta con 70 % de aciertos; un ejercicio, si se intentó', () => {
    expect(itemState({ kind: 'lesson', id: 'signos' }, {}, { signos: { ok: 7, total: 10 } })).toBe('solo')
    expect(itemState({ kind: 'lesson', id: 'signos' }, {}, { signos: { ok: 6, total: 10 } })).toBe('intentado')
    expect(itemState(family, { D1: 'visto' }, {})).toBe('visto')
    expect(isDone('visto')).toBe(false)
    expect(itemState(family, { D1: 'visto', 'D1-G1': 'solo' }, {})).toBe('solo')
  })

  it('lo siguiente salta lo hecho y respeta el orden', () => {
    const alg = Object.fromEntries(LESSONS.map((l) => [l.id, { ok: 10, total: 10 }]))
    const foundations = Object.fromEntries(FAMILY_LIST.filter((f) => f.module === 'fundamentos').map((f) => [f.code, 'intentado']))
    const next = nextItem({ ...foundations, D1: 'intentado' } as Record<string, 'intentado'>, alg)!
    expect(next.unit.id).toBe('limites')
    expect(next.item).toEqual({ kind: 'family', id: 102 })
    expect(next.index).toBe(1)
  })

  it('al terminar todo no queda nada siguiente', () => {
    const alg = Object.fromEntries(LESSONS.map((l) => [l.id, { ok: 10, total: 10 }]))
    const mastery = Object.fromEntries(FAMILY_LIST.map((f) => [f.code, 'intentado'])) as Record<string, 'intentado'>
    expect(nextItem(mastery, alg)).toBeNull()
    expect(unitProgress(PATH[PATH.length - 1], mastery, alg).complete).toBe(true)
  })

  it('anterior y siguiente recorren la ruta aunque cambie la unidad', () => {
    expect(precedingItem(first)).toBeNull()
    expect(followingItem(flat[flat.length - 1])).toBeNull()
    expect(followingItem(flat[3])).toEqual(flat[4])
    expect(precedingItem(flat[4])).toEqual(flat[3])
  })
})
