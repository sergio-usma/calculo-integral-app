/* La mesa de trabajo de «Graficar»: el dibujo grande a un lado y los controles al otro. En pantalla angosta es una sola columna
   con el dibujo primero; no queda fijo arriba, para que las funciones y el teclado propio tengan la pantalla. El cambio de una a dos columnas depende del ancho de la página (no de la ventana):
   con el panel del agente abierto pasa a una columna a tiempo.
   Las herramientas van en una barra bajo el dibujo, nunca encima: sobre el dibujo solo queda la esquina de acercar y alejar.
   Pensadas para tablero digital: rótulo siempre visible (no hay cursor que muestre un tooltip), botones grandes y cajones que no tapan
   lo que se está cambiando. */
import { Fragment, createContext, useContext, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent, MouseEvent as ReactMouseEvent, ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from './Icon'
import type { IconName } from './Icon'

interface WorkspaceProps {
  /** El dibujo (gráfica plana o escenario 3D). Llena el espacio fijo. */
  stage: ReactNode
  /** Una franja sobre el dibujo. */
  bar?: ReactNode
  /** Las herramientas (`Tools`): la esquina va sobre el dibujo y el resto en la barra de abajo. */
  tools?: ReactNode
  /** Los controles, en bloques (`WsSection`). */
  children: ReactNode
  /** Lo secundario, a todo el ancho debajo de la mesa (las imágenes). */
  below?: ReactNode
  /** Con dos columnas, el dibujo toma la altura del panel (y el panel reserva el sitio de las funciones plegadas). */
  match?: boolean
}

/** Dónde se está pintando `Tools`: dentro del dibujo (solo la esquina) o en la barra de abajo (todo lo demás). */
const Slot = createContext<'view' | 'dock'>('view')

export function Workspace({ stage, bar, tools, children, below, match = false }: WorkspaceProps) {
  const stageRef = useRef<HTMLDivElement>(null)
  // Fijo junto al panel y más alto que la ventana (barra y cajón abiertos): se pega por abajo, así la barra y el cajón
  // siempre se alcanzan. La altura va a `--stage-h`, que lee el `top` de CSS.
  useLayoutEffect(() => {
    const el = stageRef.current
    if (!el) return
    const watch = new ResizeObserver(() => el.style.setProperty('--stage-h', `${Math.round(el.offsetHeight)}px`))
    watch.observe(el)
    return () => watch.disconnect()
  }, [])
  return (
    <>
      <div className={match ? 'ws ws-match' : 'ws'}>
        <div className="ws-stage" ref={stageRef}>
          {bar && <div className="ws-bar">{bar}</div>}
          <div className="ws-view">
            {stage}
            <Slot.Provider value="view">{tools}</Slot.Provider>
          </div>
          <Slot.Provider value="dock">{tools}</Slot.Provider>
          {/* El cajón de la herramienta abierta: bajo la barra, a todo el ancho del dibujo. */}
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

// ------------------------------------------------------------------ herramientas

/** Mueve el foco entre los botones de una barra con las flechas (y Inicio / Fin). */
function arrows(e: ReactKeyboardEvent<HTMLElement>) {
  const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End']
  if (!keys.includes(e.key)) return
  const list = [...e.currentTarget.querySelectorAll<HTMLButtonElement>(':scope .tool:not(:disabled), :scope .seg-b')].filter((b) => !b.closest('.tool-pop'))
  const at = list.indexOf(document.activeElement as HTMLButtonElement)
  if (at < 0) return
  e.preventDefault()
  const next = e.key === 'Home' ? 0 : e.key === 'End' ? list.length - 1 : (at + (e.key === 'ArrowRight' ? 1 : -1) + list.length) % list.length
  list[next].focus()
}

interface ToolsProps {
  /** Conmutador de vista (por ejemplo «Sólido en 3D · Región plana»), con palabras: va primero en la barra. */
  views?: ReactNode
  /** Un control siempre visible a todo el ancho de la barra (los elementos de integración). */
  strip?: ReactNode
  /** Los grupos de herramientas de la barra, en orden. */
  rail?: ReactNode
  top?: ReactNode
  dock?: ReactNode
  /** Acercar, alejar y pantalla completa: lo único que queda sobre el dibujo, en la esquina. */
  corner?: ReactNode
}

/** Las herramientas de la mesa: la esquina sobre el dibujo y la barra con rótulos bajo él. */
export function Tools({ views, strip, rail, top, dock, corner }: ToolsProps) {
  const slot = useContext(Slot)
  if (slot === 'view') {
    if (!corner) return null
    return (
      <div className="ws-tools">
        <div className="ws-corner" role="toolbar" aria-label="Acercar, alejar y pantalla completa" onKeyDown={arrows}>
          {corner}
        </div>
      </div>
    )
  }
  const groups = [rail, top, dock].filter(Boolean)
  if (!groups.length && !views && !strip) return null
  return (
    <div className="ws-dock">
      {strip && <div className="ws-strip">{strip}</div>}
      {(views || groups.length > 0) && (
        <div className="ws-toolbar" role="toolbar" aria-label="Herramientas del dibujo" onKeyDown={arrows}>
          {views && <div className="ws-views">{views}</div>}
          {groups.map((group, i) => (
            <Fragment key={i}>
              {(i > 0 || views) && <span className="tool-divider" role="separator" />}
              <div className="ws-group">{group}</div>
            </Fragment>
          ))}
        </div>
      )}
    </div>
  )
}

/** Un conmutador de vista con palabras («Sólido en 3D», «Región plana»), para la barra. */
export function ViewSwitch<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string, IconName][]; onChange: (v: T) => void }) {
  return (
    <div className="seg ws-switch" role="group" aria-label={label}>
      {options.map(([id, text, icon]) => (
        <button key={id} type="button" className={value === id ? 'seg-b on' : 'seg-b'} aria-pressed={value === id} onClick={() => onChange(id)}>
          <Icon name={icon} size={22} />
          <span>{text}</span>
        </button>
      ))}
    </div>
  )
}

interface ToolProps {
  icon: IconName
  /** Nombre accesible completo. */
  label: string
  /** Palabra corta bajo el icono, siempre visible. Sin ella se usa `label`. */
  caption?: string
  pressed?: boolean
  onClick?: (e: ReactMouseEvent<HTMLButtonElement>) => void
  disabled?: boolean
  /** Un número o marca pequeña en la esquina (por ejemplo, cuántos puntos hay). */
  badge?: ReactNode
  /** `sm`: botón de la esquina del dibujo, solo icono (acercar, alejar). */
  size?: 'sm'
}

/** Un botón con icono y rótulo: se acierta con el dedo o con el lápiz de un tablero digital y se entiende sin pasar el cursor. */
export function Tool({ icon, label, caption, pressed, onClick, disabled, badge, size }: ToolProps) {
  // La marca (cuántos hay) es parte del nombre, y lo que se ve va primero: «Puntos 2 — Puntos de corte».
  const count = typeof badge === 'number' || typeof badge === 'string' ? String(badge) : ''
  const shown = size === 'sm' ? '' : (caption ?? label)
  const named = count ? `${shown ? `${shown} ` : ''}${count} — ${label}` : label
  return (
    <button type="button" className={`tool${size === 'sm' ? ' tool-sm' : ''}`} aria-label={named} title={label} aria-pressed={pressed} disabled={disabled} onClick={onClick}>
      <Icon name={icon} size={size === 'sm' ? 22 : 26} />
      {shown && <span className="tool-caption">{shown}</span>}
      {/* Un espacio real entre el rótulo y la marca: el texto se lee «Puntos 2», no «Puntos2». */}
      {shown && badge !== undefined && ' '}
      {badge !== undefined && <span className="tool-badge">{badge}</span>}
    </button>
  )
}

interface MenuProps extends Omit<ToolProps, 'onClick'> {
  title?: string
  /** Botones de icono para la cabecera del cajón, antes de la × (por ejemplo, descargar). */
  actions?: ReactNode
  children: ReactNode
}

/**
 * Un botón que abre un cajón con controles bajo la barra: el dibujo queda entero a la vista mientras se mueve un deslizador.
 * Se cierra con «Cerrar», con Escape, al tocar fuera de la mesa o al abrir otro; solo hay uno abierto.
 */
export function ToolMenu({ title, actions, children, ...tool }: MenuProps) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const wrap = useRef<HTMLSpanElement>(null)
  const pop = useRef<HTMLDivElement>(null)
  const [host, setHost] = useState<Element | null>(null)
  // Abierto con el teclado (Enter o Espacio no traen puntero): el foco entra al cajón.
  const byKey = useRef(false)
  // Recién abierto, el cajón se pone a la vista (con la ventana baja queda bajo el borde) y, desde el teclado, recibe el foco.
  useLayoutEffect(() => {
    if (!open || !host || !pop.current) return
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    pop.current.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' })
    if (byKey.current) pop.current.querySelector<HTMLElement>('.tool-pop-body input, .tool-pop-body button')?.focus({ preventScroll: true })
  }, [open, host])
  const close = (focus: boolean) => {
    setOpen(false)
    if (focus) wrap.current?.querySelector('button')?.focus()
  }

  useEffect(() => {
    if (!open) return
    setHost(wrap.current?.closest('.ws-stage')?.querySelector('.ws-tray') ?? null)
    // Tocar el dibujo (girar, arrastrar un asa) no cierra el cajón: se está mirando el efecto de lo que hay en él.
    const away = (e: PointerEvent) => {
      const el = e.target as Element
      if (!wrap.current?.closest('.ws-stage')?.contains(el) && !pop.current?.contains(el)) setOpen(false)
    }
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      const inside = pop.current?.contains(document.activeElement)
      close(!!inside)
    }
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
  }, [open, id]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <span className="tool-menu" ref={wrap}>
      <Tool
        {...tool}
        pressed={open || tool.pressed}
        onClick={(e) => {
          byKey.current = e.detail === 0
          setOpen((o) => !o)
        }}
      />
      {open &&
        host &&
        createPortal(
          <div className="tool-pop" role="group" aria-label={title ?? tool.label} ref={pop}>
            <div className="tool-pop-head">
              <h3 className="tool-pop-title">
                <Icon name={tool.icon} size={20} />
                {title ?? tool.label}
              </h3>
              <div className="tool-pop-actions">
                {actions}
                <button type="button" className="pop-icon tool-pop-close" aria-label="Cerrar" title="Cerrar (Esc)" onClick={() => close(true)}>
                  <Icon name="close" size={22} />
                </button>
              </div>
            </div>
            <div className="tool-pop-body">{children}</div>
          </div>,
          host,
        )}
    </span>
  )
}

/** Un interruptor grande dentro de un cajón. */
export function Switch({ checked, onChange, children }: { checked: boolean; onChange: (on: boolean) => void; children: ReactNode }) {
  return (
    <label className="tool-switch">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{children}</span>
    </label>
  )
}

/**
 * Un botón − o + que repite mientras se mantiene pulsado (cada vez más rápido): en un tablero no hace falta acertar
 * el pulgar de un deslizador.
 */
export function HoldButton({ icon, label, onStep, disabled }: { icon: IconName; label: string; onStep: () => void; disabled?: boolean }) {
  const timer = useRef(0)
  const latest = useRef(onStep)
  latest.current = onStep
  const held = useRef(false)
  const stop = () => window.clearTimeout(timer.current)
  useEffect(() => stop, [])
  const start = () => {
    held.current = false
    let wait = 420
    const again = () => {
      held.current = true
      latest.current()
      wait = Math.max(50, wait * 0.78)
      timer.current = window.setTimeout(again, wait)
    }
    timer.current = window.setTimeout(again, wait)
  }
  return (
    <button
      type="button"
      className="hold"
      aria-label={label}
      title={label}
      disabled={disabled}
      onPointerDown={(e) => {
        if (e.button !== 0) return
        start()
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      // El clic (o Enter / Espacio con el teclado) da un paso; si se mantuvo pulsado, los pasos ya se dieron.
      onClick={() => {
        if (held.current) held.current = false
        else onStep()
      }}
    >
      <Icon name={icon} size={22} />
    </button>
  )
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const snap = (v: number, step: number, min: number) => Number((Math.round((v - min) / step) * step + min).toFixed(10))

interface SliderProps {
  label: string
  value: number
  min: number
  max: number
  step?: number
  onChange: (v: number) => void
  /** Cómo se escribe el valor («45°», «30 %»). */
  format?: (v: number) => string
}

/** Un deslizador con − y + a los lados: se mueve arrastrando, con un toque por paso o manteniendo pulsado. */
export function Slider({ label, value, min, max, step = 1, onChange, format = String }: SliderProps) {
  const id = useId()
  const move = (dir: 1 | -1) => onChange(clamp(snap(value + dir * step, step, min), min, max))
  return (
    <div className="ws-control ws-slider">
      <span className="ws-control-head">
        <label htmlFor={id}>{label}</label>
        <b className="ws-control-value">{format(value)}</b>
      </span>
      <span className="ws-slider-row">
        <HoldButton icon="minus" label={`Bajar ${label.toLowerCase()}`} onStep={() => move(-1)} disabled={value <= min} />
        <input id={id} type="range" min={min} max={max} step={step} value={value} aria-valuetext={format(value)} onChange={(e) => onChange(Number(e.target.value))} />
        <HoldButton icon="plus" label={`Subir ${label.toLowerCase()}`} onStep={() => move(1)} disabled={value >= max} />
      </span>
    </div>
  )
}

/** Cantidades de un toque para los elementos de integración. */
const PRESETS = [1, 4, 8, 16, 32, 64]

interface ElementsProps {
  /** Cuántos elementos. */
  n: number
  onN: (n: number) => void
  max?: number
  /** Si se dibujan. */
  shown: boolean
  onShown: (on: boolean) => void
  /** El nombre en plural («arandelas», «rectángulos») y el icono. */
  many: string
  icon: IconName
  /** La suma con n elementos y el valor exacto, para compararlos en vivo. */
  sum: number
  exact: number
  /** Cómo se llama el valor exacto: «Volumen exacto», «Área exacta». */
  exactLabel: string
  fmt: (v: number) => string
}

/**
 * Los elementos de integración, siempre a la vista bajo el dibujo: cuántos (− n + y cantidades de un toque), si se ven y
 * qué tan cerca queda la suma del valor exacto. Cambiar la cantidad los muestra.
 */
export function ElementsSelector({ n, onN, max = 80, shown, onShown, many, icon, sum, exact, exactLabel, fmt }: ElementsProps) {
  const set = (v: number) => onN(clamp(Math.round(v), 1, max))
  const gap = Math.abs(sum - exact)
  return (
    <div className="els" role="group" aria-label={`Elementos de integración: ${n} ${many}`}>
      <span className="els-step">
        <HoldButton icon="minus" label="Uno menos" onStep={() => set(n - 1)} disabled={n <= 1} />
        {/* El número es también el interruptor: tocarlo muestra u oculta los elementos en el dibujo. */}
        <button type="button" className="els-show" aria-pressed={shown} aria-label={`${shown ? 'Ocultar' : 'Mostrar'} los ${n} ${many}`} title={shown ? 'Ocultar en el dibujo' : 'Mostrar en el dibujo'} onClick={() => onShown(!shown)}>
          <Icon name={shown ? icon : 'eyeOff'} size={24} />
          <span>
            <b>{n}</b> {many}
          </span>
        </button>
        <HoldButton icon="plus" label="Uno más" onStep={() => set(n + 1)} disabled={n >= max} />
      </span>
      <span className="els-presets" role="group" aria-label="Cantidad de un toque">
        {PRESETS.filter((p) => p <= max).map((p) => (
          <button key={p} type="button" className="els-chip" aria-pressed={n === p} onClick={() => set(p)}>
            {p}
          </button>
        ))}
      </span>
      <dl className="els-read" aria-live="polite">
        <div>
          <dt>Suma de {n}</dt>
          <dd>{fmt(sum)}</dd>
        </div>
        <div>
          <dt>{exactLabel}</dt>
          <dd>{fmt(exact)}</dd>
        </div>
        <div>
          <dt>Diferencia</dt>
          <dd>{fmt(gap)}</dd>
        </div>
      </dl>
    </div>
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
    // La mesa de trabajo entera (dibujo, barra y cajón) o, en una gráfica incrustada, la propia gráfica.
    const stage = wrap.current?.closest('.ws-stage, .graph, .fb-canvas')
    // El navegador puede negarlo (sin un toque real): no es un error de la app.
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
    else void stage?.requestFullscreen().catch(() => {})
  }
  return (
    <span ref={wrap} className="tool-wrap">
      <Tool icon={on ? 'shrink' : 'expand'} label={on ? 'Salir de pantalla completa' : 'Pantalla completa'} pressed={on} onClick={toggle} size={size} />
    </span>
  )
}
