/** Añade a cada paso la explicación de cada una de sus líneas. */
import type { Level, Step } from '../types'
import { AREA_NOTES } from './areas'
import { INTEGRAL_NOTES } from './integrals'
import { PARAB_RULES, PF_RULES, SEMI_RULES } from './rules'
import { VOLUME_RULES } from './volumes'
import type { Explainer } from './volumes'

const byRules = (rules: [RegExp, Explainer][], step: Step): string[] => {
  const e = rules.find(([re]) => re.test(step.title))?.[1]
  return step.lines.map((line, i) => (e === undefined ? '' : Array.isArray(e) ? (e[i] ?? '') : e(line, i, step.lines)))
}

export function explain(family: number, level: Level, steps: Step[]): Step[] {
  // Los de Cálculo I traen cada línea ya explicada.
  if (steps.every((s) => s.notes)) return steps
  const table = (INTEGRAL_NOTES[family] ?? AREA_NOTES[family])?.[level]
  const rules = family === 6 ? PF_RULES : family === 12 ? SEMI_RULES : family === 13 ? PARAB_RULES : VOLUME_RULES
  return steps.map((s, i) => ({ ...s, notes: table ? (table[i] ?? []) : byRules(rules, s) }))
}
