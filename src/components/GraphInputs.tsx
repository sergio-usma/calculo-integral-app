/* Una fila de entrada por función o parámetro, con un solo teclado matemático compartido: escribe en la fila donde está el cursor. */
import { useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Icon, IconButton } from './Icon'
import { Keypad, graphKeys } from './Keypad'
import { leadOf } from '../engine/latex'
import { useLeadPref } from '../prefs'
import { MathField } from './MathField'
import type { MathFieldHandle } from './MathField'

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

/**
 * En una columna el dibujo va fijo arriba: si tapa la fila que se acaba de tocar, la página baja lo justo
 * para que la fila (y el teclado de debajo) queden a la vista, bajo el dibujo.
 */
function clearOfStage(row: HTMLElement | null | undefined) {
  const stage = row?.closest('.ws')?.querySelector('.ws-stage')
  if (!row || !stage) return
  const r = row.getBoundingClientRect()
  const s = stage.getBoundingClientRect()
  const covers = s.left < r.right && s.right > r.left && s.bottom > r.top - 8
  if (!covers) return
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  window.scrollBy({ top: r.top - s.bottom - 8, behavior: calm ? 'auto' : 'smooth' })
}

export function GraphInputs({ rows, vars, onLatex, onToggle, onRemove, onAdd, addLabel = 'Añadir otra', keep = 0 }: Props) {
  const handles = useRef(new Map<number, MathFieldHandle>())
  const items = useRef(new Map<number, HTMLLIElement>())
  const [active, setActive] = useState<number | null>(null)
  const target = () => handles.current.get(active !== null && handles.current.has(active) ? active : rows[0]?.id)
  // La tecla de nombre muestra el de la fila donde está el cursor.
  const current = rows.find((r) => r.id === active) ?? rows[0]
  const leadPref = useLeadPref()
  const due = leadPref && !!current?.leads?.length && !!current.latex.trim() && !leadOf(current.latex)
  return (
    <div className="gi">
      <ul className="gi-rows">
        {rows.map((row) => (
          <li
            key={row.id}
            className="gi-row"
            ref={(el) => {
              if (el) items.current.set(row.id, el)
              else items.current.delete(row.id)
            }}
          >
            <div className="gi-line">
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
              <div className="gi-field">
                <MathField
                  label={row.label}
                  value={row.latex}
                  onChange={(latex) => onLatex(row.id, latex)}
                  keypad={false}
                  invalid={!!row.error}
                  lead={row.leads?.[0]}
                  onFocus={() => {
                    setActive(row.id)
                    requestAnimationFrame(() => clearOfStage(items.current.get(row.id)))
                  }}
                  fieldRef={(h) => {
                    if (h) handles.current.set(row.id, h)
                    else handles.current.delete(row.id)
                  }}
                />
              </div>
              {onRemove && rows.length > keep && <IconButton icon="trash" label={`Quitar: ${row.label}`} onClick={() => onRemove(row.id)} />}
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
      <Keypad graph nudge={due} keys={graphKeys(vars, current?.leads ?? [])} onPress={(k) => target()?.press(k)} label="Teclado para escribir las fórmulas: muévete con las flechas" />
    </div>
  )
}
