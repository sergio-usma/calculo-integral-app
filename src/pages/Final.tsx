/* Final Boss: la región girada sobre los dos ejes, una parte a la vez. */
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { BossAttempt } from '../components/BossAttempt'
import { useBossContext, useLineActions } from '../components/boss-agent'
import { GeoGebra3D } from '../components/GeoGebra3D'
import { RegionFigure } from '../components/RegionFigure'
import { Row } from '../components/Sheet'
import { Solid3D } from '../components/Solid3D'
import { SolidLegend } from '../components/SolidLegend'
import { SolidLab } from '../components/SolidLab'
import { StepDebugger } from '../components/StepDebugger'
import { Inline, Md, Tex } from '../components/Tex'
import { COMPARE_ROWS, COMPARE_STEPS, CONCLUSIONS, METHOD_NAME, REGION_STEPS, STATEMENT, VOLUME_TEX } from '../engine/finalboss'
import type { Axis, Method } from '../engine/finalboss'

const PARTS = [
  ['region', 'La región'],
  ['x', 'Giro en X'],
  ['y', 'Giro en Y'],
  ['comparar', 'Comparar'],
  ['geogebra', 'GeoGebra'],
] as const
type Part = (typeof PARTS)[number][0]

const href = (part: Part) => (part === 'region' ? '/calculo-2/final' : `/calculo-2/final?parte=${part}`)

export function Final() {
  const [sp, setSp] = useSearchParams()
  const part: Part = PARTS.find(([id]) => id === sp.get('parte'))?.[0] ?? 'region'
  const method: Method = sp.get('metodo') === 'capas' ? 'capas' : 'arandelas'
  const solved = sp.get('ver') === 'pasos'
  /** Dirección de la parte de un giro: intento o paso a paso, y con qué método. */
  const show = (axis: Axis, m: Method) => setSp(m === 'capas' ? { parte: axis, ver: 'pasos', metodo: m } : { parte: axis, ver: 'pasos' }, { replace: true })
  const next = PARTS[PARTS.findIndex(([id]) => id === part) + 1]

  return (
    <div className="page fb">
      <header className="fb-head">
        <h1>Final Boss</h1>
        {part === 'region' ? (
          <p className="fb-statement"><Inline>{STATEMENT}</Inline></p>
        ) : (
          <details className="fb-statement">
            <summary>Ver el enunciado</summary>
            <p><Inline>{STATEMENT}</Inline></p>
          </details>
        )}
      </header>
      <nav className="fb-parts" aria-label="Partes del ejercicio">
        {PARTS.map(([id, text]) => (
          <Link key={id} to={href(id)} className={id === part ? 'on' : ''} aria-current={id === part ? 'page' : undefined}>
            {text}
          </Link>
        ))}
        <Link to="/calculo-2/final/informe">Informe</Link>
      </nav>

      {part === 'region' && <RegionPart />}
      {(part === 'x' || part === 'y') && <AxisPart key={part} axis={part} method={method} solved={solved} onShow={(m) => show(part, m)} onAttempt={() => setSp({ parte: part }, { replace: true })} />}
      {part === 'comparar' && <ComparePart />}
      {part === 'geogebra' && (
        <section aria-labelledby="fb-ggb-title">
          <h2 id="fb-ggb-title">El mismo sólido en GeoGebra</h2>
          <GeoGebra3D />
        </section>
      )}

      <div className="fb-next">
        {next ? (
          <Link className="btn btn-big" to={href(next[0])}>
            Seguir: {next[1]}
          </Link>
        ) : (
          <Link className="btn btn-primary btn-big" to="/calculo-2/final/informe">
            Armar el informe
          </Link>
        )}
      </div>
    </div>
  )
}

function RegionPart() {
  const lines = useMemo(() => REGION_STEPS.flatMap((s) => s.lines), [])
  const actions = useLineActions()
  useBossContext({ id: 'final-region', title: 'Final Boss: la región', method: 'Reconocer y dibujar la región', lines, extra: 'EL ESTUDIANTE VE: el dibujo plano de la región.' })
  return (
    <section className="fb-region" aria-label="La región">
      <div className="fb-region-figure" data-sticky-top>
        <RegionFigure label="Región limitada por la parábola, la recta y igual a 4 y la recta x igual a 2" />
      </div>
      <div className="fb-steps">
        <StepDebugger stacked steps={REGION_STEPS} onAsk={actions.onAsk} onSelectLine={actions.onSelectLine} />
      </div>
    </section>
  )
}

function AxisPart({ axis, method, solved, onShow, onAttempt }: { axis: Axis; method: Method; solved: boolean; onShow: (m: Method) => void; onAttempt: () => void }) {
  const name = axis.toUpperCase()
  return (
    <section aria-labelledby="fb-axis-title">
      <div className="fb-axis-head">
        <h2 id="fb-axis-title">
          Girar sobre el eje {name}
          {solved && (
            <>
              : <Tex>{`V_{${axis}}=${VOLUME_TEX[axis]}`}</Tex>
            </>
          )}
        </h2>
        {solved && (
          <>
            <div className="seg" role="group" aria-label="Método">
              {(['arandelas', 'capas'] as const).map((m) => (
                <button key={m} className={`seg-b ${m === method ? 'on' : ''}`} aria-pressed={m === method} onClick={() => onShow(m)}>
                  {m === 'arandelas' ? 'Con ' : 'Comprobar con '}
                  {METHOD_NAME[m][1]}
                </button>
              ))}
            </div>
            <button className="btn" onClick={onAttempt}>Volver a intentarlo</button>
          </>
        )}
      </div>
      {solved ? <SolidLab key={method} axis={axis} method={method} /> : <BossAttempt axis={axis} onSteps={() => onShow('arandelas')} />}
    </section>
  )
}

function ComparePart() {
  const [cut, setCut] = useState(true)
  const [pure, setPure] = useState(false)
  const [turning, setTurning] = useState(false)
  const lines = useMemo(() => COMPARE_STEPS.flatMap((s) => s.lines), [])
  const actions = useLineActions()
  useBossContext({ id: 'final-comparar', title: 'Final Boss: comparar', method: 'Comparación y teorema de Pappus', lines, extra: 'EL ESTUDIANTE VE: los dos sólidos en 3D, uno al lado del otro y a la misma escala.' })
  const configs = useMemo(
    () => (['x', 'y'] as const).map((axis) => ({ axis, method: 'arandelas' as const, angle: cut && !pure ? 270 : 360, n: 8, pos: 0.5, colors: 'partes' as const, gap: 0, pull: 0, pure, show: { region: cut, solid: true, slices: false, element: false, labels: false } })),
    [cut, pure],
  )
  return (
    <section aria-labelledby="fb-compare-title">
      <h2 id="fb-compare-title">Los dos sólidos, a la misma escala</h2>
      <div className="fb-toolbar fb-compare-tools">
        <label className="check">
          <input type="checkbox" checked={cut} disabled={pure} onChange={(e) => setCut(e.target.checked)} /> Cortados, para ver el hueco
        </label>
        <button className={`btn ${pure ? 'btn-primary' : ''}`} aria-pressed={pure} onClick={() => setPure(!pure)}>Solo el sólido</button>
        <button className={`btn ${turning ? 'btn-primary' : ''}`} aria-pressed={turning} onClick={() => setTurning(!turning)}>{turning ? 'Detener el giro' : 'Girar sin parar'}</button>
      </div>
      <div className="fb-pair">
        {configs.map((config) => (
          <figure key={config.axis}>
            <Solid3D config={config} spin={turning} name={`solido-eje-${config.axis}`} description={`Sólido al girar sobre el eje ${config.axis.toUpperCase()}`} tools={false} />
            <figcaption>
              Sobre el eje {config.axis.toUpperCase()}: <Tex>{`V_{${config.axis}}=${VOLUME_TEX[config.axis]}`}</Tex>
            </figcaption>
            <SolidLegend axis={config.axis} colors="partes" />
          </figure>
        ))}
      </div>
      <CompareTable />
      <h2>Comparar línea por línea</h2>
      <StepDebugger steps={COMPARE_STEPS} onAsk={actions.onAsk} onSelectLine={actions.onSelectLine} />
      <Row rule margin={<h2>Conclusiones</h2>}>
        <Conclusions />
      </Row>
    </section>
  )
}

export function CompareTable() {
  return (
    <div className="table-scroll">
      <table className="fb-table">
        <thead>
          <tr>
            <td />
            <th scope="col">Eje X</th>
            <th scope="col">Eje Y</th>
          </tr>
        </thead>
        <tbody>
          {COMPARE_ROWS.map((row) => (
            <tr key={row.label}>
              <th scope="row">{row.label}</th>
              <td><Tex>{row.x}</Tex></td>
              <td><Tex>{row.y}</Tex></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function Conclusions() {
  return (
    <ol className="fb-conclusions">
      {CONCLUSIONS.map((text) => (
        <li key={text}>
          <Md>{text}</Md>
        </li>
      ))}
    </ol>
  )
}
