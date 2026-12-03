/* Lo que está pegado abajo (la barra de Comprobar, las acciones del visor de pasos, el teclado) se mide
   y se publica como --dock-h: los flotantes se apoyan encima y nunca lo tapan. */
import { useEffect } from 'react'

/** Barras que se pegan al borde inferior de la pantalla. */
export const DOCK_SELECTOR = '.dbg-actions, .solve-actions, .solve-bar, .sheet-actions, .keypad-dock.open'

export function measureDock(): number {
  const vh = window.innerHeight
  let h = 0
  for (const el of document.querySelectorAll<HTMLElement>(DOCK_SELECTOR)) {
    const r = el.getBoundingClientRect()
    // El teclado de lado (celular en horizontal) no tapa por abajo: deja la columna izquierda libre.
    if (el.matches('.keypad-dock') && r.width < window.innerWidth * 0.6) continue
    // La hoja del teclado sube con una animación: se cuenta su alto final, no el de este fotograma.
    if (el.matches('.keypad-dock.is-sheet')) {
      h = Math.max(h, el.offsetHeight)
      continue
    }
    // Solo cuenta si está de verdad tocando el borde inferior.
    if (r.height > 0 && r.bottom >= vh - 2 && r.top < vh) h = Math.max(h, vh - r.top)
  }
  return Math.round(h)
}

export function useDockHeight() {
  useEffect(() => {
    let frame = 0
    const update = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => document.documentElement.style.setProperty('--dock-h', `${measureDock()}px`))
    }
    update()
    const ro = new ResizeObserver(update)
    ro.observe(document.body)
    const mo = new MutationObserver(update)
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden', 'open'] })
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    // El teclado sube con una animación: se mide otra vez cuando termina.
    document.addEventListener('animationend', update, true)
    return () => {
      document.removeEventListener('animationend', update, true)
      cancelAnimationFrame(frame)
      ro.disconnect()
      mo.disconnect()
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])
}
