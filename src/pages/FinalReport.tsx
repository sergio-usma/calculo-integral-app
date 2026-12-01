/* Documento para entregar: se completa aquí y se guarda como PDF con la impresión del navegador. */
import { useEffect, useState } from 'react'
import type { ChangeEvent } from 'react'
import { Link } from 'react-router-dom'
import { RegionFigure } from '../components/RegionFigure'
import { Inline, Md, Tex } from '../components/Tex'
import { SolidLegend } from '../components/SolidLegend'
import { COMPARE_STEPS, REGION_STEPS, STATEMENT, STEPS } from '../engine/finalboss'
import type { Axis, BossStep } from '../engine/finalboss'
import { captures } from '../solid/captures'
import { snapshots } from '../solid/scene'
import type { SolidConfig } from '../solid/scene'
import { CompareTable, Conclusions } from './Final'

type Shots = Record<Axis, { ring: string; slices: string; full: string; cut: string } | null>

const config = (axis: Axis, angle: number, show: Partial<SolidConfig['show']>): SolidConfig => ({
  axis, method: 'arandelas', angle, n: 12, pos: 0.5, colors: 'partes', gap: 0, pull: 0, pure: false,
  show: { region: false, solid: false, slices: false, element: false, labels: false, ...show },
})

const AXES: Axis[] = ['x', 'y']

/** Cuatro imágenes por eje: el elemento girado, las rebanadas, el sólido y el sólido cortado. */
function takeShots(): Shots {
  const images = snapshots(
    AXES.flatMap((axis) => [
      config(axis, 360, { element: true, region: true, labels: true }),
      config(axis, 270, { slices: true }),
      config(axis, 360, { solid: true }),
      config(axis, 270, { solid: true, region: true }),
    ]),
    'iso',
  )
  const of = (k: number) => images && { ring: images[k], slices: images[k + 1], full: images[k + 2], cut: images[k + 3] }
  return { x: of(0), y: of(4) }
}

export function FinalReport() {
  const [shots, setShots] = useState<Shots | 'pending'>('pending')
  const [ggb, setGgb] = useState(() => ({ ...captures }))
  const [who, setWho] = useState(() => ({ name: '', course: '', date: new Date().toLocaleDateString('en-CA') }))

  useEffect(() => {
    // Un respiro para que la página se pinte antes de generar las imágenes.
    const timer = setTimeout(() => setShots(takeShots()), 60)
    return () => clearTimeout(timer)
  }, [])

  const attach = (axis: Axis) => (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      captures[axis] = String(reader.result)
      setGgb({ ...captures })
    }
    reader.readAsDataURL(file)
  }

  const field = (key: keyof typeof who, text: string, type = 'text') => (
    <label>
      {text}
      <input type={type} value={who[key]} onChange={(e) => setWho({ ...who, [key]: e.target.value })} autoComplete="off" />
    </label>
  )

  return (
    <div className="page fb report">
      <div className="report-tools no-print">
        <h1>Informe para entregar</h1>
        <p className="muted">Tus datos solo aparecen en esta página: no se guardan ni se envían.</p>
        <div className="report-fields">
          {field('name', 'Nombre')}
          {field('course', 'Curso o grupo')}
          {field('date', 'Fecha', 'date')}
        </div>
        <div className="report-fields">
          {(['x', 'y'] as const).map((axis) => (
            <label key={axis}>
              Captura de GeoGebra, eje {axis.toUpperCase()} (opcional)
              <input type="file" accept="image/*" onChange={attach(axis)} />
            </label>
          ))}
        </div>
        <p className="muted">
          También puedes tomarlas en la parte <Link to="/calculo-2/final?parte=geogebra">GeoGebra</Link> con «Usar en el informe».
        </p>
        <button className="btn btn-primary btn-big" onClick={() => window.print()} disabled={shots === 'pending'}>
          {shots === 'pending' ? 'Preparando las imágenes…' : 'Guardar como PDF'}
        </button>
        <p className="muted">En la ventana de impresión elige «Guardar como PDF».</p>
      </div>

      <article className="report-doc">
        <header>
          <h2 className="report-title">Volumen de sólidos de revolución</h2>
          <p>
            {[who.name, who.course, who.date && who.date.split('-').reverse().join('/')].filter(Boolean).join(' · ')}
          </p>
        </header>

        <h3>Enunciado</h3>
        <p><Inline>{STATEMENT}</Inline></p>

        <h3>1. La región</h3>
        <figure className="report-flat">
          <RegionFigure label="Región R" />
          <figcaption>Región <Tex>{'R'}</Tex>.</figcaption>
        </figure>
        <Steps steps={REGION_STEPS} />

        {(['x', 'y'] as const).map((axis, k) => {
          const name = axis.toUpperCase()
          const img = shots === 'pending' ? null : shots[axis]
          return (
            <section key={axis} className="report-axis">
              <h3>{k + 2}. Giro alrededor del eje {name}</h3>
              <figure className="report-flat">
                <RegionFigure axis={axis} element label={`Elemento de integración para el eje ${name}`} />
                <figcaption>Elemento de integración: un rectángulo perpendicular al eje {name}.</figcaption>
              </figure>
              {img && <SolidLegend axis={axis} colors="partes" />}
              {img && (
                <div className="report-grid">
                  <Picture src={img.ring} text="El elemento al girar: una arandela." />
                  <Picture src={img.slices} text="El sólido como suma de arandelas." />
                </div>
              )}
              <Steps steps={STEPS[axis].arandelas} />
              {img ? (
                <div className="report-grid">
                  <Picture src={img.full} text={`Sólido generado alrededor del eje ${name}.`} />
                  <Picture src={img.cut} text="El mismo sólido cortado, para ver el hueco." />
                </div>
              ) : (
                shots !== 'pending' && <p className="note">Este navegador no pudo generar las imágenes 3D. Añade las capturas de GeoGebra.</p>
              )}
              {ggb[axis] && <Picture src={ggb[axis]} text={`Sólido en GeoGebra 3D (eje ${name}). Made with GeoGebra®, www.geogebra.org`} />}
              <h4>Comprobación con capas cilíndricas</h4>
              <figure className="report-flat">
                <RegionFigure axis={axis} method="capas" element label={`Elemento paralelo al eje ${name}`} />
                <figcaption>Elemento paralelo al eje {name}.</figcaption>
              </figure>
              <Steps steps={STEPS[axis].capas} />
            </section>
          )
        })}

        <section className="report-axis">
          <h3>4. Comparación</h3>
          <CompareTable />
          <Steps steps={COMPARE_STEPS} />
          <h3>5. Conclusiones</h3>
          <Conclusions />
        </section>
      </article>
    </div>
  )
}

function Picture({ src, text }: { src: string; text: string }) {
  return (
    <figure>
      <img src={src} alt={text} />
      <figcaption>{text}</figcaption>
    </figure>
  )
}

function Steps({ steps }: { steps: BossStep[] }) {
  return (
    <ol className="report-steps">
      {steps.map((s) => (
        <li key={s.title}>
          <b><Inline>{s.title}</Inline></b>
          <Md steps>{s.why}</Md>
          {s.lines.map((tex) => (
            <Tex block key={tex}>{tex}</Tex>
          ))}
        </li>
      ))}
    </ol>
  )
}
