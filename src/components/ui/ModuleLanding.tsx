/* La portada de un módulo, igual para los tres: una ficha grande con su color, qué tiene y cuánto toma;
   lo siguiente por hacer; las acciones del módulo; y el temario plegable con lo hecho en cada unidad. */
import { useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { getAlg } from '../../app-storage'
import type { ModuleId } from '../../courses'
import { formatMinutes, itemMinutes, moduleMinutes } from '../../duration'
import { itemHref, itemTitle, moduleProgress, nextInModule, unitsOf } from '../../path'
import { getMastery } from '../../progress'
import { Icon } from '../Icon'
import type { IconName } from '../Icon'
import { UnitRow } from '../UnitRow'
import { DurationChip, MODULE_ICON, MODULE_LABEL, ProgressBar } from '.'

export interface LandingAction {
  to: string
  label: string
  icon: IconName
}

export function ModuleLanding({ module, title, lead, actions, children, numbered = false }: { module: ModuleId; title: string; lead: ReactNode; actions: LandingAction[]; /** Avisos propios (repasos pendientes…), bajo la cabecera. */ children?: ReactNode; numbered?: boolean }) {
  const [mastery] = useState(getMastery)
  const [alg] = useState(getAlg)
  const units = unitsOf(module)
  const p = moduleProgress(module, mastery, alg)
  const next = nextInModule(module, mastery, alg)
  const lessons = units.reduce((n, u) => n + u.items.filter((i) => i.kind === 'lesson').length, 0)
  const exercises = p.total - lessons
  const facts = [`${units.length} unidades`, ...(lessons ? [`${lessons} lecciones`] : []), ...(exercises ? [`${exercises} ejercicios resueltos`] : []), formatMinutes(moduleMinutes(module))]

  return (
    <div className="page landing" data-module={module}>
      <header className="landing-head">
        <span className="landing-tab">
          <Icon name={MODULE_ICON[module]} size={20} />
          {MODULE_LABEL[module]}
        </span>
        <div className="landing-card">
          <div className="landing-intro">
            <h1>{title}</h1>
            <p className="lead">{lead}</p>
            <p className="landing-facts">{facts.join(' · ')}</p>
            <div className="landing-progress">
              <ProgressBar done={p.done} total={p.total} label={`Avance en ${MODULE_LABEL[module]}`} />
              <span>
                {p.done} de {p.total} hechos · {p.unitsDone} de {p.units} unidades
              </span>
            </div>
          </div>
          {next ? (
            <div className="landing-next">
              <h2 className="landing-next-title">{p.started ? 'Sigue con' : 'Empieza con'}</h2>
              <p className="landing-next-unit">{next.unit.title}</p>
              <p className="landing-next-item">{itemTitle(next.item)}</p>
              <div className="landing-next-meta">
                <DurationChip minutes={itemMinutes(next.item)} />
                <span className="tag">
                  {next.index + 1} de {next.unit.items.length}
                </span>
              </div>
              <Link className="btn btn-primary btn-big btn-display" to={itemHref(next.item)}>
                {p.started ? 'Continuar' : 'Empezar'}
              </Link>
            </div>
          ) : (
            <div className="landing-next">
              <h2 className="landing-next-title">Módulo completo</h2>
              <p>Todo hecho. Un repaso o un examen de práctica dicen si ya sale sin mirar.</p>
            </div>
          )}
        </div>
      </header>

      <nav className="landing-actions" aria-label={`Más en ${MODULE_LABEL[module]}`}>
        {actions.map((a) => (
          <Link key={a.to} className="landing-action" to={a.to}>
            <Icon name={a.icon} size={22} />
            <span>{a.label}</span>
          </Link>
        ))}
      </nav>

      {children}

      <section className="syllabus" aria-labelledby={`${module}-syllabus`}>
        <h2 id={`${module}-syllabus`}>Temario</h2>
        {units.map((u, i) => (
          <UnitRow key={u.id} unit={numbered ? { ...u, title: `${i + 1}. ${u.title}` } : u} mastery={mastery} alg={alg} next={next?.unit.id === u.id ? next.item : undefined} open={next ? next.unit.id === u.id : i === 0} />
        ))}
      </section>
    </div>
  )
}
