/* Graficar › Paramétricas: curvas (x(t), y(t), z(t)) y superficies (x(u, v), y(u, v), z(u, v)). */
import { useCallback, useMemo, useRef } from 'react'
import { Vector2 } from 'three'
import { useGraphAgent } from '../components/graph-agent'
import { GraphInputs } from '../components/GraphInputs'
import type { InputRow } from '../components/GraphInputs'
import { Stage3D } from '../components/Stage3D'
import type { Stage3DHandle } from '../components/Stage3D'
import { ViewTools3D, ZoomCorner3D } from '../components/StageKit'
import { ViewsPanel, useViews } from '../components/ViewsPanel'
import { IconChoice, StageMessage, Swatch, ToolMenu, Tools, Workspace, WsSection } from '../components/Workspace'
import { fmtRead } from '../engine/util'
import { stripLead } from '../engine/latex'
import { compileLatex, numberFrom } from '../graph/expressions'
import { useField } from '../graph/persist'
import type { Result } from '../graph/expressions'
import { curvePoints, parametricSurfaceMesh } from '../graph/meshes'
import type { Vec } from '../graph/meshes'
import { curveContent, surfaceContent } from '../graph/spaceContent'
import type { Palette } from '../solid/scene'

type Kind = 'curva' | 'superficie'

interface Preset {
  name: string
  kind: Kind
  x: string
  y: string
  z: string
  /** Rangos del primer y del segundo parámetro. */
  a: [string, string]
  b?: [string, string]
}

const PRESETS: Preset[] = [
  { name: 'Hélice', kind: 'curva', x: '\\cos t', y: '\\sin t', z: '\\frac{t}{4}', a: ['0', '4*pi'] },
  { name: 'Nudo trébol', kind: 'curva', x: '\\sin t+2\\sin\\left(2t\\right)', y: '\\cos t-2\\cos\\left(2t\\right)', z: '-\\sin\\left(3t\\right)', a: ['0', '2*pi'] },
  { name: 'Lissajous', kind: 'curva', x: '\\sin\\left(3t\\right)', y: '\\sin\\left(2t\\right)', z: '', a: ['0', '2*pi'] },
  { name: 'Esfera', kind: 'superficie', x: '\\cos u\\sin v', y: '\\sin u\\sin v', z: '\\cos v', a: ['0', '2*pi'], b: ['0', 'pi'] },
  { name: 'Toro', kind: 'superficie', x: '\\left(2+\\cos v\\right)\\cos u', y: '\\left(2+\\cos v\\right)\\sin u', z: '\\sin v', a: ['0', '2*pi'], b: ['0', '2*pi'] },
  { name: 'Cinta de Möbius', kind: 'superficie', x: '\\left(1+\\frac{v}{2}\\cos\\frac{u}{2}\\right)\\cos u', y: '\\left(1+\\frac{v}{2}\\cos\\frac{u}{2}\\right)\\sin u', z: '\\frac{v}{2}\\sin\\frac{u}{2}', a: ['0', '2*pi'], b: ['-1', '1'] },
]

/** El dibujo con el que nace Paramétricas: el tercer ejemplo de las curvas. */
const START = PRESETS.find((p) => p.name === 'Lissajous')!

const num = (v: number) => fmtRead(v)
const rhsOf = (latex: string) => stripLead(latex)
/** El lado izquierdo de cada coordenada: «x(t)=» en una curva, «x(u,v)=» en una superficie. */
const leadOf = (letter: string, kind: Kind) => `${letter}(${kind === 'curva' ? 't' : 'u,v'})=`
/** Una fórmula del ejemplo con su lado izquierdo (las vacías siguen vacías). */
const withLead = (letter: string, kind: Kind, latex: string) => (latex ? leadOf(letter, kind) + latex : '')

export function ParametricMode() {
  const [kind, setKind] = useField<Kind>('parametricas', 'kind', 'curva')
  const [xs, setX] = useField<string>('parametricas', 'x', withLead('x', START.kind, START.x))
  const [ys, setY] = useField<string>('parametricas', 'y', withLead('y', START.kind, START.y))
  const [zs, setZ] = useField<string>('parametricas', 'z', withLead('z', START.kind, START.z))
  const [a0s, setA0] = useField<string>('parametricas', 'a0', START.a[0])
  const [a1s, setA1] = useField<string>('parametricas', 'a1', START.a[1])
  const [b0s, setB0] = useField<string>('parametricas', 'b0', '0')
  const [b1s, setB1] = useField<string>('parametricas', 'b1', '2*pi')
  const a: [string, string] = [a0s, a1s]
  const b: [string, string] = [b0s, b1s]
  const setA = (v: [string, string]) => {
    setA0(v[0])
    setA1(v[1])
  }
  const setB = (v: [string, string]) => {
    setB0(v[0])
    setB1(v[1])
  }
  const [colors, setColors] = useField<'altura' | 'uno'>('parametricas', 'colors', 'altura')

  const vars = kind === 'curva' ? ['t'] : ['u', 'v']
  const compile = (latex: string, empty: string): Result => compileLatex(latex.trim() ? latex : empty, vars)
  const cx = useMemo(() => compile(xs, '0'), [xs, kind]) // eslint-disable-line react-hooks/exhaustive-deps
  const cy = useMemo(() => compile(ys, '0'), [ys, kind]) // eslint-disable-line react-hooks/exhaustive-deps
  const cz = useMemo(() => compile(zs, '0'), [zs, kind]) // eslint-disable-line react-hooks/exhaustive-deps
  const a0 = numberFrom(a[0])
  const a1 = numberFrom(a[1])
  const b0 = numberFrom(b[0])
  const b1 = numberFrom(b[1])

  const point = useCallback(
    (p: number, q = 0): Vec => {
      if (!cx.ok || !cy.ok || !cz.ok) return [NaN, NaN, NaN]
      const scope: Record<string, number> = kind === 'curva' ? { t: p } : { u: p, v: q }
      return [cx.at(scope), cy.at(scope), cz.at(scope)]
    },
    [cx, cy, cz, kind],
  )

  const rangeOk = a0 !== null && a1 !== null && a1 > a0 && (kind === 'curva' || (b0 !== null && b1 !== null && b1 > b0))
  const runs = useMemo(() => (kind === 'curva' && rangeOk ? curvePoints((t) => point(t), [a0!, a1!], 900) : []), [kind, rangeOk, point, a0, a1])
  const mesh = useMemo(() => (kind === 'superficie' && rangeOk ? parametricSurfaceMesh((u, v) => point(u, v), [a0!, a1!], [b0!, b1!], 96, 96) : null), [kind, rangeOk, point, a0, a1, b0, b1])

  const letters = kind === 'curva' ? 'del parámetro t' : 'de u y v'
  const errors = [cx, cy, cz].map((c, i) => (!c.ok && [xs, ys, zs][i].trim() ? `${['x', 'y', 'z'][i]}: ${c.error}` : null)).filter(Boolean) as string[]
  const problem = errors[0] ?? (!rangeOk ? `Escribe los límites ${kind === 'curva' ? 'de t' : 'de u y de v'} como números (por ejemplo 0, 2*pi o pi/2), con el de arriba mayor.` : null) ?? (kind === 'curva' ? (runs.length ? null : 'La curva no tiene valores en ese intervalo.') : mesh && mesh.cells > 0 ? null : 'La superficie no tiene valores en esos intervalos.')

  const live = useCallback(
    (p: Palette, res: Vector2) => (problem ? null : kind === 'curva' ? curveContent(runs, p, res) : mesh ? surfaceContent(mesh, { colors, wire: true, cut: null }, p, res) : null),
    [problem, kind, runs, mesh, colors],
  )
  const paper = useCallback((p: Palette) => live(p, new Vector2(1000, 750)), [live])
  const fitKey = `${kind}|${xs}|${ys}|${zs}|${a.join()}|${b.join()}`

  const s3 = useRef<Stage3DHandle>(null)
  const names = kind === 'curva' ? ['x(t)', 'y(t)', 'z(t)'] : ['x(u, v)', 'y(u, v)', 'z(u, v)']
  const rows: InputRow[] = [
    { id: 1, latex: xs, color: '#1f5fa8', visible: true, label: names[0], leads: [leadOf('x', kind)], error: errors.find((e) => e.startsWith('x:'))?.slice(3) },
    { id: 2, latex: ys, color: '#c0392b', visible: true, label: names[1], leads: [leadOf('y', kind)], error: errors.find((e) => e.startsWith('y:'))?.slice(3) },
    { id: 3, latex: zs, color: '#2e8b57', visible: true, label: names[2], leads: [leadOf('z', kind)], error: errors.find((e) => e.startsWith('z:'))?.slice(3) },
  ]
  const edit = (id: number, latex: string) => (id === 1 ? setX(latex) : id === 2 ? setY(latex) : setZ(latex))
  const load = (preset: Preset) => {
    setKind(preset.kind)
    setX(withLead('x', preset.kind, preset.x))
    setY(withLead('y', preset.kind, preset.y))
    setZ(withLead('z', preset.kind, preset.z))
    setA(preset.a)
    setB(preset.b ?? ['0', '2*pi'])
  }
  useGraphAgent({
    id: 'graficar-parametricas',
    title: kind === 'curva' ? 'Graficar: curva paramétrica' : 'Graficar: superficie paramétrica',
    statement: `\\left(${rhsOf(xs)},\\ ${rhsOf(ys)},\\ ${rhsOf(zs) || '0'}\\right)`,
    method: kind === 'curva' ? 'Curva en el espacio con un parámetro' : 'Superficie con dos parámetros',
    lines: [],
    extra: problem ? 'LA PERSONA ESTÁ EN LA CALCULADORA «GRAFICAR»; las fórmulas todavía no se pueden dibujar.' : `LA PERSONA ESTÁ EN LA CALCULADORA «GRAFICAR». ${kind === 'curva' ? `Curva con t de ${a[0]} a ${a[1]}.` : `Superficie con u de ${a[0]} a ${a[1]} y v de ${b[0]} a ${b[1]}.`}`,
  })
  const facts = problem ? [] : [`${names[0]} = ${cx.ok ? cx.expr : ''}`, `${names[1]} = ${cy.ok ? cy.expr : ''}`, `${names[2]} = ${cz.ok ? cz.expr : '0'}`, kind === 'curva' ? `t de ${a[0]} a ${a[1]}` : `u de ${a[0]} a ${a[1]}; v de ${b[0]} a ${b[1]}`]

  const title = kind === 'curva' ? 'Curva paramétrica' : 'Superficie paramétrica'
  const signature = fitKey + colors
  const pictures = useViews({ build: paper, signature, name: 'parametrica', title, facts })
  const imagesRef = useRef<HTMLDivElement>(null)
  const askImages = () => {
    pictures.generate()
    // La sección aparece al haber imágenes: se lleva a la vista cuando ya está.
    setTimeout(() => imagesRef.current?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }), 400)
  }

  const tools = !problem ? (
    <Tools
      railOnDrawing
      corner={<ZoomCorner3D stage={s3} />}
      // El riel, como en el sólido: aspecto (solo en la superficie) y vistas.
      rail={
        <>
          {kind === 'superficie' && (
            <ToolMenu size="sm" icon="palette" label="Aspecto" title="Aspecto">
              <IconChoice
                label="Color de la superficie"
                value={colors}
                options={[
                  ['altura', 'Color por altura', <Swatch key="a" kind="height" />],
                  ['uno', 'Un solo color', <Swatch key="u" kind="flat" />],
                ]}
                onChange={setColors}
              />
            </ToolMenu>
          )}
          <ViewTools3D stage={s3} name="parametrica" size="sm" onImages={askImages} imagesBusy={pictures.busy} />
        </>
      }
    />
  ) : undefined
  return (
    <Workspace
      fill
      tools={tools}
      stage={
        problem ? (
          <StageMessage tone="problem">{problem}</StageMessage>
        ) : (
          <Stage3D handle={s3} build={live} fitKey={fitKey} description={kind === 'curva' ? 'Curva paramétrica en el espacio' : 'Superficie paramétrica en el espacio'} />
        )
      }
      below={
        !problem ? (
          <WsSection title="Imágenes" hint="Siete vistas, cada una descargable, y una hoja con todas.">
            <div ref={imagesRef}>
              <ViewsPanel build={paper} signature={signature} name="parametrica" title={title} facts={facts} controller={pictures} />
            </div>
          </WsSection>
        ) : undefined
      }
    >
      <WsSection
        title="Qué dibujar"
        action={
          <div className="gs-buttons gs-buttons-center" role="group" aria-label="Ejemplos">
            {PRESETS.filter((p) => p.kind === kind).map((p) => (
              <button key={p.name} type="button" className="btn-tiny" onClick={() => load(p)}>
                {p.name}
              </button>
            ))}
          </div>
        }
        info="Una curva con un parámetro o una superficie con dos. Los ejemplos ya traen sus rangos."
      >
        <div className="gs-modes">
          <div className="seg" role="group" aria-label="Tipo">
            <button type="button" className={kind === 'curva' ? 'seg-b on' : 'seg-b'} aria-pressed={kind === 'curva'} onClick={() => load(PRESETS.find((p) => p.kind === 'curva')!)}>
              Curva (t)
            </button>
            <button type="button" className={kind === 'superficie' ? 'seg-b on' : 'seg-b'} aria-pressed={kind === 'superficie'} onClick={() => load(PRESETS.find((p) => p.kind === 'superficie')!)}>
              Superficie (u, v)
            </button>
          </div>
        </div>
      </WsSection>

      <WsSection title="Fórmulas" info={`Cada coordenada en función ${letters}. Deja vacía la de z para una curva o superficie plana.`}>
        <GraphInputs rows={rows} vars={vars} onLatex={edit} />
        <div className={kind === 'superficie' ? 'gp-area gp-area-row gp-area-quad' : 'gp-area gp-area-row gp-area-pair'}>
          <label>
            {kind === 'curva' ? 't desde' : 'u desde'}
            <input value={a[0]} onChange={(e) => setA([e.target.value, a[1]])} inputMode="decimal" />
          </label>
          <label>
            {kind === 'curva' ? 't hasta' : 'u hasta'}
            <input value={a[1]} onChange={(e) => setA([a[0], e.target.value])} inputMode="decimal" />
          </label>
          {kind === 'superficie' && (
            <>
              <label>
                v desde
                <input value={b[0]} onChange={(e) => setB([e.target.value, b[1]])} inputMode="decimal" />
              </label>
              <label>
                v hasta
                <input value={b[1]} onChange={(e) => setB([b[0], e.target.value])} inputMode="decimal" />
              </label>
            </>
          )}
        </div>
      </WsSection>

      {!problem && mesh?.zRange && (
        <WsSection title="Resultado">
          <div className="gs-res-pair">
            <dl className="res-dl gs-res">
              <dt>z mínima</dt>
              <dd>{num(mesh.zRange[0])}</dd>
            </dl>
            <dl className="res-dl gs-res">
              <dt>z máxima</dt>
              <dd>{num(mesh.zRange[1])}</dd>
            </dl>
          </div>
        </WsSection>
      )}
    </Workspace>
  )
}
