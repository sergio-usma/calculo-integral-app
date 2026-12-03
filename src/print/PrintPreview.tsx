/* Vista previa del documento, al tamaño real del papel, y la impresión. Lo que se ve aquí es
   exactamente lo que se imprime: la hoja tiene el ancho de texto del papel elegido. */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '../components/Icon'
import { MODULE_NAME } from './builders'
import { fitDocument } from './fit'
import type { FitReport } from './fit'
import type { Printable } from './PrintContext'
import { PrintDocView } from './PrintDocView'
import { DEFAULT_OPTIONS, KIND_NAME, MARGIN_MM, PAPER, gridMm, validateDoc } from './schema'
import type { OptionKey, PrintDoc, PrintOptions } from './schema'
import './print.css'

const OPTION_LABEL: Record<OptionKey, [string, string]> = {
  solutions: ['Con la solución', 'Apágalo para repartirlo como taller: queda el enunciado con espacio para resolver.'],
  notes: ['El porqué de cada línea', 'La explicación de cada línea, en la columna del margen.'],
  workspace: ['Espacio para resolver', 'Cuadrícula en blanco después de cada enunciado.'],
  casio: ['Teclas de la Casio', 'Cómo comprobar el resultado con la fx-570ES PLUS.'],
  theory: ['Teoría del tema', 'Antes del ejercicio, la lección como en un libro: idea, fórmulas, pistas, trucos y errores comunes.'],
}

/** El color del módulo en el encabezado de página (el papel siempre es claro). */
const MODULE_INK = { precalculo: '#0b5f58', 'calculo-1': '#a3154f', 'calculo-2': '#3730a3' } as const

const MM = 96 / 25.4

/** El texto del encabezado de página va dentro de una cadena de CSS. */
const cssString = (s: string) => `"${s.replace(/[\\"]/g, '\\$&').replace(/\n/g, ' ')}"`

function pageRule(doc: PrintDoc, o: PrintOptions) {
  const run = `font-family: 'Atkinson Hyperlegible', 'Segoe UI', sans-serif; font-size: 10pt; color: #4a5260;`
  return `@page { size: ${PAPER[o.paper].size}; margin: ${MARGIN_MM.top}mm ${MARGIN_MM.side}mm ${MARGIN_MM.bottom}mm;
  @top-left { content: ${cssString(doc.module ? `Cálculo desde cero · ${MODULE_NAME[doc.module]}` : 'Cálculo desde cero')}; ${run}${doc.module ? ` color: ${MODULE_INK[doc.module]};` : ''} }
  @top-right { content: ${cssString(`${KIND_NAME[doc.kind]} · ${doc.title}`.slice(0, 90))}; ${run} }
  @bottom-right { content: "Página " counter(page) " de " counter(pages); ${run} }
}`
}

export function PrintPreview({ printable, onClose }: { printable: Printable; onClose: () => void }) {
  const [o, setO] = useState<PrintOptions>(() => ({ ...DEFAULT_OPTIONS, ...printable.defaults }))
  const [doc, setDoc] = useState<PrintDoc | null>(null)
  const [error, setError] = useState('')
  const [fit, setFit] = useState<{ report: FitReport; pages: number } | null>(null)
  const [k, setK] = useState(1)
  /** Solo en pantalla: dibuja las 12 columnas para revisar la composición. Nunca se imprime. */
  const [showGrid, setShowGrid] = useState(false)
  const sheet = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const closeBtn = useRef<HTMLButtonElement>(null)
  // Lo que cambia el contenido (no el papel ni la letra) vuelve a construir el documento.
  const contentKey = `${o.solutions}|${o.notes}|${o.workspace}|${o.casio}|${o.theory}`

  useEffect(() => {
    let alive = true
    setFit(null)
    setError('')
    Promise.resolve()
      .then(() => printable.build(o))
      .then((raw) => {
        if (!alive) return
        const { doc, issues } = validateDoc(raw)
        if (issues.length && import.meta.env.DEV) console.warn('[impresión] el documento se reparó:', issues)
        setDoc(doc)
      })
      .catch((e: unknown) => alive && setError(e instanceof Error ? e.message : String(e)))
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [printable, contentKey])

  // Abierta, la vista previa es lo único que se imprime; al cerrarla todo vuelve a su sitio.
  useEffect(() => {
    document.body.classList.add('pv-on')
    const before = document.activeElement as HTMLElement | null
    closeBtn.current?.focus()
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', esc)
    return () => {
      document.body.classList.remove('pv-on')
      window.removeEventListener('keydown', esc)
      before?.focus?.()
    }
  }, [onClose])

  const renderKey = `${contentKey}|${o.paper}|${o.size}|${o.name}|${o.course}|${doc?.file}`
  // Después de pintar (y de cargar la letra), cada fórmula se ajusta al ancho de la hoja.
  useLayoutEffect(() => {
    if (!doc || !sheet.current) return
    let alive = true
    const root = sheet.current
    void document.fonts.ready.then(() => {
      if (!alive) return
      const report = fitDocument(root, o.size)
      const pageMm = PAPER[o.paper].height - MARGIN_MM.top - MARGIN_MM.bottom
      setFit({ report, pages: Math.max(1, Math.ceil(root.scrollHeight / (pageMm * MM))) })
    })
    return () => {
      alive = false
    }
  }, [doc, renderKey, o.size, o.paper])

  // En pantallas angostas la hoja se ve reducida; se mide siempre a tamaño real.
  useEffect(() => {
    const el = stage.current
    if (!el) return
    const paperPx = PAPER[o.paper].width * MM
    const ro = new ResizeObserver(() => setK(Math.min(1, (el.clientWidth - 16) / paperPx)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [o.paper])

  const style = useMemo(() => (doc ? pageRule(doc, o) : ''), [doc, o])
  const print = () => {
    if (!doc) return
    const title = document.title
    document.title = doc.file
    const restore = () => {
      document.title = title
      window.removeEventListener('afterprint', restore)
    }
    window.addEventListener('afterprint', restore)
    window.print()
  }
  const set = <K extends keyof PrintOptions>(key: K, v: PrintOptions[K]) => setO((x) => ({ ...x, [key]: v }))
  const paperPx = PAPER[o.paper].width * MM
  const grid = gridMm(o.paper)
  const [sheetH, setSheetH] = useState(0)
  useEffect(() => {
    const el = sheet.current?.parentElement
    if (!el) return
    const ro = new ResizeObserver(() => setSheetH(el.offsetHeight))
    ro.observe(el)
    return () => ro.disconnect()
  }, [doc])

  return createPortal(
    <div className="pv" role="dialog" aria-modal="true" aria-labelledby="pv-title">
      <style>{style}</style>
      <div className="pv-bar">
        <div className="pv-bar-head">
          <h2 id="pv-title">PDF {/^el /.test(printable.what) ? `del ${printable.what.slice(3)}` : `de ${printable.what}`}</h2>
          <button ref={closeBtn} type="button" className="btn btn-icon" onClick={onClose} aria-label="Cerrar la vista previa" title="Cerrar (Esc)">
            <Icon name="close" />
          </button>
        </div>
        <div className="pv-controls">
          <div className="pv-group">
            <span className="pv-label" id="pv-paper">Papel</span>
            <div className="seg" role="group" aria-labelledby="pv-paper">
              {(['carta', 'a4'] as const).map((p) => (
                <button key={p} type="button" className={`seg-b ${o.paper === p ? 'on' : ''}`} aria-pressed={o.paper === p} onClick={() => set('paper', p)}>
                  {p === 'carta' ? 'Carta' : 'A4'}
                </button>
              ))}
            </div>
          </div>
          <div className="pv-group">
            <span className="pv-label" id="pv-size">Letra</span>
            <div className="seg" role="group" aria-labelledby="pv-size">
              {([11, 12] as const).map((s) => (
                <button key={s} type="button" className={`seg-b ${o.size === s ? 'on' : ''}`} aria-pressed={o.size === s} onClick={() => set('size', s)}>
                  {s} pt
                </button>
              ))}
            </div>
          </div>
          {printable.options.map((key) => (
            <label key={key} className="check pv-check" title={OPTION_LABEL[key][1]}>
              <input type="checkbox" checked={o[key]} onChange={(e) => set(key, e.target.checked)} /> {OPTION_LABEL[key][0]}
            </label>
          ))}
          <label className="check pv-check" title="Dibuja las 12 columnas de la página. Solo se ve aquí: no se imprime.">
            <input type="checkbox" checked={showGrid} onChange={(e) => setShowGrid(e.target.checked)} /> Ver rejilla
          </label>
          <details className="pv-who">
            <summary>Nombre y curso</summary>
            <label>
              Nombre
              <input value={o.name} onChange={(e) => set('name', e.target.value)} autoComplete="off" />
            </label>
            <label>
              Curso o grupo
              <input value={o.course} onChange={(e) => set('course', e.target.value)} autoComplete="off" />
            </label>
            <p className="muted">Solo se imprimen: no se guardan ni se envían.</p>
          </details>
        </div>
        <div className="pv-go">
          <button type="button" className="btn btn-primary btn-big btn-with-icon" onClick={print} disabled={!fit}>
            <Icon name="printer" />
            <span>{fit ? 'Guardar PDF o imprimir' : 'Preparando…'}</span>
          </button>
          <p className="pv-status" role="status">
            {error
              ? `No se pudo preparar el documento: ${error}`
              : fit
                ? `${fit.pages === 1 ? 'Una hoja' : `Unas ${fit.pages} hojas`} ${o.paper === 'carta' ? 'carta' : 'A4'}. En la ventana de impresión elige «Guardar como PDF» y quita «Encabezados y pies de página».`
                : 'Componiendo el documento…'}
          </p>
        </div>
      </div>
      <div className="pv-stage" ref={stage}>
        <div className="pv-scaler" style={{ width: paperPx * k, height: sheetH ? sheetH * k : undefined }}>
          <div className={showGrid ? 'pv-paper pv-show-grid' : 'pv-paper'} style={{ width: paperPx, transform: k < 1 ? `scale(${k})` : undefined, ['--pd-size' as string]: `${o.size}pt`, ['--pd-text' as string]: `${grid.text}mm`, ['--pd-col' as string]: `${grid.col.toFixed(2)}mm`, ['--pd-gutter' as string]: `${grid.gutter}mm`, ['--pd-rail' as string]: `${grid.rail.toFixed(2)}mm`, ['--pd-main' as string]: `${grid.main.toFixed(2)}mm` }}>
            <div ref={sheet} key={renderKey} className="pv-sheet">
              {doc && <PrintDocView doc={doc} o={o} />}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
