/* La mesa de trabajo de «Graficar»: el dibujo grande y fijo a un lado y los controles al otro. En pantalla angosta es una sola columna
   con el dibujo primero y a la vista. El cambio de una a dos columnas depende del ancho de la página (no de la ventana):
   con el panel del agente abierto pasa a una columna a tiempo. */
import type { ReactNode } from 'react'

interface WorkspaceProps {
  /** El dibujo (gráfica plana o escenario 3D). Llena el espacio fijo. */
  stage: ReactNode
  /** Una franja sobre el dibujo: conmutadores como «3D · Región plana». */
  bar?: ReactNode
  /** Los controles, en bloques (`WsSection`). */
  children: ReactNode
  /** Lo secundario, a todo el ancho debajo de la mesa (imágenes, GeoGebra). */
  below?: ReactNode
}

export function Workspace({ stage, bar, children, below }: WorkspaceProps) {
  return (
    <>
      <div className="ws">
        <div className="ws-stage">
          {bar && <div className="ws-bar">{bar}</div>}
          <div className="ws-view">{stage}</div>
        </div>
        <div className="ws-panel">{children}</div>
      </div>
      {below && <div className="ws-below">{below}</div>}
    </>
  )
}

/** Un bloque del panel: título en tinta azul con un filete encima, sin caja. */
export function WsSection({ title, hint, children }: { title: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <section className="ws-section">
      <h2>{title}</h2>
      {hint && <p className="ws-hint">{hint}</p>}
      {children}
    </section>
  )
}

/** Una fila de control: etiqueta a la izquierda, valor a la derecha y el deslizador debajo. */
export function Control({ label, value, children }: { label: string; value?: ReactNode; children: ReactNode }) {
  return (
    <label className="ws-control">
      <span className="ws-control-head">
        <span>{label}</span>
        {value !== undefined && <b className="ws-control-value">{value}</b>}
      </span>
      {children}
    </label>
  )
}

/** Un mensaje centrado dentro del dibujo (por ejemplo, qué falta para poder dibujar). */
export function StageMessage({ children, tone = 'plain' }: { children: ReactNode; tone?: 'plain' | 'problem' }) {
  return (
    <div className={`ws-message${tone === 'problem' ? ' is-problem' : ''}`} role="status">
      <p>{children}</p>
    </div>
  )
}
