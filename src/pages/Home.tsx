/* La portada: un juego de fichas plastificadas con pestaña de color, una por módulo. Al frente, la
   ficha del módulo donde vas, con el problema grande; detrás asoman las otras, y su pestaña las trae
   al frente. Abajo, los módulos con su avance y las herramientas. */
import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useAgent } from '../agent/AgentContext'
import { Icon } from '../components/Icon'
import type { IconName } from '../components/Icon'
import { MathBlock } from '../components/Tex'
import { DurationChip, MODULE_ICON, MODULE_LABEL, ModuleCard, ProgressBar } from '../components/ui'
import type { ModuleCardData } from '../components/ui'
import { familyInfo, practiceHref } from '../courses'
import type { ColorModule, ModuleId } from '../courses'
import { FAMILY_MINUTES, itemMinutes, moduleMinutes } from '../duration'
import { generate } from '../engine'
import { LESSONS, lessonById } from '../engine/algebra'
import { FINAL_BOSS } from '../features'
import { getAlg } from '../app-storage'
import { MODULE_NAME, itemHref, itemTitle, moduleProgress, nextInModule, unitsOf } from '../path'
import type { PathItem } from '../path'
import { exerciseCode, getLast, getMastery, resumeHref } from '../progress'
import type { Last } from '../progress'

const MODULES: ModuleId[] = ['precalculo', 'calculo-1', 'calculo-2']
/** De atrás hacia adelante cuando ninguna está al frente. */
const STACK: ColorModule[] = ['consultar', 'precalculo', 'calculo-1', 'calculo-2']
type Front = ColorModule | 'start'

const moduleOfLast = (l: Last): ModuleId => (l.kind === 'algebra' ? 'precalculo' : familyInfo(l.family).module)
const newSeed = () => Math.floor(Math.random() * 100000) + 1

/** La matemática de muestra de un ítem: el enunciado de un ejercicio o la regla de una lección. */
function sampleTex(item: PathItem): string {
  if (item.kind === 'family') return generate(item.id, 'T').statement
  const l = lessonById(item.id)
  return l ? (l.rules[0]?.tex ?? l.example.steps[0].tex) : ''
}

export function Home() {
  const [last] = useState(getLast)
  const [mastery] = useState(getMastery)
  const [alg] = useState(getAlg)
  const progress = useMemo(() => Object.fromEntries(MODULES.map((m) => [m, moduleProgress(m, mastery, alg)])) as Record<ModuleId, ReturnType<typeof moduleProgress>>, [mastery, alg])
  const started = !!last || MODULES.some((m) => progress[m].started)
  const home: Front = last ? moduleOfLast(last) : started ? (MODULES.find((m) => !progress[m].complete) ?? 'calculo-2') : 'start'
  const [front, setFront] = useState<Front>(home)

  const done = MODULES.reduce((n, m) => n + progress[m].done, 0)
  const total = MODULES.reduce((n, m) => n + progress[m].total, 0)
  const unitsLeft = MODULES.reduce((n, m) => n + progress[m].units - progress[m].unitsDone, 0)

  return (
    <div className="page home">
      <section className="home-hero" aria-labelledby="home-title">
        <div className="home-intro">
          <h1 id="home-title">
            {home === 'start' ? (
              <>
                Elige tu <em>primera ficha</em>
              </>
            ) : (
              <>
                Sigue la ficha de <em data-module={home}>{MODULE_LABEL[home]}</em>
              </>
            )}
          </h1>
        </div>
        <div className="home-aside">
          <p className="lead">
            {home === 'start'
              ? 'Cálculo paso a paso, aunque el álgebra se te enrede. En bloques de 15 minutos y sin cuenta.'
              : 'Cada ficha es un bloque corto. Cada ejercicio se puede regenerar con otros números para practicarlo otra vez.'}
          </p>
          {started && (
            <div className="home-goal">
              <ProgressBar done={done} total={total} label="Avance en todo el temario" />
              <p className="muted">
                {unitsLeft === 0 ? 'Terminaste todo el temario.' : `Te ${unitsLeft === 1 ? 'falta 1 unidad' : `faltan ${unitsLeft} unidades`} de Pre-cálculo a Cálculo II.`}{' '}
                <Link to="/ruta">Ver la ruta</Link>
              </p>
            </div>
          )}
        </div>
        <Deck front={front} setFront={setFront}>
          {front === 'start' ? (
            <StartCard />
          ) : front === 'consultar' ? (
            <ConsultCard />
          ) : last && moduleOfLast(last) === front ? (
            <ResumeCard last={last} />
          ) : (
            <NextCard module={front} />
          )}
        </Deck>
      </section>

      <section className="home-section" aria-labelledby="home-modules">
        <h2 id="home-modules">Tus módulos</h2>
        <div className="mod-grid">
          {MODULES.map((m) => (
            <ModuleCard key={m} data={moduleCard(m, progress[m], mastery, alg)} />
          ))}
          <ModuleCard
            data={{
              module: 'consultar',
              title: 'Fórmulas y tarjetas',
              facts: ['Todas las fórmulas por tema', 'Tarjetas para repasar', 'Guía de la calculadora'],
              action: { to: '/consultar', label: 'Abrir fórmulas' },
              more: { to: '/consultar/tarjetas', label: 'Repasar con tarjetas' },
            }}
          />
        </div>
      </section>

      <Tools />

      <p className="muted home-foot">Después de la primera visita la app funciona sin internet, menos el agente de IA y ejecutar Python.</p>
    </div>
  )
}

function moduleCard(m: ModuleId, p: ReturnType<typeof moduleProgress>, mastery: ReturnType<typeof getMastery>, alg: ReturnType<typeof getAlg>): ModuleCardData {
  const next = nextInModule(m, mastery, alg)
  const units = unitsOf(m)
  const items = units.reduce((n, u) => n + u.items.length, 0)
  const lessons = units.reduce((n, u) => n + u.items.filter((i) => i.kind === 'lesson').length, 0)
  const facts = [`${units.length} unidades`, lessons ? `${lessons} lecciones` : `${items} ejercicios resueltos`]
  if (lessons && items > lessons) facts.push(`${items - lessons} ejercicios`)
  return {
    module: m,
    title: next ? next.unit.title : `${MODULE_NAME[m]} completo`,
    facts,
    minutes: moduleMinutes(m),
    done: p.done,
    total: p.total,
    action: next ? { to: itemHref(next.item), label: p.started ? 'Continuar' : 'Empezar' } : { to: `/${m}`, label: 'Repasar' },
    more: { to: `/${m}`, label: 'Ver el temario' },
  }
}

// ---------------------------------------------------------------- el montón de fichas

function Deck({ front, setFront, children }: { front: Front; setFront: (f: Front) => void; children: ReactNode }) {
  const back = STACK.filter((m) => m !== front)
  return (
    <div className="deck" style={{ '--back': back.length } as React.CSSProperties}>
      {back.map((m, i) => (
        <div key={m} className="deck-sheet" data-module={m} style={{ '--layer': i } as React.CSSProperties}>
          <button type="button" className={`deck-tab deck-tab-${m}`} onClick={() => setFront(m)} aria-label={`Poner al frente la ficha de ${MODULE_LABEL[m]}`}>
            <Icon name={MODULE_ICON[m]} size={18} />
            <span className="deck-tab-long">{MODULE_LABEL[m]}</span>
            <span className="deck-tab-short" aria-hidden="true">{m === 'precalculo' ? 'Pre' : MODULE_LABEL[m]}</span>
          </button>
        </div>
      ))}
      <article className="deck-front" data-module={front === 'start' ? undefined : front} aria-live="polite">
        <span className={`deck-tab is-front deck-tab-${front}`}>
          <Icon name={front === 'start' ? 'play' : MODULE_ICON[front]} size={18} />
          {front === 'start' ? 'Empieza' : MODULE_LABEL[front]}
        </span>
        <span className="deck-hole" aria-hidden="true" />
        <div className="deck-body">{children}</div>
      </article>
    </div>
  )
}

/** El problema, grande y centrado: es lo que hay que resolver. */
function Problem({ tex, label }: { tex: string; label: string }) {
  return (
    <div className="deck-problem">
      <MathBlock tex={tex} statement label={label} />
    </div>
  )
}

function ResumeCard({ last }: { last: Last }) {
  const [variant, setVariant] = useState<number | null>(null)
  if (last.kind === 'algebra') {
    const l = lessonById(last.id) ?? LESSONS[0]
    const item: PathItem = { kind: 'lesson', id: l.id }
    return (
      <>
        <h2 className="deck-title">{l.title}</h2>
        <Problem tex={sampleTex(item)} label="La regla de la lección" />
        <div className="deck-meta">
          <DurationChip minutes={itemMinutes(item)} />
          <span className="tag">Lección</span>
        </div>
        <div className="deck-actions">
          <Link className="btn btn-primary btn-big btn-display" to={resumeHref(last)}>
            Continuar
          </Link>
        </div>
      </>
    )
  }
  const info = familyInfo(last.family)
  const level = last.level === 'T' ? 'G1' : last.level
  const p = generate(last.family, variant ? level : last.level, variant ?? last.seed)
  const lines = p.steps.reduce((n, s) => n + s.lines.length, 0)
  const line = last.kind === 'problem' ? Math.min(last.line, lines) : 0
  const finished = last.kind === 'problem' && line >= lines
  return (
    <>
      <h2 className="deck-title">{info.topic}</h2>
      <Problem tex={p.statement} label={variant ? 'Otra variante del ejercicio' : 'El ejercicio donde ibas'} />
      <div className="deck-meta">
        <DurationChip minutes={FAMILY_MINUTES} />
        {variant ? <span className="tag">Variante nueva</span> : last.kind === 'problem' ? <span className="tag">{finished ? 'Terminado' : `Línea ${line} de ${lines}`}</span> : <span className="tag">{exerciseCode(last.family, last.level)}</span>}
      </div>
      <div className="deck-actions">
        {variant ? (
          <Link className="btn btn-primary btn-big btn-display" to={practiceHref(last.family, level, `seed=${variant}&modo=pasos`)}>
            Resolver esta
          </Link>
        ) : (
          <Link className="btn btn-primary btn-big btn-display" to={finished ? practiceHref(last.family, level, `seed=${newSeed()}&intento=1`) : resumeHref(last.kind === 'problem' ? { ...last, line: line + 1 } : last)}>
            {finished ? 'Uno parecido, sin mirar' : 'Continuar'}
          </Link>
        )}
        <button type="button" className="btn btn-big btn-display" onClick={() => setVariant(newSeed())}>
          Otra variante
        </button>
      </div>
    </>
  )
}

function NextCard({ module }: { module: ModuleId }) {
  const [mastery] = useState(getMastery)
  const [alg] = useState(getAlg)
  const next = nextInModule(module, mastery, alg)
  if (!next) {
    return (
      <>
        <h2 className="deck-title">{MODULE_NAME[module]} completo</h2>
        <p>Todo el módulo está hecho. Un examen de práctica dice si ya sale sin mirar.</p>
        <div className="deck-actions">
          <Link className="btn btn-primary btn-big btn-display" to={module === 'precalculo' ? '/precalculo/repaso' : `/${module}/examen`}>
            {module === 'precalculo' ? 'Repaso exprés' : 'Examen de práctica'}
          </Link>
        </div>
      </>
    )
  }
  const { unit, item, index } = next
  return (
    <>
      <h2 className="deck-title">{unit.title}</h2>
      <p className="deck-sub">{itemTitle(item)}</p>
      <Problem tex={sampleTex(item)} label={item.kind === 'family' ? 'El primer ejercicio' : 'La regla de la lección'} />
      <div className="deck-meta">
        <DurationChip minutes={itemMinutes(item)} />
        <span className="tag">
          {index + 1} de {unit.items.length}
        </span>
      </div>
      <div className="deck-actions">
        <Link className="btn btn-primary btn-big btn-display" to={itemHref(item)}>
          {index === 0 ? 'Empezar' : 'Continuar'}
        </Link>
        <Link className="btn btn-big btn-display" to={`/${module}`}>
          Ver el temario
        </Link>
      </div>
    </>
  )
}

function StartCard() {
  const routes: { to: string; icon: IconName; title: string; text: string }[] = [
    { to: '/precalculo/diagnostico', icon: 'check', title: 'Hago el diagnóstico', text: 'Unas preguntas cortas dicen qué repasar antes de Cálculo.' },
    { to: '/plan', icon: 'route', title: 'Repaso para el examen', text: 'Un plan por bloques de 15 minutos con lo que más cae.' },
    { to: '/ruta', icon: 'book', title: 'Explorar libremente', text: 'Todo el temario, de Pre-cálculo a Cálculo II.' },
  ]
  return (
    <>
      <h2 className="deck-title">¿Por dónde empiezas?</h2>
      <Problem tex={generate(101, 'T').statement} label="Un ejercicio de Cálculo I, resuelto línea por línea en la app" />
      <ul className="deck-routes">
        {routes.map((r, i) => (
          <li key={r.to}>
            <Link className={`deck-route${i === 0 ? ' is-main' : ''}`} to={r.to}>
              <Icon name={r.icon} size={22} />
              <span>
                <b>{r.title}</b>
                <span>{r.text}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}

function ConsultCard() {
  return (
    <>
      <h2 className="deck-title">Fórmulas a mano</h2>
      <Problem tex={'\\int x^{n}\\,dx = \\frac{x^{n+1}}{n+1} + C'} label="Una fórmula de la hoja" />
      <div className="deck-meta">
        <span className="tag">Por tema</span>
        <span className="tag">Con buscador</span>
      </div>
      <div className="deck-actions">
        <Link className="btn btn-primary btn-big btn-display" to="/consultar">
          Abrir fórmulas
        </Link>
        <Link className="btn btn-big btn-display" to="/consultar/tarjetas">
          Tarjetas
        </Link>
      </div>
    </>
  )
}

// ---------------------------------------------------------------- herramientas

function Tools() {
  const agent = useAgent()
  const tools: { to?: string; run?: () => void; icon: IconName; title: string; text: string }[] = [
    { to: '/graficar', icon: 'cube', title: 'Graficar', text: 'Funciones, regiones y sólidos en 2D y 3D.' },
    { to: '/calculadora', icon: 'calculator', title: 'Calculadora', text: 'Integrales, derivadas y límites, paso a paso.' },
    { run: () => agent.setOpen(true), icon: 'agent', title: 'Agente', text: 'Pregunta por cualquier línea de un ejercicio.' },
    { to: '/guia', icon: 'printer', title: 'Guía para imprimir', text: 'Arma un PDF con lo que quieras repasar.' },
  ]
  return (
    <section className="home-section" aria-labelledby="home-tools">
      <h2 id="home-tools">Herramientas</h2>
      <ul className="tool-grid">
        {tools.map((t) => {
          const inner = (
            <>
              <span className="tool-icon">
                <Icon name={t.icon} size={24} />
              </span>
              <span>
                <b>{t.title}</b>
                <span className="muted">{t.text}</span>
              </span>
            </>
          )
          return (
            <li key={t.title}>
              {t.to ? (
                <Link className="tool-card" to={t.to}>
                  {inner}
                </Link>
              ) : (
                <button type="button" className="tool-card" onClick={t.run}>
                  {inner}
                </button>
              )}
            </li>
          )
        })}
      </ul>
      {FINAL_BOSS && (
        <p className="links home-boss">
          <Link to="/calculo-1/final">Proyecto final de Cálculo I</Link>
          <Link to="/calculo-2/final">Proyecto final de Cálculo II</Link>
        </p>
      )}
    </section>
  )
}
