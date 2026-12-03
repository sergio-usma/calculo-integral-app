/* En computador, el único flotante: «Volver arriba», tras bajar una pantalla y media en una página larga.
   Se esconde cerca del final y cuando hay una barra pegada abajo. En celular esto va en la bolita. */
import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Icon } from '../Icon'
import { measureDock } from './useDock'

export function ToTop() {
  const [show, setShow] = useState(false)
  const loc = useLocation()
  useEffect(() => {
    const check = () => {
      const y = window.scrollY
      const vh = window.innerHeight
      const end = document.documentElement.scrollHeight - vh - y
      setShow(y > vh * 1.5 && end > vh * 0.25 && measureDock() === 0)
    }
    check()
    window.addEventListener('scroll', check, { passive: true })
    window.addEventListener('resize', check)
    return () => {
      window.removeEventListener('scroll', check)
      window.removeEventListener('resize', check)
    }
  }, [loc.pathname])
  return (
    <button
      type="button"
      className={`to-top${show ? ' show' : ''}`}
      aria-label="Volver arriba"
      title="Volver arriba"
      tabIndex={show ? 0 : -1}
      aria-hidden={!show}
      onClick={() => {
        window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
        document.getElementById('contenido')?.focus({ preventScroll: true })
      }}
    >
      <Icon name="up" size={22} />
    </button>
  )
}
