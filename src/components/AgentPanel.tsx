import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { LATEX_HINT, useAgent } from '../agent/AgentContext'
import type { Msg } from '../agent/AgentContext'
import { userView } from '../agent/shown'
import { agentDoc } from '../print/builders'
import { usePrint } from '../print/PrintContext'
import { ErrorBoundary } from './ErrorBoundary'
import { Icon } from './Icon'
import { Md, Tex } from './Tex'

const QUICK: [string, string][] = [
  ['Explica esta línea', 'Explícame con detalle la línea referenciada: qué hace, por qué es válida y qué álgebra hay escondida.'],
  ['¿Por qué ese signo / número?', 'En la línea referenciada, ¿por qué aparece ese signo o ese número? Justifícalo paso a paso.'],
  ['Ejemplo más simple', 'Dame un ejemplo con números muy simples que use la misma idea de la línea referenciada.'],
  ['Álgebra de base', 'Qué reglas de álgebra necesito dominar para entender esta línea? Dame un mini-repaso con un ejemplo.'],
  ['Relaciónala con Python', 'Muéstrame cómo se relaciona esta línea con el código Python del ejercicio.'],
  ['Truco para recordarlo', 'Dame una regla mnemotécnica corta para no olvidar esta idea en el examen.'],
]

/** Iconos de la cabecera: trazo único de 1.8 sobre una rejilla de 24. */
const ICONS = {
  history: 'M3.5 12a8.5 8.5 0 1 0 2.6-6.1M3.5 4v4h4M12 7.5V12l3.2 2',
  new: 'M11 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-5M17.7 3.8a1.9 1.9 0 0 1 2.7 2.7L12.5 14.4l-3.6.9.9-3.6z',
  expand: 'M9 6l-6 6 6 6M15 6l6 6-6 6M3 12h18',
  reduce: 'M3 6l6 6-6 6M21 6l-6 6 6 6M9 12H3M21 12h-6',
  close: 'M6 6l12 12M18 6L6 18',
}

function HeadButton({ icon, label, pressed, className, onClick }: { icon: keyof typeof ICONS; label: string; pressed?: boolean; className?: string; onClick: () => void }) {
  return (
    <button type="button" className={className ? `agent-icon ${className}` : 'agent-icon'} aria-label={label} title={label} aria-pressed={pressed} onClick={onClick}>
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        <path d={ICONS[icon]} />
      </svg>
    </button>
  )
}

/** Tu mensaje: si lo escribió un botón, se ve qué pediste y no las instrucciones que viajan al modelo. */
function UserMessage({ m }: { m: Msg }) {
  const { action, note, text } = userView(m)
  return (
    <>
      {action && <b className="msg-action">{action}</b>}
      {note && <Md>{note}</Md>}
      {text && <span className="msg-text">{text}</span>}
      {m.refs?.map((r) => (
        <div key={r.kind + r.n} className="msg-ref">
          <span className="msg-ref-n">
            {r.kind}
            {r.n}
          </span>
          {r.kind === 'L' ? <Tex>{r.text}</Tex> : <code>{r.text}</code>}
        </div>
      ))}
    </>
  )
}

/** Lo que se preguntó, para ponerlo encima de la respuesta en el PDF. */
function questionOf(m: Msg | undefined): string {
  if (!m || m.role !== 'user') return ''
  const { action, note, text } = userView(m)
  const refs = (m.refs ?? []).filter((r) => r.kind === 'L').map((r) => `Línea ${r.n}:\n$$\n${r.text}\n$$`)
  return [action && `**${action}**`, note, text, ...refs].filter(Boolean).join('\n\n')
}

export function AgentPanel() {
  const a = useAgent()
  const print = usePrint()
  const [text, setText] = useState('')
  const [hist, setHist] = useState(false)
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    end.current?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'nearest' })
  }, [a.messages])
  // Teclado: al abrirse, el foco entra al panel (al cuadro de texto, o al panel si aún no hay agente configurado);
  // Escape con el foco dentro lo cierra y devuelve el foco al botón de la barra que lo abrió.
  const box = useRef<HTMLElement>(null)
  const { open, setOpen } = a
  useEffect(() => {
    if (!open) return
    const panel = box.current
    const opener = document.activeElement instanceof HTMLElement && !panel?.contains(document.activeElement) ? document.activeElement : null
    // En pantalla táctil, al panel: enfocar el cuadro de texto abriría el teclado del sistema sin que se pidiera.
    const touch = window.matchMedia('(pointer: coarse)').matches
    ;((touch ? null : panel?.querySelector<HTMLElement>('.agent-input textarea')) ?? panel)?.focus({ preventScroll: true })
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented || !panel?.contains(document.activeElement)) return
      e.preventDefault()
      setOpen(false)
      ;(opener?.isConnected ? opener : document.querySelector<HTMLElement>('.btn-top[aria-label="Agente de IA"]'))?.focus()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [open, setOpen])
  if (!a.open) return null
  const submit = () => {
    const t = text.trim()
    if (!t) return
    setText('')
    void a.send(t)
  }
  return (
    <aside className={`agent${a.wide ? ' wide' : ''}`} aria-label="Agente de IA" ref={box} tabIndex={-1}>
      <div className="agent-head">
        <div className="agent-title">
          <b>Agente tutor</b>
          {a.configured && <span className="muted agent-model" title={a.settings.model}>{a.settings.model}</span>}
        </div>
        <HeadButton icon="history" label="Historial de conversaciones" pressed={hist} onClick={() => setHist((h) => !h)} />
        <HeadButton icon="new" label="Conversación nueva (la actual se guarda)" onClick={() => { a.newChat(); setHist(false) }} />
        <HeadButton icon={a.wide ? 'reduce' : 'expand'} label={a.wide ? 'Reducir el panel' : 'Ampliar el panel'} pressed={a.wide} className="expand-btn" onClick={() => a.setWide(!a.wide)} />
        <HeadButton icon="close" label="Cerrar el agente" className="agent-close" onClick={() => a.setOpen(false)} />
      </div>
      {hist && (
        <div className="agent-hist" role="list">
          {a.sessions.length === 0 && <p className="muted">Aún no hay conversaciones guardadas.</p>}
          {a.sessions.map((s) => (
            <div key={s.id} className="hist-item" role="listitem">
              <button className="hist-open" onClick={() => { a.loadSession(s.id); setHist(false) }}>
                <b>{s.title}</b>
                <span className="muted small">{new Date(s.updatedAt).toLocaleString()} · {s.messages.length} msj</span>
              </button>
              <button className="btn-tiny" onClick={() => a.deleteSession(s.id)} aria-label="Borrar conversación">Borrar</button>
            </div>
          ))}
        </div>
      )}
      {!a.configured ? (
        <div className="agent-body">
          <div className="agent-off">
            <p><b>El agente es opcional.</b> Explica con más detalle la línea que elijas. Todo lo demás de la app funciona sin él.</p>
            <p>Para usarlo con tu proveedor necesitas tu clave de API y el ID de un modelo.</p>
            <Link className="btn btn-primary btn-big" to="/config" onClick={() => a.setOpen(false)}>Configurarlo en Ajustes</Link>
            {a.ref && (
              <div className="ref-chip">
                <b>Línea elegida: {a.ref.kind}{a.ref.n}</b>
                {a.ref.kind === 'L' ? <Tex>{a.ref.text}</Tex> : <code>{a.ref.text}</code>}
              </div>
            )}
          </div>
        </div>
      ) : (
        <>
      <div className="agent-body">
      <div className="agent-ctx">
        {a.problem ? (
          <>
            <div className="muted">Ejercicio abierto:</div>
            <Tex>{a.problem.statement}</Tex>
          </>
        ) : (
          <span className="muted">Abre un ejercicio para que el agente conozca el contexto.</span>
        )}
        {a.ref && (
          <div className="ref-chip">
            <b>
              {a.ref.kind}
              {a.ref.n}
            </b>
            {a.ref.kind === 'L' ? <Tex>{a.ref.text}</Tex> : <code>{a.ref.text}</code>}
            <button className="btn-tiny" onClick={() => a.selectRef(null)} aria-label="Quitar referencia">Quitar</button>
          </div>
        )}
        <div className="muted small">{a.problem && !a.problem.pyLines.length ? <>Toca una línea del procedimiento o escribe <code>@L5</code> en tu mensaje.</> : <>Toca una línea (L = procedimiento, P = Python) o escribe <code>@L5</code>, <code>@P12</code> en tu mensaje.</>}</div>
      </div>
      <div className="quick">
        {(a.problem?.quick ?? QUICK.filter(([label]) => !a.problem || a.problem.pyLines.length > 0 || !label.includes('Python'))).map(([l, q]) => (
          <button key={l} className="chip" disabled={a.busy} onClick={() => void a.send(q + LATEX_HINT, undefined, { action: l })}>
            {l}
          </button>
        ))}
      </div>
      <div className="agent-msgs">
        {a.messages.length === 0 && <p className="muted">Pregunta tu duda de cálculo: el agente responde paso a paso y con fórmulas. No atiende otros temas.</p>}
        {a.messages.map((m, i) => (
          <div key={m.id} className={`msg ${m.role}`}>
            {m.role === 'user' ? (
              <UserMessage m={m} />
            ) : m.content ? (
              <>
                <ErrorBoundary resetKey={m.content.length} fallback={() => <pre className="md-raw">{m.content}</pre>}>
                  <Md steps>{m.content}</Md>
                </ErrorBoundary>
                {!(a.busy && i === a.messages.length - 1) && (
                  <button
                    type="button"
                    className="msg-print"
                    aria-label="Guardar esta explicación en PDF"
                    title="Guardar esta explicación en PDF"
                    onClick={() => print.open({ what: 'esta explicación', options: [], build: () => agentDoc(questionOf(a.messages[i - 1]), m.content, a.problem?.title ?? null) })}
                  >
                    <Icon name="printer" size={18} />
                    <span>PDF</span>
                  </button>
                )}
              </>
            ) : (
              <span className="muted">pensando…</span>
            )}
          </div>
        ))}
        <div ref={end} />
      </div>
      </div>
      <div className="agent-input">
        <textarea
          value={text}
          rows={2}
          placeholder="Escribe tu duda… (usa @L5 o @P12 para citar una línea)"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              submit()
            }
          }}
        />
        {a.busy ? (
          <button className="btn" onClick={a.stop}>Detener</button>
        ) : (
          <button className="btn btn-primary" onClick={submit}>Enviar</button>
        )}
      </div>
        </>
      )}
    </aside>
  )
}
