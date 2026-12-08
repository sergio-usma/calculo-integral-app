/* Graficar › Superficie: z = f(x, y) en 3D, con curvas de nivel y un plano de corte. */
import { useCallback, useMemo, useRef, useState } from 'react'
import { Vector2 } from 'three'
import { ContourPlot } from '../components/ContourPlot'
import { useGraphAgent } from '../components/graph-agent'
import { GraphInputs } from '../components/GraphInputs'
import { Stage3D } from '../components/Stage3D'
import type { Stage3DHandle } from '../components/Stage3D'
import { ViewTools3D, ZoomCorner3D } from '../components/StageKit'
import { ViewsPanel, useViews } from '../components/ViewsPanel'
import { FullscreenTool, IconChoice, IconToggle, Slider, StageMessage, Swatch, Tool, ToolMenu, Tools, ViewSwitch, Workspace, WsSection } from '../components/Workspace'
import { Icon } from '../components/Icon'
import type { IconName } from '../components/Icon'
import { fmtRead } from '../engine/util'
import { stripLead } from '../engine/latex'
import { fn2, numberFrom } from '../graph/expressions'
import { useField } from '../graph/persist'
import { surfaceMesh } from '../graph/meshes'
import { surfaceContent } from '../graph/spaceContent'
import type { SurfaceLook } from '../graph/spaceContent'
import type { Palette } from '../solid/scene'

const EXAMPLES: [string, string, IconName][] = [
  ['Ondas', '\\sin x\\cos y', 'surfWave'],
  ['Paraboloide', 'x^{2}+y^{2}', 'surfBowl'],
  ['Silla', 'x^{2}-y^{2}', 'surfSaddle'],
  ['Sombrero', '\\sin\\left(\\sqrt{x^{2}+y^{2}}\\right)', 'surfHat'],
  ['Campana', 'e^{-x^{2}-y^{2}}', 'surfBell'],
]

const num = (v: number) => fmtRead(v)
/** La altura con la que nace el plano de corte (se ajusta a la altura de la superficie). */
const CUT_START = 0.5

export function SurfaceMode() {
  const [latex, setLatex] = useField<string>('superficie', 'latex', 'z=\\sin x\\cos y')
  const [xa0, setXa] = useField<string>('superficie', 'xa', '-3')
  const [xb0, setXb] = useField<string>('superficie', 'xb', '3')
  const [ya0, setYa] = useField<string>('superficie', 'ya', '-3')
  const [yb0, setYb] = useField<string>('superficie', 'yb', '3')
  const dom = { xa: xa0, xb: xb0, ya: ya0, yb: yb0 }
  const [resolution, setResolution] = useField<number>('superficie', 'resolution', 96)
  const [colors, setColors] = useField<SurfaceLook['colors']>('superficie', 'colors', 'altura')
  const [wire, setWire] = useField<boolean>('superficie', 'wire', true)
  const [tab, setTab] = useState<'3d' | 'niveles'>('3d')
  const s3 = useRef<Stage3DHandle>(null)
  const [turning, setTurning] = useState(false)
  const [cutOn, setCutOn] = useState(false)
  const [cut, setCut] = useState(CUT_START)

  const f = useMemo(() => fn2(latex, 'x', 'y'), [latex])
  const xa = numberFrom(dom.xa)
  const xb = numberFrom(dom.xb)
  const ya = numberFrom(dom.ya)
  const yb = numberFrom(dom.yb)
  const domain = useMemo(() => (xa !== null && xb !== null && ya !== null && yb !== null && xb > xa && yb > ya ? { x: [xa, xb] as [number, number], y: [ya, yb] as [number, number] } : null), [xa, xb, ya, yb])
  const mesh = useMemo(() => (f.ok && domain ? surfaceMesh(f.f, domain.x, domain.y, resolution, resolution) : null), [f, domain, resolution])

  const problem = !latex.trim()
    ? 'Escribe la función z = f(x, y).'
    : !f.ok
      ? f.error
      : !domain
        ? 'Escribe los límites de x e y como números (por ejemplo −3, 3 o pi), con el de arriba mayor.'
        : mesh && mesh.cells === 0
          ? 'La función no tiene valores en ese dominio: cambia la fórmula o el intervalo.'
          : null
  const range = mesh?.zRange ?? null
  const ready = !problem && !!mesh && !!range && !!domain && f.ok
  // El plano de corte se mueve dentro de la altura de la superficie.
  const level = range ? Math.min(Math.max(cut, range[0]), range[1]) : cut

  const look: SurfaceLook = { colors, wire, cut: cutOn ? level : null }
  const live = useCallback((p: Palette, res: Vector2) => (ready ? surfaceContent(mesh, look, p, res, f.f, domain) : null), [ready, mesh, colors, wire, cutOn, level, f, domain]) // eslint-disable-line react-hooks/exhaustive-deps
  const paper = useCallback((p: Palette) => (ready ? surfaceContent(mesh, { colors, wire, cut: null }, p, new Vector2(1000, 750), f.f, domain) : null), [ready, mesh, colors, wire, f, domain])
  const fitKey = `${latex}|${dom.xa}|${dom.xb}|${dom.ya}|${dom.yb}|${resolution}`
  const facts = ready ? [`z = ${f.expr.replace(/\*/g, '·')}`, `x de ${num(domain.x[0])} a ${num(domain.x[1])}`, `y de ${num(domain.y[0])} a ${num(domain.y[1])}`, `z va de ${num(range![0])} a ${num(range![1])}`] : []
  const title = `Superficie z = ${f.ok ? f.expr.replace(/\*/g, '·') : ''}`
  const signature = fitKey + colors + wire
  const pictures = useViews({ build: paper, signature, name: 'superficie', title, facts })
  const imagesRef = useRef<HTMLDivElement>(null)
  const askImages = () => {
    pictures.generate()
    // La sección aparece al haber imágenes: se lleva a la vista cuando ya está.
    setTimeout(() => imagesRef.current?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }), 400)
  }
  useGraphAgent({
    id: 'graficar-superficie',
    title: 'Graficar: superficie z = f(x, y)',
    statement: `z=${stripLead(latex)}`,
    method: 'Superficie, curvas de nivel y plano de corte',
    lines: [],
    extra: ready ? `LA PERSONA ESTÁ EN LA CALCULADORA «GRAFICAR». ${facts.join('. ')}.${cutOn ? ` Tiene activo un plano de corte en z = ${num(level)}.` : ''}` : 'LA PERSONA ESTÁ EN LA CALCULADORA «GRAFICAR»; la función todavía no se puede dibujar.',
  })

  const cutSlider = ready ? (
    <Slider
      glyph="z"
      label="Altura del plano de corte"
      value={level}
      reset={{ value: Math.min(Math.max(CUT_START, range![0]), range![1]), onReset: () => setCut(CUT_START) }}
      min={range![0]}
      max={range![1]}
      step={(range![1] - range![0]) / 200 || 0.01}
      format={num}
      onChange={(v) => {
        setCutOn(true)
        setCut(v)
      }}
    />
  ) : null
  const tools = ready ? (
    <Tools
      leadInRow
      lead={
        <ViewSwitch
          label="Qué se ve"
          value={tab}
          onChange={setTab}
          vertical
          options={[
            ['3d', 'Superficie en 3D', 'surface'],
            ['niveles', 'Curvas de nivel', 'grid'],
          ]}
        />
      }
      corner={tab === '3d' ? <ZoomCorner3D stage={s3} /> : <FullscreenTool size="sm" />}
      // Por defecto, la barra de abajo trae el plano de corte; Calidad (y el mismo plano de corte) abren su deslizador en esa misma barra.
      strip={
        <div className="ws-merged">
          <div className="ws-merged-row is-cut">
            <button type="button" className="els-eye" aria-pressed={cutOn} aria-label={cutOn ? 'Ocultar el plano de corte' : 'Mostrar el plano de corte'} data-tip={cutOn ? 'Ocultar el plano de corte' : 'Mostrar el plano de corte'} onClick={() => setCutOn(!cutOn)}>
              <Icon name={cutOn ? 'eyeOff' : 'layers'} size={24} />
            </button>
            {cutSlider}
          </div>
        </div>
      }
      rail={
        tab === '3d' ? (
            <>
              <ToolMenu size="sm" icon="palette" label="Aspecto" title="Aspecto">
                <div className="pop-row">
                  <IconChoice
                    label="Color de la superficie"
                    value={colors}
                    options={[
                      ['altura', 'Color por altura', <Swatch key="a" kind="height" />],
                      ['uno', 'Un solo color', <Swatch key="u" kind="flat" />],
                    ]}
                    onChange={setColors}
                  />
                  <IconToggle icon="grid" label="Líneas de la rejilla" pressed={wire} onChange={setWire} />
                </div>
              </ToolMenu>
              <Tool size="sm" icon={turning ? 'pause' : 'play'} label={turning ? 'Detener el giro' : 'Girar sin parar'} pressed={turning} onClick={() => setTurning((t) => !t)} />
              <ViewTools3D stage={s3} name="superficie" size="sm" onImages={askImages} imagesBusy={pictures.busy} />
              <span className="rail-sep" aria-hidden="true" />
              <ToolMenu size="sm" icon="settings" dock noClose label="Calidad del dibujo" title="Calidad">
                <Slider icon="grid" label="Resolución" value={resolution} min={24} max={160} step={8} format={(v) => String(v)} onChange={setResolution} />
              </ToolMenu>
              <ToolMenu size="sm" icon="layers" dock noClose label="Plano de corte" pressed={cutOn} title="Plano de corte" show={{ on: cutOn, onChange: setCutOn, label: cutOn ? 'Ocultar el plano de corte' : 'Mostrar el plano de corte' }}>
                {cutSlider}
              </ToolMenu>
            </>
        ) : undefined
      }
    />
  ) : undefined
  return (
    <Workspace
      match
      fill
      panelTips
      tools={tools}
      stage={
        !ready ? (
          <StageMessage tone="problem">{problem}</StageMessage>
        ) : tab === '3d' ? (
          <Stage3D handle={s3} build={live} fitKey={fitKey} description={`Superficie z igual a ${f.ok ? f.expr : ''}`} spin={turning} />
        ) : (
          <ContourPlot f={f.f} x={domain.x} y={domain.y} zRange={range!} cut={cutOn ? level : null} />
        )
      }
      below={
        ready ? (
          <WsSection title="Imágenes" hint="Siete vistas, cada una descargable, y una hoja con todas.">
            <div ref={imagesRef}>
              <ViewsPanel build={paper} signature={signature} name="superficie" title={title} facts={facts} controller={pictures} />
            </div>
          </WsSection>
        ) : undefined
      }
    >
      <WsSection
        title="Función"
        action={
          <div className="gs-buttons gs-buttons-center" role="group" aria-label="Ejemplos">
            {EXAMPLES.map(([name, tex, icon]) => (
              <button key={name} type="button" className="btn-tiny ex-icon" aria-label={name} data-tip={name} onClick={() => setLatex(`z=${tex}`)}>
                <Icon name={icon} size={20} />
              </button>
            ))}
          </div>
        }
        info="De x e y. Prueba un ejemplo o escribe la tuya."
      >
        <GraphInputs rows={[{ id: 1, latex, color: '#1f5fa8', visible: true, label: 'z = f(x, y)', leads: ['z='], error: f.ok || !latex.trim() ? undefined : f.error }]} vars={['x', 'y']} onLatex={(_, l) => setLatex(l)} />
      </WsSection>

      <WsSection title="Dominio">
        <div className="gp-area gp-area-row gp-area-quad">
          <label>
            x desde
            <input value={dom.xa} onChange={(e) => setXa(e.target.value)} inputMode="decimal" />
          </label>
          <label>
            x hasta
            <input value={dom.xb} onChange={(e) => setXb(e.target.value)} inputMode="decimal" />
          </label>
          <label>
            y desde
            <input value={dom.ya} onChange={(e) => setYa(e.target.value)} inputMode="decimal" />
          </label>
          <label>
            y hasta
            <input value={dom.yb} onChange={(e) => setYb(e.target.value)} inputMode="decimal" />
          </label>
        </div>
      </WsSection>

      <WsSection title="Resultado">
        {ready ? (
          <>
            <div className="gs-res-pair">
              <dl className="res-dl gs-res">
                <dt>z mínima</dt>
                <dd>{num(range![0])}</dd>
              </dl>
              <dl className="res-dl gs-res">
                <dt>z máxima</dt>
                <dd>{num(range![1])}</dd>
              </dl>
            </div>
            {cutOn && (
              <dl className="res-dl gs-res gs-res-main">
                <dt>Corte</dt>
                <dd>z = {num(level)}</dd>
              </dl>
            )}
          </>
        ) : (
          <p className="gs-problems" role="status">
            {problem}
          </p>
        )}
      </WsSection>
    </Workspace>
  )
}
