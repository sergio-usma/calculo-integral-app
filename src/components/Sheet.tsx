import type { ReactNode } from 'react'

/** Fila de la hoja: en el margen el porqué o la etiqueta, a la derecha el trabajo. */
export function Row({ margin, children, rule }: { margin?: ReactNode; children?: ReactNode; rule?: boolean }) {
  return (
    <div className={rule ? 'nb-row nb-rule' : 'nb-row'}>
      <div className="nb-margin">{margin}</div>
      <div className="nb-body">{children}</div>
    </div>
  )
}
