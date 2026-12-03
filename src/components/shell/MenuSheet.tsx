/* El menú del celular: la hamburguesa vive dentro de la barra superior (no flota) y abre una hoja con
   los módulos en su color, sus páginas, Consultar y Ajustes. `dialog` atrapa el foco y se cierra con
   Escape, tocando fuera o al navegar. */
import { useEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import type { NavSection } from '../../courses'
import { moduleOf, whereAmI } from '../../courses'
import { Icon } from '../Icon'

export function MenuSheet({ sections }: { sections: NavSection[] }) {
  const sheet = useRef<HTMLDialogElement>(null)
  const opener = useRef<HTMLButtonElement>(null)
  const loc = useLocation()
  const { section, matches } = whereAmI(sections, loc.pathname)
  useEffect(() => {
    sheet.current?.close()
  }, [loc.pathname, loc.search])
  const close = () => sheet.current?.close()
  const here = (to: string) => (loc.pathname === to ? 'page' : undefined)

  return (
    <>
      <button ref={opener} type="button" className="topbar-burger" aria-label="Menú" aria-haspopup="dialog" onClick={() => sheet.current?.showModal()}>
        <Icon name="menu" size={24} />
      </button>
      <dialog ref={sheet} className="menu-sheet" aria-label="Menú" onClick={(e) => e.target === e.currentTarget && close()} onClose={() => opener.current?.focus()}>
        <div className="menu-sheet-body">
          <div className="menu-sheet-head">
            <b className="menu-sheet-title">Ir a</b>
            <button type="button" className="icon-btn" aria-label="Cerrar el menú" onClick={close}>
              <Icon name="close" />
            </button>
          </div>
          <nav aria-label="Secciones" className="menu-sheet-sections">
            {sections
              .filter((s) => s.root !== 'graficar')
              .map((s) => {
                const on = s === section
                return (
                  <section key={s.label} className={`menu-mod${on ? ' on' : ''}`} data-module={moduleOf(s.to) ?? undefined}>
                    <Link to={s.to} className="menu-mod-tab" aria-current={on && !s.items ? 'page' : undefined}>
                      <Icon name={s.icon} size={22} />
                      <span>{s.label}</span>
                    </Link>
                    {s.items && (
                      <div className="menu-mod-items">
                        {s.items.map((i) => {
                          const cur = on && matches(i.to)
                          return (
                            <Link key={i.to} to={i.to} className={cur ? 'on' : undefined} aria-current={cur ? 'page' : undefined}>
                              {i.label}
                            </Link>
                          )
                        })}
                      </div>
                    )}
                  </section>
                )
              })}
          </nav>
          <Link to="/config" className="menu-settings" aria-current={here('/config')}>
            <Icon name="gear" size={22} />
            <span>Ajustes del agente y de la app</span>
          </Link>
        </div>
      </dialog>
    </>
  )
}
