/* Donde se dibuja el único teclado. En el celular sube desde abajo como el del teléfono, con un botón
   «Listo»; su alto se publica como --dock-h para que nada quede tapado. En el computador se abre en el
   hueco que cada campo deja justo debajo de sí. */
import { Suspense, lazy, useEffect, useRef, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
// En diferido: el teclado (y KaTeX con él) solo hace falta cuando un campo lo pide; no entra al arranque.
const Keypad = lazy(() => import('../Keypad').then((m) => ({ default: m.Keypad })))
import { useKeypad } from './KeypadProvider'

const PHONE = '(max-width: 799px), (pointer: coarse) and (max-width: 1023px)'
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

  // Escape cierra y devuelve el foco al campo.
  useEffect(() => {
    if (!active) return
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      kp?.close()
      active.focus()
    }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [active, kp])

  // En el celular, el campo activo queda justo encima del teclado.
  useEffect(() => {
    if (!active || !phone) return
    const t = window.setTimeout(() => active.field.scrollIntoView({ block: 'nearest', behavior: 'auto' }), 220)
    return () => window.clearTimeout(t)
  }, [active, phone])

  if (!kp || !active) return null

  // Si el foco sale del campo y del teclado, se cierra.
  const onBlur = (e: React.FocusEvent) => {
    const to = e.relatedTarget as Node | null
    if (to && (dock.current?.contains(to) || active.field.contains(to))) return
    kp.detach(active.owner)
  }

  const pad = (
    <Suspense fallback={null}>
      <Keypad keys={active.keys} extras={active.extras} nudge={active.nudge} label={active.label} onPress={active.press} />
    </Suspense>
  )

  if (!phone) {
    if (!active.slot) return null
    return createPortal(
      <div ref={dock} className="keypad-dock is-inline open" onBlur={onBlur}>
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
