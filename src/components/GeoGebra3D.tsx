/* El mismo sólido en GeoGebra 3D. Se descarga de geogebra.org solo cuando se pide: es lo único de la sección
   que necesita internet. GeoGebra es gratis para uso no comercial y pide atribución (geogebra.org/license).
   Vive en un marco propio: los estilos de la app le descuadraban la interfaz y reaparecía el panel de funciones. */
import { useEffect, useRef, useState } from 'react'
import { Icon } from './Icon'
import type { Axis } from '../engine/finalboss'
import { captures } from '../solid/captures'

export interface GgbApi {
  evalCommand: (command: string) => boolean
  setValue: (name: string, value: number) => void
  setVisible: (name: string, visible: boolean) => void
  setLabelVisible: (name: string, visible: boolean) => void
  setColor: (name: string, r: number, g: number, b: number) => void
  setFilling: (name: string, filling: number) => void
  setLineThickness: (name: string, thickness: number) => void
  setGridVisible: (view: number, visible: boolean) => void
  setSize: (width: number, height: number) => void
  getPNGBase64: (scale: number, transparent: boolean, dpi?: number) => string
  setCoordSystem: (...bounds: (number | boolean)[]) => void
  getXML: () => string
  setXML: (xml: string) => void
}

export type GgbWindow = Window & {
  GGBApplet?: new (params: Record<string, unknown>, html5: boolean) => { inject: (id: string) => void }
}

const PAGE = '<!doctype html><html lang="es"><head><meta charset="utf-8"></head><body style="margin:0;overflow:hidden"><div id="g"></div><script src="https://www.geogebra.org/apps/deployggb.js"></' + 'script></body></html>'

/** Alto del marco según su ancho: un 10 % más que la proporción 0.72 de antes, que dejaba la figura cortada abajo. */
export const ggbHeight = (width: number) => Math.round(1.1 * Math.max(340, Math.min(620, Math.round(width * 0.72))))

/** Un marco nuevo con GeoGebra cargado; falla si no hay red. */
export function frameWithGeoGebra(host: HTMLElement, height: number, title = 'GeoGebra 3D'): Promise<HTMLIFrameElement> {
  return new Promise((resolve, reject) => {
    const frame = document.createElement('iframe')
    frame.title = title
    frame.style.cssText = 'display:block;width:100%;border:0;height:' + height + 'px'
    frame.onload = () => {
      if ((frame.contentWindow as GgbWindow | null)?.GGBApplet) return resolve(frame)
      frame.remove()
      reject(new Error('sin red'))
    }
    frame.srcdoc = PAGE
    host.append(frame)
  })
}

/** Órdenes de GeoGebra (en inglés, como pide su API). `a` es el ángulo girado y `p` la posición del elemento. */
function construction(axis: Axis): string[] {
  const turn = 'v, 0, a*pi/180'
  const common = ['a = Slider(0, 360, 1)', 'reg = Surface(u, 4 - u^2 + w*u^2, 0, u, 0, 2, w, 0, 1)', 'par = Curve(t, 4 - t^2, 0, t, 0, 2)', 'arriba = Segment((0, 4, 0), (2, 4, 0))', 'lado = Segment((2, 0, 0), (2, 4, 0))']
  if (axis === 'x') {
    return [
      ...common,
      `exterior = Surface(u, 4cos(v), -4sin(v), u, 0, 2, ${turn})`,
      `interior = Surface(u, (4 - u^2)cos(v), -(4 - u^2)sin(v), u, 0, 2, ${turn})`,
      `tapa = Surface(2, u cos(v), -u sin(v), u, 0, 4, ${turn})`,
      'p = Slider(0, 1.85, 0.05)',
      `cara1 = Surface(p, u cos(v), -u sin(v), u, 4 - (p + 0.075)^2, 4, ${turn})`,
      `cara2 = Surface(p + 0.15, u cos(v), -u sin(v), u, 4 - (p + 0.075)^2, 4, ${turn})`,
      `borde = Surface(u, 4cos(v), -4sin(v), u, p, p + 0.15, ${turn})`,
      `hueco = Surface(u, (4 - (p + 0.075)^2)cos(v), -(4 - (p + 0.075)^2)sin(v), u, p, p + 0.15, ${turn})`,
    ]
  }
  return [
    ...common,
    `exterior = Surface(2cos(v), u, -2sin(v), u, 0, 4, ${turn})`,
    `interior = Surface(u cos(v), 4 - u^2, -u sin(v), u, 0, 2, ${turn})`,
    `tapa = Surface(u cos(v), 4, -u sin(v), u, 0, 2, ${turn})`,
    'p = Slider(0, 3.8, 0.05)',
    `cara1 = Surface(u cos(v), p, -u sin(v), u, sqrt(4 - p - 0.1), 2, ${turn})`,
    `cara2 = Surface(u cos(v), p + 0.2, -u sin(v), u, sqrt(4 - p - 0.1), 2, ${turn})`,
    `borde = Surface(2cos(v), u, -2sin(v), u, p, p + 0.2, ${turn})`,
    `hueco = Surface(sqrt(4 - p - 0.1)cos(v), u, -sqrt(4 - p - 0.1)sin(v), u, p, p + 0.2, ${turn})`,
  ]
}

const SOLID = ['exterior', 'interior', 'tapa']
const ELEMENT = ['cara1', 'cara2', 'borde', 'hueco']

type Rgb = [number, number, number]
const CURVA: Rgb = [47, 107, 214]
const ARRIBA: Rgb = [214, 69, 61]
const LADO: Rgb = [31, 157, 139]
const AMBAR: Rgb = [240, 138, 0]

/** Ajustes que solo se pueden hacer en la configuración de la vista: sin plano gris y con el sólido llenando el recuadro.
    Va después de cerrar el panel: antes, la vista es más pequeña; y al revés, el tirador deja de responder. */
function finishView(api: GgbApi, axis: Axis, width: number, height: number) {
  // Píxeles por unidad: el lado corto debe alojar el sólido entero (el del eje X es más ancho).
  // Pone la Y en vertical, como en el cuaderno; el centro y la escala se afinan después.
  api.setCoordSystem(-5, 5, -5, 5, -5, 5, true)
  const scale = Math.min(width, height) / (axis === 'x' ? 11 : 9)
  // Centro del sólido: (1, 0) al girar sobre el eje X y (0, 2) sobre el eje Y. «yZero» es la vertical.
  const [x, y] = axis === 'x' ? [-1, 0] : [0, -2]
  const xml = api.getXML()
    .replace('<plate show="true"/>', '<plate show="false"/>')
    .replace(/xZero="[^"]*" yZero="[^"]*" zZero="[^"]*"/, `xZero="${x}" yZero="${y}" zZero="0"`)
    .replace(/(<euclidianView3D>\s*<coordSystem[^>]*\sscale=")[^"]+/, `$1${scale}`)
  api.setXML(xml)
}

function build(api: GgbApi, axis: Axis) {
  for (const command of construction(axis)) api.evalCommand(command)
  const paint = (names: string[], rgb: Rgb, filling: number, thickness = 0) => {
    for (const name of names) {
      api.setColor(name, ...rgb)
      api.setFilling(name, filling)
      api.setLabelVisible(name, false)
      api.setLineThickness(name, thickness)
    }
  }
  // Mismos colores que el 3D propio: cada superficie, el de la frontera que la genera.
  paint(['interior'], CURVA, 0.85)
  paint(['exterior'], axis === 'x' ? ARRIBA : LADO, 0.45)
  paint(['tapa'], axis === 'x' ? LADO : ARRIBA, 0.6)
  paint(ELEMENT, AMBAR, 0.95)
  paint(['reg'], AMBAR, 0.35)
  paint(['par'], CURVA, 1, 7)
  paint(['arriba'], ARRIBA, 1, 7)
  paint(['lado'], LADO, 1, 7)
  api.setVisible('a', false)
  api.setVisible('p', false)
  api.setGridVisible(3, false)
  api.setValue('a', 270)
  api.setValue('p', axis === 'x' ? 1 : 2)
}


/** Deja cerrado el panel de fórmulas, con su tirador a la vista para abrirlo.
    GeoGebra no ofrece un ajuste para esto: se arrastra el tirador como lo haría una persona.
    Mientras GeoGebra se acomoda puede ignorar el arrastre, así que se comprueba y se repite hasta verlo cerrado.
    En pantalla ancha el panel está a la izquierda; en pantalla alta, abajo. */
function closePanel(win: GgbWindow, done: () => void, tries = 30, closed = 0) {
  const again = (seen: number) => setTimeout(() => closePanel(win, done, tries - 1, seen), 250)
  // El marco se quitó o ya no quedan intentos: se sigue con el panel como esté.
  if (!win.document?.body || tries <= 0) return done()
  const dragger = win.document.querySelector<HTMLElement>('.splitPaneDragger')
  if (!dragger?.offsetWidth) return again(0)
  const box = dragger.getBoundingClientRect()
  const below = box.width > box.height
  if ((below ? win.innerHeight - box.bottom : box.left) <= 24) {
    // Dos miradas seguidas: no vale que se cierre y GeoGebra lo vuelva a abrir.
    return closed >= 2 ? done() : again(closed + 1)
  }
  const from = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  const to = below ? { x: from.x, y: win.innerHeight } : { x: 0, y: from.y }
  const Event = (win as unknown as { MouseEvent: typeof MouseEvent }).MouseEvent
  const at = (type: string, p: { x: number; y: number }) => dragger.dispatchEvent(new Event(type, { bubbles: true, cancelable: true, view: win, button: 0, clientX: p.x, clientY: p.y, screenX: p.x, screenY: p.y }))
  at('mousedown', from)
  at('mousemove', { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 })
  at('mousemove', to)
  at('mouseup', to)
  again(0)
}

export function GeoGebra3D() {
  const [axis, setAxis] = useState<Axis>('x')
  const [state, setState] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle')
  const [angle, setAngle] = useState(270)
  const [pos, setPos] = useState(1)
  const [solid, setSolid] = useState(true)
  const [element, setElement] = useState(true)
  const [saved, setSaved] = useState('')
  const [turning, setTurning] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const api = useRef<GgbApi | null>(null)
  const watch = useRef<ResizeObserver | null>(null)
  const alive = useRef(true)

  const close = () => {
    watch.current?.disconnect()
    api.current = null
    // Quitar el marco libera todo lo que GeoGebra tenía en memoria.
    if (box.current) box.current.textContent = ''
  }
  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      close()
    }
  }, [])

  const open = async (next: Axis) => {
    close()
    setAxis(next)
    setState('loading')
    setSaved('')
    setAngle(270)
    setPos(next === 'x' ? 1 : 2)
    setSolid(true)
    setElement(true)
    setTurning(false)
    const host = box.current!
    const size = () => ({ width: Math.max(280, host.clientWidth), height: ggbHeight(host.clientWidth) })
    let frame: HTMLIFrameElement
    try {
      frame = await frameWithGeoGebra(host, size().height)
    } catch {
      if (alive.current) setState('error')
      return
    }
    const win = frame.contentWindow as GgbWindow | null
    // Se pulsó otro botón o se salió de la pantalla mientras cargaba.
    if (!alive.current || !win?.GGBApplet) return frame.remove()
    // GeoGebra descarga más piezas al arrancar: si alguna no llega, se avisa en vez de esperar sin fin.
    setTimeout(() => {
      if (!alive.current || !frame.isConnected || api.current) return
      frame.remove()
      setState('error')
    }, 45_000)
    new win.GGBApplet(
      {
        // Sin `enableRightClick: false`: con él, GeoGebra deja de atender el tirador del panel.
        appName: '3d', ...size(), language: 'es', showToolBar: false, showAlgebraInput: false, showMenuBar: false,
        showResetIcon: false, allowStyleBar: false, enableLabelDrags: false, errorDialogsActive: false,
        enableShiftDragZoom: true, showZoomButtons: true, preventFocus: true,
        appletOnLoad: (loaded: GgbApi) => {
          if (!alive.current || !frame.isConnected) return
          api.current = loaded
          build(loaded, next)
          watch.current = new ResizeObserver(() => {
            const { width, height } = size()
            frame.style.height = height + 'px'
            loaded.setSize(width, height)
          })
          watch.current.observe(host)
          closePanel(win, () => {
            if (!alive.current || !frame.isConnected) return
            const { width, height } = size()
            finishView(loaded, next, width, height)
            setState('ready')
          })
        },
      },
      true,
    ).inject('g')
  }

  const picture = () => (api.current ? `data:image/png;base64,${api.current.getPNGBase64(2, false)}` : null)
  const download = () => {
    const png = picture()
    if (!png) return
    const a = document.createElement('a')
    a.href = png
    a.download = `geogebra-eje-${axis}.png`
    a.click()
  }
  const keep = () => {
    const png = picture()
    if (!png) return
    captures[axis] = png
    setSaved('Imagen añadida al PDF del proyecto.')
  }
  const visible = (names: string[], on: boolean) => names.forEach((n) => api.current?.setVisible(n, on))

  return (
    <div className="fb-ggb">
      <div className="fb-views">
        {(['x', 'y'] as const).map((a) => (
          <button key={a} className={`btn ${state !== 'idle' && a === axis ? 'btn-primary' : ''}`} onClick={() => open(a)}>
            {state === 'idle' ? 'Abrir' : 'Ver'} el giro sobre el eje {a.toUpperCase()}
          </button>
        ))}
      </div>
      {state === 'idle' && <p className="muted">GeoGebra se descarga de geogebra.org al abrirlo, así que necesita internet.</p>}
      {state === 'loading' && <p className="loading" role="status">Cargando GeoGebra…</p>}
      {state === 'error' && <p className="note" role="alert">No se pudo cargar GeoGebra. Revisa la conexión a internet y vuelve a pulsar uno de los botones.</p>}
      <div ref={box} className="fb-ggb-box" />
      {state === 'ready' && (
        <div className="controls">
          <label>
            Ángulo girado: <b>{angle}°</b>
            <input type="range" min={0} max={360} step={5} value={angle} onChange={(e) => { const v = Number(e.target.value); setAngle(v); api.current?.setValue('a', v) }} />
          </label>
          <label>
            Posición del elemento
            <input type="range" min={0} max={axis === 'x' ? 1.85 : 3.8} step={0.05} value={pos} onChange={(e) => { const v = Number(e.target.value); setPos(v); api.current?.setValue('p', v) }} />
          </label>
          <label className="check">
            <input type="checkbox" checked={solid} onChange={(e) => { setSolid(e.target.checked); visible(SOLID, e.target.checked) }} /> Sólido
          </label>
          <label className="check">
            <input type="checkbox" checked={element} onChange={(e) => { setElement(e.target.checked); visible(ELEMENT, e.target.checked) }} /> Elemento de integración
          </label>
          <div className="fb-views">
            <button className={`btn ${turning ? 'btn-primary' : ''}`} aria-pressed={turning} onClick={() => { api.current?.evalCommand(`SetSpinSpeed(${turning ? 0 : 1})`); setTurning(!turning) }}>
              {turning ? 'Detener el giro' : 'Girar sin parar'}
            </button>
            <button className="btn btn-icon" onClick={download} aria-label="Descargar la imagen" title="Descargar la imagen"><Icon name="download" /></button>
            <button className="btn" onClick={keep}>Usar en el PDF</button>
          </div>
          <p className="muted" role="status">{saved}</p>
          <p className="muted">Arrastra dentro de GeoGebra para rotar. El tirador del borde abre el panel de fórmulas.</p>
        </div>
      )}
      <p className="muted">
        Made with GeoGebra®: <a href="https://www.geogebra.org" target="_blank" rel="noreferrer">www.geogebra.org</a>
      </p>
    </div>
  )
}
