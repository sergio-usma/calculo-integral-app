/* Graficar › Sólido de revolución: una región entre dos curvas cualesquiera, girada sobre el eje que se elija. */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Vector2 } from 'three'
import { Graph } from '../components/Graph'
import type { GraphHandle } from '../components/Graph'
import { GeoGebraBox } from '../components/GeoGebraBox'
import { useGraphAgent } from '../components/graph-agent'
import { runPython } from '../components/pyrun'
import { GraphInputs } from '../components/GraphInputs'
import type { InputRow } from '../components/GraphInputs'
import { Icon } from '../components/Icon'
import { Stage3D } from '../components/Stage3D'
import type { Stage3DHandle } from '../components/Stage3D'
import { ViewTools3D, ZoomCorner2D, ZoomCorner3D } from '../components/StageKit'
import { Tex } from '../components/Tex'
import { ViewsPanel } from '../components/ViewsPanel'
import { Control, StageMessage, Switch, Tool, ToolMenu, Tools, Workspace, WsSection } from '../components/Workspace'
import { fmtNum } from '../engine/util'
import { exactScript, parseExact } from '../graph/exact'
import { fn1, numberFrom, rhs, swapVariable } from '../graph/expressions'
import { solidCommands } from '../graph/geogebra'
import { useField } from '../graph/persist'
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

const COLORS: [Colors, string][] = [
  ['partes', 'Por superficie'],
  ['fondo', 'Por distancia al eje'],
  ['uno', 'Un color'],
]

const AXES: [AxisSpec['kind'], string][] = [
  ['x', 'Eje X'],
  ['y', 'Eje Y'],
  ['h', 'Recta y = k'],
  ['v', 'Recta x = k'],
]

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const num = (v: number, d = 4) => fmtNum(v, d)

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
  const paper = useCallback((p: Palette) => (ready ? revolutionContent(region, axis, rev, { ...view, pure: false, show: { region: false, solid: true, slices: false, element: false }, angle: 360 }, p, new Vector2(1000, 750)) : null), [ready, region, axis, rev, view])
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
  const set = (change: Partial<SolidView>) => {
    stop()
    setView((v) => ({ ...v, ...change }))
  }
  const show = (change: Partial<SolidView['show']>) => set({ pure: false, show: { ...view.show, ...change } })

  const rows: InputRow[] = [
    { id: 1, latex: top, color: '#1f5fa8', visible: true, label: variable === 'x' ? 'Curva de arriba, y = f(x)' : 'Curva de la derecha, x = f(y)', leads: [`f(${variable})=`], error: ft.ok || !top.trim() ? undefined : ft.error },
    { id: 2, latex: bottom, color: '#c0392b', visible: true, label: variable === 'x' ? 'Curva de abajo, y = g(x)' : 'Curva de la izquierda, x = g(y)', leads: [`g(${variable})=`], error: fb.ok ? undefined : fb.error, hint: 'Déjala vacía para usar el eje.' },
  ]
  const edit = (id: number, latex: string) => (id === 1 ? setTop(latex) : setBottom(latex))

  const sum = ready ? riemannVolume(rev, view.n) : NaN
  const pi = ready ? rev.volume / Math.PI : NaN
  const axisText = axisKind === 'x' ? 'el eje X' : axisKind === 'y' ? 'el eje Y' : axisKind === 'h' ? `la recta y = ${k}` : `la recta x = ${k}`
  const plain = (latex: string, f: typeof ft) => (f.ok ? f.expr.replace(/\*/g, '·') : rhs(latex))
  const facts = ready
    ? [
        `Región: entre ${variable === 'x' ? 'y' : 'x'} = ${plain(top, ft)} y ${variable === 'x' ? 'y' : 'x'} = ${plain(bottom.trim() ? bottom : '0', fb)}`,
        `${variable} de ${num(rev.from)} a ${num(rev.to)}`,
        `Giro sobre ${axisText}`,
        `Método: ${info!.name}`,
        `Volumen: ${num(rev.volume, 6)}  (= ${num(pi, 6)} π)`,
        `Área de la región: ${num(rev.area, 6)}`,
      ]
    : []
  const signature = `${fitKey}|${view.colors}`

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
  const ggbCommands = ready && ft.ok && fb.ok ? solidCommands({ variable, top: ft.expr, bottom: fb.expr, from: String(rev.from), to: String(rev.to), axis: rev.axis }) : []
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
  const tools = ready ? (
    <Tools
      rail={
        <>
          <Tool icon="cube" label="Sólido en 3D" pressed={tab === '3d'} onClick={() => setTab('3d')} />
          <Tool icon="shape" label="Región plana" pressed={tab === 'plano'} onClick={() => setTab('plano')} />
        </>
      }
      top={tab === '3d' ? <ViewTools3D stage={s3} name="solido-de-revolucion" /> : undefined}
      corner={tab === '3d' ? <ZoomCorner3D stage={s3} /> : <ZoomCorner2D graph={gr} />}
      dock={
        tab === '3d' ? (
          <>
            <ToolMenu icon="cube" label="Sólido" caption="Sólido" pressed={view.show.solid} title="Sólido">
              <Switch checked={view.show.solid} onChange={(on) => show({ solid: on })}>
                Mostrar el sólido
              </Switch>
              <div className="seg" role="group" aria-label="Colores del sólido">
                {COLORS.map(([mode, text]) => (
                  <button key={mode} type="button" className={view.colors === mode ? 'seg-b on' : 'seg-b'} aria-pressed={view.colors === mode} onClick={() => set({ colors: mode })}>
                    {text}
                  </button>
                ))}
              </div>
              <Switch checked={view.pure} onChange={(on) => set({ pure: on, angle: 360, show: { ...view.show, solid: true } })}>
                Solo el sólido, sin ejes
              </Switch>
            </ToolMenu>
            <ToolMenu icon="again" label="Giro" caption="Giro" title="Giro">
              <Control label="Ángulo girado" value={`${view.angle}°`}>
                <input type="range" min={0} max={360} step={5} value={view.angle} onChange={(e) => set({ angle: Number(e.target.value), pure: false })} />
              </Control>
              <Switch checked={turning} onChange={setTurning}>
                Girar sin parar
              </Switch>
              <button type="button" className="btn btn-with-icon" onClick={trace}>
                <Icon name="again" />
                <span>Trazar el giro desde cero</span>
              </button>
            </ToolMenu>
            <ToolMenu icon="discs" label={`Rebanadas: ${info!.many}`} caption="Rebanadas" pressed={view.show.slices} title={`Suma de ${info!.many}`}>
              <Switch checked={view.show.slices} onChange={(on) => show({ slices: on, solid: !on })}>
                Mostrar las {info!.many}
              </Switch>
              <Control label={`Cantidad de ${info!.many}`} value={view.n}>
                <input type="range" min={1} max={80} value={view.n} onChange={(e) => set({ n: Number(e.target.value), pure: false, show: { ...view.show, slices: true, solid: false, element: false } })} />
              </Control>
              <Control label="Separarlas" value={`${Math.round(view.gap * 100)} %`}>
                <input type="range" min={0} max={1} step={0.02} value={view.gap} onChange={(e) => set({ gap: Number(e.target.value), pure: false, show: { ...view.show, slices: true, solid: false, element: false } })} />
              </Control>
              <dl className="res-dl">
                <dt>Suma de {view.n}</dt>
                <dd>{num(sum, 5)}</dd>
                <dt>Volumen exacto</dt>
                <dd>{num(rev.volume, 5)}</dd>
                <dt>Diferencia</dt>
                <dd>{num(Math.abs(sum - rev.volume), 5)}</dd>
              </dl>
            </ToolMenu>
            <ToolMenu icon="ring" label="Elemento de integración" caption="Elemento" pressed={view.show.element} title="Elemento de integración">
              <Switch checked={view.show.element} onChange={(on) => show({ element: on })}>
                Mostrar un elemento
              </Switch>
              <Control label="Posición" value={`${Math.round(view.pos * 100)} %`}>
                <input type="range" min={0} max={1} step={0.01} value={view.pos} onChange={(e) => set({ pos: Number(e.target.value), pure: false, show: { ...view.show, element: true } })} />
              </Control>
              <Control label="Sacarlo del sólido" value={`${Math.round(view.pull * 100)} %`}>
                <input type="range" min={0} max={1} step={0.02} value={view.pull} onChange={(e) => set({ pull: Number(e.target.value), pure: false, show: { ...view.show, element: true } })} />
              </Control>
            </ToolMenu>
            <Tool icon="shape" label="Región plana en el dibujo" caption="Región" pressed={view.show.region} onClick={() => show({ region: !view.show.region })} />
          </>
        ) : undefined
      }
    />
  ) : undefined
  return (
    <Workspace
      tools={tools}
      stage={
        !ready ? (
          <StageMessage tone={problems.length ? 'problem' : 'plain'}>{message}</StageMessage>
        ) : tab === '3d' ? (
          <Stage3D handle={s3} build={live} fitKey={fitKey} description={`Sólido de revolución sobre ${axisText}, ${view.angle} grados`} spin={turning} />
        ) : (
          <Graph fill bare handle={gr} curves={curves} regions={regions} view={planeView} rects={strips} highlightRect={element} vline={geometry && !geometry.horizontal ? geometry.c : undefined} hline={geometry?.horizontal ? geometry.c : undefined} />
        )
      }
      below={
        ready ? (
          <>
            <WsSection title="Imágenes" hint="Siete vistas, cada una descargable, y una hoja con todas.">
              <ViewsPanel build={paper} signature={signature} name="solido-de-revolucion" title="Sólido de revolución" facts={facts} />
            </WsSection>
            <WsSection title="GeoGebra">
              <GeoGebraBox commands={ggbCommands} />
            </WsSection>
          </>
        ) : undefined
      }
    >
      <WsSection title="Región" hint="Entre dos curvas. Con el teclado de abajo o con el del dispositivo.">
        <div className="seg" role="group" aria-label="Cómo se describe la región">
          <button type="button" className={variable === 'x' ? 'seg-b on' : 'seg-b'} aria-pressed={variable === 'x'} onClick={() => swap('x')}>
            Curvas y = f(x)
          </button>
          <button type="button" className={variable === 'y' ? 'seg-b on' : 'seg-b'} aria-pressed={variable === 'y'} onClick={() => swap('y')}>
            Curvas x = g(y)
          </button>
        </div>
        <GraphInputs rows={rows} vars={[variable]} onLatex={edit} />
        <div className="gp-area">
          <label>
            {variable} desde
            <input value={from} onChange={(e) => setFrom(e.target.value)} inputMode="decimal" />
          </label>
          <label>
            {variable} hasta
            <input value={to} onChange={(e) => setTo(e.target.value)} inputMode="decimal" />
          </label>
          <button type="button" className="btn" onClick={between}>
            Entre los cortes
          </button>
        </div>
      </WsSection>

      <WsSection title="Eje de giro" hint="Perpendicular a las franjas da discos o arandelas; paralelo, capas.">
        <div className="seg" role="group" aria-label="Eje de giro">
          {AXES.map(([kind, text]) => (
            <button key={kind} type="button" className={axisKind === kind ? 'seg-b on' : 'seg-b'} aria-pressed={axisKind === kind} onClick={() => setAxisKind(kind)}>
              {text}
            </button>
          ))}
        </div>
        {(axisKind === 'h' || axisKind === 'v') && (
          <div className="gp-area">
            <label>
              k =
              <input value={k} onChange={(e) => setK(e.target.value)} inputMode="decimal" />
            </label>
          </div>
        )}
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
              <p className="res-value" role="status" aria-label={`Volumen ${num(rev.volume, 6)}`}>
                V = {num(rev.volume, 6)}
              </p>
              <p className="res-pi">= {num(pi, 6)} π</p>
              <dl className="res-dl">
                <dt>Método</dt>
                <dd>{info!.name}</dd>
                <dt>Área de la región</dt>
                <dd>{num(rev.area, 6)}</dd>
              </dl>
              {rev.integralTex && <Tex block>{rev.integralTex}</Tex>}
              {rev.notes.map((n) => (
                <p key={n} className="note tip">
                  {n}
                </p>
              ))}
              <div className="res-actions">
                <button type="button" className="btn btn-with-icon" onClick={() => void runExact()} disabled={exact.state === 'running'}>
                  <Icon name="check" />
                  <span>Valor exacto con SymPy</span>
                </button>
                {exact.state === 'running' && <span className="muted">{exact.text}</span>}
              </div>
              {exact.state === 'done' && exact.volume && exact.area && (
                <div role="status" className="gs-exact">
                  <Tex block>{`V=${exact.volume}`}</Tex>
                  <Tex block>{`A=${exact.area}`}</Tex>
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
