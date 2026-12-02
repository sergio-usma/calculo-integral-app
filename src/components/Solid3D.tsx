import { useEffect, useRef, useState } from 'react'
import { createStage } from '../solid/scene'
import type { Palette, SolidConfig, Stage3D, ViewName } from '../solid/scene'
import { FullscreenTool, Tool } from './Workspace'

/** Los colores del 3D salen de las variables CSS, para que de noche cambie con el resto. */
function readPalette(): Palette {
  const css = getComputedStyle(document.documentElement)
  const v = (name: string) => css.getPropertyValue(name).trim()
  return {
    bg: v('--panel'), ink: v('--ink'), axis: v('--red'), curva: v('--fb-curva'), arriba: v('--fb-arriba'), lado: v('--fb-lado'),
    cara: v('--fb-cara'), uno: v('--fb-uno'), element: v('--fb-element'), radius: v('--fb-radius'),
  }
}

function useDarkMode() {
  const [dark, setDark] = useState(() => matchMedia('(prefers-color-scheme: dark)').matches)
  useEffect(() => {
    const query = matchMedia('(prefers-color-scheme: dark)')
    const change = () => setDark(query.matches)
    query.addEventListener('change', change)
    return () => query.removeEventListener('change', change)
  }, [])
  return dark
}

const VIEWS: [ViewName, string][] = [
  ['iso', 'En perspectiva'],
  ['frente', 'De frente'],
  ['eje', 'Desde el eje'],
]

interface Props {
  config: SolidConfig
  /** Nombre del archivo al descargar la imagen. */
  name: string
  description: string
  tools?: boolean
  /** Giro continuo, solo mientras el lienzo está a la vista. */
  spin?: boolean
}

export function Solid3D({ config, name, description, tools = true, spin = false }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const stage = useRef<Stage3D | null>(null)
  const [failed, setFailed] = useState(false)
  const [views, setViews] = useState(false)
  const [visible, setVisible] = useState(true)
  const dark = useDarkMode()

  useEffect(() => {
    const el = canvas.current!
    const made = createStage(el)
    if (!made) {
      setFailed(true)
      return
    }
    stage.current = made
    const parent = box.current!
    const watch = new ResizeObserver(() => made.resize(parent.clientWidth, parent.clientHeight))
    watch.observe(parent)
    made.resize(parent.clientWidth, parent.clientHeight)
    const seen = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting))
    seen.observe(parent)
    // La rueda sola sigue desplazando la página; con Ctrl acerca el sólido.
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey) e.stopPropagation()
    }
    parent.addEventListener('wheel', wheel, { capture: true })
    return () => {
      watch.disconnect()
      seen.disconnect()
      parent.removeEventListener('wheel', wheel, { capture: true })
      made.dispose()
      stage.current = null
    }
  }, [])

  useEffect(() => {
    stage.current?.update(config, readPalette())
  }, [config, dark])

  useEffect(() => {
    stage.current?.spin(spin && visible)
  }, [spin, visible])

  const download = () => {
    const png = stage.current?.toPNG()
    if (!png) return
    const a = document.createElement('a')
    a.href = png
    a.download = `${name}.png`
    a.click()
  }

  if (failed) return <p className="note" role="status">Este navegador no pudo abrir el dibujo en 3D. El dibujo plano y el procedimiento funcionan igual.</p>
  return (
    <div className="fb-canvas" ref={box} onKeyDown={(e) => e.key === 'Escape' && setViews(false)}>
      <canvas ref={canvas} role="img" aria-label={description} />
      {tools && (
        // La esquina de iconos de «Graficar»: vistas, alejar, acercar, imagen y pantalla completa.
        <div className="ws-corner plot-corner" role="toolbar" aria-label="Vistas, acercar, alejar, imagen y pantalla completa">
          <span className="plot-menu">
            <Tool size="sm" icon="camera" label="Vistas del sólido" pressed={views} onClick={() => setViews((v) => !v)} />
            {views && (
              <span className="plot-pop" role="group" aria-label="Vistas del sólido">
                {VIEWS.map(([view, text]) => (
                  <button key={view} type="button" className="btn view-pick" onClick={() => { stage.current?.setView(config.axis, view); setViews(false) }}>
                    {text}
                  </button>
                ))}
              </span>
            )}
          </span>
          <Tool size="sm" icon="minus" label="Alejar" onClick={() => stage.current?.zoom(1.25)} />
          <Tool size="sm" icon="plus" label="Acercar" onClick={() => stage.current?.zoom(1 / 1.25)} />
          <Tool size="sm" icon="download" label="Descargar la imagen" onClick={download} />
          <FullscreenTool size="sm" />
        </div>
      )}
    </div>
  )
}
