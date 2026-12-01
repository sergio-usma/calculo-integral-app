/* Dónde iba quien estudia y qué tanto domina cada ejercicio. Todo queda en el navegador. */
import { touchStreak } from './app-storage'
import { LESSONS } from './engine/algebra'
import { familyInfo, lessonHref, practiceHref, solvedHref } from './courses'
import { ALL_FAMILIES, LEVELS } from './engine'
import type { Level } from './engine/types'

export type Last =
  | { kind: 'problem'; family: number; level: Level; seed: number; line: number; total: number }
  | { kind: 'quiz'; family: number; level: Level; seed: number }
  | { kind: 'algebra'; id: string }

export type Mastery = 'visto' | 'intentado' | 'solo'
export type MasteryMap = Record<string, Mastery>

export const MASTERY_LABEL: Record<Mastery, string> = { visto: 'Visto', intentado: 'Intentado', solo: 'Resuelto sin mirar' }
const RANK: Record<Mastery, number> = { visto: 1, intentado: 2, solo: 3 }

const LAST_KEY = 'ci.last'
const MASTERY_KEY = 'ci.dominio'
const SEEN_KEY = 'ci.vistos'
const SEEN_MAX = 500
const WORK_KEY = 'ci.pasos'
const WORK_MAX = 50

/** E1, E7a-G1, V-I, P-II-H2. */
export function exerciseCode(family: number, level: Level): string {
  const base = familyInfo(family).code
  return level === 'T' ? base : `${base}-${level}`
}

const json = (raw: string | null): unknown => {
  try {
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

const isCount = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0

export function parseLast(raw: string | null): Last | null {
  const v = json(raw) as Record<string, unknown> | null
  if (!v || typeof v !== 'object') return null
  if (v.kind === 'algebra') return LESSONS.some((l) => l.id === v.id) ? { kind: 'algebra', id: v.id as string } : null
  if (v.kind !== 'problem' && v.kind !== 'quiz') return null
  const { family, level, seed } = v
  if (!ALL_FAMILIES.includes(family as number) || !LEVELS.includes(level as Level) || !isCount(seed)) return null
  const base = { family: family as number, level: level as Level, seed }
  if (v.kind === 'quiz') return { kind: 'quiz', ...base }
  if (!isCount(v.line) || !isCount(v.total) || v.line > v.total) return null
  return { kind: 'problem', ...base, line: v.line, total: v.total }
}

export function resumeHref(l: Last): string {
  if (l.kind === 'algebra') return lessonHref(l.id)
  if (l.kind === 'quiz') return practiceHref(l.family, l.level, `seed=${l.seed}&modo=pasos`)
  return l.level === 'T' ? solvedHref(l.family, `line=${l.line}`) : practiceHref(l.family, l.level, `seed=${l.seed}&line=${l.line}`)
}

/** Variantes (id del problema) cuya solución, pistas o respuesta ya se abrieron. */
export function parseSeen(raw: string | null): string[] {
  const v = json(raw)
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
}

export const addSeen = (list: string[], id: string) => (list.includes(id) ? list : [...list, id].slice(-SEEN_MAX))

/** Dónde iba en el paso a paso de una variante. */
export interface Work {
  mode: 'attempt' | 'steps'
  q: number
  first: number
  hints: number
  /** Pistas abiertas y fallo en la pregunta actual. */
  shown?: number
  failed?: boolean
}
export function parseWork(raw: string | null): Record<string, Work> {
  const v = json(raw)
  if (!v || typeof v !== 'object') return {}
  const valid = (w: unknown): w is Work => {
    const x = w as Work | null
    return !!x && typeof x === 'object' && (x.mode === 'attempt' || x.mode === 'steps') && isCount(x.q) && isCount(x.first) && isCount(x.hints)
  }
  return Object.fromEntries(Object.entries(v).filter(([, w]) => valid(w))) as Record<string, Work>
}
/** La variante recién tocada queda al final; se descartan las más antiguas. */
export function addWork(all: Record<string, Work>, id: string, w: Work): Record<string, Work> {
  const rest = Object.entries(all).filter(([k]) => k !== id)
  return Object.fromEntries([...rest.slice(-(WORK_MAX - 1)), [id, w]])
}

export function parseMastery(raw: string | null): MasteryMap {
  const v = json(raw)
  if (!v || typeof v !== 'object') return {}
  return Object.fromEntries(Object.entries(v).filter(([, s]) => typeof s === 'string' && s in RANK)) as MasteryMap
}

export function raiseMastery(map: MasteryMap, code: string, state: Mastery): MasteryMap {
  const cur = map[code]
  return cur && RANK[cur] >= RANK[state] ? map : { ...map, [code]: state }
}

// Navegación privada o almacenamiento lleno: la app sigue funcionando sin recordar.
const get = (k: string) => {
  try {
    return localStorage.getItem(k)
  } catch {
    return null
  }
}
const set = (k: string, v: unknown) => {
  try {
    localStorage.setItem(k, JSON.stringify(v))
  } catch {
    /* sin memoria */
  }
}

export const getLast = () => parseLast(get(LAST_KEY))
export const saveLast = (l: Last) => set(LAST_KEY, l)
export const wasSeen = (id: string) => parseSeen(get(SEEN_KEY)).includes(id)
export const markSeen = (id: string) => set(SEEN_KEY, addSeen(parseSeen(get(SEEN_KEY)), id))
export const getWork = (id: string): Work | undefined => parseWork(get(WORK_KEY))[id]
export const saveWork = (id: string, w: Work) => set(WORK_KEY, addWork(parseWork(get(WORK_KEY)), id, w))
export const clearWork = (id: string) => {
  const all = parseWork(get(WORK_KEY))
  delete all[id]
  set(WORK_KEY, all)
}
export const getMastery = () => parseMastery(get(MASTERY_KEY))
export const markMastery = (code: string, state: Mastery) => {
  touchStreak()
  set(MASTERY_KEY, raiseMastery(getMastery(), code, state))
}
