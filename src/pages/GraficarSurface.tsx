/* Graficar › Superficie: z = f(x, y) en 3D, con curvas de nivel y un plano de corte. */
import { useCallback, useMemo, useRef, useState } from 'react'
import { Vector2 } from 'three'
import { ContourPlot } from '../components/ContourPlot'
import { GeoGebraBox } from '../components/GeoGebraBox'
import { useGraphAgent } from '../components/graph-agent'
import { GraphInputs } from '../components/GraphInputs'
import { Stage3D } from '../components/Stage3D'
import type { Stage3DHandle } from '../components/Stage3D'
import { ViewTools3D, ZoomCorner3D } from '../components/StageKit'
import { ViewsPanel } from '../components/ViewsPanel'
import { Control, FullscreenTool, StageMessage, Switch, Tool, ToolMenu, Tools, Workspace, WsSection } from '../components/Workspace'
import { fmtNum } from '../engine/util'
import { stripLead } from '../engine/latex'
import { fn2, numberFrom } from '../graph/expressions'
import { surfaceCommands } from '../graph/geogebra'
import { useField } from '../graph/persist'
import { surfaceMesh } from '../graph/meshes'
import { surfaceContent } from '../graph/spaceContent'
import type { SurfaceLook } from '../graph/spaceContent'
import type { Palette } from '../solid/scene'

const EXAMPLES: [string, string][] = [
  ['Ondas', '\\sin x\\cos y'],
  ['Paraboloide', 'x^{2}+y^{2}'],
  ['Silla', 'x^{2}-y^{2}'],
  ['Sombrero', '\\sin\\left(\\sqrt{x^{2}+y^{2}}\\right)'],
  ['Campana', 'e^{-x^{2}-y^{2}}'],
]

const num = (v: number) => fmtNum(v, 4)

export function SurfaceMode() {
  const [latex, setLatex] = useField<string>('superficie', 'latex', 'z=\\sin x\\cos y')
  const [xa0, setXa] = useField<string>('superficie', 'xa', '-3')
  const [xb0, setXb] = useField<string>('superficie', 'xb', '3')
  const [ya0, setYa] = useField<string>('superficie', 'ya', '-3')
  const [yb0, setYb] = useField<string>('superficie', 'yb', '3')
  const dom = { xa: xa0, xb: xb0, ya: ya0, yb: yb0 }
  const setDomain = { xa: setXa, xb: setXb, ya: setYa, yb: setYb }
  const [resolution, setResolution] = useField<number>('superficie', 'resolution', 96)
  const [colors, setColors] = useField<SurfaceLook['colors']>('superficie', 'colors', 'altura')
  const [wire, setWire] = useField<boolean>('superficie', 'wire', true)
  const [tab, setTab] = useState<'3d' | 'niveles'>('3d')
  const s3 = useRef<Stage3DHandle>(null)
  const [cutOn, setCutOn] = useState(false)
  const [cut, setCut] = useState(0.5)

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
  useGraphAgent({
    id: 'graficar-superficie',
    title: 'Graficar: superficie z = f(x, y)',
    statement: `z=${stripLead(latex)}`,
    method: 'Superficie, curvas de nivel y plano de corte',
    lines: [],
    extra: ready ? `LA PERSONA ESTÁ EN LA CALCULADORA «GRAFICAR». ${facts.join('. ')}.${cutOn ? ` Tiene activo un plano de corte en z = ${num(level)}.` : ''}` : 'LA PERSONA ESTÁ EN LA CALCULADORA «GRAFICAR»; la función todavía no se puede dibujar.',
  })

  const tools = ready ? (
    <Tools
      rail={
        <>
          <Tool icon="cube" label="Superficie en 3D" pressed={tab === '3d'} onClick={() => setTab('3d')} />
          <Tool icon="grid" label="Curvas de nivel" pressed={tab === 'niveles'} onClick={() => setTab('niveles')} />
        </>
      }
      top={tab === '3d' ? <ViewTools3D stage={s3} name="superficie" /> : undefined}
      corner={tab === '3d' ? <ZoomCorner3D stage={s3} /> : <FullscreenTool size="sm" />}
      dock={
        <>
          {tab === '3d' && (
            <>
              <ToolMenu icon="palette" label="Aspecto" caption="Aspecto" title="Aspecto">
                <div className="seg" role="group" aria-label="Color de la superficie">
                  <button type="button" className={colors === 'altura' ? 'seg-b on' : 'seg-b'} aria-pressed={colors === 'altura'} onClick={() => setColors('altura')}>
                    Color por altura
                  </button>
                  <button type="button" className={colors === 'uno' ? 'seg-b on' : 'seg-b'} aria-pressed={colors === 'uno'} onClick={() => setColors('uno')}>
                    Un color
                  </button>
                </div>
                <Switch checked={wire} onChange={setWire}>
                  Líneas de la rejilla
                </Switch>
              </ToolMenu>
              <ToolMenu icon="settings" label="Calidad del dibujo" caption="Calidad" title="Calidad">
                <Control label="Resolución" value={`${resolution} × ${resolution}`}>
                  <input type="range" min={24} max={160} step={8} value={resolution} onChange={(e) => setResolution(Number(e.target.value))} />
                </Control>
              </ToolMenu>
            </>
          )}
          <ToolMenu icon="layers" label="Plano de corte" caption="Corte" pressed={cutOn} title="Plano de corte">
            <Switch checked={cutOn} onChange={setCutOn}>
              Mostrar el plano de corte
            </Switch>
            <Control label="Altura del plano z =" value={num(level)}>
              <input type="range" min={range![0]} max={range![1]} step={(range![1] - range![0]) / 200 || 0.01} value={level} onChange={(e) => { setCutOn(true); setCut(Number(e.target.value)) }} />
            </Control>
          </ToolMenu>
        </>
      }
    />
  ) : undefined
  return (
    <Workspace
      tools={tools}
      stage={
        !ready ? (
          <StageMessage tone="problem">{problem}</StageMessage>
        ) : tab === '3d' ? (
          <Stage3D handle={s3} build={live} fitKey={fitKey} description={`Superficie z igual a ${f.ok ? f.expr : ''}`} />
        ) : (
          <ContourPlot f={f.f} x={domain.x} y={domain.y} zRange={range!} cut={cutOn ? level : null} />
        )
      }
      below={
        ready ? (
          <>
            <WsSection title="Imágenes" hint="Siete vistas, cada una descargable, y una hoja con todas.">
              <ViewsPanel build={paper} signature={fitKey + colors + wire} name="superficie" title={`Superficie z = ${f.expr.replace(/\*/g, '·')}`} facts={facts} />
            </WsSection>
            <WsSection title="GeoGebra">
              <GeoGebraBox commands={surfaceCommands(f.expr)} />
            </WsSection>
          </>
        ) : undefined
      }
    >
      <WsSection title="Función" hint="De x e y. Prueba un ejemplo o escribe la tuya.">
        <GraphInputs rows={[{ id: 1, latex, color: '#1f5fa8', visible: true, label: 'z = f(x, y)', leads: ['z='], error: f.ok || !latex.trim() ? undefined : f.error }]} vars={['x', 'y']} onLatex={(_, l) => setLatex(l)} />
        <div className="gs-buttons" role="group" aria-label="Ejemplos">
          {EXAMPLES.map(([name, tex]) => (
            <button key={name} type="button" className="btn-tiny" onClick={() => setLatex(`z=${tex}`)}>
              {name}
            </button>
          ))}
        </div>
      </WsSection>

      <WsSection title="Dominio">
        <div className="gp-area">
          {(
            [
              ['xa', 'x desde'],
              ['xb', 'x hasta'],
              ['ya', 'y desde'],
              ['yb', 'y hasta'],
            ] as const
          ).map(([key, text]) => (
            <label key={key}>
              {text}
              <input value={dom[key]} onChange={(e) => setDomain[key](e.target.value)} inputMode="decimal" />
            </label>
          ))}
        </div>
      </WsSection>

      <WsSection title="Resultado">
        {ready ? (
          <dl className="res-dl">
            <dt>Altura mínima</dt>
            <dd>{num(range![0])}</dd>
            <dt>Altura máxima</dt>
            <dd>{num(range![1])}</dd>
            {cutOn && (
              <>
                <dt>Plano de corte</dt>
                <dd>z = {num(level)}</dd>
              </>
            )}
          </dl>
        ) : (
          <p className="gs-problems" role="status">
            {problem}
          </p>
        )}
      </WsSection>
    </Workspace>
  )
}
