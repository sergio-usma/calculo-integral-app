/* El puente con Python: todo corre en un Web Worker con Pyodide + SymPy (ver worker.ts), así la página nunca se
   congela. Si un cálculo se eterniza, se detiene el hilo y se avisa; el siguiente arranca de nuevo. */
import type { CalcRequest, CalcResult } from './ops'
import type { Out } from './worker'

/** Lo más que se espera un cálculo o un guion (sin contar la descarga de Python). */
const LIMIT_MS = 45_000
const SLOW = 'El cálculo tardó demasiado y se detuvo. Prueba con una expresión más sencilla o divídela en partes.'

let worker: Worker | null = null
let seq = 0
const waiting = new Map<number, { status: (s: string) => void; done: (r: string) => void; fail: (e: Error) => void }>()

function stop(reason: string) {
  worker?.terminate()
  worker = null
  for (const w of waiting.values()) w.fail(new Error(reason))
  waiting.clear()
}

function engine(): Worker {
  if (!worker) {
    worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = (e: MessageEvent<Out>) => {
      const m = e.data
      const w = waiting.get(m.id)
      // Lo que avisa la descarga iniciada al abrir la página lo ve quien ya esté esperando.
      if (!w) {
        if ('status' in m) for (const x of waiting.values()) x.status(m.status)
        return
      }
      if ('status' in m) w.status(m.status)
      else if ('result' in m) w.done(m.result)
      else w.fail(new Error(m.error))
    }
    worker.onerror = (e) => stop(e.message || 'Python falló al arrancar.')
  }
  return worker
}

/** Manda un pedido al hilo de Python. El límite de tiempo corre desde `busy` (calcular o ejecutar), no desde la descarga. */
function ask(msg: { json: string } | { code: string }, onStatus: (s: string) => void, busy: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const id = ++seq
    let timer = 0
    const finish = () => {
      window.clearTimeout(timer)
      waiting.delete(id)
    }
    waiting.set(id, {
      status: (s) => {
        onStatus(s)
        if (s === busy && !timer)
          timer = window.setTimeout(() => {
            finish()
            stop('Se reinició Python')
            reject(new Error(SLOW))
          }, LIMIT_MS)
      },
      done: (r) => {
        finish()
        resolve(r)
      },
      fail: (e) => {
        finish()
        reject(e)
      },
    })
    engine().postMessage({ id, ...msg })
  })
}

/** Empieza a descargar Python en segundo plano (al abrir la Calculadora), para que el primer cálculo sea rápido. */
export const warmUp = () => {
  if (typeof Worker === 'undefined') return
  engine().postMessage({ id: ++seq, warm: true })
}

export async function calculate(req: CalcRequest, onStatus: (s: string) => void): Promise<CalcResult> {
  return JSON.parse(await ask({ json: JSON.stringify(req) }, onStatus, 'Calculando…')) as CalcResult
}

/** Ejecuta un guion de Python y devuelve lo que imprimió; si falló, las últimas líneas del error. */
export async function runPython(code: string, onStatus: (s: string) => void): Promise<{ out: string; err: string | null }> {
  return JSON.parse(await ask({ code }, onStatus, 'Ejecutando…')) as { out: string; err: string | null }
}
