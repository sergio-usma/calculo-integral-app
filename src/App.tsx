import { Suspense, lazy, useEffect } from 'react'
import type { ComponentType, ReactNode } from 'react'
import { HashRouter, Link, Navigate, Route, Routes, useLocation, useParams, useSearchParams } from 'react-router-dom'
import { AgentProvider, useAgent } from './agent/AgentContext'
import { ErrorBoundary } from './components/ErrorBoundary'
import { FINAL_BOSS } from './features'
import { pageTitle } from './titles'

/** Cada pantalla se descarga cuando se visita: la app abre antes y el campo de fórmulas solo llega donde se usa. */
const page = <K extends string>(load: () => Promise<Record<K, ComponentType>>, name: K) => lazy(() => load().then((m) => ({ default: m[name] })))
const AgentPanel = page(() => import('./components/AgentPanel'), 'AgentPanel')
const AlgebraHome = page(() => import('./pages/Algebra'), 'AlgebraHome')
const AlgebraLesson = page(() => import('./pages/Algebra'), 'AlgebraLesson')
const Cheatsheet = page(() => import('./pages/Cheat'), 'Cheatsheet')
const Config = page(() => import('./pages/Config'), 'Config')
const Exam = page(() => import('./pages/Exam'), 'Exam')
// La condición va escrita aquí (no con FINAL_BOSS) para que, apagado, la compilación ni siquiera genere sus archivos.
const Final = import.meta.env.DEV || import.meta.env.VITE_FINAL_BOSS === '1' ? page(() => import('./pages/Final'), 'Final') : null
const FinalReport = import.meta.env.DEV || import.meta.env.VITE_FINAL_BOSS === '1' ? page(() => import('./pages/FinalReport'), 'FinalReport') : null
const Home = page(() => import('./pages/Home'), 'Home')
const NotFound = page(() => import('./pages/NotFound'), 'NotFound')
const Casio = page(() => import('./pages/Pages'), 'Casio')
const Practica = page(() => import('./pages/Pages'), 'Practica')
const Taller = page(() => import('./pages/Pages'), 'Taller')
const TallerItem = page(() => import('./pages/Pages'), 'TallerItem')
const Study = page(() => import('./pages/Study'), 'Study')

interface Item {
  to: string
  label: string
}

/** Secciones; las que reúnen varias cosas muestran una segunda fila. */
const SECTIONS: (Item & { items?: Item[] })[] = [
  { to: '/', label: 'Inicio' },
  { to: '/taller', label: 'Aprender', items: [{ to: '/taller', label: 'Ejercicios resueltos' }, { to: '/algebra', label: 'Álgebra' }] },
  { to: '/practica', label: 'Practicar', items: [{ to: '/practica', label: 'Ejercicios' }, { to: '/cheatsheet?modo=tarjetas', label: 'Tarjetas' }] },
  { to: '/examen', label: 'Examen' },
  ...(FINAL_BOSS ? [{ to: '/final', label: 'Final' }] : []),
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

/** El panel no se descarga hasta que se abre por primera vez. */
function Agent() {
  const { open } = useAgent()
  return open ? (
    <Suspense fallback={null}>
      <AgentPanel />
    </Suspense>
  ) : null
}

function Shell() {
  const loc = useLocation()
  const { section, matches } = where(loc.pathname, loc.search)
  useEffect(() => {
    window.scrollTo(0, 0) // devuelve una promesa en Edge nuevo: no puede quedar como limpieza del efecto
  }, [loc.pathname])
  useEffect(() => {
    document.title = pageTitle(loc.pathname, loc.search)
  }, [loc.pathname, loc.search])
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
            <Suspense fallback={<p className="loading" role="status">Cargando…</p>}>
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
              {Final && <Route path="/final" element={<Final />} />}
              {FinalReport && <Route path="/final/informe" element={<FinalReport />} />}
              <Route path="/config" element={<Config />} />
              <Route path="/cheatsheet" element={<Cheatsheet />} />
              <Route path="/algebra" element={<AlgebraHome />} />
              <Route path="/algebra/:id" element={<AlgebraLesson />} />
              <Route path="/estudio" element={<Study />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
            </Suspense>
          </Guard>
        </main>
        <Guard>
          <Agent />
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
