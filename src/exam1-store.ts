/* El examen de Cálculo I en curso se guarda: recargar no debe borrarlo. */
import { EXAM1_SIZE } from './exam1'
import { getItem, isCount, isRecord, parseJson, removeItem, setItem } from './storage'

export interface Exam1State {
  seed: number
  /** Momento en que se acaba el tiempo (ms). */
  deadline: number
  cur: number
  submitted: boolean
  /** "ejercicio:pregunta" → lo escrito. */
  answers: Record<string, string>
}

const KEY = 'ci.examen1'
const STALE_MS = 24 * 60 * 60_000

export function parseExam1(raw: string | null, now = Date.now()): Exam1State | null {
  const v = parseJson(raw)
  if (!isRecord(v) || !isCount(v.seed) || !isCount(v.cur) || v.cur >= EXAM1_SIZE) return null
  if (typeof v.deadline !== 'number' || !Number.isFinite(v.deadline) || typeof v.submitted !== 'boolean') return null
  if (!isRecord(v.answers) || !Object.values(v.answers).every((a) => typeof a === 'string')) return null
  if (now - v.deadline > STALE_MS) return null
  return v as unknown as Exam1State
}

export const loadExam1 = () => parseExam1(getItem(KEY))
export const saveExam1 = (s: Exam1State) => setItem(KEY, JSON.stringify(s))
export const clearExam1 = () => removeItem(KEY)
