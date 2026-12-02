import type { Settings } from './settings'
import { TRANSCRIBE } from './system'

export { TRANSCRIBE }

/** Texto o, para leer una foto, texto e imagen (formato compatible con OpenAI). */
export type ContentPart = { type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } }

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string | ContentPart[]
}


/** Los mensajes para leer una imagen (data URL). */
export function transcribeMessages(image: string): ChatMessage[] {
  return [
    { role: 'system', content: TRANSCRIBE },
    { role: 'user', content: [{ type: 'text', text: 'Transcribe a LaTeX lo que está escrito.' }, { type: 'image_url', image_url: { url: image } }] },
  ]
}

/** Lo que devuelve el modelo, limpio: sin $, sin bloques de código y sin «\[ \]». */
export function cleanLatex(said: string): string | null {
  const s = said
    .replace(/<think>[\s\S]*?<\/think>/g, '')
    .replace(/```(?:latex|tex)?/gi, '')
    .replace(/^\s*\$\$?|\$\$?\s*$/g, '')
    .replace(/^\s*\\\[|\\\]\s*$/g, '')
    .trim()
  return !s || /^no\.?$/i.test(s) ? null : s
}

/** Lee una foto o imagen y devuelve el LaTeX de lo escrito. Con el agente incluido usa su ruta propia (modelo con visión). */
export async function transcribe(settings: Settings, image: string, signal?: AbortSignal): Promise<string> {
  const proxy = settings.provider === 'proxy'
  const base = settings.baseUrl.replace(/\/+$/, '')
  let res: Response
  try {
    res = await fetch(proxy ? `${base}/transcribe` : `${base}/chat/completions`, {
      method: 'POST',
      signal,
      headers: { 'Content-Type': 'application/json', ...(proxy ? {} : { Authorization: `Bearer ${settings.apiKey.trim()}` }) },
      body: JSON.stringify(proxy ? { image } : { model: settings.model.trim(), messages: transcribeMessages(image), stream: false }),
    })
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e
    throw new Error('No se pudo conectar para leer la imagen. Revisa tu conexión.')
  }
  const body = await res.text()
  if (!res.ok) throw new Error((proxy && proxyMessage(body)) || friendlyError(res.status, body))
  let said = ''
  try {
    const j = JSON.parse(body)
    said = j.latex ?? j.choices?.[0]?.message?.content ?? ''
  } catch {
    said = ''
  }
  const latex = cleanLatex(String(said))
  if (!latex) throw new Error('No encontré una fórmula en la imagen. Prueba con una foto más cerca y con buena luz, o recórtala a la fórmula.')
  return latex
}

/** Extrae eventos "data: ..." completos de un buffer SSE; devuelve lo que sobra para el siguiente trozo. */
export function splitSSE(buffer: string): { events: string[]; rest: string } {
  const parts = buffer.split(/\r?\n\r?\n/)
  const rest = parts.pop() ?? ''
  const events: string[] = []
  for (const block of parts) {
    const data = block
      .split(/\r?\n/)
      .filter((l) => l.startsWith('data:'))
      .map((l) => l.slice(5).trimStart())
      .join('\n')
    if (data) events.push(data)
  }
  return { events, rest }
}

/** Texto nuevo contenido en un evento SSE de chat.completions ('' si no hay; null si es [DONE]). */
export function deltaOf(event: string): string | null {
  if (event.trim() === '[DONE]') return null
  try {
    const j = JSON.parse(event)
    const c = j.choices?.[0]
    return c?.delta?.content ?? c?.message?.content ?? ''
  } catch {
    return ''
  }
}

export function friendlyError(status: number, body: string): string {
  let msg = ''
  try {
    msg = JSON.parse(body)?.error?.message ?? ''
  } catch {
    msg = body.slice(0, 200)
  }
  if (status === 401 || status === 403) return `La clave fue rechazada (${status}). Revisa que la clave de API sea correcta y tenga acceso al modelo. ${msg}`
  if (status === 404) return `No se encontró el modelo o la ruta (404). Revisa el ID del modelo y la URL base. ${msg}`
  if (status === 429) return `Demasiadas solicitudes o sin saldo (429). ${msg}`
  if (status >= 500) return `El servidor del proveedor falló (${status}). Intenta de nuevo. ${msg}`
  return `Error ${status}. ${msg}`
}

function proxyMessage(body: string): string {
  try {
    const message: unknown = JSON.parse(body)?.error?.message
    return typeof message === 'string' ? message : ''
  } catch {
    return ''
  }
}

export const newSessionId = () => `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`

/** Sin ningún dato durante este tiempo, se corta: nadie debe quedarse mirando «pensando…». */
export const IDLE_MS = 60_000
const SLOW = 'El agente tardó demasiado en responder. Revisa tu conexión e intenta de nuevo.'
const CUT = 'La conexión se cortó antes de terminar la respuesta. Intenta de nuevo.'

/** Espera una promesa, pero no más que el límite de inactividad. */
function within<T>(work: Promise<T>, ms: number, onTimeout: () => void): Promise<T> {
  return new Promise((res, rej) => {
    const timer = setTimeout(() => {
      onTimeout()
      rej(new Error(SLOW))
    }, ms)
    work.then(
      (v) => {
        clearTimeout(timer)
        res(v)
      },
      (e) => {
        clearTimeout(timer)
        rej(e)
      },
    )
  })
}

export async function streamChat(opts: {
  settings: Settings
  messages: ChatMessage[]
  signal?: AbortSignal
  onDelta: (text: string) => void
  /** Identificador estable de la conversación (lo exige opencode Go; solo se envía al proxy). */
  sessionId?: string
  idleMs?: number
}): Promise<void> {
  const { settings, messages, signal, onDelta, sessionId, idleMs = IDLE_MS } = opts
  const proxy = settings.provider === 'proxy'
  const url = `${settings.baseUrl.replace(/\/+$/, '')}/chat/completions`
  // El corte puede venir del botón «Detener» o del límite de tiempo.
  const ac = new AbortController()
  signal?.addEventListener('abort', () => ac.abort())
  if (signal?.aborted) ac.abort()
  let res: Response
  try {
    res = await within(fetch(url, {
      method: 'POST',
      signal: ac.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(proxy ? { 'x-opencode-session': sessionId ?? newSessionId() } : { Authorization: `Bearer ${settings.apiKey.trim()}` }),
      },
      body: JSON.stringify({ model: settings.model.trim(), messages, stream: true }),
    }), idleMs, () => ac.abort())
  } catch (e) {
    if ((e as Error).message === SLOW) throw e
    if ((e as Error).name === 'AbortError') return
    throw new Error('No se pudo conectar. Puede ser falta de internet o que el proveedor no permita llamadas desde el navegador (CORS).')
  }
  if (!res.ok) {
    const body = await res.text().catch(() => '')
    // El agente incluido ya explica en español qué pasó (límites, tope del día, pregunta demasiado larga).
    throw new Error((proxy && proxyMessage(body)) || friendlyError(res.status, body))
  }
  if (!res.body) {
    const j = await res.json()
    onDelta(j.choices?.[0]?.message?.content ?? '')
    return
  }
  const reader = res.body.getReader()
  const dec = new TextDecoder()
  let buf = ''
  for (;;) {
    let chunk: ReadableStreamReadResult<Uint8Array>
    try {
      chunk = await within(reader.read(), idleMs, () => ac.abort())
    } catch (e) {
      if ((e as Error).message === SLOW) throw e
      if (signal?.aborted) return
      throw new Error(CUT)
    }
    const { done, value } = chunk
    if (done) break
    buf += dec.decode(value, { stream: true })
    const { events, rest } = splitSSE(buf)
    buf = rest
    for (const ev of events) {
      const d = deltaOf(ev)
      if (d === null) return
      if (d) onDelta(d)
    }
  }
  const tail = splitSSE(buf + '\n\n').events
  for (const ev of tail) {
    const d = deltaOf(ev)
    if (d) onDelta(d)
  }
}
