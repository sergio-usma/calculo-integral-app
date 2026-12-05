/* El visor de pasos de la app junto al laboratorio 3D: el dibujo sigue la línea que se está leyendo. */
import { useEffect, useMemo, useRef, useState } from 'react'
import { METHOD_NAME, SETUPS, STEPS, VOLUME, riemann } from '../engine/finalboss'
import type { Axis, Method, Stage } from '../engine/finalboss'
import { eqTex, fmtRead } from '../engine/util'
import { Tex } from './Tex'
import type { ColorMode, SolidConfig } from '../solid/scene'
import { useBossContext, useLineActions } from './boss-agent'
import { RegionFigure } from './RegionFigure'
import { Solid3D } from './Solid3D'
import { SolidLegend } from './SolidLegend'
import { StepDebugger } from './StepDebugger'

interface Look {
  flat: boolean
  angle: number
  show: SolidConfig['show']
  words: string
}

const show = (on: Partial<SolidConfig['show']>): SolidConfig['show'] => ({ region: false, solid: false, slices: false, element: false, labels: true, ...on })

/** Qué se ve en cada momento del procedimiento. */
const LOOKS: Record<Stage, Look> = {
  region: { flat: true, angle: 0, show: show({ region: true }), words: 'el dibujo plano de la región' },
  elemento: { flat: true, angle: 0, show: show({ region: true, element: true }), words: 'el dibujo plano con el elemento de integración' },
  rebanada: { flat: false, angle: 360, show: show({ region: true, element: true }), words: 'en 3D, el elemento girado' },
  suma: { flat: false, angle: 270, show: show({ slices: true }), words: 'en 3D, el sólido como suma de rebanadas' },
  solido: { flat: false, angle: 270, show: show({ solid: true, region: true }), words: 'en 3D, el sólido cortado' },
}

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

const COLORS: [ColorMode, string][] = [
  ['partes', 'Por superficie'],
  ['fondo', 'Por distancia al eje'],
  ['uno', 'Un color'],
]

export function SolidLab({ axis, method }: { axis: Axis; method: Method }) {
  const steps = STEPS[axis][method]
  const setup = SETUPS[axis][method]
  const lines = useMemo(() => steps.flatMap((s) => s.lines), [steps])
  const stageOf = useMemo(() => steps.flatMap((s) => s.lines.map(() => s.stage)), [steps])
  const [stage, setStage] = useState<Stage>(steps[0].stage)
  const first = LOOKS[steps[0].stage]
  const [flat, setFlat] = useState(first.flat)
  const [angle, setAngle] = useState(first.angle)
  const [parts, setParts] = useState(first.show)
  const [n, setN] = useState(8)
  const [pos, setPos] = useState(0.5)
  const [colors, setColors] = useState<ColorMode>('partes')
  const [gap, setGap] = useState(0)
  const [pull, setPull] = useState(0)
  const [pure, setPure] = useState(false)
  const [turning, setTurning] = useState(false)
  const frame = useRef(0)
  const actions = useLineActions()

  const name = axis.toUpperCase()
  const [one, many] = METHOD_NAME[method]
  useBossContext({
    id: `final-${axis}-${method}`,
    title: `Final Boss: eje ${name} con ${many}`,
    method: `Giro sobre el eje ${name} con ${many}`,
    lines,
    extra: `EL ESTUDIANTE VE AHORA: ${pure ? 'solo el sólido en 3D' : LOOKS[stage].words}. Los colores del 3D distinguen la cavidad (parábola), la recta y = 4, la recta x = 2 y las caras del corte.`,
  })

  const stop = () => cancelAnimationFrame(frame.current)
  useEffect(() => stop, [])

  /** Gira desde cero hasta una vuelta completa. */
  const spin = () => {
    stop()
    if (calm()) return setAngle(360)
    const started = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - started) / 1600)
      setAngle(Math.round(360 * (1 - (1 - t) ** 3)))
      if (t < 1) frame.current = requestAnimationFrame(tick)
    }
    setAngle(0)
    frame.current = requestAnimationFrame(tick)
  }

  /** Pone el dibujo como lo pide un momento del procedimiento. */
  const apply = (next: Stage) => {
    const look = LOOKS[next]
    stop()
    setStage(next)
    setFlat(look.flat)
    setParts(look.show)
    setPure(false)
    setGap(0)
    setPull(0)
    if (next === 'rebanada') spin()
    else setAngle(look.angle)
  }
  const follow = (line: number) => {
    const next = line === 0 ? steps[0].stage : stageOf[line - 1]
    if (next !== stage) apply(next)
  }

  /** Cualquier control del 3D lleva al 3D, con el sólido ya girado. */
  const in3D = () => {
    stop()
    setFlat(false)
    if (angle === 0) setAngle(360)
  }

  const sum = riemann(setup, n)
  const config = useMemo<SolidConfig>(() => ({ axis, method, angle, n, pos, colors, gap, pull, pure, show: parts }), [axis, method, angle, n, pos, colors, gap, pull, pure, parts])
  const toggle = (key: keyof SolidConfig['show'], text: string) => (
    <label className="check">
      <input type="checkbox" checked={parts[key]} onChange={(e) => { in3D(); setPure(false); setParts({ ...parts, [key]: e.target.checked }) }} /> {text}
    </label>
  )
  const description = `${pure || parts.solid ? 'Sólido' : parts.slices ? `${n} ${many}` : parts.element ? `Una ${one}` : 'Región'} al girar sobre el eje ${name}, ${angle} grados`

  return (
    <div className="fb-lab">
      <div className="fb-side">
        <div className="fb-view" data-sticky-top>
          <div className="fb-toolbar">
            <div className="seg" role="group" aria-label="Tipo de dibujo">
              <button className={`seg-b ${flat ? 'on' : ''}`} aria-pressed={flat} onClick={() => { setFlat(true); setTurning(false) }}>Plano</button>
              <button className={`seg-b ${flat ? '' : 'on'}`} aria-pressed={!flat} onClick={() => { setFlat(false); if (angle === 0) spin() }}>3D</button>
            </div>
            <button
              className={`btn ${pure ? 'btn-primary' : ''}`}
              aria-pressed={pure}
              onClick={() => {
                if (pure) return apply(stage)
                in3D()
                setAngle(360)
                setPure(true)
              }}
            >
              Solo el sólido
            </button>
            <button className={`btn ${turning ? 'btn-primary' : ''}`} aria-pressed={turning} onClick={() => { if (!turning) in3D(); setTurning(!turning) }}>
              {turning ? 'Detener el giro' : 'Girar sin parar'}
            </button>
          </div>
          {flat ? (
            <div className="fb-flat">
              <RegionFigure axis={axis} method={method} element={parts.element || parts.slices} n={parts.slices ? n : undefined} label={`Región y elemento de integración para el giro sobre el eje ${name}`} />
            </div>
          ) : (
            <>
              <Solid3D config={config} spin={turning} name={`solido-eje-${axis}-${method}`} description={description} />
              <SolidLegend axis={axis} colors={colors} />
            </>
          )}
        </div>

        <details className="fb-controls" open={matchMedia('(min-width: 1000px)').matches}>
          <summary>Mover y colorear el sólido</summary>
          <div className="controls">
            <p className="fb-label">Colores</p>
            <div className="seg" role="group" aria-label="Colores del sólido">
              {COLORS.map(([mode, text]) => (
                <button key={mode} className={`seg-b ${colors === mode ? 'on' : ''}`} aria-pressed={colors === mode} onClick={() => { in3D(); setColors(mode) }}>
                  {text}
                </button>
              ))}
            </div>
            <label>
              Ángulo girado: <b>{angle}°</b>
              <input type="range" min={0} max={360} step={5} value={angle} onChange={(e) => { stop(); setPure(false); setAngle(Number(e.target.value)); setFlat(false) }} />
            </label>
            <label>
              Cantidad de {many}: <b>{n}</b>
              <input type="range" min={1} max={80} value={n} onChange={(e) => { in3D(); setPure(false); setN(Number(e.target.value)); setParts({ ...parts, slices: true, solid: false, element: false }) }} />
            </label>
            <label>
              Separar las {many}
              <input type="range" min={0} max={1} step={0.02} value={gap} onChange={(e) => { in3D(); setPure(false); setGap(Number(e.target.value)); setParts({ ...parts, slices: true, solid: false, element: false }) }} />
            </label>
            <label>
              Posición del elemento
              <input type="range" min={0} max={1} step={0.01} value={pos} onChange={(e) => { in3D(); setPure(false); setPos(Number(e.target.value)); setParts({ ...parts, element: true }) }} />
            </label>
            <label>
              Sacar el elemento del sólido
              <input type="range" min={0} max={1} step={0.02} value={pull} onChange={(e) => { in3D(); setPure(false); setPull(Number(e.target.value)); setParts({ ...parts, element: true }) }} />
            </label>
            <p className="calc">
              Suma de {n} {n === 1 ? one : many}: <b>{fmtRead(sum)}</b>
              <br />
              Volumen exacto: <Tex>{eqTex('V', VOLUME[axis])}</Tex>
              <br />
              Diferencia: <b>{fmtRead(Math.abs(sum - VOLUME[axis]))}</b>
            </p>
            <div className="fb-toggles">
              {toggle('solid', 'Sólido')}
              {toggle('slices', 'Rebanadas')}
              {toggle('element', 'Un elemento')}
              {toggle('region', 'Región')}
              {toggle('labels', 'Medidas')}
            </div>
            <button className="btn" onClick={() => { setFlat(false); setPure(false); spin() }}>Trazar el giro desde cero</button>
            <p className="muted">En el 3D: arrastra para rotar; dos dedos o Ctrl y rueda para acercar.</p>
          </div>
        </details>
      </div>

      <div className="fb-steps">
        <StepDebugger
          stacked
          steps={steps}
          onProgress={follow}
          onAsk={actions.onAsk}
          onSelectLine={(line, flatLines) => {
            actions.onSelectLine(line, flatLines)
            follow(line)
          }}
        />
      </div>
    </div>
  )
}
