import { describe, expect, it } from 'vitest'
import { FAMILY_LIST, legacyTarget, navSections, practiceHref, solvedHref, whereAmI } from './courses'
import { exerciseCode } from './progress'

describe('registro de familias', () => {
  it('conserva los códigos con los que hay progreso guardado', () => {
    expect(FAMILY_LIST.filter((f) => f.id < 100).map((f) => exerciseCode(f.id, 'T'))).toEqual(['E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'E7a', 'E7b', 'E7c', 'V-I', 'V-II', 'P-I', 'P-II'])
    expect(exerciseCode(7, 'G1')).toBe('E7a-G1')
    expect(exerciseCode(101, 'T')).toBe('D1')
    expect(exerciseCode(202, 'G1')).toBe('F2-G1')
    expect(new Set(FAMILY_LIST.map((f) => exerciseCode(f.id, 'T'))).size).toBe(FAMILY_LIST.length)
  })

  it('arma las direcciones dentro de su módulo', () => {
    expect(solvedHref(4)).toBe('/calculo-2/resueltos/4')
    expect(practiceHref(12, 'H2', 'seed=3')).toBe('/calculo-2/practica/12/H2?seed=3')
  })
})

describe('enlaces de la versión anterior', () => {
  it.each([
    ['/taller', '', '/calculo-2'],
    ['/taller/5', '?line=4', '/calculo-2/resueltos/5?line=4'],
    ['/practica', '', '/calculo-2/practica'],
    ['/practica/6/G1', '?modo=pasos&seed=9', '/calculo-2/practica/6/G1?modo=pasos&seed=9'],
    ['/quiz/3/H1', '?seed=7', '/calculo-2/practica/3/H1?seed=7&modo=pasos'],
    ['/quiz', '', '/calculo-2/practica/1/G1?seed=1&modo=pasos'],
    ['/examen', '', '/calculo-2/examen'],
    ['/final', '?parte=geogebra', '/calculo-2/final?parte=geogebra'],
    ['/final/informe', '', '/calculo-2/final'],
    ['/algebra', '', '/precalculo'],
    ['/algebra', '?diagnostico=1', '/precalculo/diagnostico'],
    ['/algebra/signos', '?volver=%2Fpractica%2F1%2FG1', '/precalculo/leccion/signos?volver=%2Fpractica%2F1%2FG1'],
    ['/cheatsheet', '', '/consultar'],
    ['/cheatsheet', '?modo=tarjetas', '/consultar/tarjetas'],
    ['/casio', '', '/consultar?tema=casio'],
    ['/consultar/casio', '', '/consultar?tema=casio'],
    ['/estudio', '', '/plan'],
  ])('%s%s → %s', (path, search, target) => expect(legacyTarget(path, search)).toBe(target))

  it('lo demás no se redirige', () => {
    for (const path of ['/', '/config', '/calculo-2', '/nada']) expect(legacyTarget(path, ''), path).toBeNull()
  })
})

describe('navegación', () => {
  const sections = navSections(true)
  const at = (path: string) => {
    const { section, matches } = whereAmI(sections, path)
    return [section?.label, section?.items?.find((i) => matches(i.to))?.label]
  }

  it.each([
    ['/', 'Inicio', 'Hoy'],
    ['/plan', 'Inicio', 'Plan y progreso'],
    ['/ruta', 'Inicio', 'Ruta'],
    ['/precalculo', 'Pre-cálculo', 'Aprender'],
    ['/precalculo/leccion/signos', 'Pre-cálculo', 'Aprender'],
    ['/precalculo/diagnostico', 'Pre-cálculo', 'Diagnóstico'],
    ['/precalculo/resueltos/202', 'Pre-cálculo', 'Aprender'],
    ['/precalculo/practica/202/G1', 'Pre-cálculo', 'Practicar'],
    ['/calculo-1', 'Cálculo I', 'Aprender'],
    ['/calculo-1/resueltos/105', 'Cálculo I', 'Aprender'],
    ['/calculo-1/practica/108/G1', 'Cálculo I', 'Practicar'],
    ['/calculo-1/examen', 'Cálculo I', 'Examen'],
    ['/calculo-2', 'Cálculo II', 'Aprender'],
    ['/calculo-2/resueltos/3', 'Cálculo II', 'Aprender'],
    ['/calculo-2/practica/1/G1', 'Cálculo II', 'Practicar'],
    ['/calculo-2/examen', 'Cálculo II', 'Examen'],
    ['/calculo-2/final', 'Cálculo II', 'Final'],
    ['/calculo-1/final', 'Cálculo I', 'Final'],
    ['/consultar', 'Consultar', 'Fórmulas'],
    ['/graficar', 'Graficar', undefined],
  ])('%s está en %s · %s', (path, section, item) => expect(at(path)).toEqual([section, item]))

  it('sin Final Boss no hay entrada', () => {
    expect(navSections(false).find((s) => s.root === 'calculo-2')!.items!.map((i) => i.label)).toEqual(['Aprender', 'Practicar', 'Examen'])
  })
})
