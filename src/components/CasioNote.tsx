import { useCompanion } from '../companion'
import type { CasioKeys } from '../engine/types'
import { Icon } from './Icon'
import { KeyChips } from './KeyChips'
import { Inline } from './Tex'

/** Una idea para comprobar con la calculadora, plegada: solo se abre si se quiere. */
export function CasioNote({ c, showValues = true }: { c: CasioKeys; showValues?: boolean }) {
  return (
    <details className="casio-note">
      <summary>
        <Icon name="calculator" size={18} />
        <span>
          <Inline>{c.title}</Inline>
        </span>
      </summary>
      <KeyChips keys={c.keys} />
      {showValues && c.expect && (
        <p className="calc">
          Debe mostrar: <b><Inline>{c.expect}</Inline></b>
        </p>
      )}
      {showValues && c.note && <p><Inline>{c.note}</Inline></p>}
    </details>
  )
}

/** Las ideas de un paso, si el modo acompañante está activo. */
export function CasioNotes({ items, showValues }: { items?: CasioKeys[]; showValues?: boolean }) {
  const [on] = useCompanion()
  if (!on || !items?.length) return null
  return (
    <div className="casio-notes" aria-label="Comprobar con la calculadora">
      {items.map((c) => (
        <CasioNote key={c.title} c={c} showValues={showValues} />
      ))}
    </div>
  )
}

/** Interruptor del modo acompañante: apagado por defecto. */
export function CompanionToggle() {
  const [on, set] = useCompanion()
  return (
    <button type="button" className="btn btn-icon btn-companion" aria-pressed={on} onClick={() => set(!on)} title={on ? 'Dejar de mostrar las ideas para la calculadora' : 'Mostrar ideas para comprobar con tu Casio'}>
      <Icon name="calculator" />
      <span className="btn-icon-label">Casio</span>
    </button>
  )
}
