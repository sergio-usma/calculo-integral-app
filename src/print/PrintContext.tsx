/* El PDF de cualquier pantalla. Cada pantalla que tiene algo que imprimir lo registra con
   `usePrintable`; el botón de la barra superior aparece solo entonces y abre la vista previa.
   La vista previa (y su letra, el QR y las gráficas) se descarga la primera vez que se abre. */
import { Suspense, createContext, lazy, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Icon } from '../components/Icon'
import type { OptionKey, PrintDoc, PrintOptions } from './schema'

export interface Printable {
  /** Lo que dice el botón y la vista previa: «este ejercicio», «esta lección». */
  what: string
  /** Opciones que tienen sentido para este documento. */
  options: OptionKey[]
  /** Valores iniciales de esas opciones. */
  defaults?: Partial<PrintOptions>
  build: (o: PrintOptions) => PrintDoc | Promise<PrintDoc>
}

interface Ctx {
  current: Printable | null
  register: (p: Printable) => () => void
  open: (p?: Printable) => void
}

const PrintCtx = createContext<Ctx>({ current: null, register: () => () => {}, open: () => {} })

const PrintPreview = lazy(() => import('./PrintPreview').then((m) => ({ default: m.PrintPreview })))

export function PrintProvider({ children }: { children: ReactNode }) {
  // Pila: si dos partes de la pantalla registran algo, manda la última que se montó.
  const stack = useRef<Printable[]>([])
  const [current, setCurrent] = useState<Printable | null>(null)
  const [shown, setShown] = useState<Printable | null>(null)
  const register = useCallback((p: Printable) => {
    stack.current.push(p)
    setCurrent(p)
    return () => {
      stack.current = stack.current.filter((x) => x !== p)
      setCurrent(stack.current[stack.current.length - 1] ?? null)
    }
  }, [])
  const open = useCallback((p?: Printable) => {
    const target = p ?? stack.current[stack.current.length - 1]
    if (target) setShown(target)
  }, [])
  const value = useMemo(() => ({ current, register, open }), [current, register, open])
  return (
    <PrintCtx.Provider value={value}>
      {children}
      {shown && (
        <Suspense fallback={<p className="pv-loading" role="status">Preparando el documento…</p>}>
          <PrintPreview printable={shown} onClose={() => setShown(null)} />
        </Suspense>
      )}
    </PrintCtx.Provider>
  )
}

export const usePrint = () => useContext(PrintCtx)

/** Registra lo que se imprime desde esta pantalla mientras está montada. */
export function usePrintable(p: Printable | null) {
  const { register } = usePrint()
  useEffect(() => (p ? register(p) : undefined), [p, register])
}

/** Botón de la barra superior: solo aparece si la pantalla tiene algo que imprimir. */
export function PrintButton() {
  const { current, open } = usePrint()
  if (!current) return null
  const label = `PDF o imprimir ${current.what}`
  return (
    <button className="btn-top btn-top-print" onClick={() => open()} aria-label={label} title={label} aria-haspopup="dialog">
      <Icon name="printer" size={20} />
      <span className="lbl">PDF</span>
    </button>
  )
}

/** El mismo acceso dentro de una página (por ejemplo, al terminar un proyecto). */
export function PrintAction({ printable, children, className = 'btn btn-with-icon' }: { printable?: Printable; children: ReactNode; className?: string }) {
  const { current, open } = usePrint()
  const target = printable ?? current
  return (
    <button type="button" className={className} onClick={() => open(target ?? undefined)} disabled={!target} aria-haspopup="dialog">
      <Icon name="printer" />
      <span>{children}</span>
    </button>
  )
}
