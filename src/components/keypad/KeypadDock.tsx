/* Donde se dibuja el único teclado. En el celular sube desde abajo como el del teléfono, con un botón
   «Listo»; su alto se publica como --dock-h para que nada quede tapado. En el computador se abre en el
   hueco que cada campo deja justo debajo de sí. */
import { Suspense, lazy, useEffect, useLayoutEffect, useRef, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
// En diferido: el teclado (y KaTeX con él) solo hace falta cuando un campo lo pide; no entra al arranque.
const Keypad = lazy(() => import('../Keypad').then((m) => ({ default: m.Keypad })))
import { useKeypad } from './KeypadProvider'
import { measureDock } from '../shell/useDock'

/** Pantallas donde el teclado es la hoja de abajo. */
export const PHONE = '(max-width: 799px), (pointer: coarse) and (max-width: 1023px)'
function usePhone() {
  return useSyncExternalStore(
    (change) => {
      const m = matchMedia(PHONE)
      m.addEventListener('change', change)
      return () => m.removeEventListener('change', change)
    },
    () => matchMedia(PHONE).matches,
    () => false,
  )
}

export function KeypadDock() {
  const kp = useKeypad()
  const phone = usePhone()
  const dock = useRef<HTMLDivElement>(null)
  const active = kp?.active ?? null

  // Las teclas se traen en un rato libre tras el arranque: así el primer toque ya abre el teclado entero
  // (y el campo se acomoda una sola vez), sin cargarlo en el arranque.
  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 1500))
    idle(() => void import('../Keypad'))
  }, [])

  // Escape cierra y devuelve el foco al campo.
  useEffect(() => {
    if (!active) return
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      // El fijo del panel no se va: Escape solo devuelve el foco al campo.
      if (!active.pinned) kp?.close()
      active.focus()
    }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [active, kp])

  // El campo activo queda a la vista: en el celular, justo encima de la hoja (o junto al teclado de lado);
  // en el computador, el teclado que se abre bajo el campo entra entero si cabe.
  const owner = active?.owner
  useLayoutEffect(() => {
    // El fijo del panel ya está a la vista: no hay que mover la página.
    if (!active || !dock.current || active.pinned) return
    const field = active.field
    let frame = 0
    // Las teclas llegan en diferido la primera vez: se vuelve a encajar cuando el teclado cambia de tamaño.
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(fit)
    })
    ro.observe(dock.current)
    function fit() {
      const d = dock.current
      if (!d) return
      // En Safari del iPhone la parte visible no es la ventana entera: se mide lo que de verdad se ve.
      const vh = window.visualViewport?.height ?? window.innerHeight
      const top = document.querySelector('.topbar')?.getBoundingClientRect().bottom ?? 0
      const gap = 16
      // La fila entera (con su nota «Déjala vacía…») queda a la vista, no solo el campo.
      const f = (field.closest('.gi-row') ?? field).getBoundingClientRect()
      let by = 0
      if (phone) {
        // Alto final de la hoja (la animación aún la está subiendo); se publica ya para que la página tenga sitio.
        const side = d.offsetWidth < window.innerWidth * 0.6
        const h = side ? 0 : d.offsetHeight
        document.documentElement.style.setProperty('--dock-h', `${h}px`)
        // Lo que esté pegado abajo (la barra de Comprobar junto al teclado de lado) también cuenta.
        const floor = vh - Math.max(h, measureDock()) - gap
        if (f.bottom > floor) by = f.bottom - floor
        if (f.top - by < top + gap) by = f.top - top - gap
      } else {
        const k = d.getBoundingClientRect()
        if (k.bottom > vh - gap) by = Math.min(k.bottom - vh + gap, f.top - top - gap)
        if (f.top < top + gap) by = f.top - top - gap
      }
      if (Math.abs(by) > 1) window.scrollBy({ top: by, behavior: 'auto' })
    }
    return () => {
      cancelAnimationFrame(frame)
      ro.disconnect()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [owner, phone])

  // Safari del iPhone: con la barra recogida o el teclado del teléfono a medias, la ventana visible no
  // termina donde termina la página. La hoja se apoya en el borde de lo que se ve (--vv-bottom).
  const open = !!active && phone
  useEffect(() => {
    const vv = window.visualViewport
    const root = document.documentElement.style
    if (!open || !vv) return
    const sync = () => root.setProperty('--vv-bottom', `${Math.max(0, Math.round(window.innerHeight - vv.offsetTop - vv.height))}px`)
    sync()
    vv.addEventListener('resize', sync)
    vv.addEventListener('scroll', sync)
    return () => {
      vv.removeEventListener('resize', sync)
      vv.removeEventListener('scroll', sync)
      root.removeProperty('--vv-bottom')
    }
  }, [open])

  if (!kp || !active) return null

  // Si el foco sale del campo y del teclado, se cierra.
  const onBlur = (e: React.FocusEvent) => {
    if (active.pinned) return
    const to = e.relatedTarget as Node | null
    if (to && (dock.current?.contains(to) || active.field.contains(to))) return
    kp.detach(active.owner)
  }

  const pad = (
    <Suspense fallback={null}>
      <Keypad keys={active.keys} extras={active.extras} nudge={active.nudge} label={active.label} onPress={active.press} full={active.full} side={!phone && !active.pinned} />
    </Suspense>
  )

  if (!phone) {
    if (!active.slot) return null
    return createPortal(
      <div ref={dock} className={`keypad-dock is-inline open${active.pinned ? ' is-pinned' : ''}`} onBlur={onBlur}>
        {pad}
      </div>,
      active.slot,
    )
  }
  return (
    <div ref={dock} className="keypad-dock is-sheet open" role="group" aria-label="Teclado matemático" onBlur={onBlur}>
      <div className="keypad-dock-head">
        <span className="keypad-dock-grip" aria-hidden="true" />
        <button
          type="button"
          className="btn keypad-done"
          onPointerDown={(e) => e.preventDefault()}
          onClick={() => {
            kp.close()
            ;(document.activeElement as HTMLElement | null)?.blur()
          }}
        >
          Listo
        </button>
      </div>
      {pad}
    </div>
  )
}
