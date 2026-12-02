/* La ruta de un ejercicio resuelto (anterior, practicar variantes, siguiente), dentro de la barra del visor:
   una sola barra para avanzar en el procedimiento y en la ruta. En pantalla angosta se pliega en un menú «⋯». */
import { useEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Icon } from './Icon'

export interface Trail {
  prev?: { to: string; title: string }
  next?: { to: string; title: string }
  practice: string
}

export function PathTrail({ prev, next, practice, compact }: Trail & { compact: boolean }) {
  const menu = useRef<HTMLDetailsElement>(null)
  const loc = useLocation()
  // Al cambiar de ejercicio, el menú se cierra.
  useEffect(() => {
    if (menu.current) menu.current.open = false
  }, [loc.pathname])
  if (compact)
    return (
      <details className="bar-menu" ref={menu}>
        <summary className="btn btn-icon" aria-label="Otros ejercicios de la ruta" title="Otros ejercicios de la ruta">
          <Icon name="more" />
        </summary>
        <nav className="bar-menu-pop" aria-label="Ruta">
          {prev && (
            <Link className="btn btn-with-icon" to={prev.to}>
              <Icon name="prev" />
              <span>Anterior: {prev.title}</span>
            </Link>
          )}
          <Link className="btn btn-with-icon" to={practice}>
            <Icon name="again" />
            <span>Practicar variantes</span>
          </Link>
          {next && (
            <Link className="btn btn-with-icon" to={next.to}>
              <span>Siguiente: {next.title}</span>
              <Icon name="next" />
            </Link>
          )}
        </nav>
      </details>
    )
  return (
    <nav className="dbg-trail" aria-label="Ruta">
      {prev && (
        <Link className="btn btn-with-icon" to={prev.to} title={`Ejercicio anterior: ${prev.title}`} aria-label={`Ejercicio anterior: ${prev.title}`}>
          <Icon name="prev" />
          <span>Anterior</span>
        </Link>
      )}
      <Link className="btn btn-with-icon trail-practice" to={practice}>
        <Icon name="again" />
        <span>Practicar variantes</span>
      </Link>
      {next && (
        <Link className="btn btn-with-icon" to={next.to} title={`Siguiente ejercicio: ${next.title}`} aria-label={`Siguiente ejercicio: ${next.title}`}>
          <span>Siguiente ejercicio</span>
          <Icon name="next" />
        </Link>
      )}
    </nav>
  )
}
