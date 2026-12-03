import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { MODULE_ICON, MODULE_LABEL } from '../components/ui'
import type { ModuleId } from '../courses'

const MODULES: ModuleId[] = ['precalculo', 'calculo-1', 'calculo-2']

/** Una 404 de verdad: dice qué pasó, que el progreso sigue guardado, y ofrece los módulos y la búsqueda. */
export function NotFound() {
  const { pathname } = useLocation()
  const nav = useNavigate()
  const [q, setQ] = useState('')
  return (
    <div className="page landing not-found" data-module="consultar">
      <header className="landing-head">
        <span className="landing-tab">
          <Icon name="search" size={20} />
          Error 404
        </span>
        <div className="landing-card">
          <div className="landing-intro">
            <h1>Esta página no existe</h1>
            <p className="lead">
              No hay nada en <code className="nf-path">{pathname}</code>. El enlace puede estar incompleto o ser de una versión anterior. Tu progreso sigue guardado.
            </p>
            <form
              className="nf-search"
              role="search"
              onSubmit={(e) => {
                e.preventDefault()
                nav('/consultar', { state: { q } })
              }}
            >
              <label className="field">
                Buscar una fórmula o un concepto
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="p. ej. derivada, seno…" />
              </label>
              <button className="btn btn-primary" type="submit">
                Buscar
              </button>
            </form>
          </div>
          <div className="landing-next">
            <h2 className="landing-next-title">O vuelve a</h2>
            <Link className="btn btn-primary btn-big btn-display" to="/">
              Inicio
            </Link>
          </div>
        </div>
      </header>
      <nav className="landing-actions" aria-label="Módulos">
        {MODULES.map((m) => (
          <Link key={m} className="landing-action" to={`/${m}`} data-module={m}>
            <Icon name={MODULE_ICON[m]} size={22} />
            <span>{MODULE_LABEL[m]}</span>
          </Link>
        ))}
        <Link className="landing-action" to="/consultar">
          <Icon name="search" size={22} />
          <span>Consultar</span>
        </Link>
      </nav>
    </div>
  )
}
