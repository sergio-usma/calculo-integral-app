/* La mesa de trabajo de «Graficar»: el dibujo grande y fijo a un lado y los controles al otro. En pantalla angosta es una sola columna
   con el dibujo primero; no queda fijo arriba, para que las funciones y el teclado propio tengan la pantalla. El cambio de una a dos columnas depende del ancho de la página (no de la ventana):
   con el panel del agente abierto pasa a una columna a tiempo. */
import { Fragment, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from './Icon'
import type { IconName } from './Icon'

interface WorkspaceProps {
  /** El dibujo (gráfica plana o escenario 3D). Llena el espacio fijo. */
  stage: ReactNode
  /** Una franja sobre el dibujo: conmutadores como «3D · Región plana». */
  bar?: ReactNode
  /** Herramientas dentro del dibujo (`Tools`): iconos grandes y paletas, pensados para tablero digital. */
  tools?: ReactNode
  /** Los controles, en bloques (`WsSection`). */
  children: ReactNode
  /** Lo secundario, a todo el ancho debajo de la mesa (las imágenes). */
  below?: ReactNode
  /** Con dos columnas, el dibujo toma la altura del panel (y el panel reserva el sitio de las funciones plegadas). */
  match?: boolean
}

export function Workspace({ stage, bar, tools, children, below, match = false }: WorkspaceProps) {
  return (
    <>
      <div className={match ? 'ws ws-match' : 'ws'}>
        <div className="ws-stage">
          {bar && <div className="ws-bar">{bar}</div>}
          <div className="ws-view">
            {stage}
            {tools}
          </div>
          {/* En pantalla angosta (o si no cabe en el marco) la paleta abierta va aquí, bajo el dibujo, a todo el ancho. */}
          <div className="ws-tray" />
        </div>
        <div className="ws-panel">{children}</div>
      </div>
      {below && <div className="ws-below">{below}</div>}
    </>
  )
}

/** Un bloque del panel: título en tinta azul con un filete encima, sin caja. */
export function WsSection({ title, hint, children }: { title: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <section className="ws-section">
      <h2>{title}</h2>
      {hint && <p className="ws-hint">{hint}</p>}
      {children}
    </section>
  )
}

/** Una fila de control: etiqueta a la izquierda, valor a la derecha y el deslizador debajo. */
export function Control({ label, value, children }: { label: string; value?: ReactNode; children: ReactNode }) {
  return (
    <label className="ws-control">
      <span className="ws-control-head">
        <span>{label}</span>
        {value !== undefined && <b className="ws-control-value">{value}</b>}
      </span>
      {children}
    </label>
  )
}

/** Un mensaje centrado dentro del dibujo (por ejemplo, qué falta para poder dibujar). */
export function StageMessage({ children, tone = 'plain' }: { children: ReactNode; tone?: 'plain' | 'problem' }) {
  return (
    <div className={`ws-message${tone === 'problem' ? ' is-problem' : ''}`} role="status">
      <p>{children}</p>
    </div>
  )
}

// ------------------------------------------------------------------ herramientas dentro del dibujo

/** Las tres zonas de herramientas sobre el dibujo: riel a la izquierda, acciones de vista arriba a la derecha y barra de capas abajo. */
export function Tools({ rail, top, dock, corner }: { rail?: ReactNode; top?: ReactNode; dock?: ReactNode; corner?: ReactNode }) {
  // Un solo riel vertical: así las herramientas no tapan lo que se dibuja ni los demás controles de la gráfica.
  // Si no cabe a lo alto, sigue en una segunda columna. Los grupos van separados por un filete.
  const groups = [rail, top, dock].filter(Boolean)
  if (!groups.length && !corner) return null
  return (
    <div className="ws-tools">
      {groups.length > 0 && (
      <div className="ws-rail" role="toolbar" aria-label="Herramientas del dibujo" aria-orientation="vertical">
        {groups.map((group, i) => (
          <Fragment key={i}>
            {i > 0 && <span className="tool-divider" role="separator" />}
            {group}
          </Fragment>
        ))}
      </div>
      )}
      {corner && (
        <div className="ws-corner" role="toolbar" aria-label="Acercar, alejar y pantalla completa">
          {corner}
        </div>
      )}
    </div>
  )
}

interface ToolProps {
  icon: IconName
  /** Nombre accesible y tooltip. */
  label: string
  /** Palabra corta bajo el icono (en la barra de abajo). */
  caption?: string
  pressed?: boolean
  onClick?: () => void
  disabled?: boolean
  /** Un número o marca pequeña en la esquina (por ejemplo, cuántos puntos hay). */
  badge?: ReactNode
  /** `sm`: botón pequeño (40 px) para la esquina del dibujo, que no estorba a la gráfica. */
  size?: 'sm'
}

/** Un botón de icono de 56 px: se acierta con el dedo o con el lápiz de un tablero digital. */
export function Tool({ icon, label, caption, pressed, onClick, disabled, badge, size }: ToolProps) {
  // La marca (cuántos hay) es parte del nombre, y lo que se ve va primero: «Puntos 2 — Puntos de corte».
  const count = typeof badge === 'number' || typeof badge === 'string' ? String(badge) : ''
  const named = count ? `${caption ? `${caption} ` : ''}${count} — ${label}` : label
  return (
    <button type="button" className={`tool${caption ? ' has-caption' : ''}${size === 'sm' ? ' tool-sm' : ''}`} aria-label={named} title={label} aria-pressed={pressed} disabled={disabled} onClick={onClick}>
      <Icon name={icon} size={size === 'sm' ? 20 : 26} />
      {caption && <span className="tool-caption">{caption}</span>}
      {/* Un espacio real entre el rótulo y la marca: el texto se lee «Puntos 2», no «Puntos2». */}
      {caption && badge !== undefined && ' '}
      {badge !== undefined && <span className="tool-badge">{badge}</span>}
    </button>
  )
}

interface MenuProps extends Omit<ToolProps, 'onClick'> {
  title?: string
  children: ReactNode
}

/** Un botón que abre una paleta con controles (deslizadores, interruptores) dentro del dibujo. Se cierra al tocar fuera o con Escape; solo hay una abierta. */
export function ToolMenu({ title, children, ...tool }: MenuProps) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const wrap = useRef<HTMLSpanElement>(null)
  const pop = useRef<HTMLDivElement>(null)
  const [host, setHost] = useState<Element | null>(null)
  const [tray, setTray] = useState(false)

  // La paleta nace del icono: se alinea con él, a la derecha del riel, y no sale nunca del marco del dibujo.
  // Su vértice (`--pop-oy`) es el centro del icono, así que crece desde ahí.
  const place = useCallback(() => {
    const view = wrap.current?.closest('.ws-view')
    const box = pop.current
    const button = wrap.current?.querySelector('button')
    const rail = wrap.current?.closest('.ws-rail')
    if (!view || !box || !button || !rail || box.classList.contains('is-tray')) return
    const v = view.getBoundingClientRect()
    const b = button.getBoundingClientRect()
    const left = Math.round(rail.getBoundingClientRect().right - v.left + 10)
    box.style.setProperty('--pop-left', `${left}px`)
    const center = b.top + b.height / 2 - v.top
    const height = box.offsetHeight
    // Más alta que el marco: no se corta ni se desplaza por dentro; pasa bajo el dibujo.
    if (height > v.height - 20) {
      setTray(true)
      return
    }
    const top = Math.max(10, Math.min(Math.round(center - 28), v.height - 10 - height))
    box.style.setProperty('--pop-top', `${top}px`)
    box.style.setProperty('--pop-oy', `${Math.round(Math.max(14, Math.min(center - top, height - 14)))}px`)
  }, [])

  useLayoutEffect(() => {
    if (!open || !host || !pop.current) return
    place()
    const watch = new ResizeObserver(place)
    watch.observe(pop.current)
    window.addEventListener('resize', place)
    return () => {
      watch.disconnect()
      window.removeEventListener('resize', place)
    }
  }, [open, host, place])

  useEffect(() => {
    if (!open) return
    // En el celular la paleta no tapa el dibujo que controla: se abre debajo, a todo el ancho.
    const view = wrap.current?.closest('.ws-view')
    const narrow = !!view && view.clientWidth < 640
    setTray(narrow)
    setHost(view ?? null)
    const away = (e: PointerEvent) => {
      const el = e.target as Node
      if (!wrap.current?.contains(el) && !pop.current?.contains(el)) setOpen(false)
    }
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    const other = (e: Event) => (e as CustomEvent<string>).detail !== id && setOpen(false)
    window.addEventListener('pointerdown', away, true)
    window.addEventListener('keydown', key)
    window.addEventListener('ci-tool-open', other)
    window.dispatchEvent(new CustomEvent('ci-tool-open', { detail: id }))
    return () => {
      window.removeEventListener('pointerdown', away, true)
      window.removeEventListener('keydown', key)
      window.removeEventListener('ci-tool-open', other)
    }
  }, [open, id])

  return (
    <span className="tool-menu" ref={wrap}>
      <Tool {...tool} pressed={open || tool.pressed} onClick={() => setOpen((o) => !o)} />
      {open &&
        host &&
        createPortal(
          <div className={`tool-pop${tray ? ' is-tray' : ''}`} role="dialog" aria-label={title ?? tool.label} ref={pop}>
            <div className="tool-pop-body">
              {title && <h3 className="tool-pop-title">{title}</h3>}
              {children}
            </div>
          </div>,
          (tray && host.closest('.ws-stage')?.querySelector('.ws-tray')) || host,
        )}
    </span>
  )
}

/** Un interruptor grande dentro de una paleta. */
export function Switch({ checked, onChange, children }: { checked: boolean; onChange: (on: boolean) => void; children: ReactNode }) {
  return (
    <label className="tool-switch">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{children}</span>
    </label>
  )
}

/** Pone el dibujo a pantalla completa (útil en un tablero digital); si el navegador no lo permite, no se muestra. */
export function FullscreenTool({ size }: { size?: 'sm' }) {
  const [on, setOn] = useState(false)
  const wrap = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const change = () => setOn(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', change)
    return () => document.removeEventListener('fullscreenchange', change)
  }, [])
  if (typeof document === 'undefined' || !document.fullscreenEnabled) return null
  const toggle = () => {
    // La mesa de trabajo entera o, en una gráfica incrustada, la propia gráfica.
    const stage = wrap.current?.closest('.ws-stage, .graph, .fb-canvas')
    // El navegador puede negarlo (sin un toque real): no es un error de la app.
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
    else void stage?.requestFullscreen().catch(() => {})
  }
  return (
    <span ref={wrap}>
      <Tool icon={on ? 'shrink' : 'expand'} label={on ? 'Salir de pantalla completa' : 'Pantalla completa'} pressed={on} onClick={toggle} size={size} />
    </span>
  )
}
