import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { LATEX_HINT, useAgent } from '../agent/AgentContext'
import { bumpCounter, getCards, rateCard, resetCards } from '../app-storage'
import { Graph } from '../components/Graph'
import { Icon } from '../components/Icon'
import { Row } from '../components/Sheet'
import { CasioGuide } from '../components/CasioGuide'
import { Md, Tex } from '../components/Tex'
import { ALL_ENTRIES, CHEATSHEET } from '../content/cheatsheet'
import { sectionLinks } from '../content/links'
import { LESSONS } from '../engine/algebra'
import type { Entry } from '../content/cheatsheet'

/** El filtro: vacío es todo. */
/** Palabras que sí están en la hoja, para salir de una búsqueda vacía. */
export const SUGGEST = ['derivada', 'integral', 'límite', 'seno', 'logaritmo', 'potencia']

const MODULES = [['', 'Todo'], ['precalculo', 'Pre-cálculo'], ['calculo-1', 'Cálculo I'], ['calculo-2', 'Cálculo II']] as const

export function Cheatsheet() {
  const loc = useLocation()
  const [q, setQ] = useState<string>(() => (loc.state as { q?: string } | null)?.q ?? '')
  const nav = useNavigate()
  const mode = loc.pathname.endsWith('/tarjetas') ? 'cards' : 'read'
  const [sp, setSp] = useSearchParams()
  const module = MODULES.find(([id]) => id === sp.get('modulo'))?.[0] ?? ''
  const setMode = (m: 'read' | 'cards') => nav(`${m === 'cards' ? '/consultar/tarjetas' : '/consultar'}${module ? `?modulo=${module}` : ''}`, { replace: true })
  const needle = q.trim().toLowerCase()
  // `?tema=` deja una sola sección: es a donde llevan las lecciones.
  const casioOnly = sp.get('tema') === 'casio'
  const topic = CHEATSHEET.find((s) => s.id === sp.get('tema'))
  const shown = CHEATSHEET.filter((s) => (topic ? s.id === topic.id : !module || s.module === module))
    .map((s) => ({ ...s, entries: s.entries.filter((e) => !needle || `${s.title} ${e.name} ${e.mnemonic} ${e.why} ${e.tex}`.toLowerCase().includes(needle)) }))
    .filter((s) => s.entries.length)
  const inAll = needle ? CHEATSHEET.reduce((n, s) => n + s.entries.filter((e) => `${s.title} ${e.name} ${e.mnemonic} ${e.why} ${e.tex}`.toLowerCase().includes(needle)).length, 0) : 0
  if (casioOnly) return <CasioGuide />
  return (
    <div className="page">
      <Row>
        <h1>Hoja de fórmulas</h1>
        <p className="lead">Conceptos, tablas y fórmulas de todo el curso. Cada una con su <b>por qué</b>, un ejemplo y una <b>regla para recordarla</b>.</p>
        <div className="seg seg-modules" role="group" aria-label="Módulo">
          {MODULES.map(([id, label]) => (
            <button key={id} aria-pressed={module === id} className={module === id ? 'seg-b on' : 'seg-b'} onClick={() => setSp(id ? { modulo: id } : {}, { replace: true })}>
              {label}
            </button>
          ))}
        </div>
        <div className="seg" role="group" aria-label="Modo">
          <button aria-pressed={mode === 'read'} className={mode === 'read' ? 'seg-b on' : 'seg-b'} onClick={() => setMode('read')}>Leer y entender</button>
          <button aria-pressed={mode === 'cards'} className={mode === 'cards' ? 'seg-b on' : 'seg-b'} onClick={() => setMode('cards')}>Tarjetas de memoria</button>
        </div>
        {mode === 'read' && (
          <label className="field">
            Buscar
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="p. ej. seno, límite, cociente…" />
          </label>
        )}
      </Row>
      {mode === 'read' ? (
        <>
          {topic && (
            <Row>
              <p className="links"><Link to="/consultar">Ver toda la hoja de fórmulas</Link></p>
            </Row>
          )}
          {!shown.length && (
            <div className="empty-state" role="status">
              <Icon name="search" size={32} />
              <h2>No encontré «{q.trim()}»{module ? ` en ${MODULES.find(([id]) => id === module)?.[1]}` : ''}</h2>
              {module && inAll > 0 ? (
                <p>
                  En todo el curso hay {inAll} {inAll === 1 ? 'fórmula que coincide' : 'fórmulas que coinciden'}.
                </p>
              ) : (
                <p>Prueba con una palabra más corta o con el nombre de un tema:</p>
              )}
              <div className="empty-actions">
                {module && inAll > 0 && (
                  <button className="btn btn-primary" onClick={() => setSp({}, { replace: true })}>
                    Buscar en todo el curso
                  </button>
                )}
                <button className="btn" onClick={() => setQ('')}>
                  Limpiar la búsqueda
                </button>
              </div>
              {!(module && inAll > 0) && (
                <p className="empty-suggest">
                  {SUGGEST.map((w) => (
                    <button key={w} className="chip" onClick={() => setQ(w)}>
                      {w}
                    </button>
                  ))}
                </p>
              )}
            </div>
          )}
          {!topic && !needle && (
            <section className="cs-section">
              <Row rule margin={<><h2>Usar la Casio</h2><p>fx-570ES PLUS: lo que la calculadora comprueba y cómo.</p></>}>
                <p className="links"><Link to="/consultar?tema=casio">Teclas y estrategia para comprobar</Link></p>
                <p className="muted">Dentro de cada ejercicio, el icono de la calculadora pone la idea justo en el paso que se puede comprobar.</p>
              </Row>
            </section>
          )}
          {shown.map((s) => (
            <section key={s.id} className="cs-section">
              <Row
                rule
                margin={
                  <>
                    <h2>{s.title}</h2>
                    <Md>{s.intro}</Md>
                    <ul className="cs-links">
                      {sectionLinks(s.id, (id) => LESSONS.find((l) => l.id === id)!.title).map((x) => (
                        <li key={x.to}>
                          <Link to={x.to}>{x.label}</Link>
                        </li>
                      ))}
                    </ul>
                  </>
                }
              >
                {s.entries.map((e) => (
                  <EntryCard key={e.id} e={e} />
                ))}
              </Row>
            </section>
          ))}
        </>
      ) : (
        <Flashcards key={module} module={module} />
      )}
    </div>
  )
}

function EntryCard({ e }: { e: Entry }) {
  const agent = useAgent()
  // El interior solo se construye al abrir la ficha: son decenas de fórmulas.
  const [open, setOpen] = useState(false)
  return (
    <details className="cs-card" onToggle={(ev) => setOpen(ev.currentTarget.open)}>
      <summary>
        <span className="cs-name">{e.name}</span>
        <span className="cs-tex"><Tex>{e.tex}</Tex></span>
      </summary>
      {open && <div className="cs-body">
        <h3>¿Por qué?</h3>
        <Md>{e.why}</Md>
        <h3>Ejemplo</h3>
        {e.example.map((t, i) => <Tex key={i} block>{t}</Tex>)}
        {e.plot && <div className="diff-graph"><Graph curves={[{ expr: e.plot.expr, color: '#1f5fa8' }]} view={e.plot.view} /></div>}
        {e.see && <p className="links"><Link to={e.see.to}>{e.see.label}</Link></p>}
        <div className="note tip"><b>Para recordarlo:</b> <Md>{e.mnemonic}</Md></div>
        <button
          className="btn"
          onClick={() => void agent.send(`Explícame con otras palabras y con un ejemplo distinto esta fórmula: ${e.name}: $${e.tex}$. ¿Cuándo la uso y cómo no confundirla?` + LATEX_HINT, undefined, { action: 'Explícamela con otro ejemplo', note: `${e.name}: $${e.tex}$` })}
        >
          Explícamela con otro ejemplo
        </button>
      </div>}
    </details>
  )
}

function Flashcards({ module }: { module: string }) {
  const [cards, setCards] = useState(getCards)
  const mine = useMemo(() => ALL_ENTRIES.filter((e) => !module || e.module === module), [module])
  const [i, setI] = useState(0)
  const [flip, setFlip] = useState(false)
  const now = Date.now()
  const deck = useMemo(() => {
    const due = mine.filter((e) => (cards[e.id]?.due ?? 0) <= now)
    return due.sort((a, b) => (cards[a.id]?.box ?? 1) - (cards[b.id]?.box ?? 1))
  }, [cards]) // eslint-disable-line react-hooks/exhaustive-deps
  const known = mine.filter((e) => (cards[e.id]?.box ?? 1) >= 3).length
  const cur = deck[i % Math.max(1, deck.length)]

  const rate = (r: 'know' | 'doubt' | 'no') => {
    setCards(rateCard(cur.id, r))
    if (r === 'know') bumpCounter('cardsKnown')
    setFlip(false)
    setI(0)
  }

  return (
    <Row
      rule
      margin={
        <>
          <p>Dominadas: {known} de {mine.length}<br />Por repasar ahora: {deck.length}</p>
          <div className="progress"><i style={{ width: `${(known / mine.length) * 100}%` }} /></div>
          <button className="btn-tiny" onClick={() => { resetCards(); setCards({}) }}>Reiniciar progreso</button>
        </>
      }
    >
      {!cur ? (
        <div className="note tip">
          <h2>¡Al día!</h2>
          <p>No hay tarjetas pendientes. Vuelve en unos minutos: el repaso espaciado funciona mejor con pausas (10 min, 1 h, 6 h).</p>
        </div>
      ) : (
        <div className="flash">
          <div className="muted">{cur.section} · nivel de memoria {cards[cur.id]?.box ?? 1} de 4</div>
          <h2 className="flash-title">{cur.name}</h2>
          {!flip ? (
            <>
              <p className="muted">Intenta recordar la fórmula (o escríbela en papel) antes de mirar.</p>
              <button className="btn btn-primary btn-big" onClick={() => setFlip(true)}>Mostrar respuesta</button>
            </>
          ) : (
            <>
              <Tex block>{cur.tex}</Tex>
              <div className="note tip"><b>Para recordarlo:</b> <Md>{cur.mnemonic}</Md></div>
              <div className="row tight">
                <button className="btn btn-big" onClick={() => rate('no')}>No la sabía</button>
                <button className="btn btn-big" onClick={() => rate('doubt')}>Dudé</button>
                <button className="btn btn-primary btn-big" onClick={() => rate('know')}>La sabía</button>
              </div>
            </>
          )}
        </div>
      )}
    </Row>
  )
}
