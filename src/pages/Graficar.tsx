import { createPortal } from 'react-dom'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { KeyboardEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useGraphAgent } from '../components/graph-agent'
import { Graph } from '../components/Graph'
import type { GraphHandle } from '../components/Graph'
import { ZoomCorner2D } from '../components/StageKit'
import { GraphInputs } from '../components/GraphInputs'
import type { InputRow } from '../components/GraphInputs'
import { Icon, IconButton } from '../components/Icon'
import type { IconName } from '../components/Icon'
import { ElementsSelector, ModeSlot, RuleSelector, Tool, ToolMenu, Tools, Workspace, WsSection } from '../components/Workspace'
import { Tex } from '../components/Tex'
import { paint } from '../components/paint'
import { exactOf, fmtRead } from '../engine/util'
import type { Exact } from '../engine/util'
import { useExactPoints } from '../graph/exactPoints'
import type { CutAsk } from '../graph/exactPoints'
import { numberFrom } from '../graph/expressions'
import { areaBetween, intersections } from '../graph/numeric'
import { MODES as MODE_IDS, decodeShare, encodeShare, isMode, seed, snapshot, useField } from '../graph/persist'
import type { Mode } from '../graph/persist'
import { ParametricMode } from './GraficarParametric'
import { SolidMode } from './GraficarSolid'
import { SurfaceMode } from './GraficarSurface'
import { COLORS, DEFAULT_VIEW, autoRegion, autoView, compileRow, elementsView, mirroredView, cutPairs, distinctColors, evaluator, freeColor, limitFor, limitText, plotInk, pointsOfInterest, riemannStrips, shown, stepped } from '../graph/plane'
import type { RiemannRule } from '../graph/plane'
import type { View } from '../graph/plane'

interface Entry {
  id: number
  latex: string
  color: string
  visible: boolean
}

const START: Entry[] = [
  { id: 1, latex: 'f(x)=x^{2}', color: COLORS[0], visible: true },
  { id: 2, latex: 'g(x)=\\sqrt{x}', color: COLORS[1], visible: true },
]

/** Nombres de las funciones del plano, en orden: cada fila nueva toma el siguiente libre. */
const NAMES = ['f', 'g', 'h', 'p', 'q', 'r', 's', 'k', 'm', 'n']
/** El nombre que ya trae una fila («g» en «g(x)=…»), o null. */
const nameOf = (latex: string) => latex.match(/^\s*([a-zA-Z])\s*(?:\\left)?\(/)?.[1] ?? null

/** Todo decimal que se lee: 2 cifras fijas (`fmtRead`). Las coordenadas y el área se leen exactas (exactPoints.ts). */
const num = fmtRead
const num2 = fmtRead
const isWhole = (v: number) => Math.abs(v - Math.round(v)) < 1e-9

/** Cada modo: rótulo corto (siempre visible, bajo el icono) y nombre completo (el que se oye). */
const MODES: [Mode, string, string, IconName][] = [
  ['plano', 'Plano', 'Plano: funciones y área', 'graph'],
  ['solido', 'Sólido', 'Sólido de revolución', 'revolve'],
  ['superficie', 'Superficie', 'Superficie z = f(x, y)', 'surface'],
  ['parametricas', 'Paramétricas', 'Curvas y superficies paramétricas', 'route'],
]

const parseEntries = (raw: string): Entry[] => {
  try {
    const list = JSON.parse(raw)
    const ok = Array.isArray(list) && list.length > 0 && list.every((e) => e && typeof e.id === 'number' && typeof e.latex === 'string' && typeof e.color === 'string' && typeof e.visible === 'boolean')
    return ok ? distinctColors(list as Entry[]) : START
  } catch {
    return START
  }
}

export function Graficar() {
  const [params] = useSearchParams()
  // Un enlace compartido trae el modo y lo escrito: se aplica una sola vez, antes de que los modos lean lo guardado.
  useState(() => {
    const wanted = params.get('modo')
    if (!isMode(wanted)) return null
    const shared = decodeShare(params.get('d'))
    if (shared) seed(wanted, shared)
    seed('graficar', { modo: wanted })
    return null
  })
  const [saved, setMode] = useField<string>('graficar', 'modo', 'plano')
  const mode: Mode = MODE_IDS.includes(saved as Mode) ? (saved as Mode) : 'plano'
  const [copied, setCopied] = useState(false)
  const share = async () => {
    const link = `${location.origin}${location.pathname}#/graficar?modo=${mode}&d=${encodeShare(snapshot(mode))}`
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch {
      window.prompt('Copia este enlace:', link)
    }
  }
  // Pestañas con el teclado: las flechas (e Inicio / Fin) mueven el foco y Enter o Espacio abren el modo, porque cambiar
  // de modo monta un dibujo entero.
  // En computador (la página con dos columnas) el selector de modo vive en el primer bloque del panel, junto a lo que
  // configura; en pantalla angosta queda en el encabezado.
  const page = useRef<HTMLDivElement>(null)
  const [wide, setWide] = useState(false)
  const [slot, setSlot] = useState<HTMLElement | null>(null)
  useLayoutEffect(() => {
    const el = page.current
    if (!el) return
    const watch = new ResizeObserver(([e]) => setWide(e.contentRect.width >= 980))
    watch.observe(el)
    return () => watch.disconnect()
  }, [])
  const tabKeys = (e: KeyboardEvent<HTMLDivElement>) => {
    const list = [...e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')]
    const at = list.indexOf(document.activeElement as HTMLButtonElement)
    if (at < 0) return
    const next = e.key === 'ArrowRight' ? (at + 1) % list.length : e.key === 'ArrowLeft' ? (at - 1 + list.length) % list.length : e.key === 'Home' ? 0 : e.key === 'End' ? list.length - 1 : -1
    if (next < 0) return
    e.preventDefault()
    list[next].focus()
  }
  const tabs = (
    <div className="gtabs" role="tablist" aria-label="Qué quieres graficar" onKeyDown={tabKeys}>
          {MODES.map(([id, short, full, icon]) => (
            <button key={id} id={`gtab-${id}`} type="button" role="tab" aria-selected={mode === id} aria-controls="graficar-modo" aria-label={full} title={full} tabIndex={mode === id ? 0 : -1} className="gtab" onClick={() => setMode(id)}>
              <Icon name={icon} size={wide ? 20 : 26} />
              <span>{short}</span>
            </button>
          ))}
        </div>
  )
  return (
    <div className="page graficar" ref={page}>
      <div className="gh">
        <h1>Graficar</h1>
        <button type="button" className="btn btn-with-icon gh-share" aria-live="polite" onClick={() => void share()}>
          <Icon name={copied ? 'check' : 'share'} />
          <span>{copied ? 'Enlace copiado' : 'Compartir'}</span>
        </button>
        {!wide && tabs}
      </div>
      {wide && slot && createPortal(tabs, slot)}
      <ModeSlot.Provider value={wide ? setSlot : null}>
        <div id="graficar-modo" role="tabpanel" aria-labelledby={`gtab-${mode}`}>
          {mode === 'plano' ? <PlaneMode /> : mode === 'solido' ? <SolidMode /> : mode === 'superficie' ? <SurfaceMode /> : <ParametricMode />}
        </div>
      </ModeSlot.Provider>
    </div>
  )
}

/** Qué se corta en un punto, en palabras (para el lector de pantalla y el globo) y en notación (lo que se ve). */
type Meet = { kind: string; of: string[]; onAxis?: boolean }
/** Un límite para mostrar: con 2 decimales si es un número simple; una expresión (pi/2) se deja tal cual. */
const shortLimit = (text: string) => {
  const t = text.trim().replace(/,/g, '.')
  return /^-?\d+(\.\d+)?$/.test(t) ? num2(Number(t)) : text
}

/** La letra de la curva k (1, 2…): la que trae su fila o la que le toca en orden. */
const letterOf = (latex: string | undefined, k: number) => nameOf(latex ?? '') ?? NAMES[k - 1] ?? `y_{${k}}`
const meet = (p: Meet) =>
  p.kind === 'corte' ? `Corte de ${p.of.join(' y ')}${p.onAxis ? ', también sobre un eje' : ''}` : p.kind === 'eje y' ? `Corte de ${p.of.join(' y ')} con ${p.onAxis ? 'los dos ejes' : 'el eje Y'}` : `Corte de ${p.of.join(' y ')} con el eje X`

/** La letra más chica de las coordenadas que se acepta para tener dos columnas (pedido del usuario). */
const POINT_FS_MIN = 15

/**
 * Los puntos de corte en dos columnas. Sobre el dibujo (computador) el cajón se ciñe a su contenido. Bajo el dibujo
 * (celular) las columnas reparten el ancho y la letra de las coordenadas se achica hasta que la más larga quepa; si
 * tendría que bajar de 15 px, queda una sola columna.
 */
function PointsList({ count, children }: { count: number; children: ReactNode }) {
  const ref = useRef<HTMLOListElement>(null)
  useLayoutEffect(() => {
    const ol = ref.current
    if (!ol) return
    const fit = () => {
      const set = (cols: '1' | '2', fs: number | null) => {
        if (ol.dataset.cols !== cols) ol.dataset.cols = cols
        const now = ol.style.getPropertyValue('--gp-fs')
        const want = fs === null ? '' : `${fs}px`
        if (now !== want) want ? ol.style.setProperty('--gp-fs', want) : ol.style.removeProperty('--gp-fs')
      }
      if (ol.closest('.ws-tray-over') || count < 2) return set(count > 1 ? '2' : '1', null)
      const rows = [...ol.querySelectorAll<HTMLElement>(':scope > li')]
      const coords = rows.map((li) => li.querySelector<HTMLElement>('.gp-coord')).filter((c): c is HTMLElement => !!c)
      // Sin fórmulas dibujadas todavía no hay qué medir: se deja como está.
      if (!coords.length || !coords[0].querySelector('.katex')) return
      // Ancho de cada fórmula con la letra de siempre (1.3rem), calculado desde la letra que tiene ahora: sin quitarla
      // y volver a medir, que con otros redibujos en medio dejaba la letra grande.
      const base = parseFloat(getComputedStyle(document.documentElement).fontSize) * 1.3
      const now = parseFloat(getComputedStyle(coords[0]).fontSize) || base
      // Cada ficha mide su nombre más sus coordenadas (dos fórmulas seguidas).
      const width = (c: HTMLElement) => [...c.querySelectorAll<HTMLElement>('.katex')].reduce((w, k) => w + k.offsetWidth, 0)
      const need = Math.max(...coords.map(width)) * (base / now)
      // El ancho de una columna: la lista en dos, menos las asas, el espacio entre ellas y el relleno.
      const li = rows[0]
      const cs = getComputedStyle(li)
      const colGap = parseFloat(getComputedStyle(ol).columnGap) || 0
      const col = (ol.clientWidth - colGap) / 2
      const room = col - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - parseFloat(cs.columnGap) - (li.querySelector<HTMLElement>('.gp-use')?.offsetWidth ?? 0) - 2
      if (!(need > 0) || !(room > 0)) return
      const fs = Math.floor(base * Math.min(1, (room * 0.97) / need) * 2) / 2
      if (fs < POINT_FS_MIN) set('1', null)
      else set('2', fs < base ? fs : null)
    }
    fit()
    // Medidas sin transformaciones (el cajón entra con una escala). Las letras de KaTeX pueden llegar después.
    document.fonts?.ready.then(fit)
    // Se vuelve a medir si cambia el ancho del cajón o si una fórmula termina de dibujarse (KaTeX llega después).
    // Al cambiar solo la letra, el ancho de cada fórmula ya no vuelve a disparar: se compara con lo último medido.
    let last = ''
    const watch = new ResizeObserver(() => {
      const key = `${ol.clientWidth}|${[...ol.querySelectorAll<HTMLElement>('.katex')].length}`
      if (key === last) return
      last = key
      fit()
    })
    watch.observe(ol.parentElement ?? ol)
    ol.querySelectorAll<HTMLElement>(':scope > li > :first-child').forEach((el) => watch.observe(el))
    const drawn = new MutationObserver(() => {
      last = ''
      fit()
    })
    drawn.observe(ol, { childList: true, subtree: true })
    // El cajón entra con una animación y se acomoda en la bandeja después del primer cuadro: se mide de nuevo entonces.
    const pop = ol.closest('.tool-pop')
    const settle = () => fit()
    pop?.addEventListener('animationend', settle)
    const frame = requestAnimationFrame(() => requestAnimationFrame(settle))
    return () => {
      watch.disconnect()
      drawn.disconnect()
      pop?.removeEventListener('animationend', settle)
      cancelAnimationFrame(frame)
    }
  }, [count, children])
  return (
    <ol ref={ref} className="gp-points" data-cols={count > 1 ? 2 : 1}>
      {children}
    </ol>
  )
}

/** Lo que el Sólido le pasa a Plano para su vista «Región plana»: el conmutador, el eje (y su reflejo) y a dónde avisar la región. */
export interface SolidLink {
  views: ReactNode
  mirror?: { horizontal: boolean; c: number }
  axisPanel: ReactNode
  onRegion: (r: { top: string; bottom: string; from: string; to: string }) => void
}

export function PlaneMode({ solid }: { solid?: SolidLink } = {}) {
  const ns = solid ? 'solido-plano' : 'plano'

  const gr = useRef<GraphHandle>(null)
  const [rawEntries, setRawEntries] = useField<string>(ns, 'entries', JSON.stringify(START))
  const entries = useMemo(() => parseEntries(rawEntries), [rawEntries])
  const setEntries = (update: Entry[] | ((list: Entry[]) => Entry[])) => setRawEntries(JSON.stringify(typeof update === 'function' ? update(entries) : update))
  const nextId = useState(() => ({ current: Math.max(2, ...entries.map((e) => e.id)) + 1 }))[0]
  const curves = useMemo(() => entries.map((e) => compileRow(e.id, e.latex, e.color, e.visible)), [entries])
  const [fitted, setFitted] = useState<View>(() => autoView(curves))
  // La ventana que se ve (con el arrastre y el zoom), para calcular los puntos solo de lo visible.
  const [seen, setSeen] = useState<View>(fitted)

  const plotted = useMemo(
    () =>
      curves
        .filter((c) => c.visible && c.result.ok)
        .map((c) => ({ expr: c.result.ok ? c.result.expr : '', color: plotInk(c.color), label: `$${shown(c.latex, c.kind)}$`, inverse: c.kind === 'inv' })),
    [curves],
  )
  const points = useMemo(() => pointsOfInterest(curves, seen), [curves, seen])

  // Área entre dos curvas y = f(x), o entre una y el eje X.
  const funs = curves.map((c, i) => ({ c, n: i + 1 })).filter(({ c }) => c.kind === 'fun' && c.result.ok)
  const [top, setTop] = useField<number>(ns, 'top', solid ? 2 : 1)
  const [bottom, setBottom] = useField<number>(ns, 'bottom', solid ? 1 : 0) // 0 es el eje X
  const [from, setFrom] = useField<string>(ns, 'from', '0')
  const [to, setTo] = useField<string>(ns, 'to', '1')
  // El área entre dos curvas se enciende con Σ (apagada por defecto; clave nueva para que todos arranquen apagados).
  // Con una sola función el plano es solo el dibujo: sin área, sin barra de elementos ni lecturas.
  const [showArea, setShowArea] = useField<boolean>(ns, 'area', !!solid)
  const areaOn = showArea && funs.length >= 2
  // Los rectángulos de la suma de Riemann bajo el área: cuántos y si se ven.
  const [n, setN] = useField<number>(ns, 'n', solid ? 4 : 8)
  const [showRects, setShowRects] = useField<boolean>(ns, 'rects', !!solid)
  // Dónde se mide cada rectángulo; con el punto medio, una recta da el área exacta con cualquier n.
  // Siempre arranca en el punto medio (pedido del usuario): no se guarda entre visitas.
  const [rule, setRule] = useState<RiemannRule>('mid')
  const fTop = funs.find((q) => q.n === top) ?? funs[0]
  // La de abajo nunca es la misma de arriba (un estado guardado de otras funciones lo permitía: f − f = 0 daba miles de «cortes»).
  const fBottom = bottom === 0 ? null : (funs.find((q) => q.n === bottom && q.n !== fTop?.n) ?? null)
  const a = numberFrom(from)
  const b = numberFrom(to)
  // Con el Sólido, las dos curvas de la región se reflejan sobre el eje de giro.
  const drawn = useMemo(() => {
    const ids = solid ? [fTop?.c.id, fBottom?.c.id] : []
    const shownIds = curves.filter((c) => c.visible && c.result.ok).map((c) => c.id)
    return plotted.map((p, i) => ({ ...p, reflect: ids.includes(shownIds[i]) }))
  }, [plotted, curves, solid, fTop, fBottom])
  // Avisa al Sólido de la región elegida: él la gira en 3D.
  const topLatex = fTop?.c.latex
  const bottomLatex = fBottom ? fBottom.c.latex : '0'
  useEffect(() => {
    if (solid && topLatex && a !== null && b !== null && b > a) solid.onRegion({ top: topLatex, bottom: bottomLatex, from: from, to: to })
  }, [topLatex, bottomLatex, from, to]) // eslint-disable-line react-hooks/exhaustive-deps
  // Qué límite se está escribiendo: ese muestra su texto completo; el otro, 2 decimales.
  const [editing, setEditing] = useState<'a' | 'b' | null>(null)
  const areaProblem = !fTop ? 'Escribe al menos una función y = f(x).' : a === null || b === null ? 'Escribe los dos límites como números (por ejemplo 0, 2 o pi/2).' : !(b > a) ? 'El límite de arriba debe ser mayor que el de abajo.' : null
  const area = useMemo(() => {
    if (areaProblem || !fTop || a === null || b === null) return null
    const f = evaluator(fTop.c)!
    const g = fBottom ? evaluator(fBottom.c)! : () => 0
    const value = areaBetween(f, g, a, b)
    return Number.isFinite(value) ? value : null
  }, [areaProblem, fTop, fBottom, a, b])
  const region = useMemo(() => {
    if (!areaOn || areaProblem || area === null || !fTop || !fTop.c.result.ok || a === null || b === null) return []
    // En el dibujo, el decimal (el exacto está en la lectura de la leyenda): «A ≈ 1.33», o «A = 2» si es entero.
    return [{ a, b, top: fTop.c.result.expr, bottom: fBottom && fBottom.c.result.ok ? fBottom.c.result.expr : '0', color: '#f5b7b1', label: `A ${isWhole(area) ? '=' : '≈'} ${num(area)}` }]
  }, [areaOn, areaProblem, area, fTop, fBottom, a, b])

  // A lo sumo 80 rectángulos: se calcula en cada dibujo, sin memorizar.
  const riemann = region.length && area !== null && fTop && a !== null && b !== null ? riemannStrips(evaluator(fTop.c)!, fBottom ? evaluator(fBottom.c)! : () => 0, a, b, n, rule) : null

  // Qué dice el rótulo del área en el dibujo (4 decimales, pedido del usuario 2026-12-05): el área completa (fija) o
  // la suma de los rectángulos a la vista, que cambia con n y con la regla.
  const [areaRead, setAreaRead] = useField<string>(ns, 'read', 'exact')
  const readSum = areaRead === 'sum' && showRects && !!riemann
  const regionShown = region.length && area !== null
    ? [{ ...region[0], label: readSum ? `Σ ≈ ${riemann!.sum.toFixed(4)}` : `A ${isWhole(area) ? '=' : '≈'} ${isWhole(area) ? Math.round(area) : area.toFixed(4)}` }]
    : region

  // Los cortes de las dos curvas del área en lo que se ve: el asa se pega a ellos y cada tramo se puede elegir.
  const cuts = useMemo(() => {
    if (!fTop) return []
    const g = fBottom ? evaluator(fBottom.c)! : () => 0
    return intersections(evaluator(fTop.c)!, g, seen[0], seen[1])
  }, [fTop, fBottom, seen])
  // A lo más 12 tramos, los más cercanos al centro de lo que se ve.
  const pairs = useMemo(() => {
    const mid = (seen[0] + seen[1]) / 2
    return cutPairs(cuts)
      .map((p) => ({ p, d: Math.abs((p[0] + p[1]) / 2 - mid) }))
      .sort((u, v) => u.d - v.d)
      .slice(0, 12)
      .map(({ p }) => p)
      .sort((u, v) => u[0] - v[0])
  }, [cuts, seen])

  /**
   * Σ: encender el área. Elige sola las dos curvas (las primeras que se cortan dos veces en una ventana amplia), cuál va
   * arriba, el tramo [a, b] entre cortes más cercano al origen y 4 rectángulos a la vista. Después todo se puede cambiar.
   */
  // Apagar el área lleva consigo el rótulo dinámico: al volver a encenderla, el rótulo dice el área completa.
  const areaOff = () => {
    setShowArea(false)
    setAreaRead('exact')
  }
  /** Elige solas las dos curvas, cuál va arriba y el tramo [a, b] entre sus cortes reales (sin tocar n ni los rectángulos). */
  const autoPick = () => {
    const w = seen[1] - seen[0]
    const pick = autoRegion(
      funs.map(({ n, c }) => ({ n, f: evaluator(c)! })),
      seen[0] - w,
      seen[1] + w,
    )
    if (pick) {
      setTop(pick.top)
      setBottom(pick.bottom)
      if (pick.range) {
        setFrom(limitText(pick.range[0]))
        setTo(limitText(pick.range[1]))
      }
    }
  }
  // Con Σ encendida, al añadir o cambiar una función los límites vuelven a los cortes reales de las curvas (antes se
  // quedaban con los de las funciones anteriores). Al abrir la página no se pisan los límites guardados; moverlos a
  // mano tampoco cambia la firma.
  const funSig = funs.map(({ n, c }) => `${n}:${c.result.ok ? c.result.expr : ''}`).join('|')
  const lastSig = useRef(funSig)
  useEffect(() => {
    if (funSig === lastSig.current) return
    lastSig.current = funSig
    if (areaOn) autoPick()
  }, [funSig, areaOn]) // eslint-disable-line react-hooks/exhaustive-deps
  const toggleArea = () => {
    if (showArea) return areaOff()
    if (funs.length < 2) return
    autoPick()
    setN(4)
    setShowRects(true)
    setShowArea(true)
  }

  // Los valores exactos (√2, π/4, 4/3…): al instante los que reconoce JS; los demás llegan de SymPy en segundo plano.
  const exprOf = (k: number | undefined) => {
    const c = k ? curves[k - 1] : undefined
    return c && c.kind === 'fun' && c.result.ok ? c.result.expr : null
  }
  const asks = points.map((p): CutAsk | null => {
    const f = exprOf(p.of[0])
    if (!f) return null
    if (p.kind === 'eje y') return { f, g: '0', x: 0, y: p.y, at: '0' }
    const g = p.kind === 'corte' ? exprOf(p.of[1]) : '0'
    return g ? { f, g, x: p.x, y: p.y } : null
  })
  const exactPts = useExactPoints(points, asks)
  /** La forma exacta de un corte en x (de la lista de puntos si está; si no, la que reconoce JS). */
  const exactX = (x: number): Exact | null => {
    const i = points.findIndex((p) => Math.abs(p.x - x) < 1e-6 * Math.max(1, Math.abs(x)))
    return (i >= 0 ? exactPts[i].x : null) ?? exactOf(x)
  }
  // El área de la leyenda y del rótulo va solo en decimales (4 cifras, pedido del usuario 2026-12-05): sin exacto.
  /** Una coordenada exacta, o «≈ 0.74» si no tiene forma cerrada. */
  const coord = (e: Exact | null, v: number) => e?.tex ?? `\\approx ${num(v)}`
  const setLimits = (p: number, q: number) => {
    setFrom(limitText(Math.min(p, q)))
    setTo(limitText(Math.max(p, q)))
    setShowArea(true)
  }
  // Mover un límite con el asa, el toque o los botones: si pasa al otro, se intercambian (a queda siempre a la izquierda).
  const moveLimit = (which: 'a' | 'b', x: number) => {
    const other = which === 'a' ? b : a
    if (other === null) (which === 'a' ? setFrom : setTo)(limitText(x))
    else setLimits(x, other)
  }
  // El paso de − / +: la décima parte del ancho que se ve, redondeada (1, 2 o 5 por una potencia de 10).
  const step = useMemo(() => {
    const raw = (seen[1] - seen[0]) / 20
    const p = Math.pow(10, Math.floor(Math.log10(raw)))
    const m = raw / p
    return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p
  }, [seen])

  useGraphAgent({
    id: 'graficar-plano',
    title: 'Graficar: plano',
    statement: plotted.length ? plotted.map((c) => c.label.replace(/^\$|\$$/g, '')).join(',\\quad ') : 'y=f(x)',
    method: 'Gráfica de funciones en el plano',
    lines: [],
    extra: `LA PERSONA ESTÁ EN LA CALCULADORA «GRAFICAR», modo plano. ${points.length ? `Puntos visibles: ${points.slice(0, 8).map((p) => `(${num(p.x)}, ${num(p.y)})`).join('; ')}.` : 'No hay cortes visibles.'}${area !== null ? ` Área calculada: ${num(area)}.` : ''}`,
  })

  // Cada fila tiene su nombre: el que ya trae o el siguiente libre. La tecla «f()» escribe «f(x)=» (x en función de y se escribe a mano: «f(y)=»).
  const taken = new Set(entries.map((e) => nameOf(e.latex)))
  const free = NAMES.filter((n) => !taken.has(n))
  const rows: InputRow[] = entries.map((e, i) => {
    const c = curves[i]
    const name = nameOf(e.latex) ?? free.shift() ?? 'f'
    return {
      leads: [`${name}(x)=`],
      id: e.id,
      latex: e.latex,
      color: plotInk(e.color),
      visible: e.visible,
      label: `Función ${i + 1}`,
      error: !e.latex.trim() || c.result.ok ? undefined : c.result.error,
      hint: c.kind === 'inv' && c.result.ok ? 'x en función de y: no cuenta para los cortes ni el área.' : undefined,
    }
  })
  const edit = (id: number, change: Partial<Entry>) => setEntries((list) => list.map((e) => (e.id === id ? { ...e, ...change } : e)))
  // La proporción real del dibujo: con ella, la vista inicial encuadra los cortes sin deformarse.
  const aspect = useRef<number | undefined>(undefined)
  // Por defecto la vista encuadra los cortes; con los elementos de integración a la vista, encuadra los rectángulos
  // y los límites a y b.
  // El encuadre sigue a la región del área mientras esté encendida, se vean o no los rectángulos: el ojo de los
  // rectángulos no mueve la vista (pedido del usuario). Solo Σ (encender o apagar el área) cambia el foco.
  const onElements = !!(riemann && riemann.strips.length && a !== null && b !== null)
  const fit = () => {
    const v = onElements && solid?.mirror ? mirroredView(riemann!.strips, a!, b!, aspect.current, [evaluator(fTop!.c)!, fBottom ? evaluator(fBottom.c)! : () => 0], solid.mirror) : onElements ? elementsView(riemann!.strips, a!, b!, aspect.current, [evaluator(fTop!.c)!, fBottom ? evaluator(fBottom.c)! : () => 0]) : autoView(curves, aspect.current)
    setFitted(v)
    setSeen(v)
  }
  // Al mostrar u ocultar los elementos, la vista cambia de encuadre (no al arrastrar las asas ni al cambiar n).
  const firstFrame = useRef(true)
  useEffect(() => {
    if (firstFrame.current) {
      firstFrame.current = false
      return
    }
    fit()
  }, [onElements]) // eslint-disable-line react-hooks/exhaustive-deps
  // Con el Sólido, otro eje de giro cambia el reflejo: la vista lo vuelve a encuadrar.
  const axisKey = solid?.mirror ? `${solid.mirror.horizontal}:${solid.mirror.c}` : ''
  const lastAxis = useRef(axisKey)
  useEffect(() => {
    if (axisKey === lastAxis.current) return
    lastAxis.current = axisKey
    fit()
  }, [axisKey]) // eslint-disable-line react-hooks/exhaustive-deps
  const onAspect = (a: number) => {
    if (aspect.current && Math.abs(a - aspect.current) / aspect.current < 0.04) return
    aspect.current = a
    // Solo si la persona no ha movido ni acercado la vista.
    if (seen.join() === fitted.join()) fit()
  }

  const tools = (
    <Tools
      corner={<ZoomCorner2D graph={gr} onFit={fit} />}
      strip={
        riemann && area !== null ? (
          <ElementsSelector
            n={n}
            onN={(v) => {
              setN(v)
              setShowRects(true)
            }}
            shown={showRects}
            onShown={(on) => {
              setShowRects(on)
              // Sin rectángulos a la vista no hay suma que leer: el rótulo vuelve al área completa.
              if (!on) setAreaRead('exact')
            }}
            many={n === 1 ? 'rectángulo' : 'rectángulos'}
            icon="bars"
            sum={riemann.sum}
            exact={area}
            decimals={4}
            exactLabel="Área"
            rule={rule}
          />
        ) : undefined
      }
      lead={
        <>
          {solid?.views}
          <ToolMenu size="sm" icon="pin" label="Puntos de corte" badge={points.length || undefined} title="Puntos" >
            {points.length ? <p className="gp-points-head">Puntos de corte</p> : null}
            {points.length ? (
              <PointsList count={points.length}>
                {points.map((p, i) => (
                  <li key={i} data-tip={meet({ ...p, of: p.of.map((k) => letterOf(curves[k - 1]?.latex, k)) })}>
                    {/* La ficha: solo el punto EXACTO (√2, π/4, 4/3…), sin su decimal (ocupaba espacio, pedido del usuario 2026-12-05); las asas a y b.
                        Qué se corta va en el globo y para el lector de pantalla. */}
                    {/* El nombre P₁ al 70 % de las coordenadas y su número como subíndice: lo que importa son las coordenadas. */}
                    <span className="gp-coord">
                      <span className="gp-pt">
                        <Tex>{`P_{${i + 1}}`}</Tex>
                      </span>
                      <Tex>{`\\left(${coord(exactPts[i].x, p.x)},\\ ${coord(exactPts[i].y, p.y)}\\right)`}</Tex>
                    </span>
                    <span className="visually-hidden">{meet({ ...p, of: p.of.map((k) => letterOf(curves[k - 1]?.latex, k)) })}</span>
                    {fTop && (
                      <span className="gp-use">
                        {(['a', 'b'] as const).map((w) => (
                          <button key={w} type="button" className="gp-handle" aria-label={`Usar x = ${num2(p.x)} como ${w}`} data-tip={`Usar como ${w}`} onClick={() => moveLimit(w, p.x)}>
                            <i>{w}</i>
                          </button>
                        ))}
                      </span>
                    )}
                  </li>
                ))}
              </PointsList>
            ) : (
              <p className="muted">No hay cortes dentro de la ventana. Acércate, aléjate o ajusta la vista.</p>
            )}
          </ToolMenu>
          <span>
            <Tool size="sm" icon="sigma" label={funs.length < 2 ? 'Escribe dos funciones para ver el área' : showArea ? 'Apagar el área entre las curvas' : 'Encender el área entre las curvas'} pressed={areaOn} disabled={funs.length < 2} onClick={toggleArea} />
          </span>
          {/* Sin Σ, la columna solo lleva los puntos y Σ: el área y su rótulo aparecen al encenderla. */}
          {areaOn && (
            <>
          <ToolMenu size="sm" icon="riemann" label="Área entre curvas" pressed={region.length > 0} disabled={funs.length < 2} title="Área entre curvas" show={{ on: areaOn, onChange: (on) => (on ? toggleArea() : areaOff()), label: areaOn ? 'Ocultar el área' : 'Mostrar el área' }}>
            {/* Fila 1: qué curva va arriba y cuál abajo (por su letra y su color), ⇅ y la regla de los rectángulos. */}
            <div className="gp-pick">
              <fieldset className="gp-curves" aria-label="Arriba">
                <span className="gp-dir" data-tip="Arriba">
                  <Icon name="up" size={18} />
                </span>
                {funs.map(({ n, c }) => (
                  <button key={n} type="button" className="gp-curve" aria-pressed={fTop?.n === n} aria-label={`Arriba: ${letterOf(c.latex, n)}`} data-tip={`Arriba: ${letterOf(c.latex, n)}`} onClick={() => setTop(n)}>
                    <i style={{ background: paint(plotInk(c.color)) }} aria-hidden="true" />
                    <Tex>{letterOf(c.latex, n)}</Tex>
                  </button>
                ))}
              </fieldset>
              <fieldset className="gp-curves" aria-label="Abajo">
                <span className="gp-dir" data-tip="Abajo">
                  <Icon name="down" size={18} />
                </span>
                <button type="button" className="gp-curve" aria-pressed={!fBottom} aria-label="Abajo: el eje X" data-tip="Abajo: el eje X" onClick={() => setBottom(0)}>
                  <i className="gp-axis" aria-hidden="true" />
                  <Tex>{'y=0'}</Tex>
                </button>
                {funs
                  .filter(({ n }) => n !== fTop?.n)
                  .map(({ n, c }) => (
                    <button key={n} type="button" className="gp-curve" aria-pressed={fBottom?.n === n} aria-label={`Abajo: ${letterOf(c.latex, n)}`} data-tip={`Abajo: ${letterOf(c.latex, n)}`} onClick={() => setBottom(n)}>
                      <i style={{ background: paint(plotInk(c.color)) }} aria-hidden="true" />
                      <Tex>{letterOf(c.latex, n)}</Tex>
                    </button>
                  ))}
              </fieldset>
              <button
                type="button"
                className="pop-icon"
                aria-label="Intercambiar arriba y abajo"
                data-tip="Intercambiar arriba y abajo"
                disabled={!fTop || !fBottom}
                onClick={() => {
                  if (!fTop || !fBottom) return
                  setTop(fBottom.n)
                  setBottom(fTop.n)
                }}
              >
                <Icon name="swap" size={22} />
              </button>
              {/* En la misma fila: dónde se mide la altura de cada rectángulo (punto medio por defecto). */}
              <div className="gp-rule">
                <span className="gp-pairs-mark" data-tip="Altura de cada rectángulo">
                  <Icon name="bars" size={18} />
                </span>
                <RuleSelector
                  rule={rule}
                  onRule={(r) => {
                    setRule(r)
                    setShowRects(true)
                  }}
                />
              </div>
            </div>
            {/* Fila 2: los límites a y b y, al lado, los tramos entre cortes que los fijan de un toque. */}
            <div className="gp-range">
              {/* a y b van juntos: si no caben al lado de los tramos, bajan los dos a la fila siguiente. */}
              <div className="gp-ab">
              {(['a', 'b'] as const).map((which) => {
                const value = which === 'a' ? a : b
                const text = which === 'a' ? from : to
                const set = which === 'a' ? setFrom : setTo
                return (
                  <div key={which} className="gp-limit">
                    <label htmlFor={`gp-${which}`} className="gp-handle" data-tip={which === 'a' ? 'Desde x =' : 'Hasta x ='}>
                      <i>{which}</i>
                      <span className="visually-hidden">{which === 'a' ? 'Desde' : 'Hasta'} x =</span>
                    </label>
                    <div className="gp-stepper">
                      <IconButton icon="minus" label={`Bajar ${which} en ${num(step)}`} onClick={() => value !== null && moveLimit(which, stepped(value, step, -1))} />
                      {/* Se muestra con 2 decimales; al editar, el valor completo (el guardado no se redondea). */}
                      <input
                        id={`gp-${which}`}
                        value={editing === which ? text : shortLimit(text)}
                        onFocus={() => setEditing(which)}
                        onBlur={() => setEditing(null)}
                        onChange={(e) => set(e.target.value)}
                        inputMode="decimal"
                      />
                      <IconButton icon="plus" label={`Subir ${which} en ${num(step)}`} onClick={() => value !== null && moveLimit(which, stepped(value, step, 1))} />
                    </div>
                  </div>
                )
              })}
              </div>
              {pairs.length ? (
                <div className="gp-pairs" role="group" aria-label="Entre dos cortes">
                  <span className="gp-pairs-mark" data-tip="Entre dos cortes">
                    <Icon name="pin" size={18} />
                  </span>
                  {pairs.map(([p, q]) => (
                    <button key={`${p}-${q}`} type="button" className="btn btn-sm" aria-label={`De ${num2(p)} a ${num2(q)}`} aria-pressed={a !== null && b !== null && Math.abs(a - p) < 1e-6 && Math.abs(b - q) < 1e-6} onClick={() => setLimits(p, q)}>
                      {/* Los tramos se leen exactos: son cortes. Los campos a y b, que se teclean, van en decimal. */}
                      <Tex>{`[${coord(exactX(p), p)},\\ ${coord(exactX(q), q)}]`}</Tex>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="muted gp-note">No se cortan dos veces aquí: aleja la vista.</p>
              )}
            </div>
            {/* El área ya se lee en el dibujo y en la leyenda: aquí solo un problema, si lo hay, y el anuncio para el lector de pantalla. */}
            {areaProblem || area === null ? (
              <p className="muted gp-note" role="status">
                {areaProblem ?? 'Con estas funciones no se pudo calcular el área en ese intervalo.'}
              </p>
            ) : (
              <p className="visually-hidden" role="status">
                Área: {num(area)}
              </p>
            )}
          </ToolMenu>
          <ToolMenu size="sm" icon="areaRead" label="Área" pressed={areaOn && areaRead === 'sum'} disabled={!areaOn} title="Rótulo del área">
            <p className="gp-points-head">Rótulo del área en el dibujo</p>
            <span className="els-rule gp-read" role="radiogroup" aria-label="Qué dice el rótulo del área">
              <button type="button" role="radio" aria-checked={areaRead !== 'sum'} onClick={() => setAreaRead('exact')}>
                <Icon name="integral" size={18} />
                <span>Área completa</span>
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={areaRead === 'sum'}
                onClick={() => {
                  setAreaRead('sum')
                  setShowRects(true)
                }}
              >
                <Icon name="bars" size={18} />
                <span>Suma de rectángulos</span>
              </button>
            </span>
          </ToolMenu>
            </>
          )}
        </>
      }
    />
  )

  return (
    <Workspace
      match
      tools={tools}
      stage={
        <Graph
          fill
          bare
          handle={gr}
          curves={drawn}
          mirror={areaOn && region.length ? solid?.mirror : undefined}
          view={fitted ?? DEFAULT_VIEW}
          regions={regionShown}
          rects={showRects && riemann ? riemann.strips : undefined}
          marks={points.map((p) => ({ x: p.x, y: p.y }))}
          onMark={fTop ? (i) => moveLimit(limitFor(points[i].x, a, b), points[i].x) : undefined}
          limits={region.length && a !== null && b !== null ? { a, b, snap: [...cuts, ...points.map((p) => p.x), 0], onMove: moveLimit } : undefined}
          onView={setSeen}
          onAspect={onAspect}
        />
      }
    >
      <WsSection
        title="Funciones"
        hint="Toca una fila para escribir en ella; el teclado es de todas."
        action={
          <IconButton
            icon="fnAdd"
            className="btn ws-add"
            label="Añadir otra función"
            onClick={() => {
              const id = nextId.current++
              setEntries((list) => [...list, { id, latex: '', color: freeColor(list.map((e) => e.color)), visible: true }])
            }}
          />
        }
      >
        <GraphInputs
          rows={rows}
          vars={['x', 'y']}
          onLatex={(id, latex) => edit(id, { latex })}
          onToggle={(id) => edit(id, { visible: !entries.find((e) => e.id === id)!.visible })}
          onRemove={(id) => setEntries((list) => list.filter((e) => e.id !== id))}
        />
      </WsSection>
      {solid?.axisPanel}
    </Workspace>
  )
}
