/* Graficar › Sólido de revolución: una región entre dos curvas cualesquiera, girada sobre el eje que se elija. */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Vector2 } from 'three'
import { Graph } from '../components/Graph'
import type { GraphHandle } from '../components/Graph'
import { useGraphAgent } from '../components/graph-agent'
import { runPython } from '../components/pyrun'
import { GraphInputs } from '../components/GraphInputs'
import type { InputRow } from '../components/GraphInputs'
import { Icon } from '../components/Icon'
import { Stage3D } from '../components/Stage3D'
import type { CameraPose, Stage3DHandle } from '../components/Stage3D'
import { ViewTools3D, ZoomCorner2D, ZoomCorner3D } from '../components/StageKit'
import { Tex } from '../components/Tex'
import { ViewsPanel, useViews } from '../components/ViewsPanel'
import type { Figure } from '../components/ViewsPanel'
import { ElementsSelector, IconChoice, IconToggle, Slider, StageMessage, Swatch, Tool, ToolMenu, Tools, ViewSwitch, Workspace, WsSection } from '../components/Workspace'
import { exactOf, fmtRead, withApprox } from '../engine/util'
import { exactScript, parseExact } from '../graph/exact'
import { fn1, numberFrom, rhs, swapVariable } from '../graph/expressions'
import { useField } from '../graph/persist'
import { PlaneMode } from './Graficar'
import { outline } from '../graph/meshes'
import { intersections } from '../graph/numeric'
import type { View } from '../graph/plane'
import { revolve, riemannVolume } from '../graph/revolution'
import type { AxisSpec, MethodName, Region, Variable } from '../graph/revolution'
import { INITIAL_VIEW, revolutionContent } from '../graph/revolutionContent'
import type { Colors, SolidView } from '../graph/revolutionContent'
import type { Palette } from '../solid/scene'

const METHOD: Record<MethodName, { name: string; element: string; many: string }> = {
  discos: { name: 'Discos', element: 'un disco', many: 'discos' },
  arandelas: { name: 'Arandelas', element: 'una arandela', many: 'arandelas' },
  capas: { name: 'Capas cilíndricas', element: 'una capa', many: 'capas' },
}

const COLORS: [Colors, string, ReactNode][] = [
  ['partes', 'Color por superficie', <Swatch key="p" kind="parts" />],
  ['fondo', 'Color por distancia al eje', <Swatch key="f" kind="depth" />],
  ['uno', 'Un solo color', <Swatch key="u" kind="flat" />],
]

const AXES: [AxisSpec['kind'], string, string][] = [
  ['x', 'Eje X', 'x'],
  ['y', 'Eje Y', 'y'],
  ['h', 'Recta y = k', 'y=k'],
  ['v', 'Recta x = k', 'x=k'],
]

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const num = (v: number) => fmtRead(v)

/** Una ventana del plano que muestra la región y el eje, con la forma del dibujo. */
function viewOf(region: Region | null, axis: { horizontal: boolean; c: number } | null): View {
  if (!region) return [-1, 3, -1.3, 1.3]
  const pts = outline(region)
  let [x0, x1, y0, y1] = [Math.min(...pts.map((p) => p[0]), 0), Math.max(...pts.map((p) => p[0]), 0), Math.min(...pts.map((p) => p[1]), 0), Math.max(...pts.map((p) => p[1]), 0)]
  if (axis) {
    if (axis.horizontal) {
      y0 = Math.min(y0, axis.c)
      y1 = Math.max(y1, axis.c)
    } else {
      x0 = Math.min(x0, axis.c)
      x1 = Math.max(x1, axis.c)
    }
  }
  const padX = Math.max((x1 - x0) * 0.12, 0.3)
  const padY = Math.max((y1 - y0) * 0.12, 0.3)
  x0 -= padX
  x1 += padX
  y0 -= padY
  y1 += padY
  const aspect = 760 / 440
  const cx = (x0 + x1) / 2
  const cy = (y0 + y1) / 2
  let w = x1 - x0
  let h = y1 - y0
  if (w / h < aspect) w = h * aspect
  else h = w / aspect
  return [cx - w / 2, cx + w / 2, cy - h / 2, cy + h / 2]
}

export function SolidMode() {
  const [variable, setVariable] = useField<Variable>('solido', 'variable', 'x')
  const [top, setTop] = useField<string>('solido', 'top', 'f(x)=\\sqrt{x}')
  const [bottom, setBottom] = useField<string>('solido', 'bottom', 'g(x)=x^{2}')
  const [from, setFrom] = useField<string>('solido', 'from', '0')
  const [to, setTo] = useField<string>('solido', 'to', '1')
  const [axisKind, setAxisKind] = useField<AxisSpec['kind']>('solido', 'axisKind', 'x')
  const [k, setK] = useField<string>('solido', 'k', '0')
  const [exact, setExact] = useState<{ state: 'idle' | 'running' | 'done' | 'error'; text: string; volume?: string; area?: string }>({ state: 'idle', text: '' })
  const [view, setView] = useState<SolidView>(INITIAL_VIEW)
  const [turning, setTurning] = useState(false)
  const frame = useRef(0)
  const [tab, setTab] = useState<'3d' | 'plano'>('3d')
  const s3 = useRef<Stage3DHandle>(null)
  const gr = useRef<GraphHandle>(null)

  const ft = useMemo(() => fn1(top, variable), [top, variable])
  const fb = useMemo(() => fn1(bottom.trim() ? bottom : '0', variable), [bottom, variable])
  const a = numberFrom(from)
  const b = numberFrom(to)
  const kValue = numberFrom(k)
  const axis = useMemo<AxisSpec | null>(() => (axisKind === 'x' || axisKind === 'y' ? { kind: axisKind } : kValue === null ? null : { kind: axisKind, k: kValue }), [axisKind, kValue])

  const region = useMemo<Region | null>(() => {
    if (!ft.ok || !fb.ok || a === null || b === null) return null
    return { variable, from: a, to: b, hi: ft.f, lo: fb.f, hiTex: rhs(top), loTex: rhs(bottom.trim() ? bottom : '0') }
  }, [ft, fb, a, b, variable, top, bottom])
  const rev = useMemo(() => (region && axis ? revolve(region, axis) : null), [region, axis])

  const problems = [
    !ft.ok && top.trim() ? `Curva de arriba: ${ft.error}` : !top.trim() ? 'Escribe la curva de arriba.' : null,
    !fb.ok ? `Curva de abajo: ${fb.error}` : null,
    a === null || b === null ? 'Escribe los dos límites como números (por ejemplo 0, 2 o pi/2).' : null,
    (axisKind === 'h' || axisKind === 'v') && kValue === null ? 'Escribe el valor de k de la recta de giro.' : null,
    rev?.error ?? null,
  ].filter(Boolean) as string[]

  const swap = (v: Variable) => {
    if (v === variable) return
    setTop(swapVariable(top, variable, v))
    setBottom(swapVariable(bottom, variable, v))
    setVariable(v)
    // Un eje que ahora haría franjas del otro tipo sigue siendo válido: solo cambia el método.
  }
  const between = () => {
    if (!ft.ok || !fb.ok) return
    const cuts = intersections(ft.f, fb.f, -12, 12)
    if (cuts.length >= 2) {
      setFrom(String(Number(cuts[0].toFixed(6))))
      setTo(String(Number(cuts[cuts.length - 1].toFixed(6))))
    }
  }

  const geometry = useMemo(() => {
    if (!axis) return null
    const horizontal = axis.kind === 'x' || axis.kind === 'h'
    return { horizontal, c: axis.kind === 'h' || axis.kind === 'v' ? axis.k : 0 }
  }, [axis])
  const planeView = useMemo(() => viewOf(region, geometry), [region, geometry])
  const ready = !!region && !!rev && !rev.error && !!axis
  const info = ready ? METHOD[rev.method] : null

  // Lo que se dibuja en 3D: cambia de identidad solo cuando cambia algo de verdad.
  const live = useCallback((p: Palette, res: Vector2) => (ready ? revolutionContent(region, axis, rev, view, p, res) : null), [ready, region, axis, rev, view])
  const paper = useCallback((p: Palette) => (ready ? revolutionContent(region, axis, rev, { ...view, pure: false, xray: false, show: { region: false, solid: true, slices: false, element: false }, angle: 360 }, p, new Vector2(1000, 750)) : null), [ready, region, axis, rev, view])
  // Tres figuras didácticas para el libro de ejercicios: el elemento al girar (con R y r), el sólido como suma de
  // elementos y el mismo sólido cortado. Siempre sobre papel y con la región y el eje que se escribieron.
  const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
  const figures = useMemo<Figure[]>(() => {
    if (!ready || !info) return []
    const shot = (v: Partial<SolidView>) => (p: Palette) => revolutionContent(region, axis, rev, { ...INITIAL_VIEW, pure: false, xray: false, ...v }, p, new Vector2(1000, 750))
    return [
      { id: 'rayosx', name: 'Rayos-x', camera: 'frente', build: shot({ angle: 360, xray: true, show: { region: true, solid: true, slices: true, element: false } }) },
      { id: 'elemento', name: cap(info.element), camera: 'iso-se', build: shot({ angle: 360, pos: 0.5, radii: rev.method !== 'capas', show: { region: true, solid: false, slices: false, element: true } }) },
      { id: 'suma', name: `Suma de ${info.many}`, camera: 'iso-se', build: shot({ angle: 270, n: 12, gap: 0, show: { region: false, solid: false, slices: true, element: false } }) },
      { id: 'cortado', name: 'Sólido cortado', camera: 'iso-se', build: shot({ angle: 270, colors: 'partes', show: { region: false, solid: true, slices: false, element: false } }) },
    ]
  }, [ready, info, region, axis, rev])
  const fitKey = `${variable}|${top}|${bottom}|${from}|${to}|${axisKind}|${k}`

  // Giro animado, como en el laboratorio del Final Boss.
  const stop = () => cancelAnimationFrame(frame.current)
  useEffect(() => stop, [])
  const trace = () => {
    stop()
    if (calm()) return setView((v) => ({ ...v, angle: 360 }))
    const started = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - started) / 1600)
      setView((v) => ({ ...v, angle: Math.round(360 * (1 - (1 - t) ** 3)) }))
      if (t < 1) frame.current = requestAnimationFrame(tick)
    }
    setView((v) => ({ ...v, angle: 0, pure: false }))
    frame.current = requestAnimationFrame(tick)
  }
  // Cierra el cajón o el deslizador que esté abierto: la barra de abajo vuelve a ser la de los elementos de integración.
  const closeMenus = () => window.dispatchEvent(new CustomEvent('ci-tool-open', { detail: 'none' }))
  const set = (change: Partial<SolidView>) => {
    stop()
    setView((v) => ({ ...v, ...change }))
  }
  // Rayos-x: la cámara pasa de frente al plano de la región y, al salir, vuelve a donde estaba.
  const beforeXray = useRef<CameraPose | null>(null)
  const toggleXray = () => {
    if (!view.xray) {
      beforeXray.current = s3.current?.pose() ?? null
      s3.current?.setView('frente')
      set({ xray: true, pure: false, show: { ...view.show, slices: view.show.element ? view.show.slices : true, solid: true } })
    } else {
      if (beforeXray.current) s3.current?.restore(beforeXray.current)
      set({ xray: false })
    }
  }
  const show = (change: Partial<SolidView['show']>) => set({ pure: false, show: { ...view.show, ...change } })

  const rows: InputRow[] = [
    { id: 1, latex: top, color: '#1f5fa8', visible: true, label: variable === 'x' ? 'Curva de arriba, y = f(x)' : 'Curva de la derecha, x = f(y)', leads: [`f(${variable})=`], error: ft.ok || !top.trim() ? undefined : ft.error },
    { id: 2, latex: bottom, color: '#c0392b', visible: true, label: variable === 'x' ? 'Curva de abajo, y = g(x)' : 'Curva de la izquierda, x = g(y)', leads: [`g(${variable})=`], error: fb.ok ? undefined : fb.error },
  ]
  const edit = (id: number, latex: string) => (id === 1 ? setTop(latex) : setBottom(latex))

  const sum = ready ? riemannVolume(rev, view.n) : NaN
  // El volumen y el área exactos: los de SymPy si ya llegaron; si no, los que reconoce JS (8π/15, 4/3…).
  const quickV = ready ? exactOf(rev.volume) : null
  const quickA = ready ? exactOf(rev.area) : null
  const volTex = (exact.state === 'done' && exact.volume) || quickV?.tex || null
  const areaTex = (exact.state === 'done' && exact.area) || quickA?.tex || null
  const volPlain = quickV?.plain ?? null
  const areaPlain = quickA?.plain ?? null
  const axisText = axisKind === 'x' ? 'el eje X' : axisKind === 'y' ? 'el eje Y' : axisKind === 'h' ? `la recta y = ${k}` : `la recta x = ${k}`
  const plain = (latex: string, f: typeof ft) => (f.ok ? f.expr.replace(/\*/g, '·') : rhs(latex))
  const facts = ready
    ? [
        `Región: entre ${variable === 'x' ? 'y' : 'x'} = ${plain(top, ft)} y ${variable === 'x' ? 'y' : 'x'} = ${plain(bottom.trim() ? bottom : '0', fb)}`,
        `${variable} de ${num(rev.from)} a ${num(rev.to)}`,
        `Giro sobre ${axisText}`,
        `Método: ${info!.name}`,
        `Volumen: ${volPlain ?? `≈ ${num(rev.volume)}`}${volPlain ? ` ≈ ${num(rev.volume)}` : ''}`,
        `Área de la región: ${areaPlain ?? `≈ ${num(rev.area)}`}${areaPlain ? ` ≈ ${num(rev.area)}` : ''}`,
      ]
    : []
  const signature = `${fitKey}|${view.colors}`
  // Las imágenes se piden desde «Vistas del dibujo» (computador) o desde su sección (celular).
  const pictures = useViews({ build: paper, signature, name: 'solido-de-revolucion', title: 'Sólido de revolución', facts, figures, skip: ['iso-so'] })
  const imagesRef = useRef<HTMLDivElement>(null)
  const askImages = () => {
    pictures.generate()
    // La sección aparece al haber imágenes: se lleva a la vista cuando ya está.
    setTimeout(() => imagesRef.current?.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' }), 400)
  }

  // El valor exacto con SymPy: es el mismo plan de integral, resuelto en Python. Se borra cuando cambia lo escrito.
  const exactKey = `${variable}|${top}|${bottom}|${from}|${to}|${axisKind}|${k}`
  const [exactFor, setExactFor] = useState(exactKey)
  if (exactFor !== exactKey) {
    setExactFor(exactKey)
    setExact({ state: 'idle', text: '' })
  }
  const runExact = async () => {
    if (!ready || !ft.ok || !fb.ok) return
    const mid = (rev.from + rev.to) / 2
    const script = exactScript({ variable, top: ft.expr, bottom: fb.expr, topAtMid: ft.f(mid), bottomAtMid: fb.f(mid), rev })
    if (!script) return setExact({ state: 'error', text: 'Con una región que cruza el eje no se da el valor exacto: divídela en dos partes.' })
    setExact({ state: 'running', text: 'Preparando Python…' })
    try {
      const result = await runPython(script, (text) => setExact((e) => ({ ...e, state: 'running', text })))
      const parsed = result.err ? null : parseExact(result.out)
      setExact(parsed ? { state: 'done', text: '', ...parsed } : { state: 'error', text: result.err ?? 'No se pudo calcular el valor exacto.' })
    } catch (e) {
      setExact({ state: 'error', text: String((e as Error).message ?? e) })
    }
  }
  // Si JS no reconoce el volumen o el área, se piden a SymPy solos, cuando se deja de escribir.
  const needExact = ready && !(quickV && quickA) && exact.state === 'idle'
  useEffect(() => {
    if (!needExact || typeof Worker === 'undefined') return
    const timer = window.setTimeout(() => void runExact(), 900)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needExact, exactKey])
  useGraphAgent({
    id: 'graficar-solido',
    title: 'Graficar: sólido de revolución',
    statement: ready ? rev.integralTex || 'V' : 'V',
    method: ready ? `Giro sobre ${axisText} con ${info!.name.toLowerCase()}` : 'Sólido de revolución',
    lines: ready && rev.integralTex ? [rev.integralTex] : [],
    extra: ready ? `LA PERSONA ESTÁ EN LA CALCULADORA «GRAFICAR». ${facts.join('. ')}.` : 'LA PERSONA ESTÁ EN LA CALCULADORA «GRAFICAR»; todavía no hay un sólido calculable.',
  })

  // La ventana plana: curvas, región y el elemento que se está mirando.
  const curves = useMemo(
    () =>
      ft.ok && fb.ok
        ? [
            { expr: ft.expr, color: '#1f5fa8', inverse: variable === 'y' },
            { expr: fb.expr, color: '#c0392b', inverse: variable === 'y' },
          ]
        : [],
    [ft, fb, variable],
  )
  const regions = useMemo(
    () => (ready && ft.ok && fb.ok ? [{ a: rev.from, b: rev.to, top: ft.expr, bottom: fb.expr, color: '#f5b7b1', along: variable === 'y' ? ('y' as const) : undefined }] : []),
    [ready, rev, ft, fb, variable],
  )
  const element = useMemo(() => {
    if (!ready || !view.show.element) return null
    const dt = (rev.to - rev.from) / 24
    const t0 = rev.from + (rev.to - rev.from - dt) * view.pos
    return rev.strip(t0, t0 + dt)
  }, [ready, rev, view.show.element, view.pos])
  const strips = useMemo(() => {
    if (!ready || !view.show.slices) return []
    const w = (rev.to - rev.from) / view.n
    return Array.from({ length: view.n }, (_, i) => rev.strip(rev.from + w * i, rev.from + w * (i + 1)))
  }, [ready, rev, view.show.slices, view.n])

  const message = problems[0] ?? 'Cuando la región y el eje estén bien escritos, el sólido aparece aquí.'
  // Cambiar la cantidad muestra los elementos (en 3D, en lugar del sólido entero).
  const setN = (n: number) => set({ n, pure: false, show: { ...view.show, slices: true, solid: tab === '3d' ? false : view.show.solid, element: false } })
  const views = (
    <ViewSwitch
      label="Qué se ve"
      value={tab}
      onChange={setTab}
      vertical
      options={[
        ['plano', 'Región plana', 'shape'],
        ['3d', 'Sólido en 3D', 'revolve'],
      ]}
    />
  )
  const tools = ready ? (
    <Tools
      lead={views}
      strip={
        <ElementsSelector
          n={view.n}
          onN={setN}
          shown={view.show.slices}
          onShown={(on) => show({ slices: on, solid: tab === '3d' ? !on : view.show.solid })}
          many={view.n === 1 ? info!.element.replace(/^una? /, '') : info!.many}
          icon={rev.method === 'capas' ? 'ring' : 'discs'}
          sum={sum}
          exact={rev.volume}
          decimals={4}
          exactLabel="Volumen"
          extra={tab === '3d' ? { icon: 'xray', label: view.xray ? 'Salir de rayos-x' : 'Rayos-x: el área y los elementos, de frente', pressed: view.xray, onToggle: toggleXray } : undefined}
        />
      }
      corner={tab === '3d' ? <ZoomCorner3D stage={s3} /> : <ZoomCorner2D graph={gr} />}
      // El riel: aspecto (aspecto, vistas) · giro (girar, trazar de nuevo) · ajustes (ángulo, elemento, separar).
      rail={
        tab === '3d' ? (
          <>
            <ToolMenu size="sm" icon="cube" label="Aspecto del sólido" pressed={view.show.solid} title="Aspecto del sólido" show={{ on: view.show.solid, onChange: (on) => show({ solid: on }), label: view.show.solid ? 'Ocultar el sólido' : 'Mostrar el sólido' }}>
              <div className="pop-row">
                <IconToggle icon="shape" label="La región plana dentro del dibujo" pressed={view.show.region} onChange={(on) => show({ region: on })} />
                <IconChoice label="Colores del sólido" value={view.colors} options={COLORS} onChange={(mode) => set({ colors: mode })} />
                <IconToggle icon="axesOff" label="Solo el sólido, sin ejes" pressed={view.pure} onChange={(on) => set({ pure: on, angle: 360, show: { ...view.show, solid: true } })} />
                {/* Solo en celular: el ojo del sólido va aquí, a la derecha del último icono, y no en la esquina del cajón. */}
                <span className="pop-mobile-eye">
                  <IconToggle icon={view.show.solid ? 'eyeOff' : 'eye'} label={view.show.solid ? 'Ocultar el sólido' : 'Mostrar el sólido'} pressed={view.show.solid} onChange={(on) => show({ solid: on })} />
                </span>
              </div>
            </ToolMenu>
            <ViewTools3D stage={s3} name="solido-de-revolucion" size="sm" onImages={askImages} imagesBusy={pictures.busy} />
            <Tool size="sm" icon={turning ? 'pause' : 'play'} label={turning ? 'Detener el giro' : 'Girar sin parar'} pressed={turning} onClick={() => setTurning((t) => !t)} />
            <Tool size="sm" icon="restart" label="Trazar el giro desde cero" onClick={() => { closeMenus(); trace() }} />
            {/* Entre el giro y los ajustes del sólido: solo en la columna de computador (en celular no se pinta). */}
            <span className="rail-sep" aria-hidden="true" />
            <ToolMenu size="sm" icon="angle" dock label="Ángulo girado" title="Ángulo del giro">
              <Slider icon="angle" label="Ángulo girado" value={view.angle} reset={{ value: INITIAL_VIEW.angle, onReset: () => set({ angle: INITIAL_VIEW.angle, pure: false }) }} min={0} max={360} step={5} format={(v) => `${v}°`} onChange={(v) => set({ angle: v, pure: false })} />
            </ToolMenu>
            <ToolMenu size="sm" icon="ring" dock label="Elemento de integración" pressed={view.show.element} title={`Un elemento: ${info!.element}`} show={{ on: view.show.element, onChange: (on) => show({ element: on }), label: `${view.show.element ? 'Ocultar' : 'Mostrar'} ${info!.element}` }}>
              <Slider icon="pin" label="Posición del elemento" value={view.pos} reset={{ value: INITIAL_VIEW.pos, onReset: () => set({ pos: INITIAL_VIEW.pos, pure: false }) }} min={0} max={1} step={0.01} format={(v) => `${Math.round(v * 100)} %`} onChange={(v) => set({ pos: v, pure: false, show: { ...view.show, element: true } })} />
              <Slider icon="lift" label="Sacarlo del sólido" value={view.pull} reset={{ value: INITIAL_VIEW.pull, onReset: () => set({ pull: INITIAL_VIEW.pull, pure: false }) }} min={0} max={1} step={0.02} format={(v) => `${Math.round(v * 100)} %`} onChange={(v) => set({ pull: v, pure: false, show: { ...view.show, element: true } })} />
            </ToolMenu>
            <ToolMenu size="sm" icon="layers" dock label={`Separar las ${info!.many}`} title={`Separar las ${info!.many}`}>
              <Slider icon="layers" label="Separación" value={view.gap} reset={{ value: INITIAL_VIEW.gap, onReset: () => set({ gap: INITIAL_VIEW.gap, pure: false }) }} min={0} max={1} step={0.02} format={(v) => `${Math.round(v * 100)} %`} onChange={(v) => set({ gap: v, pure: false, show: { ...view.show, slices: true, solid: false, element: false } })} />
            </ToolMenu>
          </>
        ) : undefined
      }
    />
  ) : undefined
  // En la región plana el eje es una sección aparte (la región ya es y = f(x)); como en 3D, en una sola línea: los cuatro ejes y, si hace falta, k.
  const axisPanel = (
    <WsSection title="Eje de giro" info="Perpendicular a las franjas da discos o arandelas; paralelo, capas. Con y = k o x = k, escribe el valor de k.">
      <div className="gs-modes">
        <div className="seg gs-axis" role="group" aria-label="Eje de giro">
          {AXES.map(([kind, text, short]) => (
            <button key={kind} type="button" className={axisKind === kind ? 'seg-b on' : 'seg-b'} aria-pressed={axisKind === kind} aria-label={`Girar sobre ${text}`} title={`Girar sobre ${text}`} onClick={() => setAxisKind(kind)}>
              {short}
            </button>
          ))}
        </div>
        {(axisKind === 'h' || axisKind === 'v') && (
          <label className="gs-k">
            k =
            <input value={k} onChange={(e) => setK(e.target.value)} inputMode="decimal" />
          </label>
        )}
      </div>
    </WsSection>
  )
  // «Región plana» es la pestaña Plano entera; solo añade el eje de giro y el reflejo de la región sobre él.
  if (tab === 'plano') {
    return (
      <PlaneMode
        solid={{
          views,
          mirror: geometry ?? undefined,
          axisPanel,
          onRegion: (r) => {
            if (variable !== 'x') setVariable('x')
            if (r.top !== top) setTop(r.top)
            if (r.bottom !== bottom) setBottom(r.bottom)
            if (r.from !== from) setFrom(r.from)
            if (r.to !== to) setTo(r.to)
          },
        }}
      />
    )
  }
  return (
    <Workspace
      fill
      tools={tools}
      stage={
        !ready ? (
          <StageMessage tone={problems.length ? 'problem' : 'plain'}>{message}</StageMessage>
        ) : tab === '3d' ? (
          <>
            <Stage3D handle={s3} build={live} fitKey={fitKey} tight description={`Sólido de revolución sobre ${axisText}, ${view.angle} grados`} spin={turning} />
            {/* Donde, en computador, va la lectura Σ · Volumen · Δ (como la leyenda de la gráfica plana): la barra de abajo queda solo con el control. */}
            <div className="graph-legend is-flat s3d-legend" />
          </>
        ) : (
          <Graph fill bare handle={gr} curves={curves} regions={regions} view={planeView} rects={strips} highlightRect={element} vline={geometry && !geometry.horizontal ? geometry.c : undefined} hline={geometry?.horizontal ? geometry.c : undefined} />
        )
      }
      below={
        ready ? (
          <WsSection title="Imágenes" hint="Diez vistas, cada una descargable, y una hoja con todas.">
            <div ref={imagesRef}>
              <ViewsPanel build={paper} signature={signature} name="solido-de-revolucion" title="Sólido de revolución" facts={facts} figures={figures} skip={['iso-so']} controller={pictures} />
            </div>
          </WsSection>
        ) : undefined
      }
    >
      <WsSection title="Región y eje de giro" info="Izquierda: cómo escribes la región, y = f(x) o x = g(y). Derecha: el eje de giro (x, y, y = k o x = k). Curva de abajo vacía: usa el eje. Escribe con el teclado de abajo o el del dispositivo.">
        {/* Una sola línea: cómo se escribe la región (y = f(x) o x = g(y)) y sobre qué eje gira (x, y, y = k, x = k). */}
        <div className="gs-modes">
          <div className="seg" role="group" aria-label="Cómo se describe la región">
            {(['x', 'y'] as const).map((v) => (
              <button key={v} type="button" className={variable === v ? 'seg-b on' : 'seg-b'} aria-pressed={variable === v} aria-label={v === 'x' ? 'Curvas y = f(x)' : 'Curvas x = g(y)'} title={v === 'x' ? 'Curvas y = f(x)' : 'Curvas x = g(y)'} onClick={() => swap(v)}>
                {v === 'x' ? 'f(x)' : 'g(y)'}
              </button>
            ))}
          </div>
          <div className="seg" role="group" aria-label="Eje de giro">
            {AXES.map(([kind, text, short]) => (
              <button key={kind} type="button" className={axisKind === kind ? 'seg-b on' : 'seg-b'} aria-pressed={axisKind === kind} aria-label={`Girar sobre ${text}`} title={`Girar sobre ${text}`} onClick={() => setAxisKind(kind)}>
                {short}
              </button>
            ))}
          </div>
        </div>
        <GraphInputs rows={rows} vars={[variable]} onLatex={edit} />
        <div className={axisKind === 'h' || axisKind === 'v' ? 'gp-area gp-area-row gp-area-k' : 'gp-area gp-area-row'}>
          <label>
            {variable} desde
            <input value={from} onChange={(e) => setFrom(e.target.value)} inputMode="decimal" />
          </label>
          <label>
            {variable} hasta
            <input value={to} onChange={(e) => setTo(e.target.value)} inputMode="decimal" />
          </label>
          {(axisKind === 'h' || axisKind === 'v') && (
            <label>
              k =
              <input value={k} onChange={(e) => setK(e.target.value)} inputMode="decimal" />
            </label>
          )}
          <button type="button" className="btn" onClick={between}>
            Entre los cortes
          </button>
        </div>
      </WsSection>

      <WsSection title="Resultado">
        {problems.length ? (
          <ul className="gs-problems" role="status">
            {problems.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        ) : (
          ready && (
            <>
              {/* Primero el método y la integral, luego el volumen y el área, exactos (8π/15, 2√2…) con su decimal en el mismo renglón; sin forma exacta, con ≈. */}
              <dl className="res-dl gs-res">
                <dt>Método</dt>
                <dd>{info!.name}</dd>
              </dl>
              {rev.integralTex && <Tex block>{rev.integralTex}</Tex>}
              <dl className="res-dl gs-res gs-res-main">
                <dt>Volumen</dt>
                <dd className="res-tex" role="status" aria-label={`Volumen ${num(rev.volume)}`}>
                  <Tex>{volTex ? `V=${withApprox(volTex, rev.volume)}` : `V\approx ${num(rev.volume)}`}</Tex>
                </dd>
              </dl>
              <dl className="res-dl gs-res">
                <dt>Área</dt>
                <dd className="res-tex">
                  <Tex>{areaTex ? withApprox(areaTex, rev.area) : `\approx ${num(rev.area)}`}</Tex>
                </dd>
              </dl>
              {rev.notes.map((n) => (
                <p key={n} className="note tip">
                  {n}
                </p>
              ))}
              {/* Con el volumen y el área ya exactos, el botón sobra. */}
              {!(volTex && areaTex && exact.state !== 'running') && (
              <div className="res-actions">
                <button type="button" className="btn btn-with-icon" onClick={() => void runExact()} disabled={exact.state === 'running'}>
                  <Icon name="check" />
                  <span>Valor exacto con SymPy</span>
                </button>
                {exact.state === 'running' && <span className="muted">{exact.text}</span>}
              </div>
              )}
              {exact.state === 'error' && (
                <p className="note warn" role="status">
                  {exact.text} <span className="muted">(Python necesita internet la primera vez.)</span>
                </p>
              )}
            </>
          )
        )}
      </WsSection>
    </Workspace>
  )
}
