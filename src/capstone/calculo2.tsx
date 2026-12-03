/* Proyecto final de Cálculo II (el Final Boss): la región girada sobre los dos ejes, una parte a la vez. */
import { useMemo, useState } from 'react'
import { useBossContext, useLineActions } from '../components/boss-agent'
import { GeoGebra3D } from '../components/GeoGebra3D'
import { RegionFigure } from '../components/RegionFigure'
import { Row } from '../components/Sheet'
import { Solid3D } from '../components/Solid3D'
import { SolidLegend } from '../components/SolidLegend'
import { SolidLab } from '../components/SolidLab'
import { StepDebugger } from '../components/StepDebugger'
import { Tex } from '../components/Tex'
import { ATTEMPT, COMPARE_ROWS, COMPARE_STEPS, CONCLUSIONS, METHOD_NAME, REGION_STEPS, STATEMENT, STEPS, VOLUME, VOLUME_TEX } from '../engine/finalboss'
import type { Axis, Method } from '../engine/finalboss'
import { toPrintSteps } from '../print/builders'
import type { Block, PrintDoc, PrintOptions } from '../print/schema'
import { captures } from '../solid/captures'
import { snapshots } from '../solid/scene'
import type { SolidConfig } from '../solid/scene'
import { CapstonePage, ChallengePart, CompareTable, ConclusionList, StepsPart } from './template'
import type { Capstone, Challenge, PartContext } from './template'

const STATEMENT_TEX = '\\text{Región entre }y=4,\\ y=4-x^{2},\\ x=2'
const BASE = '/calculo-2/final'

const challenge = (axis: Axis): Challenge => {
  const name = axis.toUpperCase()
  return {
    id: `final-${axis}`,
    what: `el volumen al girar sobre el eje ${name}`,
    prompt: `Resuélvelo en tu cuaderno: dibuja el elemento, plantea la integral y escribe aquí el volumen al girar sobre el eje $${name}$.`,
    answerLabel: `Volumen al girar sobre el eje ${name}`,
    answerTex: `V_{${axis}}=${VOLUME_TEX[axis]}`,
    value: VOLUME[axis],
    hints: ATTEMPT[axis].hints,
    slips: [...ATTEMPT[axis].slips, [VOLUME[axis] / Math.PI, 'El número va bien, pero falta multiplicar por $\\pi$.']],
    otherwise: 'No coincide. Revisa los radios, los límites y los signos al desarrollar.',
    statement: STATEMENT,
    statementTex: STATEMENT_TEX,
  }
}

function AxisPart({ axis, ctx }: { axis: Axis; ctx: PartContext }) {
  const name = axis.toUpperCase()
  const method: Method = ctx.sp.get('metodo') === 'capas' ? 'capas' : 'arandelas'
  const solved = ctx.sp.get('ver') === 'pasos'
  const show = (m: Method) => ctx.setSp(m === 'capas' ? { parte: axis, ver: 'pasos', metodo: m } : { parte: axis, ver: 'pasos' }, { replace: true })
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
                <button key={m} className={`seg-b ${m === method ? 'on' : ''}`} aria-pressed={m === method} onClick={() => show(m)}>
                  {m === 'arandelas' ? 'Con ' : 'Comprobar con '}
                  {METHOD_NAME[m][1]}
                </button>
              ))}
            </div>
            <button className="btn" onClick={() => ctx.setSp({ parte: axis }, { replace: true })}>Volver a intentarlo</button>
          </>
        )}
      </div>
      {solved ? (
        <SolidLab key={method} axis={axis} method={method} />
      ) : (
        <ChallengePart ch={challenge(axis)} figure={<RegionFigure axis={axis} label={`Región y eje de giro ${name}`} />} onSteps={() => show('arandelas')} />
      )}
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
      <CompareTable head={['Eje X', 'Eje Y']} rows={COMPARE_ROWS.map((r) => ({ label: r.label, cells: [r.x, r.y] }))} />
      <h2>Comparar línea por línea</h2>
      <StepDebugger steps={COMPARE_STEPS} onAsk={actions.onAsk} onSelectLine={actions.onSelectLine} />
      <Row rule margin={<h2>Conclusiones</h2>}>
        <ConclusionList items={CONCLUSIONS} />
      </Row>
    </section>
  )
}

// ---------------------------------------------------------------- el PDF del proyecto

const shotConfig = (axis: Axis, angle: number, show: Partial<SolidConfig['show']>): SolidConfig => ({
  axis, method: 'arandelas', angle, n: 12, pos: 0.5, colors: 'partes', gap: 0, pull: 0, pure: false,
  show: { region: false, solid: false, slices: false, element: false, labels: false, ...show },
})

/** Cuatro imágenes por eje: el elemento girado, las rebanadas, el sólido y el sólido cortado. */
function takeShots() {
  const images = snapshots(
    (['x', 'y'] as const).flatMap((axis) => [
      shotConfig(axis, 360, { element: true, region: true, labels: true }),
      shotConfig(axis, 270, { slices: true }),
      shotConfig(axis, 360, { solid: true }),
      shotConfig(axis, 270, { solid: true, region: true }),
    ]),
    'iso',
  )
  const of = (k: number) => images && { ring: images[k], slices: images[k + 1], full: images[k + 2], cut: images[k + 3] }
  return { x: of(0), y: of(4) }
}

async function buildDoc(o: PrintOptions): Promise<PrintDoc> {
  // Un respiro para que la vista previa se pinte antes de generar las imágenes 3D.
  await new Promise((r) => setTimeout(r, 30))
  const shots = o.solutions ? takeShots() : { x: null, y: null }
  const legend = (axis: Axis) => <SolidLegend axis={axis} colors="partes" />
  const work = (lines: number): Block[] => (o.solutions ? [] : [{ t: 'workspace', lines }])
  const blocks: Block[] = [
    { t: 'section', title: 'Enunciado', blocks: [{ t: 'text', md: STATEMENT }] },
    {
      t: 'section',
      title: '1. La región',
      blocks: [
        { t: 'figure', node: <RegionFigure label="Región R" />, caption: 'La región $R$.', alt: 'Región limitada por la parábola, la recta y = 4 y la recta x = 2', size: 'small' },
        ...(o.solutions ? [{ t: 'steps', steps: toPrintSteps(REGION_STEPS) } as Block] : work(14)),
      ],
    },
  ]
  ;(['x', 'y'] as const).forEach((axis, k) => {
    const name = axis.toUpperCase()
    const img = shots[axis]
    const inner: Block[] = [{ t: 'figure', node: <RegionFigure axis={axis} element label={`Elemento de integración para el eje ${name}`} />, caption: `Elemento de integración: un rectángulo perpendicular al eje ${name}.`, alt: `Elemento de integración para el eje ${name}`, size: 'small' }]
    if (!o.solutions) inner.push(...work(24))
    else {
      if (img) inner.push({ t: 'figure', node: legend(axis), caption: 'Colores de las caras del sólido.', alt: 'Leyenda de colores', size: 'large' }, { t: 'figures', items: [{ t: 'figure', src: img.ring, caption: 'El elemento al girar: una arandela.', alt: 'Arandela' }, { t: 'figure', src: img.slices, caption: 'El sólido como suma de arandelas.', alt: 'Rebanadas' }] })
      inner.push({ t: 'steps', steps: toPrintSteps(STEPS[axis].arandelas) }, { t: 'answer', tex: `V_{${axis}}=${VOLUME_TEX[axis]}` })
      if (img) inner.push({ t: 'figures', items: [{ t: 'figure', src: img.full, caption: `Sólido generado alrededor del eje ${name}.`, alt: `Sólido, eje ${name}` }, { t: 'figure', src: img.cut, caption: 'El mismo sólido cortado, para ver el hueco.', alt: 'Sólido cortado' }] })
      else inner.push({ t: 'note', tone: 'warn', label: 'Sin imágenes 3D', md: 'Este navegador no pudo generar las imágenes del sólido. Añade las capturas desde la parte GeoGebra con «Usar en el PDF».' })
      const ggb = captures[axis]
      if (ggb) inner.push({ t: 'figure', src: ggb, caption: `Sólido en GeoGebra 3D (eje ${name}). Made with GeoGebra®, www.geogebra.org`, alt: `GeoGebra, eje ${name}`, size: 'medium' })
      inner.push({ t: 'heading', text: 'Comprobación con capas cilíndricas' })
      inner.push({ t: 'figure', node: <RegionFigure axis={axis} method="capas" element label={`Elemento paralelo al eje ${name}`} />, caption: `Elemento paralelo al eje ${name}.`, alt: `Elemento paralelo al eje ${name}`, size: 'small' })
      inner.push({ t: 'steps', steps: toPrintSteps(STEPS[axis].capas) })
    }
    blocks.push({ t: 'section', title: `${k + 2}. Giro alrededor del eje ${name}`, blocks: inner })
  })
  blocks.push({
    t: 'section',
    title: '4. Comparación',
    blocks: o.solutions
      ? [{ t: 'table', head: ['', 'Eje X', 'Eje Y'], math: true, rows: COMPARE_ROWS.map((r) => [r.label, r.x, r.y]) }, { t: 'steps', steps: toPrintSteps(COMPARE_STEPS) }]
      : [{ t: 'text', md: 'Compara los dos volúmenes: cuánto difieren, cuál es mayor y por qué. Comprueba los dos con el teorema de Pappus.' }, ...work(18)],
  })
  blocks.push({ t: 'section', title: '5. Conclusiones', blocks: o.solutions ? [{ t: 'list', ordered: true, items: CONCLUSIONS }] : work(12) })
  return { kind: 'proyecto', title: 'Volumen de sólidos de revolución', module: 'calculo-2', meta: ['Cálculo II', 'Final Boss'], href: BASE, student: true, blocks, file: 'proyecto-final-calculo-2' }
}

export const CAPSTONE_2: Capstone = {
  module: 'calculo-2',
  base: BASE,
  title: 'Final Boss',
  subject: 'Cálculo II · Volumen de sólidos de revolución',
  statement: STATEMENT,
  parts: [
    {
      id: 'region',
      label: 'La región',
      render: () => (
        <StepsPart
          steps={REGION_STEPS}
          figure={<RegionFigure label="Región limitada por la parábola, la recta y igual a 4 y la recta x igual a 2" />}
          figureLabel="Dibujo de la región"
          label="La región"
          context={{ id: 'final-region', title: 'Final Boss: la región', method: 'Reconocer y dibujar la región', sees: 'el dibujo plano de la región.', statement: STATEMENT, statementTex: STATEMENT_TEX }}
        />
      ),
    },
    { id: 'x', label: 'Giro en X', render: (ctx) => <AxisPart key="x" axis="x" ctx={ctx} /> },
    { id: 'y', label: 'Giro en Y', render: (ctx) => <AxisPart key="y" axis="y" ctx={ctx} /> },
    { id: 'comparar', label: 'Comparar', render: () => <ComparePart /> },
    {
      id: 'geogebra',
      label: 'GeoGebra',
      render: () => (
        <section aria-labelledby="fb-ggb-title">
          <h2 id="fb-ggb-title">El mismo sólido en GeoGebra</h2>
          <GeoGebra3D />
        </section>
      ),
    },
  ],
  print: { what: 'el proyecto final', options: ['solutions', 'notes'], defaults: { solutions: true, notes: true }, build: buildDoc },
}

export function Capstone2() {
  return <CapstonePage capstone={CAPSTONE_2} />
}
