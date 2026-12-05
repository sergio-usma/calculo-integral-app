/* La Calculadora: escribe (o fotografía) una operación de Álgebra, Cálculo diferencial e integral, Álgebra lineal o Cálculo vectorial
   y obtén el resultado exacto y decimal, la gráfica, el paso a paso en el visor de siempre (con el agente en cada línea),
   una comprobación independiente y el código Python. El motor es SymPy, en el navegador. */
import { useEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { LATEX_HINT, useAgent } from '../agent/AgentContext'
import { transcribe } from '../agent/client'
import { DEFAULT_PARAMS, MATRIX_ACTIONS, OPS, OP_KEYS, SUBJECTS, buildRequest, opById } from '../calc/ops'
import type { CalcResult, MatrixAction, OpId, Params, Side } from '../calc/ops'
import { shrinkImage } from '../calc/image'
import { calculate, warmUp } from '../calc/run'
import { Graph } from '../components/Graph'
import { Icon, IconButton } from '../components/Icon'
import { MathField } from '../components/MathField'
import { Row } from '../components/Sheet'
import { StepDebugger } from '../components/StepDebugger'
import { Tex } from '../components/Tex'
import { COLORS, autoView, compileRow } from '../graph/plane'
import type { View } from '../graph/plane'
import { encodeShare } from '../graph/persist'
import { getItem, parseJson, setItem } from '../storage'
import type { Step } from '../engine/types'
import { calcDoc } from '../print/builders'
import { usePrintable } from '../print/PrintContext'
import type { Printable } from '../print/PrintContext'

const HISTORY_KEY = 'ci.calc.history'
const HISTORY_MAX = 12

interface Saved {
  op: OpId
  latex: string
  params: Params
  title: string
}

const isSaved = (v: unknown): v is Saved => {
  const s = v as Saved
  return !!s && typeof s.latex === 'string' && typeof s.title === 'string' && OPS.some((o) => o.id === s.op) && !!s.params && typeof s.params === 'object'
}

function loadHistory(): Saved[] {
  const list = parseJson(getItem(HISTORY_KEY))
  return Array.isArray(list) ? list.filter(isSaved).map((s) => ({ ...s, params: { ...DEFAULT_PARAMS, ...s.params } })).slice(0, HISTORY_MAX) : []
}

/** Los datos que pide cada operación, en casillas de texto («pi/2», «oo» para infinito). */
const FIELDS: Partial<Record<OpId, [keyof Params, string, string][]>> = {
  derivative: [['var', 'Respecto de', 'x'], ['order', 'Orden', '1']],
  integral: [['var', 'Variable', 'x'], ['a', 'Desde', 'vacío: indefinida'], ['b', 'Hasta', 'vacío: indefinida']],
  double: [['var', 'Variable de adentro', 'y'], ['a', 'Desde', '0'], ['b', 'Hasta', 'x'], ['var2', 'Variable de afuera', 'x'], ['a2', 'Desde', '0'], ['b2', 'Hasta', '1']],
  limit: [['var', 'Variable', 'x'], ['point', 'Tiende a', '0 · oo · pi/2']],
  taylor: [['var', 'Variable', 'x'], ['point', 'Alrededor de', '0'], ['order', 'Hasta el grado', '4']],
  solve: [['var', 'Despejar', 'automático']],
  gradient: [['var', 'Variables', 'x,y,z']],
  divergence: [['var', 'Variables', 'x,y,z']],
  curl: [['var', 'Variables', 'x,y,z']],
}

const NAMES = ['f', 'g', 'h', 'p']

/** El encuadre de la gráfica: el de Graficar, ampliado para que se vean la región y los puntos marcados. */
function viewOf(plot: NonNullable<CalcResult['plot']>): View {
  const [x0, x1, y0, y1] = autoView(plot.curves.map((c, i) => compileRow(i, c.tex, COLORS[i])))
  const xs = [x0, x1, ...(plot.region ? [plot.region.a, plot.region.b] : []), ...(plot.marks ?? []).map((m) => m.x)]
  const ys = [y0, y1, ...(plot.marks ?? []).map((m) => m.y)]
  const [a, b, c, d] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const padX = (b - a) * (a < x0 || b > x1 ? 0.15 : 0)
  const padY = (d - c) * (c < y0 || d > y1 ? 0.15 : 0)
  return [a - padX, b + padX, c - padY, d + padY]
}

function graficarLink(plot: NonNullable<CalcResult['plot']>) {
  const entries = plot.curves.map((c, i) => ({ id: i + 1, latex: `${NAMES[i]}(x)=${c.tex}`, color: COLORS[i], visible: true }))
  return `/graficar?modo=plano&d=${encodeShare({ entries: JSON.stringify(entries) })}`
}

export function Calculadora() {
  const [sp, setSp] = useSearchParams()
  const agent = useAgent()
  const { setProblem, selectRef } = agent
  const [op, setOp] = useState<OpId>(() => (OPS.some((o) => o.id === sp.get('op')) ? (sp.get('op') as OpId) : 'auto'))
  const [latex, setLatex] = useState(() => sp.get('q') ?? '')
  const [params, setParams] = useState<Params>(() => {
    try {
      return { ...DEFAULT_PARAMS, ...(JSON.parse(sp.get('p') ?? '{}') as Partial<Params>) }
    } catch {
      return DEFAULT_PARAMS
    }
  })
  const [result, setResult] = useState<CalcResult | null>(null)
  /** Lo que se escribió para el resultado que se ve. */
  const [resultFor, setResultFor] = useState('')
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const [reading, setReading] = useState(false)
  const [history, setHistory] = useState<Saved[]>(loadHistory)
  const [copied, setCopied] = useState('')
  const camera = useRef<HTMLInputElement>(null)
  const gallery = useRef<HTMLInputElement>(null)
  const results = useRef<HTMLDivElement>(null)
  /** Lo último resuelto: al escribirlo en la dirección no se vuelve a resolver. */
  const solved = useRef<string | null>(null)
  const current = opById(op)
  const set = (p: Partial<Params>) => setParams((old) => ({ ...old, ...p }))

  // Python empieza a descargarse al abrir la página: el primer cálculo ya no espera los ~10 MB.
  useEffect(() => warmUp(), [])

  const solve = async (o: OpId = op, tex: string = latex, given: Params = params) => {
    const req = buildRequest(o, tex, given)
    if ('error' in req) {
      setError(req.error)
      setResult(null)
      return
    }
    setBusy(true)
    setError('')
    try {
      const out = await calculate(req, setStatus)
      if (!out.ok) {
        setError(out.error ?? 'No se pudo resolver.')
        setResult(null)
      } else {
        setResult(out)
        setResultFor(tex)
        const saved: Saved = { op: o, latex: tex, params: given, title: out.title }
        const next = [saved, ...history.filter((h) => h.latex !== tex || h.op !== o)].slice(0, HISTORY_MAX)
        setHistory(next)
        setItem(HISTORY_KEY, JSON.stringify(next))
        const changed = Object.fromEntries(Object.entries(given).filter(([k, v]) => v && v !== DEFAULT_PARAMS[k as keyof Params]))
        solved.current = tex
        setSp({ q: tex, ...(o !== 'auto' ? { op: o } : {}), ...(Object.keys(changed).length ? { p: JSON.stringify(changed) } : {}) }, { replace: true })
        requestAnimationFrame(() => results.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
      }
    } catch (e) {
      setError((e as Error).message || 'No se pudo cargar el motor de cálculo.')
    }
    setStatus('')
    setBusy(false)
  }

  // Un enlace (?q=…) se resuelve al llegar, también si se abre otro estando ya en la página.
  const asked = sp.get('q') ?? ''
  useEffect(() => {
    if (!asked || asked === solved.current) return
    solved.current = asked
    const o: OpId = OPS.some((x) => x.id === sp.get('op')) ? (sp.get('op') as OpId) : 'auto'
    let given = DEFAULT_PARAMS
    try {
      given = { ...DEFAULT_PARAMS, ...(JSON.parse(sp.get('p') ?? '{}') as Partial<Params>) }
    } catch {
      // Datos dañados en el enlace: se usan los de siempre.
    }
    setOp(o)
    setLatex(asked)
    setParams(given)
    void solve(o, asked, given)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asked])

  // El agente conoce la operación y cada línea del procedimiento.
  const steps: Step[] = useMemo(() => (result?.steps ?? []).map((s) => ({ title: s.title, why: s.why, lines: s.lines, notes: s.notes })), [result])
  const mathLines = useMemo(() => steps.flatMap((s) => s.lines), [steps])
  useEffect(() => {
    if (!result) return
    setProblem({
      id: 'calculadora',
      title: `Calculadora: ${result.title}`,
      statement: `$${result.input_tex}$`,
      method: `${result.title}. Resultado: $${result.result_tex}$. Pasos: ${result.steps.map((s) => s.title).join(' → ')}.`,
      mathLines,
      pyLines: result.python.split('\n'),
      quick: [
        ['Explícame el método', `Explícame el método que se usó en esta operación (${result.title}), con mis propias palabras de estudiante, y cuándo conviene usarlo.` + LATEX_HINT],
        ['Un ejemplo parecido', 'Dame un ejercicio parecido a este, un poco más difícil, para practicar. No me des la respuesta todavía.' + LATEX_HINT],
        ['¿Dónde se suele fallar?', '¿Dónde se suele equivocar la gente en una operación como esta? Señala las líneas del procedimiento donde hay que tener cuidado.' + LATEX_HINT],
        ['Otro camino', '¿Hay otro método para resolver esto? Muéstramelo paso a paso y compáralo con el de la calculadora.' + LATEX_HINT],
      ],
    })
    selectRef(null)
  }, [result, mathLines, setProblem, selectRef])
  useEffect(() => () => setProblem(null), [setProblem])

  const readImage = async (file: Blob | null | undefined) => {
    if (!file) return
    if (!agent.configured) {
      setError('Para leer fotos hace falta el agente: actívalo en Ajustes (el incluido o tu propia clave).')
      return
    }
    setReading(true)
    setError('')
    try {
      const image = await shrinkImage(file)
      const tex = await transcribe(agent.settings, image)
      // Se pone en el campo para revisarlo: nunca se resuelve sin que lo confirmes.
      setOp('auto')
      setLatex(tex)
      setResult(null)
      setStatus('Revisa lo que leí en el campo y pulsa «Resolver».')
    } catch (e) {
      setError((e as Error).message)
    }
    setReading(false)
  }
  const pick = (e: ChangeEvent<HTMLInputElement>) => {
    void readImage(e.target.files?.[0])
    e.target.value = ''
  }
  // Pegar una captura (Ctrl+V) en cualquier parte de la página.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const item = [...(e.clipboardData?.items ?? [])].find((i) => i.type.startsWith('image/'))
      if (!item) return
      e.preventDefault()
      void readImage(item.getAsFile())
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  })

  const copy = async (text: string, what: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(what)
      setTimeout(() => setCopied(''), 1500)
    } catch {
      setCopied('')
    }
  }

  const choose = (id: OpId) => {
    setOp(id)
    setParams(DEFAULT_PARAMS)
    setResult(null)
    setError('')
  }
  const runExample = (id: OpId, tex: string, p: Partial<Params> = {}) => {
    const given = { ...DEFAULT_PARAMS, ...p }
    setOp(id)
    setLatex(tex)
    setParams(given)
    void solve(id, tex, given)
  }

  const fields = FIELDS[op] ?? []
  const plot = result?.plot
  const view = useMemo(() => (plot ? viewOf(plot) : null), [plot])
  // Con un resultado a la vista, se puede llevar en PDF; el QR vuelve a abrir esta misma operación.
  const printable = useMemo<Printable | null>(() => {
    if (!result) return null
    const href = `/calculadora?${new URLSearchParams({ op, q: resultFor, p: JSON.stringify(params) })}`
    return { what: 'este cálculo', options: ['notes'], build: () => calcDoc(result, href, view as [number, number, number, number] | null) }
  }, [result, resultFor, op, params, view])
  usePrintable(printable)

  return (
    <div className="page calculadora">
      <Row>
        <h1>Calculadora</h1>
        <p className="lead">Integrales, derivadas, límites, ecuaciones, matrices y cálculo vectorial: el resultado exacto, la gráfica y el procedimiento línea por línea, con el agente para preguntar por cualquier línea.</p>
      </Row>

      <Row rule margin={<h2>Operación</h2>}>
        <div className="cx-ops" role="group" aria-label="Operación">
          {SUBJECTS.map((subject) => (
            <div key={subject} className="cx-group">
              {subject !== 'Automático' && <span className="cx-subject">{subject}</span>}
              <div className="cx-chips">
                {OPS.filter((o) => o.subject === subject).map((o) => (
                  <button key={o.id} type="button" className="chip cx-chip" aria-pressed={op === o.id} onClick={() => choose(o.id)}>
                    <Icon name={o.icon} size={16} /> {o.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Row>

      <Row rule margin={<h2>{current.id === 'auto' ? 'Escribe' : current.label}</h2>}>
        <p className="muted cx-hint">{current.hint}</p>
        <div className="cx-input">
          <MathField label={current.id === 'auto' ? 'Operación' : current.label} value={latex} onChange={setLatex} onEnter={() => void solve()} vars={['x', 'y']} extras={OP_KEYS[op]} />
        </div>
        {op === 'matrix' && (
          <div className="seg cx-actions" role="group" aria-label="Qué calcular con la matriz">
            {MATRIX_ACTIONS.map(([id, label]) => (
              <button key={id} type="button" className={`seg-b${params.action === id ? ' on' : ''}`} aria-pressed={params.action === id} onClick={() => set({ action: id as MatrixAction })}>
                {label}
              </button>
            ))}
          </div>
        )}
        {fields.length > 0 && (
          <div className="cx-params">
            {fields.map(([k, label, hint]) => (
              <label key={k} className="field cx-param">
                {label}
                <input value={params[k] as string} placeholder={hint} onChange={(e) => set({ [k]: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && void solve()} autoCapitalize="off" autoCorrect="off" spellCheck={false} />
              </label>
            ))}
            {op === 'limit' && (
              <label className="field cx-param">
                Lado
                <select value={params.side} onChange={(e) => set({ side: e.target.value as Side })}>
                  <option value="">Los dos</option>
                  <option value="-">Por la izquierda</option>
                  <option value="+">Por la derecha</option>
                </select>
              </label>
            )}
          </div>
        )}
        <div className="cx-go">
          <button type="button" className="btn btn-primary btn-big btn-with-icon" onClick={() => void solve()} disabled={busy}>
            <Icon name="play" /> {busy ? 'Resolviendo…' : 'Resolver'}
          </button>
          <button type="button" className="btn btn-with-icon" onClick={() => camera.current?.click()} disabled={reading} title="Toma una foto de la fórmula">
            <Icon name="camera" /> Foto
          </button>
          <button type="button" className="btn btn-with-icon" onClick={() => gallery.current?.click()} disabled={reading} title="Elige una imagen; también puedes pegar una captura con Ctrl+V">
            <Icon name="image" /> Imagen
          </button>
          <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={pick} />
          <input ref={gallery} type="file" accept="image/*" hidden onChange={pick} />
          {latex && (
            <IconButton icon="close" label="Borrar" className="btn btn-icon" onClick={() => { setLatex(''); setResult(null); setError('') }} />
          )}
        </div>
        <p className="cx-status" role="status" aria-live="polite">
          {reading ? 'Leyendo la imagen…' : status}
        </p>
        {error && <p className="note warn" role="alert">{error}</p>}
      </Row>

      {!result && !busy && (
        <Row rule margin={<h2>Ejemplos</h2>}>
          <div className="cx-examples">
            {(op === 'auto' ? OPS.filter((o) => o.id !== 'auto') : [current]).map((o) =>
              o.examples.slice(0, op === 'auto' ? 1 : 4).map((ex) => (
                <button key={o.id + ex.latex} type="button" className="cx-example" onClick={() => runExample(o.id, ex.latex, ex.params)}>
                  <span className="cx-example-op">{o.label}</span>
                  <Tex>{ex.latex}</Tex>
                </button>
              )),
            )}
          </div>
          {history.length > 0 && (
            <>
              <h3 className="cx-h3">Lo último que calculaste</h3>
              <div className="cx-examples">
                {history.map((h) => (
                  <button key={h.op + h.latex} type="button" className="cx-example" onClick={() => runExample(h.op, h.latex, h.params)}>
                    <span className="cx-example-op">{h.title}</span>
                    <Tex>{h.latex}</Tex>
                  </button>
                ))}
              </div>
            </>
          )}
        </Row>
      )}

      {result && (
        <div ref={results} className="cx-results" data-for={resultFor}>
          <Row rule margin={<h2>Interpretado como</h2>}>
            <p className="cx-kind">{result.title}</p>
            <Tex block>{result.input_tex}</Tex>
          </Row>

          <Row rule margin={<h2>Resultado</h2>}>
            <div className="cx-result">
              {/* El exacto primero y su decimal en el mismo renglón («\frac{4}{3}\approx 1.33»); una función no lleva decimal. */}
              <Tex block>{result.decimal ? `${result.result_tex}\\approx ${result.decimal}` : result.result_tex}</Tex>
            </div>
            {result.alt.length > 0 && (
              <div className="cx-alt">
                <span className="muted">Otras formas</span>
                {result.alt.map((a) => <Tex key={a} block>{a}</Tex>)}
              </div>
            )}
            <div className="res-actions">
              <button type="button" className="btn btn-with-icon" onClick={() => void copy(result.result_tex, 'latex')}>
                <Icon name="copy" /> {copied === 'latex' ? 'Copiado' : 'Copiar LaTeX'}
              </button>
              <button type="button" className="btn btn-with-icon" onClick={() => void copy(location.href, 'link')}>
                <Icon name="link" /> {copied === 'link' ? 'Enlace copiado' : 'Copiar enlace'}
              </button>
            </div>
          </Row>

          {plot && view && (
            <Row rule margin={<h2>Gráfica</h2>}>
              <Graph
                curves={plot.curves.map((c, i) => ({ expr: c.expr, color: COLORS[i], label: c.label, dashed: c.dashed }))}
                regions={plot.region ? [{ ...plot.region, color: COLORS[0] }] : []}
                marks={plot.marks ?? []}
                view={view}
              />
              <Link className="btn btn-with-icon cx-open" to={graficarLink(plot)}>
                <Icon name="graph" /> Abrir en Graficar
              </Link>
            </Row>
          )}

          <Row rule margin={<h2>Paso a paso</h2>}>
            <StepDebugger
              key={result.input_tex + result.result_tex}
              steps={steps}
              onSelectLine={(n, flat) => selectRef({ kind: 'L', n, text: flat[n - 1].tex })}
              onAsk={(n) => void agent.send(`Explícame con detalle la línea @L${n}: qué hace, por qué es válida y qué álgebra hay escondida.` + LATEX_HINT, undefined, { action: 'Explica esta línea' })}
            />
          </Row>

          <Row rule margin={<h2>Comprobación</h2>}>
            <p className={`cx-check ${result.check.ok ? 'is-ok' : 'is-off'}`}>
              <Icon name={result.check.ok ? 'check' : 'alert'} /> {result.check.ok ? 'Comprobado por otro camino.' : 'La comprobación no coincide: revisa el resultado con el agente.'}
            </p>
            {result.check.text && <p className="muted">{result.check.text}</p>}
            {result.check.lines.map((l) => <Tex key={l} block>{l}</Tex>)}
          </Row>

          <Row rule margin={<h2>Python</h2>}>
            <p className="muted">El mismo cálculo con SymPy, para correrlo en tu computador o en un cuaderno.</p>
            <pre className="cx-py"><code>{result.python}</code></pre>
            <button type="button" className="btn btn-with-icon" onClick={() => void copy(result.python, 'py')}>
              <Icon name="copy" /> {copied === 'py' ? 'Copiado' : 'Copiar código'}
            </button>
          </Row>
        </div>
      )}
    </div>
  )
}
