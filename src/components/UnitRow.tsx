import { Link } from 'react-router-dom'
import type { AlgScore } from '../app-storage'
import { familyInfo } from '../courses'
import { MASTERY_LABEL } from '../progress'
import type { MasteryMap } from '../progress'
import { LESSON_PASS, itemHref, itemState, itemTitle, sameItem, unitProgress } from '../path'
import type { PathItem, PathUnit } from '../path'
import { MasteryMark } from './MasteryMark'
import { Row } from './Sheet'
import { Inline } from './Tex'

/** Lo que se dice de un ítem: siempre con palabras, además de la forma del marcador. */
function status(item: PathItem, mastery: MasteryMap, alg: Record<string, AlgScore>): string {
  const state = itemState(item, mastery, alg)
  if (item.kind === 'lesson') {
    const s = alg[item.id]
    if (!s) return 'Lección sin practicar'
    return `${s.ok / s.total >= LESSON_PASS ? 'Aprendida' : 'Conviene repasarla'} · ${s.ok} de ${s.total} aciertos`
  }
  return state ? MASTERY_LABEL[state] : 'Sin empezar'
}

export function UnitItem({ item, mastery, alg, next }: { item: PathItem; mastery: MasteryMap; alg: Record<string, AlgScore>; next?: boolean }) {
  return (
    <li>
      <Link className={`nb-item path-item${next ? ' is-next' : ''}`} to={itemHref(item)} aria-current={next ? 'step' : undefined}>
        <MasteryMark state={itemState(item, mastery, alg) ?? 'nada'} />
        <span className="path-text">
          <span className="nb-title">{itemTitle(item)}</span>
          <span className="muted">
            {item.kind === 'family' ? `${familyInfo(item.id).name} · ` : ''}
            {status(item, mastery, alg)}
          </span>
        </span>
        {next && <span className="path-next">Sigue</span>}
      </Link>
    </li>
  )
}

/** Una unidad del temario: lo que se aprende en el margen y, a la derecha, sus lecciones y ejercicios en orden. */
export function UnitRow({ unit, mastery, alg, next, open }: { unit: PathUnit; mastery: MasteryMap; alg: Record<string, AlgScore>; next?: PathItem; open?: boolean }) {
  const { done, total, complete } = unitProgress(unit, mastery, alg)
  return (
    <Row
      rule
      margin={
        <>
          <h2>{unit.title}</h2>
          <p>
            <Inline>{unit.why}</Inline>
          </p>
        </>
      }
    >
      <details className="path-unit" open={open}>
        <summary>
          <span className="path-count">
            {complete ? 'Unidad completa' : `${done} de ${total} hechos`}
          </span>
          <progress className="path-bar" max={total} value={done} aria-label={`${unit.title}: ${done} de ${total}`} />
        </summary>
        <ul className="nb-list">
          {unit.items.map((item) => (
            <UnitItem key={`${item.kind}-${item.id}`} item={item} mastery={mastery} alg={alg} next={!!next && sameItem(item, next)} />
          ))}
        </ul>
      </details>
    </Row>
  )
}
