import { Link } from 'react-router-dom'
import type { AlgScore } from '../app-storage'
import { familyInfo } from '../courses'
import { formatMinutes, itemMinutes, unitMinutes } from '../duration'
import { MASTERY_LABEL } from '../progress'
import type { MasteryMap } from '../progress'
import { LESSON_PASS, itemHref, itemState, itemTitle, sameItem, unitProgress } from '../path'
import type { PathItem, PathUnit } from '../path'
import { Icon } from './Icon'
import { MasteryMark } from './MasteryMark'
import { Inline } from './Tex'
import { ProgressBar } from './ui'

/** Lo que se dice de un ítem: siempre con palabras, además de la forma del marcador. */
function status(item: PathItem, mastery: MasteryMap, alg: Record<string, AlgScore>): string {
  const state = itemState(item, mastery, alg)
  if (item.kind === 'lesson') {
    const s = alg[item.id]
    if (!s) return 'Sin practicar'
    return `${s.ok / s.total >= LESSON_PASS ? 'Aprendida' : 'Conviene repasarla'} · ${s.ok} de ${s.total} aciertos`
  }
  return state ? MASTERY_LABEL[state] : 'Sin empezar'
}

/** Los cuatro tipos de contenido, siempre con el mismo icono y el mismo nombre. */
const KIND = { lesson: { icon: 'book', label: 'Lección' }, family: { icon: 'steps', label: 'Ejercicio resuelto' } } as const

export function UnitItem({ item, mastery, alg, next }: { item: PathItem; mastery: MasteryMap; alg: Record<string, AlgScore>; next?: boolean }) {
  const kind = KIND[item.kind]
  return (
    <li>
      <Link className={`unit-item${next ? ' is-next' : ''}`} to={itemHref(item)} aria-current={next ? 'step' : undefined}>
        <MasteryMark state={itemState(item, mastery, alg) ?? 'nada'} />
        <span className="unit-item-text">
          <span className="unit-item-title">{itemTitle(item)}</span>
          <span className="unit-item-meta">
            <Icon name={kind.icon} size={16} />
            <span>{item.kind === 'family' ? familyInfo(item.id).name : kind.label} · {status(item, mastery, alg)} · {formatMinutes(itemMinutes(item))}</span>
          </span>
        </span>
        {next && <span className="unit-item-next">Sigue</span>}
      </Link>
    </li>
  )
}

/** Una unidad del temario: plegable, con lo que se aprende, cuánto lleva hecho y sus lecciones y ejercicios en orden. */
export function UnitRow({ unit, mastery, alg, next, open }: { unit: PathUnit; mastery: MasteryMap; alg: Record<string, AlgScore>; next?: PathItem; open?: boolean }) {
  const { done, total, complete } = unitProgress(unit, mastery, alg)
  return (
    <details className={`unit-card${complete ? ' is-complete' : ''}`} open={open}>
      <summary>
        <span className="unit-card-head">
          <span className="unit-card-title">{unit.title}</span>
          <span className="unit-card-count" aria-label={complete ? 'Unidad completa' : `${done} de ${total} hechos`}>
            {done}/{total}
          </span>
        </span>
        <span className="unit-card-why">
          <Inline>{unit.why}</Inline>
        </span>
        <span className="unit-card-bar">
          <ProgressBar done={done} total={total} label={`${unit.title}: ${done} de ${total}`} />
          <span className="muted">{formatMinutes(unitMinutes(unit))}</span>
        </span>
        <Icon name="chevron" size={22} />
      </summary>
      <ul className="unit-list">
        {unit.items.map((item) => (
          <UnitItem key={`${item.kind}-${item.id}`} item={item} mastery={mastery} alg={alg} next={!!next && sameItem(item, next)} />
        ))}
      </ul>
    </details>
  )
}
