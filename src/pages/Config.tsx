import { useState } from 'react'
import { useAgent } from '../agent/AgentContext'
import { streamChat } from '../agent/client'
import { DEFAULT_SETTINGS, PROVIDERS, PROXY_MODEL, PROXY_URL } from '../agent/settings'
import { REFUSAL } from '../agent/system'
import type { ProviderId } from '../agent/settings'
import { Row } from '../components/Sheet'
import { Tex } from '../components/Tex'
import { Switch } from '../components/Workspace'
import { setLeadOn, useLeadPref } from '../prefs'
import { setTheme, useTheme } from '../theme'

export function Config() {
  const { settings, setSettings, configured } = useAgent()
  const leadPref = useLeadPref()
  const theme = useTheme()
  const [show, setShow] = useState(false)
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null)
  const [testing, setTesting] = useState(false)
  const proxy = settings.provider === 'proxy'
  const set = (p: Partial<typeof settings>) => setSettings({ ...settings, ...p })

  const test = async () => {
    setTesting(true)
    setStatus(null)
    let out = ''
    try {
      // Una duda de cálculo: el agente incluido no contesta otra cosa.
      await streamChat({ settings, messages: [{ role: 'user', content: '¿Cuál es la integral de 2x? Responde en una sola línea.' }], onDelta: (d) => (out += d) })
      setStatus(out && out !== REFUSAL ? { ok: true, text: `Conexión correcta. Respuesta del modelo: “${out.trim().slice(0, 80)}”` } : { ok: false, text: 'Conectó pero el modelo no devolvió texto. Revisa el ID del modelo.' })
    } catch (e) {
      setStatus({ ok: false, text: (e as Error).message })
    }
    setTesting(false)
  }

  return (
    <div className="page">
      <Row>
        <h1>Ajustes</h1>
        <p className="lead">Cómo se ve la app, cómo se escriben las funciones y, si quieres, la conexión del agente de IA.</p>
      </Row>
      <Row rule margin={<h2>Apariencia</h2>}>
        <Switch checked={theme === 'dark'} onChange={(on) => setTheme(on ? 'dark' : 'light')}>
          Modo oscuro
        </Switch>
        <p className="muted">La app viene en modo claro, con las fichas sobre fondo blanco. El oscuro descansa la vista de noche o con poca luz. También se cambia con el sol o la luna de la barra superior. La impresión y el PDF salen siempre en papel blanco.</p>
      </Row>
      <Row rule margin={<h2>Escritura</h2>}>
        <Switch checked={leadPref} onChange={setLeadOn}>
          Empezar cada función con su nombre, como <Tex>{'f(x)='}</Tex>
        </Switch>
        <p className="muted">
          Los campos de funciones nacen con su lado izquierdo ya escrito, como en el cuaderno. Escribirlo siempre ayuda a no confundir una función con un número. Puedes borrarlo: la respuesta se acepta igual y solo verás un recordatorio. Apágalo si prefieres empezar con el campo vacío.
        </p>
      </Row>
      <Row rule margin={<h2>Agente de IA</h2>}>
        <p>
          {PROXY_URL ? 'El agente incluido funciona sin clave y solo responde dudas de Cálculo y de los ejercicios de la app. También puedes usar tu propia clave de API (API key).' : 'Pega tu propia clave de API (API key).'} El agente es <b>opcional</b>: toda la app funciona sin él. Con él puedes pedir explicaciones más profundas de cada línea del procedimiento y del código Python.
        </p>
      </Row>
      <Row rule margin={<h2>Conexión</h2>}>
        <label className="field">
          Proveedor
          <select
            value={settings.provider}
            onChange={(e) => {
              const pv = e.target.value as ProviderId
              // La clave de un proveedor no pasa al otro tipo.
              const crossing = (pv === 'proxy') !== proxy
              set({
                provider: pv,
                baseUrl: PROVIDERS[pv].baseUrl || settings.baseUrl,
                ...(crossing ? { apiKey: '', model: pv === 'proxy' ? PROXY_MODEL : '' } : {}),
              })
            }}
          >
            {Object.entries(PROVIDERS).filter(([k]) => k !== 'proxy' || PROXY_URL).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
        </label>
        {!proxy && (
        <label className="field">
          URL base (editable)
          <input value={settings.baseUrl} onChange={(e) => set({ baseUrl: e.target.value })} placeholder="https://…/v1" spellCheck={false} />
          <small className="muted">Se llama a <code>{'{URL base}'}/chat/completions</code> (formato compatible con OpenAI, con streaming).</small>
        </label>
        )}
        {!proxy && (
        <label className="field">
          Clave de API (API key)
          <span className="inline">
            <input type={show ? 'text' : 'password'} value={settings.apiKey} onChange={(e) => set({ apiKey: e.target.value })} placeholder="sk-…" autoComplete="off" spellCheck={false} />
            <button className="btn-tiny" onClick={() => setShow(!show)}>{show ? 'Ocultar' : 'Mostrar'}</button>
          </span>
        </label>
        )}
        {!proxy && (
        <label className="field">
          ID del modelo (texto libre)
          <input value={settings.model} onChange={(e) => set({ model: e.target.value })} placeholder={PROVIDERS[settings.provider].modelHint} spellCheck={false} />
          <small className="muted">Escribe exactamente el ID que quieras usar; no hay lista cerrada.</small>
        </label>
        )}
        {proxy && <p className="muted">No necesita clave. Modelo: <code>{PROXY_MODEL}</code> (opencode Go). Tiene un máximo de preguntas por minuto y por día.</p>}
        <div className="row">
          <button className="btn btn-primary" onClick={test} disabled={!configured || testing}>
            {testing ? 'Probando…' : 'Probar conexión'}
          </button>
          <button className="btn" onClick={() => { setSettings(DEFAULT_SETTINGS); setStatus(null) }}>Borrar clave y ajustes</button>
        </div>
        {status && <div className={`note ${status.ok ? 'tip' : 'warn'}`}>{status.text}</div>}
      </Row>
      <Row rule margin={<h2>Privacidad y seguridad</h2>}>
        <ul>
          <li>Si usas tu propia clave, se guarda <b>solo en este navegador</b>. No se sube a internet ni viene dentro de la app publicada.</li>
          <li>Con tu propia clave, las preguntas van <b>directamente desde tu navegador</b> al proveedor. Con el <b>agente incluido</b> pasan por un servidor intermedio (Cloudflare Worker) que las revisa para que sean de la materia, añade la clave y las reenvía a opencode Go; no guarda las conversaciones, solo cuenta cuántas hay al día. No escribas datos personales.</li>
          <li>No uses este equipo si es compartido, o pulsa «Borrar clave y ajustes» al terminar. Usa una clave con límite de gasto.</li>
          <li>Si el proveedor bloquea llamadas desde el navegador (CORS), verás un mensaje de conexión: en ese caso usa otra URL base compatible.</li>
          <li>La URL de opencode Go (<code>https://opencode.ai/inference/go/v1</code>) puede cambiar: si falla, corrígela con la de tu plan.</li>
        </ul>
      </Row>
    </div>
  )
}
