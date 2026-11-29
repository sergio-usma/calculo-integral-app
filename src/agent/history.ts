import { getItem, isRecord, parseJson, setItem } from '../storage'
import type { Msg } from './AgentContext'

export interface Session {
  id: string
  title: string
  problemId?: string
  updatedAt: number
  messages: Msg[]
}

const KEY = 'ci.agent.history'
const MAX = 30

const isMessage = (m: unknown) => isRecord(m) && typeof m.id === 'number' && typeof m.content === 'string' && ['user', 'assistant', 'error'].includes(m.role as string)

const isSession = (s: unknown): s is Session =>
  isRecord(s) && typeof s.id === 'string' && typeof s.title === 'string' && typeof s.updatedAt === 'number' && Array.isArray(s.messages) && s.messages.every(isMessage)

export function loadSessions(): Session[] {
  const raw = parseJson(getItem(KEY))
  return Array.isArray(raw) ? raw.filter(isSession) : []
}

export function saveSessions(list: Session[]): void {
  setItem(KEY, JSON.stringify(list.slice(0, MAX)))
}

/** Inserta/actualiza una sesión (la más reciente primero). Ignora mensajes de error. */
export function upsertSession(list: Session[], s: Session): Session[] {
  const messages = s.messages.filter((m) => m.role !== 'error' && m.content)
  if (!messages.length) return list
  return [{ ...s, messages }, ...list.filter((x) => x.id !== s.id)].slice(0, MAX)
}
