/// <reference lib="webworker" />
/* Python de la app en su propio hilo (Pyodide + SymPy): la Calculadora (calc.py), «Ejecutar» de la vista Python
   y el valor exacto del sólido. Descargar Python (~10 MB), prepararlo y calcular no congelan la página
   (en el celular, ni el desplazamiento ni el teclado). Una sola copia de Python para todo. */
import source from './calc.py?raw'

const VERSION = '0.27.7'
const BASE = `https://cdn.jsdelivr.net/pyodide/v${VERSION}/full/`

type In = { id: number; warm: true } | { id: number; json: string } | { id: number; code: string }
export type Out = { id: number; status: string } | { id: number; result: string } | { id: number; error: string }

const post = (m: Out) => (self as unknown as DedicatedWorkerGlobalScope).postMessage(m)

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Pyodide = any
let python: Promise<Pyodide> | null = null
let engine: Promise<(json: string) => string> | null = null

function loadPython(id: number): Promise<Pyodide> {
  if (!python) {
    python = (async () => {
      post({ id, status: 'Descargando el intérprete de Python (~10 MB, solo la primera vez)…' })
      const mod = await import(/* @vite-ignore */ `${BASE}pyodide.mjs`).catch(() => {
        throw new Error('No se pudo descargar Python (¿sin internet?)')
      })
      const py = await mod.loadPyodide({ indexURL: BASE })
      post({ id, status: 'Cargando SymPy…' })
      await py.loadPackage('sympy')
      return py
    })().catch((e) => {
      python = null
      throw e
    })
  }
  return python
}

function loadEngine(id: number) {
  if (!engine) {
    engine = (async () => {
      const py = await loadPython(id)
      post({ id, status: 'Preparando la calculadora…' })
      await py.runPythonAsync(source)
      const main = py.globals.get('calc_main')
      return (json: string) => String(main(json))
    })().catch((e) => {
      engine = null
      throw e
    })
  }
  return engine
}

/** Un guion suelto: devuelve lo que imprimió y, si falló, las últimas líneas del error. */
async function runCode(id: number, code: string) {
  const py = await loadPython(id)
  const out: string[] = []
  py.setStdout({ batched: (s: string) => out.push(s) })
  py.setStderr({ batched: (s: string) => out.push(s) })
  post({ id, status: 'Ejecutando…' })
  try {
    await py.runPythonAsync(code)
    return { out: out.join('\n'), err: null }
  } catch (e) {
    return { out: out.join('\n'), err: String((e as Error).message ?? e).split('\n').slice(-6).join('\n') }
  }
}

self.onmessage = async (e: MessageEvent<In>) => {
  const m = e.data
  try {
    if ('warm' in m) return void (await loadEngine(m.id))
    if ('code' in m) return post({ id: m.id, result: JSON.stringify(await runCode(m.id, m.code)) })
    const run = await loadEngine(m.id)
    post({ id: m.id, status: 'Calculando…' })
    post({ id: m.id, result: run(m.json) })
  } catch (err) {
    if (!('warm' in m)) post({ id: m.id, error: String((err as Error)?.message ?? err) })
  }
}
