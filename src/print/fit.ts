/* Ajuste al ancho del papel, después de pintar. La vista previa tiene exactamente el ancho de texto
   de la hoja, así que lo que cabe aquí cabe impreso. Para cada fórmula que se sale, en este orden:
     1. si tiene nota al margen, la línea pasa a ocupar todo el ancho y la nota va debajo;
     2. se reduce la letra de la fórmula, nunca por debajo de 8,5 pt (`MATH_PT.fitMin`);
     3. se deja que KaTeX la parta en los signos de relación y de operación (=, +, −);
     4. si aun así no cabe (una tabla ancha), se escala para que no quede cortada, y se avisa en la consola.
   Las tablas que se salen pasan a letra de 10 pt con celdas que pueden partirse. */
import katex from 'katex'
import { MATH_PT, TYPE_PT } from './schema'

const PT = 96 / 72
/** KaTeX dibuja la matemática del procedimiento a 10 pt sobre texto de 11 pt. */
const KATEX_SCALE = MATH_PT.line / TYPE_PT.body

const over = (el: HTMLElement) => el.scrollWidth > el.clientWidth + 1

function shrink(el: HTMLElement, bodyPt: number): boolean {
  // Letra de la fórmula en puntos, de la normal hasta `fitMin` efectivos.
  const minPt = MATH_PT.fitMin / KATEX_SCALE
  for (let pt = bodyPt - 0.5; pt >= minPt - 1e-6; pt -= 0.5) {
    el.style.fontSize = `${pt.toFixed(2)}pt`
    if (!over(el)) return true
  }
  el.style.fontSize = `${minPt.toFixed(2)}pt`
  return !over(el)
}

/** Vuelve a dibujar la fórmula en modo de línea, que KaTeX puede partir. */
function breakable(el: HTMLElement): boolean {
  const tex = el.dataset.tex
  if (!tex) return false
  el.innerHTML = katex.renderToString(`\\displaystyle ${tex}`, { displayMode: false, throwOnError: false, strict: 'ignore' })
  el.classList.add('pd-math-wrap')
  return !over(el)
}

function scale(el: HTMLElement) {
  const inner = el.firstElementChild as HTMLElement | null
  if (!inner) return
  const k = el.clientWidth / inner.scrollWidth
  inner.style.display = 'inline-block'
  inner.style.transformOrigin = 'left top'
  inner.style.transform = `scale(${k.toFixed(3)})`
  el.style.height = `${inner.getBoundingClientRect().height}px`
  el.dataset.fit = 'scaled'
  console.warn('[impresión] fórmula escalada para que quepa:', el.dataset.tex)
}

export interface FitReport {
  stacked: number
  shrunk: number
  wrapped: number
  scaled: number
}

export function fitDocument(root: HTMLElement, bodyPt: number): FitReport {
  const report: FitReport = { stacked: 0, shrunk: 0, wrapped: 0, scaled: 0 }
  for (const el of root.querySelectorAll<HTMLElement>('.pd-math')) {
    if (!over(el)) continue
    const line = el.closest('.pd-line')
    if (line && !line.classList.contains('pd-line-bare') && !line.classList.contains('pd-line-stack')) {
      line.classList.add('pd-line-stack')
      report.stacked++
      if (!over(el)) continue
    }
    if (shrink(el, bodyPt)) {
      report.shrunk++
      continue
    }
    el.style.fontSize = ''
    if (breakable(el)) {
      report.wrapped++
      continue
    }
    if (shrink(el, bodyPt)) {
      report.wrapped++
      continue
    }
    scale(el)
    report.scaled++
  }
  for (const t of root.querySelectorAll<HTMLElement>('.pd-table-wrap')) {
    if (over(t)) t.classList.add('pd-table-tight')
  }
  return report
}

/** Los puntos de la letra del cuerpo, para pasarlos a píxeles en la vista previa. */
export const ptToPx = (pt: number) => pt * PT
