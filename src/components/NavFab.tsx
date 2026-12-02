/* La navegación del celular: un botón flotante abre una hoja con las secciones, sus páginas y las herramientas.
   Así no hay barras fijas abajo y el contenido gana alto. `dialog` atrapa el foco y se cierra con Escape. */
import { useEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import type { NavSection } from '../courses'
import { whereAmI } from '../courses'
import { Icon } from './Icon'

interface Props {
  sections: NavSection[]
  /** Abre o cierra el panel del agente. */
  onAgent: () => void
}

export function NavFab({ sections, onAgent }: Props) {
  const sheet = useRef<HTMLDialogElement>(null)
  const loc = useLocation()
  const { section, matches } = whereAmI(sections, loc.pathname)
  // Al cambiar de página, la hoja se cierra sola.
  useEffect(() => {
    sheet.current?.close()
  }, [loc.pathname, loc.search])
  const close = () => sheet.current?.close()
  const here = (to: string) => (loc.pathname === to ? 'page' : undefined)

  return (
    <>
      <button type="button" className="nav-fab" aria-label="Menú: secciones, herramientas y ajustes" aria-haspopup="dialog" onClick={() => sheet.current?.showModal()}>
        <Icon name="menu" size={26} />
      </button>
      <dialog
        ref={sheet}
        className="nav-sheet"
        aria-label="Menú"
        // Tocar fuera de la hoja (el fondo) la cierra.
        onClick={(e) => e.target === e.currentTarget && close()}
      >
        <div className="nav-sheet-body">
          <div className="nav-sheet-head">
            <b>Ir a</b>
            <button type="button" className="btn-icon nav-sheet-close" aria-label="Cerrar el menú" onClick={close}>
              <Icon name="close" />
            </button>
          </div>
          <nav className="nav-sheet-tools" aria-label="Herramientas">
            <Link to="/graficar" aria-current={here('/graficar')}>
              <Icon name="cube" size={22} />
              <span>Graficar</span>
            </Link>
            <Link to="/calculadora" aria-current={here('/calculadora')}>
              <Icon name="calculator" size={22} />
              <span>Calculadora</span>
            </Link>
            <button type="button" onClick={() => { close(); onAgent() }}>
              <Icon name="agent" size={22} />
              <span>Agente</span>
            </button>
          </nav>
          <nav className="nav-sheet-sections" aria-label="Secciones">
            {sections
              .filter((s) => s.root !== 'graficar')
              .map((s) => (
                <section key={s.label} className={s === section ? 'on' : undefined}>
                  <Link to={s.to} className="nav-sheet-section" aria-current={s === section && !s.items ? 'page' : undefined}>
                    <Icon name={s.icon} size={22} />
                    <span>{s.label}</span>
                  </Link>
                  {s.items && (
                    <div className="nav-sheet-items">
                      {s.items.map((i) => (
                        <Link key={i.to} to={i.to} className={s === section && matches(i.to) ? 'on' : undefined} aria-current={s === section && matches(i.to) ? 'page' : undefined}>
                          {i.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </section>
              ))}
          </nav>
          <Link to="/config" className="nav-sheet-settings" aria-current={here('/config')}>
            <Icon name="settings" size={22} />
            <span>Ajustes del agente y de la app</span>
          </Link>
        </div>
      </dialog>
    </>
  )
}
