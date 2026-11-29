import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { HashRouter, Link, Navigate, Route, Routes, useLocation, useParams, useSearchParams } from 'react-router-dom'
import { AgentProvider, useAgent } from './agent/AgentContext'
import { AgentPanel } from './components/AgentPanel'
import { ErrorBoundary } from './components/ErrorBoundary'
import { AlgebraHome, AlgebraLesson } from './pages/Algebra'
import { Cheatsheet } from './pages/Cheat'
import { Config } from './pages/Config'
import { Exam } from './pages/Exam'
import { Home } from './pages/Home'
import { NotFound } from './pages/NotFound'
import { Casio, Practica, Taller, TallerItem } from './pages/Pages'
import { Study } from './pages/Study'

interface Item {
  to: string
  label: string
}

/** Cinco secciones; las que reúnen varias cosas muestran una segunda fila. */
const SECTIONS: (Item & { items?: Item[] })[] = [
  { to: '/', label: 'Inicio' },
  { to: '/taller', label: 'Aprender', items: [{ to: '/taller', label: 'Ejercicios resueltos' }, { to: '/algebra', label: 'Álgebra' }] },
  { to: '/practica', label: 'Practicar', items: [{ to: '/practica', label: 'Ejercicios' }, { to: '/cheatsheet?modo=tarjetas', label: 'Tarjetas' }] },
  { to: '/examen', label: 'Examen' },
  { to: '/cheatsheet', label: 'Consultar', items: [{ to: '/cheatsheet', label: 'Fórmulas' }, { to: '/casio', label: 'Casio' }, { to: '/estudio', label: 'Plan y progreso' }] },
]

const root = (path: string) => path.split('?')[0].split('/')[1] ?? ''

/** Sección y subsección que corresponden a la dirección actual. */
function where(pathname: string, search: string) {
  const here = root(pathname)
  const cards = here === 'cheatsheet' && search.includes('modo=tarjetas')
  const matches = (to: string) => root(to) === here && (here !== 'cheatsheet' || to.includes('modo=tarjetas') === cards)
  const section = SECTIONS.find((s) => (s.items ? s.items.some((i) => matches(i.to)) : matches(s.to)))
  return { section, matches }
}

/** Los enlaces antiguos al quiz abren el paso a paso dentro de Practicar. */
function QuizRedirect() {
  const { fam = '1', level = 'G1' } = useParams()
  const [sp] = useSearchParams()
  const next = new URLSearchParams({ seed: sp.get('seed') ?? '1', modo: 'pasos' })
  return <Navigate to={`/practica/${fam}/${level}?${next}`} replace />
}

function AgentButton() {
  const a = useAgent()
  return (
    <button className="btn-top" onClick={() => a.setOpen(!a.open)} aria-pressed={a.open} aria-label="Agente de IA">
      Agente
    </button>
  )
}

/** Aísla fallos: un error en una página o en el panel del agente no tumba el resto; se limpia al navegar. */
function Guard({ children }: { children: ReactNode }) {
  const loc = useLocation()
  return <ErrorBoundary resetKey={loc.pathname}>{children}</ErrorBoundary>
}

function Shell() {
  const loc = useLocation()
  const { section, matches } = where(loc.pathname, loc.search)
  useEffect(() => {
    window.scrollTo(0, 0) // devuelve una promesa en Edge nuevo: no puede quedar como limpieza del efecto
  }, [loc.pathname])
  const nav = (className: string) => (
    <nav className={className} aria-label="Secciones">
      {SECTIONS.map((s) => (
        <Link key={s.label} to={s.to} className={s === section ? 'on' : ''} aria-current={s === section ? 'page' : undefined}>
          {s.label}
        </Link>
      ))}
    </nav>
  )
  return (
    <div className="app">
      <a className="skip" href="#contenido" onClick={(e) => { e.preventDefault(); document.getElementById('contenido')?.focus() }}>
        Saltar al contenido
      </a>
      <header className="topbar">
        <Link className="logo" to="/">
          Cálculo Integral <span>desde cero</span>
        </Link>
        {nav('mainnav')}
        <Link className="btn-top" to="/config" aria-current={root(loc.pathname) === 'config' ? 'page' : undefined}>
          Ajustes
        </Link>
        <AgentButton />
      </header>
      {section?.items && (
        <nav className="subnav" aria-label={section.label}>
          {section.items.map((i) => (
            <Link key={i.to} to={i.to} className={matches(i.to) ? 'on' : ''} aria-current={matches(i.to) ? 'page' : undefined}>
              {i.label}
            </Link>
          ))}
        </nav>
      )}
      <div className="shell">
        <main id="contenido" tabIndex={-1}>
          <Guard>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/taller" element={<Taller />} />
              <Route path="/taller/:fam" element={<TallerItem />} />
              <Route path="/practica" element={<Practica />} />
              <Route path="/practica/:fam/:level" element={<Practica />} />
              <Route path="/casio" element={<Casio />} />
              <Route path="/quiz" element={<QuizRedirect />} />
              <Route path="/quiz/:fam/:level" element={<QuizRedirect />} />
              <Route path="/examen" element={<Exam />} />
              <Route path="/config" element={<Config />} />
              <Route path="/cheatsheet" element={<Cheatsheet />} />
              <Route path="/algebra" element={<AlgebraHome />} />
              <Route path="/algebra/:id" element={<AlgebraLesson />} />
              <Route path="/estudio" element={<Study />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Guard>
        </main>
        <Guard>
          <AgentPanel />
        </Guard>
      </div>
      {nav('tabbar')}
    </div>
  )
}

export default function App() {
  return (
    <AgentProvider>
      <HashRouter>
        <Shell />
      </HashRouter>
    </AgentProvider>
  )
}
