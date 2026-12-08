/* La mesa de trabajo de «Graficar»: el dibujo grande a un lado y los controles al otro. En pantalla angosta es una sola columna
   con el dibujo primero; no queda fijo arriba, para que las funciones y el teclado propio tengan la pantalla. El cambio de una a dos columnas depende del ancho de la página (no de la ventana):
   con el panel del agente abierto pasa a una columna a tiempo.
   Las herramientas van en una barra bajo el dibujo, nunca encima: sobre el dibujo solo queda la esquina de acercar y alejar.
   Pensadas para tablero digital: iconos grandes cuyo nombre sale en un globo propio (con el cursor, con el foco o manteniendo
   pulsado con el dedo o el lápiz, donde el `title` del navegador no llega) y cajones que no tapan lo que se está cambiando. */
import { Fragment, createContext, useContext, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent, MouseEvent as ReactMouseEvent, ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { SPAN, STOPS, nextStop, toN, toT } from '../graph/count'
import { fmtNum, fmtRead, withApprox } from '../engine/util'
import { Tex } from './Tex'
import type { RiemannRule } from '../graph/plane'
import { Icon } from './Icon'
import type { IconName } from './Icon'
import { PHONE } from './keypad/KeypadDock'
import { useKeypad } from './keypad/KeypadProvider'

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
  /** Con dos columnas, la mesa mide el alto de la ventana como con `match`, pero sin teclado fijo (el panel se desplaza). */
  fill?: boolean
  /** Opt-in (Superficie): el globo con el nombre de los iconos también sale en el panel, no solo sobre el dibujo. */
  panelTips?: boolean
}

/** Dónde se está pintando `Tools`: dentro del dibujo (solo la esquina) o en la barra de abajo (todo lo demás). */
const Slot = createContext<'view' | 'dock'>('view')
/** Dos columnas (computador): el riel de herramientas va sobre el dibujo; si no, en su propia fila bajo la barra. */
const Wide = createContext(false)

/** Si la página ofrece un sitio para el selector de modo (Graficar), la mesa deja su primer bloque del panel libre para él. */
export const ModeSlot = createContext<((el: HTMLElement | null) => void) | null>(null)

export function Workspace({ stage, bar, tools, children, below, match = false, fill = false, panelTips = false }: WorkspaceProps) {
  const stageRef = useRef<HTMLDivElement>(null)
  const wsRef = useRef<HTMLDivElement>(null)
  const keysRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const modeSlot = useContext(ModeSlot)
  const kp = useKeypad()
  const [wide, setWide] = useState(false)
  useLayoutEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    const check = () => setWide(getComputedStyle(stage).position === 'sticky' && !matchMedia(PHONE).matches)
    check()
    const watch = new ResizeObserver(check)
    watch.observe(stage)
    stage.addEventListener('transitionrun', check)
    window.addEventListener('resize', check)
    return () => {
      watch.disconnect()
      stage.removeEventListener('transitionrun', check)
      window.removeEventListener('resize', check)
    }
  }, [])
  const setHome = kp?.setHome
  const close = kp?.close
  // En computador (dos columnas, sin la hoja del celular) el teclado tiene sitio fijo al pie del panel, como una
  // calculadora: siempre a mano. Al volver a una columna se va y el teclado vuelve a abrirse bajo cada campo.
  useLayoutEffect(() => {
    const stage = stageRef.current
    if (!match || !setHome || !close || !stage) return
    let on = false
    const check = () => {
      const want = getComputedStyle(stage).position === 'sticky' && !matchMedia(PHONE).matches
      if (want === on) return
      on = want
      wsRef.current?.classList.toggle('ws-keyed', want)
      close()
      setHome(want ? keysRef.current : null)
      // Las teclas se traen ya: el teclado fijo está desde que carga la página, sin esperar un rato libre.
      if (want) void import('./Keypad')
    }
    check()
    // Las dos columnas las decide una consulta de contenedor: al cargar los estilos (o al cambiar el ancho) el
    // dibujo pasa a `sticky` sin cambiar de tamaño, y eso no lo ve el ResizeObserver. La transición mínima de
    // `outline-offset` que CSS cambia en ese mismo momento avisa del cambio (`transitionrun`).
    const watch = new ResizeObserver(check)
    watch.observe(stage)
    if (wsRef.current) watch.observe(wsRef.current)
    stage.addEventListener('transitionrun', check)
    window.addEventListener('resize', check)
    return () => {
      watch.disconnect()
      stage.removeEventListener('transitionrun', check)
      window.removeEventListener('resize', check)
      wsRef.current?.classList.remove('ws-keyed')
      if (on) {
        close()
        setHome(null)
      }
    }
  }, [match, setHome, close])
  // Fijo junto al panel y más alto que la ventana (barra y cajón abiertos): se pega por abajo, así la barra y el cajón
  // siempre se alcanzan. La altura va a `--stage-h`, que lee el `top` de CSS.
  useLayoutEffect(() => {
    const el = stageRef.current
    if (!el) return
    // En la mesa entera: el panel también lo lee, para medir lo mismo que el dibujo.
    const watch = new ResizeObserver(() => wsRef.current?.style.setProperty('--stage-h', `${Math.round(el.offsetHeight)}px`))
    watch.observe(el)
    // Tope de la mesa en computador: 90vh y lo que deja la ventana bajo el título y las pestañas, para ver todo sin
    // desplazarse (se mide desde el comienzo de la página, no desde donde esté el scroll). Con el teclado fijo, si
    // el panel no cabe, las teclas se encogen (de 44 a 38 px, ocho filas); si ni así cabe bajo las pestañas, el tope
    // pasa a ser la ventana bajo la barra superior: al desplazar, el título se va y la mesa queda entera, pegada arriba.
    const cap = () => {
      const ws = wsRef.current
      const panel = panelRef.current
      if (!ws || !panel) return
      const vh = window.innerHeight
      const top = ws.getBoundingClientRect().top + window.scrollY
      let room = Math.min(vh * 0.9, vh - top - 12)
      if (ws.classList.contains('ws-keyed')) {
        const ROWS = 8
        const now = parseFloat(ws.style.getPropertyValue('--key-h')) || 44
        // Lo que el panel necesita: todo menos la lista de funciones, que se desplaza y cuenta solo con su piso.
        const gi = panel.querySelector<HTMLElement>('.gi')
        const pad = parseFloat(getComputedStyle(panel).paddingTop) || 0
        let need = pad
        for (const c of panel.children) need += (c as HTMLElement).offsetHeight
        if (gi) need -= gi.offsetHeight - Math.min(gi.scrollHeight, 88)
        const size = (limit: number) => Math.max(38, Math.min(44, now - Math.ceil((need - limit) / ROWS)))
        let key = size(room)
        if (need - (now - key) * ROWS > room + 1) {
          const bar = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--topbar-h')) || 64
          room = vh - bar - 12
          key = size(room)
        }
        ws.style.setProperty('--key-h', `${key}px`)
      }
      ws.style.setProperty('--ws-max', `${Math.round(room)}px`)
    }
    cap()
    const fit = new ResizeObserver(cap)
    if (panelRef.current) {
      fit.observe(panelRef.current)
      // La lista de funciones crece por dentro (se desplaza): sus filas también cuentan para el piso.
      const rows = panelRef.current.querySelector('.gi-rows')
      if (rows) fit.observe(rows)
    }
    window.addEventListener('resize', cap)
    return () => {
      watch.disconnect()
      fit.disconnect()
      window.removeEventListener('resize', cap)
    }
  }, [])
  return (
    <>
      <div className={match ? (fill ? 'ws ws-match ws-fill' : 'ws ws-match') : fill ? 'ws ws-fill' : 'ws'} ref={wsRef}>
        <div className="ws-stage" ref={stageRef}>
          <Tip host={panelTips ? wsRef : stageRef} />
          {bar && <div className="ws-bar">{bar}</div>}
          <div className="ws-view">
            {stage}
            <Wide.Provider value={wide}><Slot.Provider value="view">{tools}</Slot.Provider></Wide.Provider>
          </div>
          <Wide.Provider value={wide}><Slot.Provider value="dock">{tools}</Slot.Provider></Wide.Provider>
          {/* El cajón de la herramienta abierta: bajo la barra, a todo el ancho del dibujo. */}
          <div className="ws-tray" />
        </div>
        <div className="ws-panel" ref={panelRef}>
          {modeSlot && <section className="ws-section ws-modes" ref={modeSlot} />}
          {children}
          {match && <div className="ws-keys" ref={keysRef} />}
        </div>
      </div>
      {below && <div className="ws-below">{below}</div>}
    </>
  )
}

/** Un bloque del panel: título en tinta azul con un filete encima, sin caja. */
/** Una nota que se abre al pasar el cursor (computador) o al tocar el icono (celular); se cierra con Escape o al tocar fuera. */
function InfoTip({ text }: { text: ReactNode }) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLSpanElement>(null)
  const id = useId()
  useEffect(() => {
    if (!open) return
    const out = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false)
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', out)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('pointerdown', out)
      document.removeEventListener('keydown', key)
    }
  }, [open])
  return (
    <span className="ws-info" ref={box}>
      <button type="button" className="ws-info-btn" aria-label="Más información" aria-expanded={open} aria-describedby={id} onClick={() => setOpen((o) => !o)}>
        <Icon name="info" size={20} />
      </button>
      <span className="ws-info-pop" id={id} role="tooltip" data-open={open || undefined}>
        {text}
      </span>
    </span>
  )
}

export function WsSection({ title, hint, info, action, children }: { title: string; hint?: ReactNode; info?: ReactNode; action?: ReactNode; children: ReactNode }) {
  const head = (
    <>
      {info ? (
        <div className="ws-title">
          <h2>{title}</h2>
          <InfoTip text={info} />
        </div>
      ) : (
        <h2>{title}</h2>
      )}
      {hint && <p className="ws-hint">{hint}</p>}
    </>
  )
  return (
    <section className="ws-section">
      {/* Con una acción (añadir), el título y su nota van juntos a la izquierda y la acción a la derecha. */}
      {action ? (
        <div className="ws-head">
          <div className="ws-head-text">{head}</div>
          {action}
        </div>
      ) : (
        head
      )}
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

// ------------------------------------------------------------------ globo con el nombre

/**
 * El nombre de un icono (`data-tip`) en un globo sobre él. Uno solo para toda la mesa. Sale al pasar el cursor (tras
 * una pausa), con el foco del teclado o al mantener pulsado con el dedo o el lápiz; esa pulsación larga no dispara el
 * botón. Va en `position: fixed` y se recorta a la ventana: nunca desborda.
 */
function Tip({ host }: { host: { current: HTMLElement | null } }) {
  const tip = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const root = host.current
    const el = tip.current
    if (!root || !el) return
    let timer = 0
    let hide = 0
    let swallow = false
    const target = (e: Event) => (e.target as Element | null)?.closest?.('[data-tip]') as HTMLElement | null
    const place = (on: HTMLElement) => {
      const text = on.dataset.tip
      if (!text) return
      el.textContent = text
      el.hidden = false
      const r = on.getBoundingClientRect()
      const w = el.offsetWidth
      const h = el.offsetHeight
      const left = Math.min(window.innerWidth - w - 8, Math.max(8, r.left + r.width / 2 - w / 2))
      const above = r.top - h - 8
      el.style.left = `${Math.round(left)}px`
      el.style.top = `${Math.round(above >= 8 ? above : r.bottom + 8)}px`
    }
    const off = () => {
      window.clearTimeout(timer)
      el.hidden = true
    }
    const over = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const on = target(e)
      window.clearTimeout(timer)
      if (on) timer = window.setTimeout(() => place(on), 350)
      else off()
    }
    const down = (e: PointerEvent) => {
      off()
      window.clearTimeout(hide)
      if (e.pointerType === 'mouse') return
      const on = target(e)
      // Los − / + ya repiten al mantenerlos: ahí la pulsación larga es suya.
      if (!on || on.classList.contains('hold')) return
      timer = window.setTimeout(() => {
        place(on)
        swallow = true
      }, 450)
    }
    const up = () => {
      window.clearTimeout(timer)
      if (!el.hidden) hide = window.setTimeout(off, 1200)
    }
    const click = (e: MouseEvent) => {
      if (!swallow) return
      swallow = false
      e.preventDefault()
      e.stopPropagation()
    }
    const focus = (e: FocusEvent) => {
      const on = target(e)
      if (on && on.matches(':focus-visible')) place(on)
    }
    const key = (e: KeyboardEvent) => e.key === 'Escape' && off()
    const menu = (e: Event) => target(e) && e.preventDefault()
    // El recorrido de la primera vez (`ci-tip`): muestra el nombre de un elemento, o lo oculta con null.
    const tour = (e: Event) => {
      const on = (e as CustomEvent<HTMLElement | null>).detail
      if (on) place(on)
      else off()
    }
    window.addEventListener('ci-tip', tour)
    root.addEventListener('pointerover', over)
    root.addEventListener('pointerleave', off)
    root.addEventListener('pointerdown', down)
    root.addEventListener('pointerup', up)
    root.addEventListener('pointercancel', up)
    root.addEventListener('click', click, true)
    root.addEventListener('focusin', focus)
    root.addEventListener('focusout', off)
    root.addEventListener('contextmenu', menu)
    window.addEventListener('keydown', key)
    window.addEventListener('scroll', off, true)
    return () => {
      off()
      window.clearTimeout(hide)
      root.removeEventListener('pointerover', over)
      root.removeEventListener('pointerleave', off)
      root.removeEventListener('pointerdown', down)
      root.removeEventListener('pointerup', up)
      root.removeEventListener('pointercancel', up)
      root.removeEventListener('click', click, true)
      root.removeEventListener('focusin', focus)
      root.removeEventListener('focusout', off)
      root.removeEventListener('contextmenu', menu)
      window.removeEventListener('keydown', key)
      window.removeEventListener('scroll', off, true)
      window.removeEventListener('ci-tip', tour)
    }
  }, [host])
  return <div className="ws-tip" ref={tip} role="tooltip" hidden />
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
  /** Conmutador de vista (por ejemplo «Sólido en 3D · Región plana»), con iconos: va primero entre los iconos. */
  views?: ReactNode
  /** Un control siempre visible al comienzo de la barra (los elementos de integración). */
  strip?: ReactNode
  /** Los grupos de herramientas de la barra, en orden. */
  rail?: ReactNode
  top?: ReactNode
  dock?: ReactNode
  /** Acercar, alejar y pantalla completa: sobre el dibujo, en la esquina inferior derecha. */
  corner?: ReactNode
  /** Herramientas que abren cajones, en columna sobre el dibujo, en la esquina superior izquierda (Plano). */
  lead?: ReactNode
  /** Opt-in (Superficie): en celular, `lead` va en la fila del riel, a la izquierda del primer botón, en vez de sobre el dibujo. Sin esto no cambia nada. */
  leadInRow?: boolean
  /** Opt-in (Paramétricas): el riel se queda sobre el dibujo (`ws-lead`) también en celular, en vez de pasar a una fila bajo la barra. */
  railOnDrawing?: boolean
}

/** Las herramientas de la mesa: la esquina sobre el dibujo y una sola barra de iconos bajo él. */
export function Tools({ views, strip, rail, top, dock, corner, lead: leadProp, leadInRow = false, railOnDrawing = false }: ToolsProps) {
  const slot = useContext(Slot)
  const wide = useContext(Wide)
  // El riel: sobre el dibujo (en columna, tras `lead`) en computador; en celular, una fila propia bajo la barra.
  const railUp = !!rail && (wide || railOnDrawing)
  const leadInBar = leadInRow && !!rail && !wide && !!leadProp
  const lead = leadInBar ? undefined : leadProp
  if (slot === 'view') {
    if (!corner && !lead && !railUp) return null
    return (
      <div className="ws-tools">
        {(lead || railUp) && (
          <div className="ws-lead" role="toolbar" aria-label="Herramientas del dibujo" data-over={railOnDrawing ? '' : undefined} onKeyDown={arrows}>
            {lead}
            {railUp && <div className="ws-rail">{rail}</div>}
          </div>
        )}
        {corner && (
          <div className="ws-corner" role="toolbar" aria-label="Acercar, alejar y pantalla completa" onKeyDown={arrows}>
            {corner}
          </div>
        )}
      </div>
    )
  }
  const groups = [top, dock].filter(Boolean)
  const solo = !!rail && !wide && !railOnDrawing
  if (!groups.length && !views && !strip && !solo) return null
  // Una sola barra: los elementos de integración (si hay) y luego los iconos, en grupos separados por un filete.
  return (
    <div className="ws-dock">
      {(strip || views || groups.length > 0) && (
      <div className="ws-toolbar" role="toolbar" aria-label={lead ? 'Elementos de integración' : 'Herramientas del dibujo'} onKeyDown={arrows}>
        {(strip || rail) && (
          <div className="ws-elements">
            {strip}
            <div className="ws-slot" />
          </div>
        )}
        {(views || groups.length > 0) && (
          <div className="ws-icons">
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
      )}
      {solo && (
        <div className="ws-rail-solo" role="toolbar" aria-label="Herramientas del sólido" onKeyDown={arrows}>
          {rail}
          {leadInBar && leadProp}
        </div>
      )}
    </div>
  )
}

/** Un conmutador de vista con iconos («Sólido en 3D», «Región plana» van en el nombre y en el tooltip). */
export function ViewSwitch<T extends string>({ label, value, options, onChange, vertical = false }: { label: string; value: T; options: [T, string, IconName][]; onChange: (v: T) => void; vertical?: boolean }) {
  return (
    <div className={vertical ? 'seg ws-switch ws-switch-v' : 'seg ws-switch'} role="group" aria-label={label}>
      {options.map(([id, text, icon]) => (
        <button key={id} type="button" className={value === id ? 'seg-b on' : 'seg-b'} aria-pressed={value === id} aria-label={text} data-tip={text} onClick={() => onChange(id)}>
          <Icon name={icon} size={24} />
        </button>
      ))}
    </div>
  )
}

interface ToolProps {
  icon: IconName
  /** Nombre accesible completo. */
  label: string
  pressed?: boolean
  onClick?: (e: ReactMouseEvent<HTMLButtonElement>) => void
  disabled?: boolean
  /** Un número o marca pequeña en la esquina (por ejemplo, cuántos puntos hay). */
  badge?: ReactNode
  /** `sm`: botón de la esquina del dibujo, solo icono (acercar, alejar). */
  size?: 'sm'
}

/** Un botón de icono: se acierta con el dedo o con el lápiz de un tablero. Su nombre sale en el tooltip (`data-tip`),
    al pasar el cursor, con el foco o manteniéndolo pulsado, y es el nombre accesible. */
export function Tool({ icon, label, pressed, onClick, disabled, badge, size }: ToolProps) {
  // La marca (cuántos hay) es parte del nombre: «Puntos de corte: 2».
  const count = typeof badge === 'number' || typeof badge === 'string' ? String(badge) : ''
  const named = count ? `${label}: ${count}` : label
  return (
    <button type="button" className={`tool${size === 'sm' ? ' tool-sm' : ''}`} aria-label={named} data-tip={named} aria-pressed={pressed} disabled={disabled} onClick={onClick}>
      <Icon name={icon} size={size === 'sm' ? 22 : 26} />
      {badge !== undefined && <span className="tool-badge" aria-hidden="true">{badge}</span>}
    </button>
  )
}

interface MenuProps extends Omit<ToolProps, 'onClick'> {
  /** Nombre del cajón para los lectores de pantalla (no se escribe: el botón marcado en la barra ya lo dice). */
  title?: string
  /** Botones de icono para la esquina del cajón, antes de la × (por ejemplo, descargar). */
  actions?: ReactNode
  /** El ojo de la esquina: mostrar u ocultar en el dibujo lo que el cajón ajusta. */
  show?: { on: boolean; onChange: (on: boolean) => void; label: string }
  /** Del riel (Sólido): su deslizador ocupa la barra del dock en vez de abrir un cajón sobre el dibujo. */
  dock?: boolean
  /** Opt-in (Superficie): el cajón anclado a la barra no lleva la ×; se cierra con el mismo botón del riel, con Escape o al abrir otro. */
  noClose?: boolean
  children: ReactNode
}

/**
 * Un botón que abre un cajón con controles bajo la barra: el dibujo queda entero a la vista mientras se mueve un deslizador.
 * Se cierra con «Cerrar», con Escape, al tocar fuera de la mesa o al abrir otro; solo hay uno abierto.
 */
export function ToolMenu({ title, actions, show, dock = false, noClose = false, children, ...tool }: MenuProps) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const wrap = useRef<HTMLSpanElement>(null)
  const pop = useRef<HTMLDivElement>(null)
  const [host, setHost] = useState<Element | null>(null)
  // Los menús del riel (Sólido) no flotan sobre el dibujo: su cajón se abre bajo el dock, unido a él.
  const [docked, setDocked] = useState(false)
  // Del riel de computador y flotando sobre el dibujo: se cierra al tocar fuera y se ciñe a su contenido.
  const [floating, setFloating] = useState(false)
  // Abierto con el teclado (Enter o Espacio no traen puntero): el foco entra al cajón.
  const byKey = useRef(false)
  // Recién abierto, el cajón se pone a la vista (con la ventana baja queda bajo el borde) y, desde el teclado, recibe el foco.
  useLayoutEffect(() => {
    if (!open || !host || !pop.current) return
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    pop.current.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' })
    if (byKey.current) pop.current.querySelector<HTMLElement>('.tool-pop-body input, .tool-pop-body button')?.focus({ preventScroll: true })
  }, [open, host])
  // La primera vez que se abre este cajón, el globo recorre sus iconos diciendo su nombre (uno cada 1,3 s): sin
  // palabras escritas, así se aprende qué es cada uno. Cualquier toque o tecla lo corta; no se repite (se recuerda).
  useEffect(() => {
    if (!open || !host) return
    const seen = `ci.graficar.tour.${title ?? tool.label}`
    try {
      if (localStorage.getItem(seen)) return
      localStorage.setItem(seen, '1')
    } catch {
      return
    }
    const items = [...(pop.current?.querySelectorAll<HTMLElement>('[data-tip]') ?? [])]// Solo lo que no dice su nombre a la vista: iconos, muestras, la letra de un deslizador (no las fórmulas, a / b ni − / +).
      .filter((el) => !el.classList.contains('tool-pop-close') && !el.querySelector('.katex') && !el.classList.contains('gp-handle') && !el.classList.contains('hold'))
    if (!items.length) return
    let i = 0
    let timer = 0
    const say = (el: HTMLElement | null) => window.dispatchEvent(new CustomEvent('ci-tip', { detail: el }))
    const next = () => {
      if (i >= items.length) return say(null)
      say(items[i++])
      timer = window.setTimeout(next, 1300)
    }
    const stop = () => {
      window.clearTimeout(timer)
      say(null)
      window.removeEventListener('pointerdown', stop, true)
      window.removeEventListener('keydown', stop, true)
    }
    timer = window.setTimeout(next, 250)
    window.addEventListener('pointerdown', stop, true)
    window.addEventListener('keydown', stop, true)
    return stop
  }, [open, host]) // eslint-disable-line react-hooks/exhaustive-deps

  const close = (focus: boolean) => {
    setOpen(false)
    if (focus) wrap.current?.querySelector('button')?.focus()
  }

  // En computador, un cajón que se abre desde la columna sobre el dibujo (`.ws-lead`) se despliega encima de la
  // gráfica, a la derecha de la columna y a la altura de su propio icono. En celular sigue bajo la barra.
  useLayoutEffect(() => {
    const lead = wrap.current?.closest('.ws-lead')
    const stage = wrap.current?.closest<HTMLElement>('.ws-stage')
    if (!open || !host || !lead || !stage) return
    if (docked) return
    const place = () => {
      // La mesa es «sticky» justo cuando cabe al lado del panel (≥ 980 px): la misma condición que el diseño ancho.
      // Con `data-over` (Paramétricas) el cajón también flota sobre el dibujo en celular.
      const wide = getComputedStyle(stage).position === 'sticky' || lead.hasAttribute('data-over')
      host.classList.toggle('ws-tray-over', wide)
      if (!wide) return
      const s = stage.getBoundingClientRect()
      const icon = (wrap.current!.querySelector('.tool') ?? wrap.current!).getBoundingClientRect()
      const tray = host as HTMLElement
      tray.style.setProperty('--tray-top', `${Math.round(icon.top - s.top)}px`)
      tray.style.setProperty('--tray-left', `${Math.round(lead.getBoundingClientRect().right - s.left + 8)}px`)
    }
    place()
    const watch = new ResizeObserver(place)
    watch.observe(stage)
    return () => {
      watch.disconnect()
      host.classList.remove('ws-tray-over')
    }
  }, [open, host, docked])

  useEffect(() => {
    if (!open) return
    const stage = wrap.current?.closest<HTMLElement>('.ws-stage')
    // Un menú del riel (Sólido) no abre cajón: su deslizador ocupa el lugar del que ya hay en el dock, así hay una sola barra a la vez.
    const inRail = !!wrap.current?.closest('.ws-rail, .ws-rail-solo')
    const slot = dock && inRail ? stage?.querySelector('.ws-slot') : null
    setDocked(!!slot)
    setFloating(!slot && !!wrap.current?.closest('.ws-rail'))
    if (slot && stage) stage.dataset.dockOpen = ''
    setHost(slot ?? stage?.querySelector('.ws-tray') ?? null)
    // Tocar el dibujo (girar, arrastrar un asa) no cierra el cajón: se está mirando el efecto de lo que hay en él.
    const away = (e: PointerEvent) => {
      const el = e.target as Element
      // Los menús flotantes del riel se cierran al tocar fuera de ellos (también el dibujo); los demás, solo fuera de la mesa.
      const outside = wrap.current?.closest('.ws-rail') && !slot ? !wrap.current.contains(el) : !wrap.current?.closest('.ws-stage')?.contains(el)
      if (outside && !pop.current?.contains(el)) setOpen(false)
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
      setDocked(false)
      delete stage?.dataset.dockOpen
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
          <div className={docked ? (noClose ? 'tool-pop is-docked is-bare' : 'tool-pop is-docked') : floating ? 'tool-pop is-float' : 'tool-pop'} role="group" aria-label={title ?? tool.label} ref={pop}>
            {/* Sin cabecera: el contenido ocupa todo el ancho y la esquina derecha lleva el ojo, las acciones y la ×. */}
            <div className="tool-pop-body">{children}</div>
            <div className="tool-pop-actions">
              {show && <IconToggle icon={show.on ? 'eyeOff' : 'eye'} label={show.label} pressed={show.on} onChange={show.onChange} />}
              {actions}
              {!(noClose && docked) && (
                <button type="button" className="pop-icon tool-pop-close" aria-label="Cerrar" data-tip="Cerrar (Esc)" onClick={() => close(true)}>
                  <Icon name="close" size={22} />
                </button>
              )}
            </div>
          </div>,
          host,
        )}
    </span>
  )
}

/** Un interruptor de icono para un cajón: el estado se ve en el relleno, el nombre en el globo. */
export function IconToggle({ icon, label, pressed, onChange }: { icon: IconName; label: string; pressed: boolean; onChange: (on: boolean) => void }) {
  return (
    <button type="button" className="pop-icon pop-toggle" aria-pressed={pressed} aria-label={label} data-tip={label} onClick={() => onChange(!pressed)}>
      <Icon name={icon} size={22} />
    </button>
  )
}

/** Una elección entre pocas opciones dibujadas (muestras de color, iconos): una fila de botones, la marcada rellena. */
export function IconChoice<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string, ReactNode][]; onChange: (v: T) => void }) {
  return (
    <div className="pop-choice" role="group" aria-label={label}>
      {options.map(([id, text, art]) => (
        <button key={id} type="button" className="pop-icon" aria-pressed={value === id} aria-label={text} data-tip={text} onClick={() => onChange(id)}>
          {art}
        </button>
      ))}
    </div>
  )
}

/** Una muestra de color para elegir cómo se pinta: por partes, por distancia (degradado), por altura o de un color. */
export function Swatch({ kind }: { kind: 'parts' | 'depth' | 'height' | 'flat' }) {
  return <span className={`swatch swatch-${kind}`} aria-hidden="true" />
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
      data-tip={label}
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
  /** En una sola fila con un icono (o una letra, como «z») en lugar de la etiqueta escrita, que pasa al globo. */
  icon?: IconName
  glyph?: string
  /** Con un valor de fábrica, la marca de la fila es un botón que lo restablece (y se apaga si ya está ahí). */
  reset?: { value: number; onReset: () => void }
}

/** Un deslizador con − y + a los lados: se mueve arrastrando, con un toque por paso o manteniendo pulsado. */
export function Slider({ label, value, min, max, step = 1, onChange, format = String, icon, glyph, reset }: SliderProps) {
  const id = useId()
  const move = (dir: 1 | -1) => onChange(clamp(snap(value + dir * step, step, min), min, max))
  if (icon || glyph)
    return (
      <div className="ws-slider ws-slider-line els">
        {reset ? (
          <button type="button" className="ws-slider-mark is-action" aria-label={`Restablecer: ${label}`} data-tip={`Restablecer ${label.toLowerCase()}`} disabled={Math.abs(value - reset.value) < 1e-9} onClick={reset.onReset}>
            {icon ? <Icon name={icon} size={22} /> : <i aria-hidden="true">{glyph}</i>}
          </button>
        ) : (
          <label htmlFor={id} className="ws-slider-mark" data-tip={label}>
            {icon ? <Icon name={icon} size={22} /> : <i aria-hidden="true">{glyph}</i>}
            <span className="visually-hidden">{label}</span>
          </label>
        )}
        <HoldButton icon="minus" label={`Bajar ${label.toLowerCase()}`} onStep={() => move(-1)} disabled={value <= min} />
        <span className="els-track" style={{ '--p': (value - min) / (max - min) } as CSSProperties}>
          <input id={id} type="range" min={min} max={max} step={step} value={value} aria-valuetext={format(value)} onChange={(e) => onChange(Number(e.target.value))} />
        </span>
        <HoldButton icon="plus" label={`Subir ${label.toLowerCase()}`} onStep={() => move(1)} disabled={value >= max} />
        <b className="els-n ws-control-value" aria-hidden="true">{format(value)}</b>
      </div>
    )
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
  /** El valor exacto en LaTeX (\frac{4}{3}, 8\pi…), si se conoce: se lee con su decimal al lado. */
  exactTex?: string | null
  /** Dónde se mide la altura de cada elemento (se nombra en el globo de la suma). */
  rule?: RiemannRule
  /** Decimales fijos de las tres lecturas (el Plano usa 4, pedido del usuario 2026-12-05): solo decimales, sin exacto. */
  decimals?: number
  /** Un interruptor extra a la derecha del ojo (Sólido: rayos-x). */
  extra?: { icon: IconName; label: string; pressed: boolean; onToggle: () => void }
}

const RULES: { id: RiemannRule; short: string; tiny: string; name: string }[] = [
  { id: 'left', short: 'Izq.', tiny: 'I', name: 'extremo izquierdo' },
  { id: 'mid', short: 'Med.', tiny: 'M', name: 'punto medio' },
  { id: 'right', short: 'Der.', tiny: 'D', name: 'extremo derecho' },
]

/** Dónde se mide la altura de cada rectángulo: un segmentado (extremo izquierdo, punto medio, extremo derecho). */
export function RuleSelector({ rule, onRule }: { rule: RiemannRule; onRule: (rule: RiemannRule) => void }) {
  return (
    <span className="els-rule" role="radiogroup" aria-label="Altura de cada rectángulo">
      {RULES.map((r) => (
        <button key={r.id} type="button" role="radio" aria-checked={rule === r.id} aria-label={r.name} data-tip={r.name[0].toUpperCase() + r.name.slice(1)} onClick={() => onRule(r.id)}>
          <span className="els-rule-long" aria-hidden="true">{r.short}</span>
          <span className="els-rule-tiny" aria-hidden="true">{r.tiny}</span>
        </button>
      ))}
    </span>
  )
}

/**
 * La diferencia para leer. Excepción a los 2 decimales (pedida por el usuario, 2026-12-05): usa tantos decimales como
 * quepan en el ancho del valor exacto, para que se vea bajar sin ensanchar la leyenda. El ruido de la coma flotante
 * (p. ej. 3·10⁻¹⁴ cuando el punto medio es exacto en una recta) es 0; lo que no es cero pero no cabe, «< 0.0…1».
 */
const atLeast2 = (t: string) => (t.includes('.') ? t.padEnd(t.indexOf('.') + 3, '0') : t)

/** Un valor con `d` decimales fijos (para leerlos alineados mientras cambian), sin «-0». */
export const fixedRead = (v: number, d: number) => {
  const t = v.toFixed(d)
  return /^-0\.?0*$/.test(t) ? t.slice(1) : t
}

export function readGap(gap: number, exact: number, decimals?: number): string {
  const g = Math.abs(gap)
  if (!(g > 1e-9 * Math.max(1, Math.abs(exact)))) return '0'
  // Con decimales fijos: el valor con esos decimales, o «< 0.0001» si no es cero pero redondea a 0.
  if (decimals !== undefined) {
    const t = fixedRead(g, decimals)
    return Number(t) === 0 ? `< 0.${'0'.repeat(decimals - 1)}1` : t
  }
  const room = Math.max(4, fmtRead(exact).length)
  for (let d = 2; ; d++) {
    // Al menos 2 decimales («0.10», no «0.1»).
    const t = atLeast2(fmtNum(g, d))
    if (d > 2 && t.length > room) break
    if (t !== '0') return t
  }
  // No cabe: el umbral más fino que entra en el ancho (como mínimo «< 0.01»).
  const k = Math.max(2, room - 4)
  return `< 0.${'0'.repeat(k - 1)}1`
}

/**
 * Los elementos de integración en una fila: el ojo (mostrarlos en el dibujo), − / + de a uno (mantener repite) y un
 * deslizador logarítmico con topes en 1, 4, 8, 16, 32 y 64. Al lado, la suma, el valor exacto y la diferencia con
 * símbolos (Σ, ∫, Δ): la palabra va en el tooltip y para los lectores de pantalla.
 */
export function ElementsSelector({ n, onN, max = 80, shown, onShown, many, icon, sum, exact, exactLabel, exactTex: tex, rule, decimals, extra }: ElementsProps) {
  // Con decimales fijos, solo decimales: sin fracciones, π ni raíces.
  const exactTex = decimals === undefined ? tex : null
  const read = (v: number) => (decimals === undefined ? fmtRead(v) : fixedRead(v, decimals))
  const set = (v: number) => onN(clamp(Math.round(v), 1, max))
  const gap = Math.abs(sum - exact)
  const t = toT(n, max)
  const legend = useLegendHost()
  const keys = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    const to: Record<string, number> = { ArrowLeft: n - 1, ArrowDown: n - 1, ArrowRight: n + 1, ArrowUp: n + 1, PageUp: nextStop(n, max, 1), PageDown: nextStop(n, max, -1), Home: 1, End: max }
    if (!(e.key in to)) return
    e.preventDefault()
    e.stopPropagation()
    set(to[e.key])
  }
  return (
    <>
      <div className="els" role="group" aria-label={`Elementos de integración: ${n} ${many}`}>
        <button type="button" className="els-eye" aria-pressed={shown} aria-label={`${shown ? 'Ocultar' : 'Mostrar'} los ${n} ${many} en el dibujo`} data-tip={`${shown ? 'Ocultar' : 'Mostrar'} en el dibujo`} onClick={() => onShown(!shown)}>
          <Icon name={shown ? 'eyeOff' : icon} size={24} />
        </button>
        {extra && (
          <button type="button" className="els-eye" aria-pressed={extra.pressed} aria-label={extra.label} data-tip={extra.label} onClick={extra.onToggle}>
            <Icon name={extra.icon} size={24} />
          </button>
        )}
        <HoldButton icon="minus" label="Uno menos" onStep={() => set(n - 1)} disabled={n <= 1} />
        <span className="els-track" style={{ '--p': t / SPAN } as CSSProperties}>
          <input
            type="range"
            min={0}
            max={SPAN}
            step={1}
            value={t}
            aria-label={`Cuántos ${many}`}
            aria-valuetext={`${n} ${many}`}
            onChange={(e) => set(toN(Number(e.target.value), max))}
            onKeyDown={keys}
          />
          {STOPS.filter((st) => st <= max).map((st) => (
            <i key={st} className={st === n ? 'els-tick on' : 'els-tick'} style={{ '--at': toT(st, max) / SPAN } as CSSProperties} aria-hidden="true" />
          ))}
        </span>
        <HoldButton icon="plus" label="Uno más" onStep={() => set(n + 1)} disabled={n >= max} />
        <b className="els-n" aria-hidden="true">
          {n}
        </b>
      </div>
      <ReadHost into={legend}>
      <dl className="els-read" aria-live="polite">
        {/* Cada lectura lleva su nombre a la vista, encima del número: no se confunde con una curva de la leyenda. */}
        <div data-tip={`Suma con ${n} ${many}${rule ? ` (${RULES.find((r) => r.id === rule)?.name ?? 'punto medio'})` : ''}`}>
          <dt>
            <span className="els-sym" aria-hidden="true">Σ</span>
            <span className="els-cap" aria-hidden="true">Suma</span>
            <span className="visually-hidden">Suma con {n} {many}</span>
          </dt>
          <dd>{read(sum)}</dd>
        </div>
        <div data-tip={exactLabel}>
          <dt>
            <span className="els-sym els-int" aria-hidden="true">∫</span>
            <span className="els-cap" aria-hidden="true">{exactLabel}</span>
            <span className="visually-hidden">{exactLabel}</span>
          </dt>
          {/* Exacto primero y su decimal en el mismo renglón; mientras no se conoce el exacto, el decimal. */}
          <dd className={exactTex ? 'els-tex' : undefined}>{exactTex ? <Tex>{withApprox(exactTex, exact)}</Tex> : read(exact)}</dd>
        </div>
        <div data-tip={`Diferencia entre la suma y el ${exactLabel.toLowerCase()}`}>
          <dt>
            <span className="els-sym" aria-hidden="true">Δ</span>
            <span className="els-cap" aria-hidden="true">Diferencia</span>
            <span className="visually-hidden">Diferencia</span>
          </dt>
          <dd>{readGap(gap, exact, decimals)}</dd>
        </div>
      </dl>
      </ReadHost>
    </>
  )
}

/** En computador (la mesa a dos columnas, 980 px o más), la leyenda de la gráfica plana bajo la que va la lectura. */
const DESKTOP = 980
function useLegendHost(): Element | null {
  const [host, setHost] = useState<Element | null>(null)
  const [wide, setWide] = useState(false)
  useEffect(() => {
    const page = document.querySelector<HTMLElement>('.graficar')
    if (!page) return
    const watch = new ResizeObserver(() => setWide(page.clientWidth >= DESKTOP))
    watch.observe(page)
    return () => watch.disconnect()
  }, [])
  // Se busca en cada pintada: la leyenda aparece o se va al cambiar entre el 3D y el plano.
  useLayoutEffect(() => {
    const next = (wide && document.querySelector('.ws-stage .ws-view .graph-legend')) || null
    if (next !== host) setHost(next)
  })
  return host
}

/** La lectura va en la barra o, en computador, dentro de la leyenda del dibujo. */
function ReadHost({ into, children }: { into: Element | null; children: ReactNode }) {
  return into ? createPortal(children, into) : <>{children}</>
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
