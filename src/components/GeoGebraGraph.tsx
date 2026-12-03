/* Una gráfica plana en GeoGebra, construida con órdenes. Se descarga de geogebra.org solo al pedirla. */
import { useEffect, useRef, useState } from 'react'
import { frameWithGeoGebra, ggbHeight } from './GeoGebra3D'
import type { GgbApi, GgbWindow } from './GeoGebra3D'

export function GeoGebraGraph({ commands, view, label }: { commands: string[]; view: [number, number, number, number]; label: string }) {
  const [state, setState] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle')
  const box = useRef<HTMLDivElement>(null)
  const alive = useRef(true)
  const watch = useRef<ResizeObserver | null>(null)
  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      watch.current?.disconnect()
    }
  }, [])

  const open = async () => {
    const host = box.current!
    host.textContent = ''
    setState('loading')
    const size = () => ({ width: Math.max(280, host.clientWidth), height: ggbHeight(host.clientWidth) })
    let frame: HTMLIFrameElement
    try {
      frame = await frameWithGeoGebra(host, size().height, `GeoGebra: ${label}`)
    } catch {
      if (alive.current) setState('error')
      return
    }
    const win = frame.contentWindow as GgbWindow | null
    if (!alive.current || !win?.GGBApplet) return frame.remove()
    setTimeout(() => {
      if (alive.current && frame.isConnected && !frame.dataset.ready) {
        frame.remove()
        setState('error')
      }
    }, 45_000)
    new win.GGBApplet(
      {
        appName: 'graphing', ...size(), language: 'es', showToolBar: false, showAlgebraInput: false, showMenuBar: false,
        showResetIcon: true, allowStyleBar: false, errorDialogsActive: false, enableShiftDragZoom: true, showZoomButtons: true, preventFocus: true,
        appletOnLoad: (api: GgbApi) => {
          if (!alive.current || !frame.isConnected) return
          frame.dataset.ready = '1'
          commands.forEach((c) => api.evalCommand(c))
          api.setCoordSystem(...view)
          watch.current = new ResizeObserver(() => {
            const { width, height } = size()
            frame.style.height = height + 'px'
            api.setSize(width, height)
          })
          watch.current.observe(host)
          setState('ready')
        },
      },
      true,
    ).inject('g')
  }

  return (
    <div className="fb-ggb">
      {state !== 'ready' && (
        <div className="fb-views">
          <button className="btn btn-primary" onClick={() => void open()} disabled={state === 'loading'}>
            Abrir la gráfica en GeoGebra
          </button>
        </div>
      )}
      {state === 'idle' && <p className="muted">GeoGebra se descarga de geogebra.org al abrirlo, así que necesita internet.</p>}
      {state === 'loading' && <p className="loading" role="status">Cargando GeoGebra…</p>}
      {state === 'error' && <p className="note" role="alert">No se pudo cargar GeoGebra. Revisa la conexión a internet y vuelve a intentarlo.</p>}
      <div ref={box} className="fb-ggb-box" />
      {state === 'ready' && <p className="muted">Arrastra para moverte y usa la rueda o los botones para acercarte. Toca un objeto para ver su ecuación.</p>}
      <p className="muted">
        Made with GeoGebra®: <a href="https://www.geogebra.org" target="_blank" rel="noreferrer">www.geogebra.org</a>
      </p>
    </div>
  )
}
