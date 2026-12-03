import { FAMILY_LIST, familiesIn, familyInfo } from '../courses'
import type { Group } from '../courses'
import { AREA_FAMILIES } from './areas'
import { DIFF_FAMILIES } from './diff'
import { casioForDiff } from './diff/casio'
import { casioForArea, casioForIntegral, casioForVolume } from './casio'
import { placeCasio } from './casioPlacement'
import { INTEGRAL_FAMILIES } from './integrals'
import { explain } from './notes'
import { PARCIAL_FAMILIES } from './parcial'
import { VOLUME_FAMILIES } from './volumes'
import type { Draft } from './integrals'
import { FAMILY_TITLE } from './types'
import type { Level, Problem } from './types'
import { rng } from './util'

export const LEVELS: Level[] = ['T', 'G1', 'G2', 'H1', 'H2']
export const FAMILIES = [...familiesIn('integrales'), ...familiesIn('areas')]
/** Taller de volúmenes de sólidos de revolución (10 = discos, 11 = arandelas). */
export const VOLUME_FAMILIES_IDS = familiesIn('volumen')
/** Parcial final (12 = semicircunferencias, 13 = área y volumen entre parábolas). */
export const PARCIAL_FAMILIES_IDS = familiesIn('parcial')
export const ALL_FAMILIES = FAMILY_LIST.map((f) => f.id)
export { FAMILY_TITLE }

/** Nombres del taller: 1-6 integrales; 7a/7b/7c áreas. */
export const TALLER_LABEL: Record<number, string> = Object.fromEntries(FAMILY_LIST.map((f) => [f.id, f.label]))

const TABLES: Record<Group, Record<number, Record<Level, (r: ReturnType<typeof rng>) => Draft>>> = {
  integrales: INTEGRAL_FAMILIES,
  areas: AREA_FAMILIES,
  volumen: VOLUME_FAMILIES,
  parcial: PARCIAL_FAMILIES,
  limites: DIFF_FAMILIES,
  derivada: DIFF_FAMILIES,
  reglas: DIFF_FAMILIES,
  aplicaciones: DIFF_FAMILIES,
  funciones: DIFF_FAMILIES,
  integracion: DIFF_FAMILIES,
}

/** Las guiadas por datos: Cálculo I (101 en adelante) y Pre-cálculo (201 en adelante). */
export const DIFF_FAMILIES_IDS = FAMILY_LIST.filter((f) => f.kind === 'diff').map((f) => f.id)

export function generate(family: number, level: Level, seed = 1): Problem {
  const r = rng(seed * 7919 + family * 131 + LEVELS.indexOf(level) * 17)
  const { kind, group } = familyInfo(family)
  const draft: Draft = TABLES[group][family][level](r)
  const base = { ...draft, steps: explain(family, level, draft.steps), id: `${family}-${level}-${seed}`, family, level, kind }
  const keys = kind === 'diff' ? casioForDiff(base) : kind === 'volume' ? casioForVolume(base) : kind === 'area' ? casioForArea(base) : casioForIntegral(base)
  return { ...base, casio: placeCasio(keys, base.steps.length) }
}
