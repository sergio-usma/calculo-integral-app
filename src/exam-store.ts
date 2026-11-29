/* El examen en curso se guarda: recargar o tocar otra pestaña no debe borrarlo. */
import { getItem, isCount, isRecord, parseJson, removeItem, setItem } from './storage'

export interface ExamAnswer {
  method?: number
  text: string
  marks: { x: number; y: number }[]
  top?: number
}

export interface ExamState {
  seed: number
  /** Momento en que se acaba el tiempo (ms). El reloj no se detiene al salir. */
  deadline: number
  cur: number
  submitted: boolean
  answers: ExamAnswer[]
}

export const MIN_MINUTES = 10
export const MAX_MINUTES = 240
export const DEFAULT_MINUTES = 90
/** Un examen sin tocar durante un día ya no se retoma. */
const STALE_MS = 24 * 60 * 60_000
const KEY = 'ci.examen'

export function clampMinutes(raw: string): number {
  const n = Math.round(Number(raw))
  if (!raw.trim() || !Number.isFinite(n)) return DEFAULT_MINUTES
  return Math.min(MAX_MINUTES, Math.max(MIN_MINUTES, n))
}

const isMark = (m: unknown) => isRecord(m) && Number.isFinite(m.x) && Number.isFinite(m.y)
const isAnswer = (a: unknown): a is ExamAnswer => isRecord(a) && typeof a.text === 'string' && Array.isArray(a.marks) && a.marks.every(isMark)

export function parseExam(raw: string | null, size: number, now = Date.now()): ExamState | null {
  const v = parseJson(raw)
  if (!isRecord(v) || !isCount(v.seed) || !isCount(v.cur) || v.cur >= size) return null
  if (typeof v.deadline !== 'number' || !Number.isFinite(v.deadline) || typeof v.submitted !== 'boolean') return null
  if (!Array.isArray(v.answers) || v.answers.length !== size || !v.answers.every(isAnswer)) return null
  if (now - v.deadline > STALE_MS) return null
  return v as unknown as ExamState
}

export const loadExam = (size: number) => parseExam(getItem(KEY), size)
export const saveExam = (s: ExamState) => setItem(KEY, JSON.stringify(s))
export const clearExam = () => removeItem(KEY)
