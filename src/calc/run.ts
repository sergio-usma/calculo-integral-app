/* El puente con el motor: carga calc.py una sola vez en el Python del navegador (Pyodide + SymPy) y le pasa cada petición. */
import source from './calc.py?raw'
import { loadPython } from '../components/pyrun'
import type { CalcRequest, CalcResult } from './ops'

let engine: Promise<(json: string) => string> | null = null

function load(onStatus: (s: string) => void) {
  if (!engine) {
    engine = (async () => {
      const py = await loadPython(onStatus)
      onStatus('Preparando la calculadora…')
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

/** Empieza a descargar Python sin esperar (al abrir la página), para que el primer cálculo sea rápido. */
export const warmUp = (onStatus: (s: string) => void = () => {}) => void load(onStatus).catch(() => {})

export async function calculate(req: CalcRequest, onStatus: (s: string) => void): Promise<CalcResult> {
  const run = await load(onStatus)
  onStatus('Calculando…')
  // Un respiro para que se pinte «Calculando…» antes de que Python ocupe el hilo.
  await new Promise((r) => setTimeout(r, 30))
  return JSON.parse(run(JSON.stringify(req))) as CalcResult
}
