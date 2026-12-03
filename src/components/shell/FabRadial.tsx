/* Herramientas en el celular: una sola bolita abajo a la derecha, como la vieja bolita de acceso
   rápido del teléfono. Al tocarla, salen en arco Graficar, Calculadora, Agente, Volver arriba y, en
   una lección de Pre-cálculo, Glosario; cada una con su nombre escrito.
   Es el único flotante del celular: se apoya sobre las barras pegadas abajo (--dock-h), se esconde
   al escribir o con el teclado matemático abierto, y se recoge al bajar la página. */
import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Icon } from '../Icon'
import type { IconName } from '../Icon'
import { useDockHeight } from './useDock'

interface Item {
  id: string
  label: string
  icon: IconName
  run: () => void
}

export function FabRadial({ onAgent }: { onAgent: () => void }) {
  const [open, setOpen] = useState(false)
  const [tucked, setTucked] = useState(false)
  const ball = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const loc = useLocation()
  const nav = useNavigate()
  useDockHeight()

  useEffect(() => setOpen(false), [loc.pathname, loc.search])

  // Al bajar se recoge; al subir vuelve.
  useEffect(() => {
    let last = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      if (Math.abs(y - last) < 12) return
      setTucked(y > last && y > 120)
      last = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const close = (focusBall = true) => {
    setOpen(false)
    if (focusBall) ball.current?.focus()
  }

  const inLesson = loc.pathname.startsWith('/precalculo/leccion/')
  const items: Item[] = [
    { id: 'graficar', label: 'Graficar', icon: 'cube', run: () => nav('/graficar') },
    { id: 'calc', label: 'Calculadora', icon: 'calculator', run: () => nav('/calculadora') },
    { id: 'agent', label: 'Agente', icon: 'agent', run: onAgent },
    ...(inLesson ? [{ id: 'gloss', label: 'Glosario', icon: 'dict' as const, run: () => window.dispatchEvent(new Event('open-glossary')) }] : []),
    { id: 'top', label: 'Volver arriba', icon: 'up', run: () => window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }) },
  ]

  useEffect(() => {
    if (!open) return
    menu.current?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus()
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && close()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [open])

  const onKey = (e: ReactKeyboardEvent) => {
    const all = [...(menu.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? [])]
    const at = all.indexOf(document.activeElement as HTMLButtonElement)
    const step = e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? 1 : e.key === 'ArrowDown' || e.key === 'ArrowRight' ? -1 : 0
    if (!step) return
    e.preventDefault()
    all[(at + step + all.length) % all.length]?.focus()
  }

  return (
    <div className={`fab-radial${open ? ' open' : ''}${tucked && !open ? ' tucked' : ''}`}>
      {open && <div className="fab-veil" onClick={() => close(false)} aria-hidden="true" />}
      <div ref={menu} id="fab-menu" role="menu" aria-label="Herramientas" className="fab-items" hidden={!open} onKeyDown={onKey}>
        {items.map((it, i) => (
          <button
            key={it.id}
            type="button"
            role="menuitem"
            className="fab-item"
            style={{ '--i': i, '--n': items.length } as React.CSSProperties}
            onClick={() => {
              close(it.id !== 'top')
              it.run()
            }}
          >
            <span className="fab-item-label">{it.label}</span>
            <span className="fab-item-ball">
              <Icon name={it.icon} size={22} />
            </span>
          </button>
        ))}
      </div>
      <button
        ref={ball}
        type="button"
        className="fab-ball"
        aria-label={open ? 'Cerrar herramientas' : 'Herramientas'}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls="fab-menu"
        onClick={() => setOpen(!open)}
      >
        <Icon name={open ? 'close' : 'tools'} size={24} />
      </button>
    </div>
  )
}
