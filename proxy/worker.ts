/**
 * Proxy del agente de IA (Cloudflare Worker). La clave de opencode Go vive solo aquí, como secreto.
 * Secretos: OPENCODE_API_KEY y ACCESS_CODE (`npx wrangler secret put NOMBRE`). No se registra nada.
 */
export interface Env {
  OPENCODE_API_KEY: string
  ACCESS_CODE: string
  MODEL: string
  /** Orígenes permitidos, separados por comas. */
  ALLOWED_ORIGINS: string
  LIMITER?: { limit(o: { key: string }): Promise<{ success: boolean }> }
}

const UPSTREAM = 'https://opencode.ai/inference/go/v1/chat/completions'
const MAX_BODY = 200_000
const MAX_MESSAGES = 24
const MAX_TOKENS = 4000
const ROLES = new Set(['system', 'user', 'assistant'])

/** Comparación sin salida temprana, para no filtrar el código por tiempos de respuesta. */
function sameText(a: string, b: string): boolean {
  let diff = a.length ^ b.length
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i % (b.length || 1))
  return diff === 0
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const origin = req.headers.get('Origin') ?? ''
    const allowed = env.ALLOWED_ORIGINS.split(',').map((s) => s.trim()).includes(origin)
    const cors: Record<string, string> = allowed
      ? {
          'Access-Control-Allow-Origin': origin,
          'Access-Control-Allow-Methods': 'POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-opencode-session',
          Vary: 'Origin',
        }
      : {}
    const fail = (status: number, message: string) =>
      new Response(JSON.stringify({ error: { message } }), { status, headers: { 'Content-Type': 'application/json', ...cors } })

    if (!allowed) return fail(403, 'Origen no permitido.')
    if (!new URL(req.url).pathname.endsWith('/chat/completions')) return fail(404, 'Ruta no encontrada.')
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
    if (req.method !== 'POST') return fail(405, 'Método no permitido.')
    if (!env.OPENCODE_API_KEY || !env.ACCESS_CODE) return fail(500, 'Al proxy le faltan secretos por configurar.')

    // El límite va antes de comprobar el código para frenar también los intentos de adivinarlo.
    const ip = req.headers.get('CF-Connecting-IP') ?? 'local'
    if (env.LIMITER && !(await env.LIMITER.limit({ key: ip })).success) return fail(429, 'Demasiadas solicitudes; espera un minuto.')

    const code = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
    if (!sameText(code, env.ACCESS_CODE)) return fail(401, 'Código de acceso incorrecto.')

    const raw = await req.text()
    if (raw.length > MAX_BODY) return fail(413, 'La conversación es demasiado larga; empieza un chat nuevo.')
    let messages: { role: string; content: string }[]
    try {
      messages = (JSON.parse(raw) as { messages: typeof messages }).messages
      if (!Array.isArray(messages) || !messages.length) throw new Error()
      if (!messages.every((m) => m && ROLES.has(m.role) && typeof m.content === 'string')) throw new Error()
    } catch {
      return fail(400, 'Petición no válida.')
    }
    if (messages.length > MAX_MESSAGES) return fail(413, 'Demasiados mensajes; empieza un chat nuevo.')

    const session = (req.headers.get('x-opencode-session') ?? '').replace(/[^\w-]/g, '').slice(0, 64)
    let up: Response
    try {
      up = await fetch(UPSTREAM, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${env.OPENCODE_API_KEY}`,
          'User-Agent': 'calculo-integral-app/1.0',
          'x-opencode-session': session || crypto.randomUUID(),
        },
        // Se reconstruye el cuerpo: el cliente no puede elegir modelo ni saltarse el límite de salida.
        body: JSON.stringify({ model: env.MODEL, messages: messages.map(({ role, content }) => ({ role, content })), stream: true, max_tokens: MAX_TOKENS }),
      })
    } catch {
      return fail(502, 'No se pudo contactar con opencode Go.')
    }
    // Un 401/403 del proveedor es un problema de la clave del proxy, no del código del estudiante.
    if (up.status === 401 || up.status === 403) return fail(502, `opencode Go rechazó la clave del proxy (${up.status}).`)
    if (!up.ok) return fail(up.status, `opencode Go respondió con error ${up.status}.`)
    return new Response(up.body, {
      status: 200,
      headers: { 'Content-Type': up.headers.get('Content-Type') ?? 'text/event-stream', 'Cache-Control': 'no-store', ...cors },
    })
  },
}
