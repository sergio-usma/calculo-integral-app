/* Con el teclado (Tab), lo enfocado nunca queda escondido bajo una barra pegada: la barra superior, la barra de
   acciones del procedimiento o la de Comprobar. El navegador desplaza la página para mostrar el foco, pero no sabe
   de las barras pegadas (y su alto cambia con el ancho), así que aquí se corrige lo que falte. Solo con el teclado
   (:focus-visible): un toque o un clic no mueven la página. */
import { useEffect } from 'react'

const BARS = '.topbar, .dbg-actions, .solve-bar, .solve-actions, .sheet-actions'
const GAP = 12

export function useFocusInView() {
  useEffect(() => {
    let frame = 0
    const fit = (e: FocusEvent) => {
      const el = e.target
      if (!(el instanceof HTMLElement) || !el.matches(':focus-visible')) return
      cancelAnimationFrame(frame)
      // Después del desplazamiento que hace el propio navegador al enfocar.
      frame = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect()
        if (!r.height || r.bottom < 0 || r.top > innerHeight) return
        let top = 0
        let bottom = innerHeight
        for (const bar of document.querySelectorAll<HTMLElement>(BARS)) {
          if (bar.contains(el) || !bar.offsetHeight) continue
          const cs = getComputedStyle(bar)
          if (cs.position !== 'sticky' && cs.position !== 'fixed') continue
          const b = bar.getBoundingClientRect()
          if (b.right <= r.left || b.left >= r.right || b.bottom <= 0 || b.top >= innerHeight) continue
          // Se cuenta el sitio donde la barra termina pegada, no donde está ahora: una barra pegada abajo que aún
          // va con el principio de su bloque se desplaza junto con lo enfocado y lo seguiría tapando.
          if (cs.bottom !== 'auto') bottom = Math.min(bottom, b.top, innerHeight - (parseFloat(cs.bottom) || 0) - b.height)
          else top = Math.max(top, b.bottom, (parseFloat(cs.top) || 0) + b.height)
        }
        if (r.bottom > bottom - GAP) window.scrollBy({ top: r.bottom - bottom + GAP })
        else if (r.top < top + GAP) window.scrollBy({ top: r.top - top - GAP })
      })
    }
    document.addEventListener('focusin', fit)
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('focusin', fit)
    }
  }, [])
}
