import { Suspense, lazy, useEffect } from 'react'
import type { ComponentType, ReactNode } from 'react'
import { HashRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AgentProvider, useAgent } from './agent/AgentContext'
import { ErrorBoundary } from './components/ErrorBoundary'
import { Icon } from './components/Icon'
import { FabRadial } from './components/shell/FabRadial'
import { MenuSheet } from './components/shell/MenuSheet'
import { ThemeToggle } from './components/shell/ThemeToggle'
import { ToTop } from './components/shell/ToTop'
import { useFocusInView } from './components/shell/useFocusInView'
import { KeypadDock } from './components/keypad/KeypadDock'
import { KeypadProvider } from './components/keypad/KeypadProvider'
import { legacyTarget, moduleOf, navSections, whereAmI } from './courses'
import { FINAL_BOSS } from './features'
import { PrintButton, PrintProvider } from './print/PrintContext'
import { pageTitle } from './titles'

/** Cada pantalla se descarga cuando se visita: la app abre antes y el campo de fórmulas solo llega donde se usa. */
const page = <K extends string>(load: () => Promise<Record<K, ComponentType>>, name: K) => lazy(() => load().then((m) => ({ default: m[name] })))
const AgentPanel = page(() => import('./components/AgentPanel'), 'AgentPanel')
const PrecalculoHome = page(() => import('./pages/Precalculo'), 'PrecalculoHome')
const PrecalculoLesson = page(() => import('./pages/Precalculo'), 'PrecalculoLesson')
const PrecalculoDiagnostic = page(() => import('./pages/Precalculo'), 'PrecalculoDiagnostic')
const PrecalculoRepaso = page(() => import('./pages/Precalculo'), 'PrecalculoRepaso')
const PrecalculoGlosario = page(() => import('./pages/Precalculo'), 'PrecalculoGlosario')
const Calculo1 = page(() => import('./pages/Calculo1'), 'Calculo1')
const Cheatsheet = page(() => import('./pages/Cheat'), 'Cheatsheet')
const Config = page(() => import('./pages/Config'), 'Config')
const Exam = page(() => import('./pages/Exam'), 'Exam')
const Exam1 = page(() => import('./pages/Exam1'), 'Exam1')
// La condición va escrita aquí (no con FINAL_BOSS) para que, apagado, la compilación ni siquiera genere sus archivos.
const Capstone1 = import.meta.env.DEV || import.meta.env.VITE_FINAL_BOSS === '1' ? page(() => import('./capstone/calculo1'), 'Capstone1') : null
const Capstone2 = import.meta.env.DEV || import.meta.env.VITE_FINAL_BOSS === '1' ? page(() => import('./capstone/calculo2'), 'Capstone2') : null
const Guia = page(() => import('./pages/Guia'), 'Guia')
const Home = page(() => import('./pages/Home'), 'Home')
const NotFound = page(() => import('./pages/NotFound'), 'NotFound')
const Practica = page(() => import('./pages/Pages'), 'Practica')
const Taller = page(() => import('./pages/Pages'), 'Taller')
const TallerItem = page(() => import('./pages/Pages'), 'TallerItem')
const Study = page(() => import('./pages/Study'), 'Study')
const Ruta = page(() => import('./pages/Ruta'), 'Ruta')
const Graficar = page(() => import('./pages/Graficar'), 'Graficar')
const Calculadora = page(() => import('./pages/Calculadora'), 'Calculadora')

const SECTIONS = navSections(FINAL_BOSS)

/** Los enlaces de la versión anterior siguen funcionando. */
function Legacy() {
  const loc = useLocation()
  const target = legacyTarget(loc.pathname, loc.search)
  return target ? <Navigate to={target} replace /> : <NotFound />
}

function AgentButton() {
  const a = useAgent()
  return (
    <button className="btn-top btn-top-tool" onClick={() => a.setOpen(!a.open)} aria-pressed={a.open} aria-label="Agente de IA" title="Agente de IA">
      <Icon name="agent" size={20} />
      <span className="lbl">Agente</span>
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
  const agent = useAgent()
  const { section, matches } = whereAmI(SECTIONS, loc.pathname)
  const mod = moduleOf(loc.pathname)
  useFocusInView()
  useEffect(() => {
    window.scrollTo(0, 0) // devuelve una promesa en Edge nuevo: no puede quedar como limpieza del efecto
  }, [loc.pathname])
  useEffect(() => {
    document.title = pageTitle(loc.pathname)
  }, [loc.pathname])
  return (
    <div className="app" data-module={mod ?? undefined}>
      <a className="skip" href="#contenido" onClick={(e) => { e.preventDefault(); document.getElementById('contenido')?.focus() }}>
        Saltar al contenido
      </a>
      <header className="topbar">
        <Link className="logo" to="/" aria-label="Cálculo desde cero: inicio">
          Cálculo <span>desde cero</span>
        </Link>
        {/* En computador, los módulos son pestañas de índice; la activa se funde con la franja de su color. */}
        <nav className="mainnav" aria-label="Módulos">
          {SECTIONS.filter((s) => s.root !== 'graficar' && s.root !== '').map((s) => (
            <Link key={s.label} to={s.to} data-module={moduleOf(s.to) ?? undefined} className={s === section ? 'on' : ''} aria-current={s === section ? 'page' : undefined}>
              <span>{s.label}</span>
            </Link>
          ))}
        </nav>
        <span className="topbar-gap" />
        <Link className="btn-top btn-top-tool" to="/graficar" aria-current={section?.root === 'graficar' ? 'page' : undefined} aria-label="Graficar" title="Graficar: gráficas y sólidos en 2D y 3D">
          <Icon name="cube" size={20} />
          <span className="lbl">Graficar</span>
        </Link>
        <Link className="btn-top btn-top-tool" to="/calculadora" aria-current={loc.pathname === '/calculadora' ? 'page' : undefined} aria-label="Calculadora" title="Calculadora: resultados y paso a paso">
          <Icon name="calculator" size={20} />
          <span className="lbl">Calculadora</span>
        </Link>
        <PrintButton />
        <AgentButton />
        <ThemeToggle />
        {/* Ajustes al extremo derecho, solo el engranaje: ahí se configura el agente. */}
        <Link className="btn-top btn-top-settings" to="/config" aria-current={loc.pathname === '/config' ? 'page' : undefined} aria-label="Ajustes" title="Ajustes: el agente y la app">
          <Icon name="gear" size={22} />
        </Link>
        <MenuSheet sections={SECTIONS} />
      </header>
      {section?.items && (
        <nav className="subnav" aria-label={`En ${section.label}`}>
          {section.items.map((i) => (
            <Link key={i.to} to={i.to} className={matches(i.to) ? 'on' : ''} aria-current={matches(i.to) ? 'page' : undefined}>
              {i.label}
            </Link>
          ))}
        </nav>
      )}
      <div className="shell">
        <main id="contenido" tabIndex={-1} data-module={mod ?? undefined}>
          <Guard>
            <Suspense fallback={<p className="loading" role="status">Cargando…</p>}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/ruta" element={<Ruta />} />
              <Route path="/graficar" element={<Graficar />} />
              <Route path="/calculadora" element={<Calculadora />} />
              <Route path="/plan" element={<Study />} />
              <Route path="/config" element={<Config />} />
              <Route path="/precalculo" element={<PrecalculoHome />} />
              <Route path="/precalculo/diagnostico" element={<PrecalculoDiagnostic />} />
              <Route path="/precalculo/leccion/:id" element={<PrecalculoLesson />} />
              <Route path="/precalculo/repaso" element={<PrecalculoRepaso />} />
              <Route path="/precalculo/glosario" element={<PrecalculoGlosario />} />
              <Route path="/precalculo/resueltos/:fam" element={<TallerItem />} />
              <Route path="/precalculo/practica" element={<Practica />} />
              <Route path="/precalculo/practica/:fam/:level" element={<Practica />} />
              <Route path="/calculo-1" element={<Calculo1 />} />
              <Route path="/calculo-1/resueltos/:fam" element={<TallerItem />} />
              <Route path="/calculo-1/practica" element={<Practica />} />
              <Route path="/calculo-1/practica/:fam/:level" element={<Practica />} />
              <Route path="/calculo-1/examen" element={<Exam1 />} />
              {Capstone1 && <Route path="/calculo-1/final" element={<Capstone1 />} />}
              <Route path="/calculo-2" element={<Taller />} />
              <Route path="/calculo-2/resueltos/:fam" element={<TallerItem />} />
              <Route path="/calculo-2/practica" element={<Practica />} />
              <Route path="/calculo-2/practica/:fam/:level" element={<Practica />} />
              <Route path="/calculo-2/examen" element={<Exam />} />
              {Capstone2 && <Route path="/calculo-2/final" element={<Capstone2 />} />}
              {/* El informe de antes ahora es el PDF del proyecto: el enlace viejo lleva al proyecto. */}
              {Capstone2 && <Route path="/calculo-2/final/informe" element={<Navigate to="/calculo-2/final" replace />} />}
              <Route path="/guia" element={<Guia />} />
              <Route path="/consultar" element={<Cheatsheet />} />
              <Route path="/consultar/tarjetas" element={<Cheatsheet />} />
              <Route path="*" element={<Legacy />} />
            </Routes>
            </Suspense>
          </Guard>
        </main>
        <Guard>
          <Agent />
        </Guard>
      </div>
      <KeypadDock />
      <FabRadial onAgent={() => agent.setOpen(!agent.open)} />
      <ToTop />
    </div>
  )
}

export default function App() {
  return (
    <AgentProvider>
      <PrintProvider>
        <KeypadProvider>
          <HashRouter>
            <Shell />
          </HashRouter>
        </KeypadProvider>
      </PrintProvider>
    </AgentProvider>
  )
}
