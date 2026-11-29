import { afterEach, describe, expect, it, vi } from 'vitest'
import { parseSettings, DEFAULT_SETTINGS } from './agent/settings'
import { loadSessions } from './agent/history'
import { streamChat } from './agent/client'
import { currentStreak, parseAlg, parseCards, parsePlan, parseStreak } from './app-storage'
import { latexToExpr } from './engine/latex'
import { numberOf, sameExpr } from './engine/quiz'
import { clampMinutes, parseExam } from './exam-store'
import { parseFamily, parseLevel, parseLine, parseSeed } from './params'
import { getItem, setItem } from './storage'

const BROKEN = [null, '', 'no-json', 'null', '5', '"x"', '[]', '{}', '[null]', '{"a":null}', '{"a":{"box":"x"}}']

afterEach(() => vi.unstubAllGlobals())

describe('datos guardados dañados', () => {
  it('nunca lanzan y devuelven la forma esperada', () => {
    for (const raw of BROKEN) {
      expect(parseCards(raw)).toEqual({})
      expect(parseAlg(raw)).toEqual({})
      expect(parsePlan(raw)).toEqual([])
      expect(parseStreak(raw)).toEqual({ last: '', streak: 0, days: [] })
      expect(typeof parseSettings(raw).apiKey).toBe('string')
      expect(parseExam(raw, 11)).toBeNull()
    }
  })
  it('conservan lo que sí está bien', () => {
    expect(parseCards('{"a":{"box":2,"due":1},"b":7}')).toEqual({ a: { box: 2, due: 1 } })
    expect(parseAlg('{"a":{"ok":1,"total":2},"b":{"ok":3,"total":0}}')).toEqual({ a: { ok: 1, total: 2 } })
    expect(parseSettings('{"apiKey":5,"model":"m","provider":"otro"}')).toEqual({ ...DEFAULT_SETTINGS, model: 'm' })
  })
  it('descartan conversaciones incompletas', () => {
    const good = { id: 's', title: 't', updatedAt: 1, messages: [{ id: 1, role: 'user', content: 'hola' }] }
    vi.stubGlobal('localStorage', { getItem: () => JSON.stringify([{ id: 'a' }, good, { ...good, messages: [null] }]) })
    expect(loadSessions()).toEqual([good])
  })
  it('con el almacenamiento bloqueado no lanzan', () => {
    const blocked = () => {
      throw new Error('SecurityError')
    }
    vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked, removeItem: blocked })
    expect(getItem('x')).toBeNull()
    expect(() => setItem('x', '1')).not.toThrow()
    expect(loadSessions()).toEqual([])
  })
})

describe('racha', () => {
  const now = Date.parse('2026-03-10T12:00:00Z')
  const s = (last: string) => ({ last, streak: 4, days: [] })
  it('sigue si hubo actividad hoy o ayer y se pierde si no', () => {
    expect(currentStreak(s('2026-03-10'), now)).toBe(4)
    expect(currentStreak(s('2026-03-09'), now)).toBe(4)
    expect(currentStreak(s('2026-03-08'), now)).toBe(0)
  })
})

describe('direcciones', () => {
  it('rechazan ejercicios y niveles que no existen', () => {
    for (const bad of ['99', 'abc', '', '-1', '1.5', undefined]) expect(parseFamily(bad)).toBeNull()
    expect(parseFamily('13')).toBe(13)
    expect(parseLevel('ZZ')).toBeNull()
    expect(parseLevel('H2')).toBe('H2')
  })
  it('corrigen variante y línea', () => {
    for (const bad of [null, 'abc', '-3', '1e308', '2.5']) expect(parseSeed(bad)).toBe(1)
    expect(parseSeed('42')).toBe(42)
    for (const bad of [null, 'abc', '-1', 'Infinity']) expect(parseLine(bad)).toBe(0)
    expect(parseLine('7')).toBe(7)
  })
})

describe('examen', () => {
  const state = { seed: 5, deadline: 1_000_000, cur: 0, submitted: false, answers: [{ text: '', marks: [] }] }
  it('acota el tiempo', () => {
    expect(clampMinutes('')).toBe(90)
    expect(clampMinutes('abc')).toBe(90)
    expect(clampMinutes('0')).toBe(10)
    expect(clampMinutes('-5')).toBe(10)
    expect(clampMinutes('9999')).toBe(240)
    expect(clampMinutes('45')).toBe(45)
  })
  it('se retoma solo si está completo y es reciente', () => {
    expect(parseExam(JSON.stringify(state), 1, 999_000)).toEqual(state)
    expect(parseExam(JSON.stringify(state), 2, 999_000)).toBeNull()
    expect(parseExam(JSON.stringify(state), 1, state.deadline + 25 * 3600_000)).toBeNull()
    expect(parseExam(JSON.stringify({ ...state, answers: [{ text: 1, marks: [] }] }), 1, 999_000)).toBeNull()
  })
})

describe('respuestas absurdas', () => {
  const PIECES = ['\\frac', '\\sqrt', '{', '}', '(', ')', '^', '_', '|', '[', ']', 'x', '1', '.', '\\pi', '\\sin', '-', '+', ';', '=', '😀', '\\placeholder', '\\\\', '$', '"', 'ñ', ' ']
  it('nunca lanzan al leerlas ni al corregirlas', () => {
    let seed = 7
    const next = () => (seed = (seed * 48271) % 2147483647)
    for (let i = 0; i < 1500; i++) {
      const latex = Array.from({ length: 1 + (next() % 14) }, () => PIECES[next() % PIECES.length]).join('')
      const expr = latexToExpr(latex)
      expect(typeof expr).toBe('string')
      sameExpr(expr, 'x^2', 'x')
      numberOf(expr)
    }
  })
  it('rechaza las desmesuradas sin colgarse', () => {
    expect(latexToExpr('{'.repeat(100_000))).toBe('?')
    expect(latexToExpr('\\frac'.repeat(399))).toEqual(expect.any(String))
    expect(numberOf(latexToExpr('\\frac{1}{0}'))).toBeNull()
  })
})

describe('agente', () => {
  const settings = { provider: 'openai' as const, baseUrl: 'https://x/v1', apiKey: 'k', model: 'm' }
  const stream = (read: () => Promise<unknown>) => async () => ({ ok: true, body: { getReader: () => ({ read }) } })
  it('corta una respuesta que no llega', async () => {
    vi.stubGlobal('fetch', () => new Promise(() => {}))
    await expect(streamChat({ settings, messages: [], onDelta: () => {}, idleMs: 20 })).rejects.toThrow('tardó demasiado')
  })
  it('explica en español una conexión cortada a medias', async () => {
    vi.stubGlobal('fetch', stream(() => Promise.reject(new TypeError('network error'))))
    await expect(streamChat({ settings, messages: [], onDelta: () => {} })).rejects.toThrow('se cortó')
  })
})
