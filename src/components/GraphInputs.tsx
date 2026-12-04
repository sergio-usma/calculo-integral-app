/* Una fila de entrada por función o parámetro. El teclado es el único de la app: aparece bajo la fila donde está el cursor. */
import type { ReactNode } from 'react'
import { Icon, IconButton } from './Icon'
import { MathField } from './MathField'

export interface InputRow {
  id: number
  latex: string
  /** Color de la curva (se ve en la pastilla). */
  color: string
  visible: boolean
  /** Qué problema tiene lo escrito, si alguno. */
  error?: string
  /** Nombre de la fila para lectores de pantalla («Función 1»). */
  label: string
  /** Texto breve a la derecha del campo (por ejemplo «x en función de y»). */
  hint?: ReactNode
  /** Lados izquierdos que ofrece la tecla de nombre («f(x)=», «f(y)=»). El primero es con el que nace la fila vacía. */
  leads?: string[]
}

interface Props {
  rows: InputRow[]
  /** Letras del teclado. */
  vars: string[]
  onLatex: (id: number, latex: string) => void
  onToggle?: (id: number) => void
  onRemove?: (id: number) => void
  onAdd?: () => void
  addLabel?: string
  /** Mínimo de filas que no se pueden quitar. */
  keep?: number
}

export function GraphInputs({ rows, vars, onLatex, onToggle, onRemove, onAdd, addLabel = 'Añadir otra', keep = 0 }: Props) {
  return (
    <div className="gi">
      <ul className="gi-rows">
        {rows.map((row, i) => (
          <li key={row.id} className="gi-row">
            <div className="gi-line">
              {/* El ojo y la papelera flotan dentro del campo: la pantalla mide lo mismo que el teclado. */}
              <div className={onRemove && rows.length > keep ? 'gi-field can-remove' : 'gi-field'}>
                {onToggle ? (
                  <button
                    type="button"
                    className="gi-swatch"
                    style={{ ['--swatch' as string]: row.color }}
                    aria-pressed={row.visible}
                    aria-label={`${row.visible ? 'Ocultar' : 'Mostrar'}: ${row.label}`}
                    title={row.visible ? 'Ocultar' : 'Mostrar'}
                    onClick={() => onToggle(row.id)}
                  >
                    <Icon name={row.visible ? 'solution' : 'eyeOff'} size={18} />
                  </button>
                ) : (
                  <span className="gi-swatch gi-static" style={{ ['--swatch' as string]: row.color }} aria-hidden="true" />
                )}
                <MathField
                  label={row.label}
                  value={row.latex}
                  onChange={(latex) => onLatex(row.id, latex)}
                  invalid={!!row.error}
                  vars={vars}
                  lead={row.leads?.[0]}
                  leads={row.leads ?? []}
                  fit
                  standby={i === 0}
                />
                {onRemove && rows.length > keep && (
                  <IconButton icon="trash" className="gi-remove" label={`Quitar: ${row.label}`} onClick={() => onRemove(row.id)} />
                )}
              </div>
            </div>
            {row.hint && <p className="gi-hint muted">{row.hint}</p>}
            {row.error && (
              <p className="gi-error" role="status">
                {row.error}
              </p>
            )}
          </li>
        ))}
      </ul>
      {onAdd && (
        <button type="button" className="btn btn-with-icon" onClick={onAdd}>
          <Icon name="plus" />
          <span>{addLabel}</span>
        </button>
      )}
    </div>
  )
}
