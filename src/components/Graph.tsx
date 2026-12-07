import { compile } from 'mathjs/number'
import { Inline } from './Tex'
import { paint } from './paint'
import { speak } from '../speak'
import { FullscreenTool, Tool } from './Workspace'
import { useEffect, useId, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { Ref } from 'react'
import type { Region } from '../engine/types'
import { snapTo } from '../graph/plane'
import { placeLabels } from '../graph/labels'

type View = [number, number, number, number]
type Rect = { x0: number; x1: number; y0: number; y1: number }

export interface GraphProps {
  /** `inverse`: la curva es x = g(y) y `expr` está escrita en y. */
  curves: { expr: string; color: string; label?: string; dashed?: boolean; inverse?: boolean; reflect?: boolean }[]
  /** `along: 'y'`: la región se describe con x entre dos curvas de y (franjas horizontales). */
  regions?: (Region & { fill?: string; along?: 'y'; label?: string })[]
  points?: { x: number; y: number; label: string }[]
  view: View
  vline?: number
  /** Recta horizontal y = hline (por ejemplo el eje de giro). */
  hline?: number
  /** El reflejo sobre el eje de giro (y = c si `horizontal`, x = c si no): las curvas con `reflect` y las regiones se repiten punteadas y rayadas. */
  mirror?: { horizontal: boolean; c: number }
  rects?: Rect[]
  highlightRect?: Rect | null
  height?: number
  onPick?: (x: number, y: number) => void
  marks?: { x: number; y: number }[]
  /** Tocar una marca (con el dedo: el blanco mide 44 px). */
  onMark?: (i: number) => void
  /** Los límites a y b del área, con un asa que se arrastra; `snap`: los x a los que el asa se pega. */
  limits?: { a: number; b: number; snap?: number[]; onMove: (which: 'a' | 'b', x: number) => void }
  /** Avisa (sin prisa) de la ventana que se ve después de mover o acercar. */
  onView?: (view: View) => void
  /** Llena el alto de su contenedor (la mesa de trabajo) en vez de usar `height`. */
  fill?: boolean
  /** Con `fill`: la proporción (ancho / alto) del dibujo, para encuadrar con la misma escala en los dos ejes. */
  onAspect?: (aspect: number) => void
  /** Sin la esquina de iconos: las herramientas las pone la mesa de trabajo (`Workspace`). */
  bare?: boolean
  /** Para acercar y restablecer desde fuera. */
  handle?: Ref<GraphHandle>
}

export interface GraphHandle {
  zoom: (factor: number) => void
  reset: () => void
}

const W = 760

function mk(expr: string, variable = 'x') {
  const c = compile(expr)
  return (x: number) => {
    try {
      const v = c.evaluate({ [variable]: x })
      return typeof v === 'number' && Number.isFinite(v) ? v : NaN
    } catch {
      return NaN
    }
  }
}

function niceStep(range: number) {
  const raw = range / 8
  const p = Math.pow(10, Math.floor(Math.log10(raw)))
  const m = raw / p
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p
}

const fmtTick = (v: number) => {
  const r = Math.round(v * 1000) / 1000
  return Object.is(r, -0) ? '0' : String(r)
}

export function Graph({ curves, regions = [], points = [], view, vline, hline, mirror, rects = [], highlightRect, height = 440, onPick, marks = [], onMark, limits, onView, fill = false, onAspect, bare = false, handle }: GraphProps) {
  const [v, setV] = useState<View>(view)
  const viewKey = view.join(',')
  useEffect(() => {
    setV(view)
  }, [viewKey]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!onView) return
    const wait = setTimeout(() => onView(v), 220)
    return () => clearTimeout(wait)
  }, [v]) // eslint-disable-line react-hooks/exhaustive-deps
  const drag = useRef<{ x: number; y: number; v: View; moved: boolean } | null>(null)
  const [x0, x1, y0, y1] = v
  const outer = useRef<HTMLDivElement>(null)
  const [fillH, setFillH] = useState(height)
  const aspectRef = useRef(onAspect)
  aspectRef.current = onAspect
  const frame = useRef<HTMLDivElement>(null)
  // El dibujo toma la forma exacta del hueco que le deja la leyenda (el marco crece con flex): así llena la mesa sin
  // deformarse. Se mide antes de pintar, para que nunca se vea un primer cuadro con otro alto que luego salta, y otra
  // vez cada vez que el hueco cambia (la ventana, o la leyenda que gana una línea).
  useLayoutEffect(() => {
    if (!fill) return
    const el = frame.current!
    const fit = () => {
      const w = el.clientWidth
      const h = el.clientHeight
      if (w > 0 && h > 40) {
        setFillH(Math.round((W * h) / w))
        aspectRef.current?.(w / h)
      }
    }
    fit()
    const watch = new ResizeObserver(fit)
    watch.observe(el)
    return () => watch.disconnect()
  }, [fill])
  // La leyenda de la mesa es solo una clave: a lo más el 15 % del alto del dibujo. Las curvas llenan columnas de arriba
  // abajo (cada columna, del ancho de su fórmula más larga); se usan las menos filas que quepan a lo ancho, y si aun
  // así pasa del 15 %, la letra se compacta. Se mide otra vez si cambia el tamaño o lo que hay en ella.
  const legend = useRef<HTMLDivElement>(null)
  const legendKey = curves.map((c) => `${c.label}|${c.color}`).join('·')
  useLayoutEffect(() => {
    if (!fill) return
    const box = legend.current
    const plot = frame.current
    if (!box || !plot) return
    const keys = box.querySelector<HTMLElement>('.graph-keys')
    if (!keys) return
    const arrange = () => {
      const n = keys.children.length
      // La lectura del área (Σ · ∫ · Δ) va en un renglón si así las curvas caben en una fila sin desbordar; si no
      // (muchas funciones o fórmulas largas), se apila en su tablita de tres renglones.
      if (box.querySelector('.els-read')) {
        box.classList.add('is-flat')
        box.classList.remove('is-dense')
        keys.style.setProperty('--rows', '1')
        if (keys.scrollWidth <= keys.clientWidth + 1 && box.scrollWidth <= box.clientWidth + 1) return
      }
      box.classList.remove('is-flat')
      for (const dense of [false, true]) {
        box.classList.toggle('is-dense', dense)
        let rows = 1
        for (; rows < n; rows++) {
          keys.style.setProperty('--rows', String(rows))
          if (keys.scrollWidth <= keys.clientWidth + 1) break
        }
        keys.style.setProperty('--rows', String(Math.max(1, Math.min(rows, n))))
        if (box.offsetHeight <= 0.15 * plot.offsetHeight + 1) break
      }
    }
    arrange()
    let busy = false
    const watch = new ResizeObserver(() => {
      if (busy) return
      busy = true
      arrange()
      requestAnimationFrame(() => (busy = false))
    })
    watch.observe(box.parentElement ?? box)
    const kids = new MutationObserver(arrange)
    kids.observe(box, { childList: true })
    return () => {
      watch.disconnect()
      kids.disconnect()
    }
  }, [fill, legendKey])
  const H = fill ? fillH : height
  // Unidades del dibujo por píxel de pantalla: los blancos táctiles y los textos se miden en píxeles reales.
  const svgEl = useRef<SVGSVGElement>(null)
  const [unit, setUnit] = useState(1)
  useEffect(() => {
    const el = svgEl.current
    if (!el) return
    const watch = new ResizeObserver(() => el.clientWidth > 0 && setUnit(W / el.clientWidth))
    watch.observe(el)
    return () => watch.disconnect()
  }, [])
  const hatchId = useId().replace(/:/g, '')
  const sx = (x: number) => ((x - x0) / (x1 - x0)) * W
  const sy = (y: number) => H - ((y - y0) / (y1 - y0)) * H
  const fns = useMemo(() => curves.map((c) => mk(c.expr, c.inverse ? 'y' : 'x')), [curves])
  const regFns = useMemo(() => regions.map((r) => ({ top: mk(r.top, r.along ?? 'x'), bottom: mk(r.bottom, r.along ?? 'x') })), [regions])

  const path = (f: (x: number) => number) => {
    const N = 500
    let d = ''
    let pen = false
    const seen = (y: number) => Number.isFinite(y) && y <= y1 + (y1 - y0) * 3 && y >= y0 - (y1 - y0) * 3
    // El último punto que existe entre uno que sí y uno que no: así una raíz o un semicírculo llegan hasta su borde.
    const edge = (inside: number, outside: number) => {
      for (let k = 0; k < 30; k++) {
        const mid = (inside + outside) / 2
        if (seen(f(mid))) inside = mid
        else outside = mid
      }
      return inside
    }
    const to = (x: number) => {
      d += `${pen ? 'L' : 'M'}${sx(x).toFixed(1)},${sy(f(x)).toFixed(1)}`
      pen = true
    }
    let before: number | null = null
    for (let i = 0; i <= N; i++) {
      const x = x0 + ((x1 - x0) * i) / N
      if (!seen(f(x))) {
        if (pen && before !== null) to(edge(before, x))
        pen = false
      } else {
        if (!pen && i > 0) to(edge(x, x - (x1 - x0) / N))
        to(x)
      }
      before = x
    }
    return d
  }
  /** x = g(y): se recorre y y se anota dónde cae x. */
  const pathInverse = (g: (y: number) => number) => {
    const N = 500
    let d = ''
    let pen = false
    const wide = (x1 - x0) * 3
    for (let i = 0; i <= N; i++) {
      const y = y0 + ((y1 - y0) * i) / N
      const x = g(y)
      if (!Number.isFinite(x) || x > x1 + wide || x < x0 - wide) {
        pen = false
        continue
      }
      d += `${pen ? 'L' : 'M'}${sx(x).toFixed(1)},${sy(y).toFixed(1)}`
      pen = true
    }
    return d
  }
  const regionPath = (i: number) => {
    const r = regions[i]
    const { top, bottom } = regFns[i]
    const N = 160
    const up: string[] = []
    const dn: string[] = []
    for (let k = 0; k <= N; k++) {
      const s = r.a + ((r.b - r.a) * k) / N
      const t = top(s)
      const b = bottom(s)
      if (!Number.isFinite(t) || !Number.isFinite(b)) continue
      if (r.along === 'y') {
        up.push(`${sx(t).toFixed(1)},${sy(s).toFixed(1)}`)
        dn.push(`${sx(b).toFixed(1)},${sy(s).toFixed(1)}`)
      } else {
        up.push(`${sx(s).toFixed(1)},${sy(t).toFixed(1)}`)
        dn.push(`${sx(s).toFixed(1)},${sy(b).toFixed(1)}`)
      }
    }
    if (!up.length) return ''
    return `M${up.join('L')}L${dn.reverse().join('L')}Z`
  }

  const stepX = niceStep(x1 - x0)
  const stepY = niceStep(y1 - y0)
  const xt: number[] = []
  for (let t = Math.ceil(x0 / stepX) * stepX; t <= x1 + 1e-9; t += stepX) xt.push(t)
  const yt: number[] = []
  for (let t = Math.ceil(y0 / stepY) * stepY; t <= y1 + 1e-9; t += stepY) yt.push(t)
  const axisY = Math.min(Math.max(sy(0), 0), H)
  const axisX = Math.min(Math.max(sx(0), 0), W)

  const onWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const mx = x0 + ((e.clientX - rect.left) / rect.width) * (x1 - x0)
    const my = y1 - ((e.clientY - rect.top) / rect.height) * (y1 - y0)
    const k = e.deltaY > 0 ? 1.12 : 1 / 1.12
    setV([mx - (mx - x0) * k, mx + (x1 - mx) * k, my - (my - y0) * k, my + (y1 - my) * k])
  }
  const zoomBy = (k: number) => {
    const cx = (x0 + x1) / 2
    const cy = (y0 + y1) / 2
    setV([cx - (cx - x0) * k, cx + (x1 - cx) * k, cy - (cy - y0) * k, cy + (y1 - cy) * k])
  }
  useImperativeHandle(handle, () => ({ zoom: (k) => zoomBy(k), reset: () => setV(view) }))
  // Dos dedos (o dos lápices) acercan y alejan alrededor del punto medio.
  const touches = useRef(new Map<number, { x: number; y: number }>())
  const pinch = useRef<{ dist: number; v: View } | null>(null)
  const onDown = (e: React.PointerEvent<SVGSVGElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (touches.current.size === 2) {
      const [p, q] = [...touches.current.values()]
      pinch.current = { dist: Math.hypot(p.x - q.x, p.y - q.y) || 1, v }
      drag.current = null
      return
    }
    drag.current = { x: e.clientX, y: e.clientY, v, moved: false }
  }
  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (touches.current.has(e.pointerId)) touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pinch.current && touches.current.size >= 2) {
      const [p, q] = [...touches.current.values()]
      const rect = e.currentTarget.getBoundingClientRect()
      const [a0, a1, b0, b1] = pinch.current.v
      const k = pinch.current.dist / (Math.hypot(p.x - q.x, p.y - q.y) || 1)
      const mx = a0 + (((p.x + q.x) / 2 - rect.left) / rect.width) * (a1 - a0)
      const my = b1 - (((p.y + q.y) / 2 - rect.top) / rect.height) * (b1 - b0)
      setV([mx - (mx - a0) * k, mx + (a1 - mx) * k, my - (my - b0) * k, my + (b1 - my) * k])
      return
    }
    const d = drag.current
    if (!d) return
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 4) d.moved = true
    if (onPick && !d.moved) return
    const rect = e.currentTarget.getBoundingClientRect()
    const dx = ((e.clientX - d.x) / rect.width) * (d.v[1] - d.v[0])
    const dy = ((e.clientY - d.y) / rect.height) * (d.v[3] - d.v[2])
    setV([d.v[0] - dx, d.v[1] - dx, d.v[2] + dy, d.v[3] + dy])
  }

  // El asa de un límite: se arrastra sin mover la vista y se pega a los cortes cercanos (12 px).
  const held = useRef<'a' | 'b' | null>(null)
  const xAt = (e: React.PointerEvent<Element>) => {
    const rect = svgEl.current!.getBoundingClientRect()
    return x0 + ((e.clientX - rect.left) / rect.width) * (x1 - x0)
  }
  const grab = (which: 'a' | 'b') => (e: React.PointerEvent<SVGGElement>) => {
    e.stopPropagation()
    held.current = which
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      /* sin captura, el asa sigue mientras el dedo pase sobre ella */
    }
  }
  const slide = (e: React.PointerEvent<SVGGElement>) => {
    if (!held.current || !limits) return
    e.stopPropagation()
    const tol = ((12 * unit) / W) * (x1 - x0)
    limits.onMove(held.current, snapTo(xAt(e), limits.snap ?? [], tol))
  }
  const drop = (e: React.PointerEvent<SVGGElement>) => {
    e.stopPropagation()
    held.current = null
  }

  const onUp = (e: React.PointerEvent<SVGSVGElement>) => {
    touches.current.delete(e.pointerId)
    if (pinch.current) {
      if (touches.current.size < 2) pinch.current = null
      drag.current = null
      return
    }
    const d = drag.current
    drag.current = null
    if (d && !d.moved && onPick) {
      const rect = e.currentTarget.getBoundingClientRect()
      onPick(x0 + ((e.clientX - rect.left) / rect.width) * (x1 - x0), y1 - ((e.clientY - rect.top) / rect.height) * (y1 - y0))
    }
  }

  return (
    <div className={fill ? 'graph graph-fill' : 'graph'} ref={outer}>
      <div className="plot-frame" ref={frame}>
      <svg ref={svgEl} viewBox={`0 0 ${W} ${H}`} onWheel={onWheel} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={(e) => { touches.current.delete(e.pointerId); pinch.current = null; drag.current = null }} style={{ touchAction: 'none' }} role="img" aria-label={`Gráfica de ${curves.map((c) => `${c.inverse ? 'x' : 'y'} igual a ${speak(c.expr)}`).join('; ') || 'los ejes'}`}>
        <rect width={W} height={H} className="g-bg" />
        {/* Los números del borde se cortarían a medias: no se escriben (la rejilla sí). El 0 va una sola vez. */}
        {xt.map((t) => (
          <g key={`x${t}`}>
            <line x1={sx(t)} x2={sx(t)} y1={0} y2={H} className="g-grid" />
            {sx(t) > 16 * unit && sx(t) < W - 16 * unit && (
              <text x={sx(t)} y={Math.min(axisY + 16 * unit, H - 4 * unit)} className="g-tick" textAnchor="middle">
                {fmtTick(t)}
              </text>
            )}
          </g>
        ))}
        {yt.map((t) => (
          <g key={`y${t}`}>
            <line x1={0} x2={W} y1={sy(t)} y2={sy(t)} className="g-grid" />
            {sy(t) > 14 * unit && sy(t) < H - 6 * unit && !(Math.abs(t) < 1e-9 && xt.some((s) => Math.abs(s) < 1e-9)) && (
              <text x={Math.min(axisX + 4 * unit, W - 40 * unit)} y={sy(t) - 3 * unit} className="g-tick">
                {fmtTick(t)}
              </text>
            )}
          </g>
        ))}
        <line x1={0} x2={W} y1={axisY} y2={axisY} className="g-axis" />
        <line x1={axisX} x2={axisX} y1={0} y2={H} className="g-axis" />
        {regions.map((r, i) => (
          <path key={i} d={regionPath(i)} style={{ fill: paint(r.fill ?? r.color) }} fillOpacity={0.55} stroke="none" />
        ))}
        {mirror && (
          <g className="g-mirror" transform={mirror.horizontal ? `translate(0 ${2 * sy(mirror.c)}) scale(1 -1)` : `translate(${2 * sx(mirror.c)} 0) scale(-1 1)`}>
            <defs>
              {regions.map((r, i) => (
                <pattern key={i} id={`${hatchId}${i}`} width={7 * unit} height={7 * unit} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                  <line x1={0} x2={0} y1={0} y2={7 * unit} style={{ stroke: paint(r.fill ?? r.color) }} strokeWidth={2.2 * unit} />
                </pattern>
              ))}
            </defs>
            {regions.map((_, i) => (
              <path key={i} d={regionPath(i)} fill={`url(#${hatchId}${i})`} stroke="none" />
            ))}
            {fns.map((f, i) =>
              curves[i].reflect ? <path key={i} d={curves[i].inverse ? pathInverse(f) : path(f)} fill="none" style={{ stroke: paint(curves[i].color) }} strokeWidth={2.4} strokeDasharray="3 5" strokeLinecap="round" /> : null,
            )}
          </g>
        )}
        {rects.map((r, i) => (
          <rect key={i} x={sx(r.x0)} y={sy(Math.max(r.y0, r.y1))} width={Math.max(0, sx(r.x1) - sx(r.x0))} height={Math.abs(sy(r.y0) - sy(r.y1))} className="g-rect" />
        ))}
        {highlightRect && (
          <rect x={sx(highlightRect.x0)} y={sy(Math.max(highlightRect.y0, highlightRect.y1))} width={Math.max(2, sx(highlightRect.x1) - sx(highlightRect.x0))} height={Math.abs(sy(highlightRect.y0) - sy(highlightRect.y1))} className="g-hl" />
        )}
        {vline !== undefined && <line x1={sx(vline)} x2={sx(vline)} y1={0} y2={H} className="g-vline" />}
        {hline !== undefined && <line x1={0} x2={W} y1={sy(hline)} y2={sy(hline)} className="g-vline" />}
        {fns.map((f, i) => (
          <path key={i} d={curves[i].inverse ? pathInverse(f) : path(f)} fill="none" style={{ stroke: paint(curves[i].color) }} strokeWidth={2.4} strokeDasharray={curves[i].dashed ? '6 5' : undefined} />
        ))}
        {regions.map(
          (r, i) =>
            r.label &&
            r.along !== 'y' &&
            // Solo si la región es lo bastante ancha para su rótulo; si no, el área se lee en el menú.
            sx(r.b) - sx(r.a) > 96 * unit && (
              <text key={`rl${i}`} x={sx((r.a + r.b) / 2)} y={sy((regFns[i].top((r.a + r.b) / 2) + regFns[i].bottom((r.a + r.b) / 2)) / 2) + 5 * unit} className="g-label g-area-label" textAnchor="middle">
                {r.label}
              </text>
            ),
        )}
        {limits &&
          (['a', 'b'] as const).map((which) => {
            const x = sx(limits[which])
            if (x < -1 || x > W + 1) return null
            const r = 14 * unit
            // Las asas van abajo del dibujo, lejos de los números del eje y de las marcas.
            const hy = H - 24 * unit
            return (
              <g key={which} className="g-limit" onPointerDown={grab(which)} onPointerMove={slide} onPointerUp={drop} onPointerCancel={drop} role="presentation">
                <line x1={x} x2={x} y1={0} y2={H} className="g-limit-line" />
                <rect x={x - 22 * unit} y={hy - 22 * unit} width={44 * unit} height={44 * unit} className="g-hit" />
                <circle cx={x} cy={hy} r={r} className="g-limit-knob" />
                <text x={x} y={hy + 5 * unit} textAnchor="middle" className="g-limit-text">
                  {which}
                </text>
              </g>
            )
          })}
        {/* Marcas y números a tamaño fijo de pantalla (5 px de radio, letra de 11 px) en computador y en celular; un
            número que pisaría a otro, a otra marca o al borde se omite: la marca sigue y está en la lista de puntos. */}
        {(() => {
          const at = marks.map((m) => ({ x: sx(m.x), y: sy(m.y) }))
          const spots = placeLabels(at, W, H, 11 * unit, 5 * unit, 3 * unit)
          return marks.map((_, i) => (
            <g
              key={`m${i}`}
              className={onMark ? 'g-mark-hit' : undefined}
              onPointerDown={onMark ? (e) => e.stopPropagation() : undefined}
              onClick={onMark ? () => onMark(i) : undefined}
            >
              <title>{`Punto ${i + 1}`}</title>
              {onMark && <circle cx={at[i].x} cy={at[i].y} r={22 * unit} className="g-hit" />}
              <circle cx={at[i].x} cy={at[i].y} r={5 * unit} className="g-mark" style={{ strokeWidth: 1.5 * unit }} />
              {spots[i] && (
                <text x={spots[i]!.x} y={spots[i]!.y} textAnchor={spots[i]!.anchor} className="g-mark-label" style={{ fontSize: 11 * unit, strokeWidth: 3 * unit }}>
                  {i + 1}
                </text>
              )}
            </g>
          ))
        })()}
        {points.map((p, i) => (
          <g key={i}>
            <circle cx={sx(p.x)} cy={sy(p.y)} r={5} className="g-pt" />
            <text x={sx(p.x) + 8} y={sy(p.y) - 8} className="g-label">
              {p.label}
            </text>
          </g>
        ))}
      </svg>
        {!bare && (
          // La misma esquina de iconos que en «Graficar»: ningún botón con texto sobre una gráfica.
          <div className="ws-corner plot-corner" role="toolbar" aria-label="Restablecer, acercar, alejar y pantalla completa">
            <Tool size="sm" icon="again" label="Restablecer la vista" onClick={() => setV(view)} />
            <Tool size="sm" icon="minus" label="Alejar" onClick={() => zoomBy(1.4)} />
            <Tool size="sm" icon="plus" label="Acercar" onClick={() => zoomBy(1 / 1.4)} />
            <FullscreenTool size="sm" />
          </div>
        )}
      </div>
      <div className="graph-legend" ref={legend}>
        {/* Las curvas, en su propia rejilla: la lectura del área (Graficar, computador) entra como hermana, aparte. */}
        <div className="graph-keys">
          {curves
            .filter((c) => c.label)
            .map((c, i) => (
              <span key={i} className="graph-key">
                <i style={{ background: paint(c.color ?? '') }} /> <Inline>{c.label ?? ''}</Inline>
              </span>
            ))}
        </div>
      </div>
    </div>
  )
}
