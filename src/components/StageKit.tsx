/* Las herramientas de vista que van dentro del dibujo: acercar, alejar, cambiar de vista, descargar y pantalla completa. */
import type { RefObject } from 'react'
import { download } from '../graph/stage'
import { VIEWS, fileName } from '../graph/views'
import type { GraphHandle } from './Graph'
import { Icon } from './Icon'
import type { Stage3DHandle } from './Stage3D'
import { FullscreenTool, Tool, ToolMenu } from './Workspace'

/** Zoom, vistas (siete, cuatro isométricas), imagen actual y pantalla completa para el escenario 3D. */
export function ViewTools3D({ stage, name }: { stage: RefObject<Stage3DHandle | null>; name: string }) {
  const save = () => {
    const png = stage.current?.png()
    if (png) download(png, fileName(name, 'iso-se'))
  }
  return (
    <>
      <Tool icon="plus" label="Acercar" onClick={() => stage.current?.zoom(1 / 1.25)} />
      <Tool icon="minus" label="Alejar" onClick={() => stage.current?.zoom(1.25)} />
      <ToolMenu icon="camera" label="Vistas" title="Vistas del dibujo" from="top">
        <div className="view-grid">
          {VIEWS.map((v) => (
            <button key={v.id} type="button" className="btn view-pick" onClick={() => stage.current?.setView(v.id)}>
              {v.name}
            </button>
          ))}
        </div>
        <button type="button" className="btn btn-with-icon" onClick={save}>
          <Icon name="download" />
          <span>Descargar esta vista</span>
        </button>
      </ToolMenu>
      <FullscreenTool />
    </>
  )
}

/** Zoom, ajustar a las funciones, restablecer y pantalla completa para la gráfica plana. */
export function ViewTools2D({ graph, onFit }: { graph: RefObject<GraphHandle | null>; onFit?: () => void }) {
  return (
    <>
      <Tool icon="plus" label="Acercar" onClick={() => graph.current?.zoom(1 / 1.4)} />
      <Tool icon="minus" label="Alejar" onClick={() => graph.current?.zoom(1.4)} />
      {onFit && <Tool icon="fit" label="Ajustar la vista a las funciones" onClick={onFit} />}
      <Tool icon="again" label="Restablecer la vista" onClick={() => graph.current?.reset()} />
      <FullscreenTool />
    </>
  )
}
