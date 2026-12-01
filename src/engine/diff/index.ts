/* Generadores de Cálculo I, por número de familia. */
import { CONTINUITY, LHOPITAL, LIMIT_FACTOR, LIMIT_INFINITY, LIMIT_ROOT } from './limits'
import { CHAIN_RULE, DEF_POLY, DEF_ROOT, POWER_RULE, PRODUCT_RULE, TANGENT, TRANSCENDENTAL } from './derivatives'
import { EXTREMA, IMPLICIT, OPTIMIZATION, RATES } from './applications'
import type { DiffFamily } from './common'

export const DIFF_FAMILIES: Record<number, DiffFamily> = {
  101: LIMIT_FACTOR,
  102: LIMIT_ROOT,
  103: LIMIT_INFINITY,
  104: CONTINUITY,
  105: DEF_POLY,
  106: DEF_ROOT,
  107: TANGENT,
  108: POWER_RULE,
  109: PRODUCT_RULE,
  110: CHAIN_RULE,
  111: TRANSCENDENTAL,
  112: EXTREMA,
  113: OPTIMIZATION,
  114: IMPLICIT,
  115: RATES,
  116: LHOPITAL,
}
