/* Las herramientas de vista del dibujo: las vistas (cámara) van en la barra de abajo; acercar, alejar y pantalla completa, en la esquina. */
import type { RefObject } from 'react'
import { download } from '../graph/stage'
import { VIEWS, fileName } from '../graph/views'
import type { ViewId } from '../graph/views'
import type { GraphHandle } from './Graph'
import { Icon } from './Icon'
import type { Stage3DHandle } from './Stage3D'
import { ViewGlyph } from './ViewGlyph'
import { FullscreenTool, Tool, ToolMenu } from './Workspace'

/** Nombre corto de cada vista para el globo; el completo es el que se oye. El dibujo ya dice cuál es. */
const SHORT: Record<ViewId, string> = { 'iso-ne': 'Noreste', 'iso-no': 'Noroeste', 'iso-se': 'Sureste', 'iso-so': 'Suroeste', frente: 'Frente', planta: 'Arriba', lateral: 'Lado' }

/** Las siete vistas (cuatro isométricas) y la imagen actual. */
export function ViewTools3D({ stage, name, size, onImages, imagesBusy }: { stage: RefObject<Stage3DHandle | null>; name: string; size?: 'sm'; onImages?: () => void; imagesBusy?: boolean }) {
  const save = () => {
    const png = stage.current?.png()
    if (png) download(png, fileName(name, 'iso-se'))
  }
  return (
    <ToolMenu
      icon="camera"
      size={size}
      label="Vistas del dibujo"
     
      title="Vistas del dibujo"
      actions={
        onImages && (
          <button type="button" className="pop-icon view-images" aria-label="Generar las imágenes del sólido (vistas y figuras)" data-tip="Generar las imágenes" disabled={imagesBusy} onClick={onImages}>
            <Icon name="image" size={22} />
          </button>
        )
      }
    >
      <div className="view-grid" role="group" aria-label="Elige una vista">
        {VIEWS.map((v) => (
          <button key={v.id} type="button" className="view-pick" aria-label={v.name} data-tip={SHORT[v.id]} onClick={() => stage.current?.setView(v.id)}>
            <ViewGlyph view={v.id} />
          </button>
        ))}
        {/* La descarga va con las vistas, a la derecha de la última, a su mismo tamaño: descarga la vista que se está viendo. */}
        <button type="button" className="pop-icon" aria-label="Descargar esta vista (PNG)" data-tip="Descargar esta vista (PNG)" onClick={save}>
          <Icon name="download" size={22} />
        </button>
      </div>
      {/* Solo en celular: la × va al lado de la cuadrícula (no dentro de ella) y mide lo mismo que cada vista. */}
      <button type="button" className="pop-icon tool-pop-close view-close" aria-label="Cerrar" data-tip="Cerrar (Esc)" onClick={() => window.dispatchEvent(new CustomEvent('ci-tool-open', { detail: 'none' }))}>
          <Icon name="close" size={22} />
      </button>
    </ToolMenu>
  )
}

/** Restablecer, acercar, alejar y pantalla completa del escenario 3D, para la esquina inferior derecha. */
export function ZoomCorner3D({ stage }: { stage: RefObject<Stage3DHandle | null> }) {
  return (
    <>
      <Tool size="sm" icon="again" label="Restablecer la vista" onClick={() => stage.current?.setView('iso-se')} />
      <Tool size="sm" icon="plus" label="Acercar" onClick={() => stage.current?.zoom(1 / 1.25)} />
      <Tool size="sm" icon="minus" label="Alejar" onClick={() => stage.current?.zoom(1.25)} />
      <FullscreenTool size="sm" />
    </>
  )
}

/** Lo mismo para la gráfica plana, con ajustar a las funciones y restablecer. */
export function ZoomCorner2D({ graph, onFit }: { graph: RefObject<GraphHandle | null>; onFit?: () => void }) {
  return (
    <>
      {onFit && <Tool size="sm" icon="fit" label="Ajustar la vista a las funciones" onClick={onFit} />}
      <Tool size="sm" icon="again" label="Restablecer la vista" onClick={() => graph.current?.reset()} />
      <Tool size="sm" icon="plus" label="Acercar" onClick={() => graph.current?.zoom(1 / 1.4)} />
      <Tool size="sm" icon="minus" label="Alejar" onClick={() => graph.current?.zoom(1.4)} />
      <FullscreenTool size="sm" />
    </>
  )
}
