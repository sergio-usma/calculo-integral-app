/* GeoGebra, opcional: las órdenes equivalentes al dibujo, para copiarlas y pegarlas en geogebra.org/3d.
   GeoGebra necesita internet y es gratis para uso no comercial (geogebra.org/license): por eso no se carga solo. */
import { useState } from 'react'
import { Icon } from './Icon'

export function GeoGebraBox({ commands }: { commands: string[] }) {
  const [copied, setCopied] = useState<'no' | 'yes' | 'failed'>('no')
  const text = commands.join('\n')
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied('yes')
    } catch {
      setCopied('failed')
    }
  }
  return (
    <details className="nb-details ggb-box">
      <summary>Abrir el mismo dibujo en GeoGebra (opcional)</summary>
      <p>
        GeoGebra es otro programa, necesita internet y se abre en otra pestaña. Copia estas órdenes y pégalas, una por una, en su barra de entrada.
      </p>
      <pre className="ggb-commands" tabIndex={0} aria-label="Órdenes de GeoGebra">
        {text}
      </pre>
      <div className="vp-actions">
        <button type="button" className="btn btn-with-icon" onClick={() => void copy()}>
          <Icon name="copy" />
          <span>{copied === 'yes' ? 'Copiadas' : 'Copiar las órdenes'}</span>
        </button>
        <a className="btn btn-with-icon" href="https://www.geogebra.org/3d" target="_blank" rel="noopener noreferrer">
          <Icon name="cube" />
          <span>Abrir GeoGebra 3D</span>
        </a>
      </div>
      {copied === 'failed' && (
        <p className="note warn" role="status">
          El navegador no dejó copiar: selecciona el texto de arriba y cópialo a mano.
        </p>
      )}
      <p className="muted">Made with GeoGebra®, www.geogebra.org</p>
    </details>
  )
}
