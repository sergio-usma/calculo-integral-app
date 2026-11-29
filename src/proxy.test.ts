import { afterEach, describe, expect, it, vi } from 'vitest'
import worker from '../proxy/worker'
import type { Env } from '../proxy/worker'

const env: Env = { OPENCODE_API_KEY: 'clave-secreta-de-prueba', ACCESS_CODE: 'codigo', MODEL: 'modelo-fijo', ALLOWED_ORIGINS: 'https://ok.test' }
const call = (o: { origin?: string; code?: string; body?: unknown; method?: string; env?: Env } = {}) =>
  worker.fetch(
    new Request('https://proxy.test/chat/completions', {
      method: o.method ?? 'POST',
      headers: { Origin: o.origin ?? 'https://ok.test', Authorization: `Bearer ${o.code ?? 'codigo'}`, 'x-opencode-session': 'abc-1' },
      body: o.method === 'OPTIONS' ? undefined : JSON.stringify(o.body ?? { model: 'otro-caro', max_tokens: 999999, messages: [{ role: 'user', content: 'hola' }] }),
    }),
    o.env ?? env,
  )

afterEach(() => vi.unstubAllGlobals())
const upstream = (status = 200) => {
  const f = vi.fn(async (_url: string, _init: RequestInit) => new Response('data: [DONE]\n\n', { status }))
  vi.stubGlobal('fetch', f)
  return f
}

describe('proxy del agente', () => {
  it('rechaza origen ajeno, código incorrecto y cuerpo inválido sin llamar al proveedor', async () => {
    const f = upstream()
    expect((await call({ origin: 'https://malo.test' })).status).toBe(403)
    expect((await call({ code: 'otro' })).status).toBe(401)
    expect((await call({ code: '' })).status).toBe(401)
    expect((await call({ body: { messages: [{ role: 'tool', content: 'x' }] } })).status).toBe(400)
    expect(f).not.toHaveBeenCalled()
  })
  it('responde al preflight CORS', async () => {
    const r = await call({ method: 'OPTIONS' })
    expect(r.status).toBe(204)
    expect(r.headers.get('Access-Control-Allow-Origin')).toBe('https://ok.test')
  })
  it('fija modelo y límite, añade la clave y no la devuelve', async () => {
    const f = upstream()
    const r = await call()
    expect(r.status).toBe(200)
    const init = f.mock.calls[0][1]
    expect(JSON.parse(init.body as string)).toMatchObject({ model: 'modelo-fijo', max_tokens: 4000, stream: true })
    expect(init.headers).toMatchObject({ Authorization: 'Bearer clave-secreta-de-prueba', 'x-opencode-session': 'abc-1' })
    expect((await r.text()) + JSON.stringify([...r.headers])).not.toContain('clave-secreta')
  })
  it('un rechazo de la clave en el proveedor no se confunde con el código de acceso', async () => {
    upstream(401)
    expect((await call()).status).toBe(502)
  })
  it('respeta el límite de peticiones', async () => {
    upstream()
    expect((await call({ env: { ...env, LIMITER: { limit: async () => ({ success: false }) } } })).status).toBe(429)
  })
})
