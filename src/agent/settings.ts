import { getItem, isRecord, parseJson, setItem } from '../storage'

export type ProviderId = 'proxy' | 'openai' | 'opencode' | 'custom'

/** Dirección pública del proxy (carpeta `proxy/`). No es secreta: la clave vive solo en el Worker. */
export const PROXY_URL: string = (import.meta.env?.VITE_AGENT_PROXY_URL ?? '').trim()
/** Solo informativo: el modelo real lo fija el Worker (variable MODEL en proxy/wrangler.toml). */
export const PROXY_MODEL = 'deepseek-v4.1-flash'

export interface Settings {
  provider: ProviderId
  baseUrl: string
  /** Solo con clave propia: el agente incluido no pide ninguna. */
  apiKey: string
  model: string
}

export const PROVIDERS: Record<ProviderId, { label: string; baseUrl: string; modelHint: string }> = {
  proxy: { label: 'Agente incluido (sin clave)', baseUrl: PROXY_URL, modelHint: PROXY_MODEL },
  openai: { label: 'OpenAI', baseUrl: 'https://api.openai.com/v1', modelHint: 'p. ej. el ID exacto del modelo que quieras usar' },
  opencode: { label: 'opencode Go', baseUrl: 'https://opencode.ai/inference/go/v1', modelHint: 'ID del modelo disponible en tu plan de opencode Go' },
  custom: { label: 'Otro (compatible con OpenAI)', baseUrl: '', modelHint: 'ID del modelo en tu proveedor' },
}

const KEY = 'ci.settings.v1'

export const DEFAULT_SETTINGS: Settings = PROXY_URL
  ? { provider: 'proxy', baseUrl: PROXY_URL, apiKey: '', model: PROXY_MODEL }
  : { provider: 'openai', baseUrl: PROVIDERS.openai.baseUrl, apiKey: '', model: '' }

/** Solo los campos con el tipo correcto; el resto queda por defecto. */
export function parseSettings(raw: string | null): Settings {
  const v = parseJson(raw)
  if (!isRecord(v)) return DEFAULT_SETTINGS
  const text = (k: 'baseUrl' | 'apiKey' | 'model') => (typeof v[k] === 'string' ? (v[k] as string) : DEFAULT_SETTINGS[k])
  const provider = typeof v.provider === 'string' && v.provider in PROVIDERS ? (v.provider as ProviderId) : DEFAULT_SETTINGS.provider
  // El antiguo código de acceso que hubiera guardado ya no sirve: no se conserva.
  return { provider, baseUrl: text('baseUrl'), apiKey: provider === 'proxy' ? '' : text('apiKey'), model: text('model') }
}

export const loadSettings = (): Settings => parseSettings(getItem(KEY))

export function saveSettings(s: Settings) {
  setItem(KEY, JSON.stringify(s))
}

export const isConfigured = (s: Settings) => (s.provider === 'proxy' ? s.baseUrl.trim().length > 0 : s.apiKey.trim().length > 0 && s.model.trim().length > 0 && s.baseUrl.trim().length > 0)
