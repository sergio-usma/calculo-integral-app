/* El escenario 3D de «Graficar» en pantalla: gira con el dedo, cambia de vista con botones y descarga la imagen. */
import { useEffect, useRef, useState } from 'react'
import type { Ref } from 'react'
import { useImperativeHandle } from 'react'
import { createGraphStage } from '../graph/stage'
import type { Content, GraphStage } from '../graph/stage'
import { readPalette } from '../graph/palette'
import { VIEWS, fileName } from '../graph/views'
import type { ViewId } from '../graph/views'
import type { Palette } from '../solid/scene'
import type { Vector2 } from 'three'
import { Icon } from './Icon'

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

export interface Stage3DHandle {
  setView: (view: ViewId) => void
}

interface Props {
  /** Construye el contenido con la paleta de la pantalla; debe cambiar de identidad solo cuando cambia lo que se dibuja. */
  build: (palette: Palette, resolution: Vector2) => Content | null
  /** Cuando cambia, la cámara vuelve a encuadrar (una función nueva); mientras no, conserva la vista que se eligió. */
  fitKey: string
  name: string
  description: string
  spin?: boolean
  handle?: Ref<Stage3DHandle>
}

export function Stage3D({ build, fitKey, name, description, spin = false, handle }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const stage = useRef<GraphStage | null>(null)
  const lastFit = useRef('')
  const [failed, setFailed] = useState(false)
  const [visible, setVisible] = useState(true)
  const dark = useDarkMode()

  useEffect(() => {
    const made = createGraphStage(canvas.current!, readPalette())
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
    const s = stage.current
    if (!s) return
    const palette = readPalette()
    s.setPalette(palette)
    const refit = lastFit.current !== fitKey
    lastFit.current = fitKey
    s.setContent(build(palette, s.resolution), refit)
  }, [build, fitKey, dark])

  useEffect(() => {
    stage.current?.spin(spin && visible)
  }, [spin, visible])

  useImperativeHandle(handle, () => ({ setView: (view) => stage.current?.setView(view) }))

  const download = () => {
    const png = stage.current?.toPNG()
    if (!png) return
    const a = document.createElement('a')
    a.href = png
    a.download = fileName(name, 'iso-se')
    a.click()
  }

  if (failed) return <p className="note" role="status">Este navegador no pudo abrir el dibujo en 3D. La gráfica plana y los números funcionan igual.</p>
  return (
    <>
      <div className="fb-canvas" ref={box}>
        <canvas ref={canvas} role="img" aria-label={description} />
      </div>
      <div className="fb-views" role="group" aria-label="Vistas del dibujo">
        {VIEWS.map((v) => (
          <button key={v.id} type="button" className="btn-tiny" onClick={() => stage.current?.setView(v.id)}>
            {v.name}
          </button>
        ))}
        <button type="button" className="btn-tiny fb-zoom" onClick={() => stage.current?.zoom(1 / 1.25)} aria-label="Acercar">
          <Icon name="plus" size={14} />
        </button>
        <button type="button" className="btn-tiny fb-zoom" onClick={() => stage.current?.zoom(1.25)} aria-label="Alejar">
          −
        </button>
        <button type="button" className="btn-tiny" onClick={download}>
          <Icon name="download" size={14} /> Descargar esta vista
        </button>
      </div>
    </>
  )
}
