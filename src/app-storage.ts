/* Persistencia local sencilla (localStorage) para progreso y flashcards. */
import { entries, getItem, isCount, isRecord, parseJson, removeItem, setItem } from './storage'

const write = (k: string, v: unknown) => setItem(k, JSON.stringify(v))

export interface Card {
  box: number
  due: number
}
/** Intervalos por caja (minutos) pensados para estudiar un día antes del examen. */
export const BOX_MIN = [0, 0, 10, 60, 360]

const isCard = (v: unknown): v is Card => isRecord(v) && isCount(v.box) && v.box < BOX_MIN.length && typeof v.due === 'number'

export const parseCards = (raw: string | null) => entries(parseJson(raw), isCard)
export const getCards = () => parseCards(getItem('ci.leitner'))
export function rateCard(id: string, rating: 'know' | 'doubt' | 'no') {
  touchStreak()
  const cards = getCards()
  const cur = cards[id] ?? { box: 1, due: 0 }
  const box = rating === 'know' ? Math.min(4, cur.box + 1) : rating === 'doubt' ? cur.box : 1
  cards[id] = { box, due: Date.now() + BOX_MIN[box] * 60_000 }
  write('ci.leitner', cards)
  return cards
}
export const resetCards = () => removeItem('ci.leitner')

/** Repaso espaciado de Pre-cálculo: una lección fallada vuelve como tarjeta `pc:<lección>` en el mismo sistema de cajas. */
const REVIEW = 'pc:'
export function reviewLesson(id: string, ok: boolean) {
  const key = REVIEW + id
  if (!ok) rateCard(key, 'no')
  else if (getCards()[key]) rateCard(key, 'know')
}
/** Lecciones que toca repasar ya (las que se fallaron y todavía no se aciertan varias veces seguidas). */
export const dueLessons = (cards: Record<string, Card> = getCards(), now = Date.now()) =>
  Object.entries(cards)
    .filter(([k, c]) => k.startsWith(REVIEW) && c.box < BOX_MIN.length - 1 && c.due <= now)
    .map(([k]) => k.slice(REVIEW.length))

export interface AlgScore {
  ok: number
  total: number
}
const isScore = (v: unknown): v is AlgScore => isRecord(v) && isCount(v.ok) && isCount(v.total) && v.ok <= v.total && v.total > 0

export const parseAlg = (raw: string | null) => entries(parseJson(raw), isScore)
export const getAlg = () => parseAlg(getItem('ci.alg'))
export function recordAlg(id: string, ok: boolean) {
  touchStreak()
  const a = getAlg()
  const cur = a[id] ?? { ok: 0, total: 0 }
  a[id] = { ok: cur.ok + (ok ? 1 : 0), total: cur.total + 1 }
  write('ci.alg', a)
}

export const counter = (k: string) => {
  const n = Number(getItem(`ci.${k}`))
  return isCount(n) ? n : 0
}
export function bumpCounter(k: string, by = 1) {
  touchStreak()
  setItem(`ci.${k}`, String(counter(k) + by))
}

export interface Streak {
  last: string
  streak: number
  days: string[]
}
export function parseStreak(raw: string | null): Streak {
  const v = parseJson(raw)
  if (!isRecord(v) || typeof v.last !== 'string' || !isCount(v.streak) || !Array.isArray(v.days)) return { last: '', streak: 0, days: [] }
  return { last: v.last, streak: v.streak, days: v.days.filter((d): d is string => typeof d === 'string') }
}

const day = (ms: number) => new Date(ms).toISOString().slice(0, 10)

/** La racha vigente: se pierde si ayer no hubo actividad. */
export function currentStreak(s: Streak = parseStreak(getItem('ci.streak')), now = Date.now()): number {
  return s.last === day(now) || s.last === day(now - 864e5) ? s.streak : 0
}

/** Anota actividad de hoy en la racha de días consecutivos. */
export function touchStreak(): { streak: number; days: string[] } {
  const today = new Date().toISOString().slice(0, 10)
  const s = parseStreak(getItem('ci.streak'))
  if (s.last !== today) {
    const y = new Date(Date.now() - 864e5).toISOString().slice(0, 10)
    s.streak = s.last === y ? s.streak + 1 : 1
    s.last = today
    s.days = [...s.days.filter((d) => d !== today), today].slice(-30)
    write('ci.streak', s)
  }
  return { streak: s.streak, days: s.days }
}

/** Bloques marcados del plan de estudio. */
export function parsePlan(raw: string | null): number[] {
  const v = parseJson(raw)
  return Array.isArray(v) ? v.filter(isCount) : []
}
export const getPlan = () => parsePlan(getItem('ci.plan'))
export const savePlan = (done: number[]) => write('ci.plan', done)
