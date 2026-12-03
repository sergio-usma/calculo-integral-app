/* Piezas comunes del mundo «Fichas plastificadas». */
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { ColorModule } from '../../courses'
import { formatMinutes } from '../../duration'
import { Icon } from '../Icon'
import type { IconName } from '../Icon'

export const MODULE_ICON: Record<ColorModule, IconName> = { precalculo: 'book', 'calculo-1': 'graph', 'calculo-2': 'integral', consultar: 'search' }
export const MODULE_LABEL: Record<ColorModule, string> = { precalculo: 'Pre-cálculo', 'calculo-1': 'Cálculo I', 'calculo-2': 'Cálculo II', consultar: 'Consultar' }

/** Número de línea de una operación: solo la cifra, en un círculo. Lleno si es la línea actual. */
export function LineNo({ n, state = 'normal', className = '', decorative = false }: { n: number; state?: 'normal' | 'current' | 'selected' | 'hidden'; className?: string; /** Dentro de un control que ya dice «Línea N». */ decorative?: boolean }) {
  return (
    <span className={`line-no${state === 'normal' ? '' : ` is-${state}`} ${className}`.trim()} {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': `Línea ${n}` })}>
      {n}
    </span>
  )
}

/** Duración estimada, siempre con «≈». */
export function DurationChip({ minutes }: { minutes: number }) {
  return (
    <span className="tag" title="Tiempo estimado">
      <Icon name="clock" size={16} />
      {formatMinutes(minutes)}
    </span>
  )
}

/** Barra de avance plana en el color del módulo. */
export function ProgressBar({ done, total, label }: { done: number; total: number; label: string }) {
  const pct = total ? Math.round((done / total) * 100) : 0
  return (
    <div className="bar-fill" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={total} aria-valuenow={done} aria-valuetext={`${done} de ${total}`}>
      <i style={{ width: `${pct}%` }} />
    </div>
  )
}

export function PageHeader({ title, lead, children }: { title: ReactNode; lead?: ReactNode; children?: ReactNode }) {
  return (
    <header className="page-head">
      <h1>{title}</h1>
      {lead && <p className="lead">{lead}</p>}
      {children}
    </header>
  )
}

export interface ModuleCardData {
  module: ColorModule
  title: string
  facts: string[]
  minutes?: number
  done?: number
  total?: number
  action: { to: string; label: string }
  more?: { to: string; label: string }
}

/** Un módulo como ficha con pestaña: qué tiene, cuánto toma, cuánto va y por dónde seguir. */
export function ModuleCard({ data, headingLevel = 3 }: { data: ModuleCardData; headingLevel?: 2 | 3 }) {
  const H = `h${headingLevel}` as 'h2' | 'h3'
  const { module, title, facts, minutes, done, total, action, more } = data
  return (
    <article className="mod-card" data-module={module}>
      <span className="mod-card-tab">
        <Icon name={MODULE_ICON[module]} size={18} />
        {MODULE_LABEL[module]}
      </span>
      <div className="mod-card-body">
        <H className="mod-card-title">{title}</H>
        <p className="mod-card-facts">{[...facts, ...(minutes !== undefined ? [formatMinutes(minutes)] : [])].join(' · ')}</p>
        {total !== undefined && done !== undefined && (
          <div className="mod-card-progress">
            <ProgressBar done={done} total={total} label={`Avance en ${MODULE_LABEL[module]}`} />
            <span className="muted">
              {done} de {total}
            </span>
          </div>
        )}
        <div className="mod-card-actions">
          <Link className="btn btn-primary" to={action.to}>
            {action.label}
          </Link>
          {more && (
            <Link className="mod-card-more" to={more.to}>
              {more.label}
            </Link>
          )}
        </div>
      </div>
    </article>
  )
}
