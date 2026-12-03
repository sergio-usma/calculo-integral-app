/* Ajuste al ancho del papel, después de pintar. La vista previa tiene exactamente el ancho de texto
   de la hoja, así que lo que cabe aquí cabe impreso. Una fórmula del procedimiento va en un solo renglón
   (el CSS no la deja partirse); para cada una que se sale, en este orden:
     1. si tiene nota al margen, la línea pasa a ocupar todo el ancho y la nota va debajo;
     2. se reduce la letra de la fórmula, de 13 pt hasta `MATH_PT.fitMin` (10 pt);
     3. solo entonces se parte: una cadena de igualdades (o de ⇒) va alineada, un renglón por relación y el
        resultado enmarcado (chain.ts); cualquier otra fórmula, donde KaTeX la deje (=, +, −);
     4. si aun así no cabe (una tabla ancha), se escala para que no quede cortada, y se avisa en la consola.
   Al final, las fórmulas de un mismo paso quedan todas a la letra de la más reducida: el paso se lee parejo.
   Las tablas que se salen pasan a letra de 10 pt con celdas que pueden partirse. */
import katex from 'katex'
import { splitChain } from './chain'
import { MATH_PT } from './schema'

const PT = 96 / 72

const over = (el: HTMLElement) => el.scrollWidth > el.clientWidth + 1

/** La letra actual de la caja, en puntos. */
const ptOf = (el: HTMLElement) => parseFloat(getComputedStyle(el).fontSize) / PT

function shrink(el: HTMLElement): boolean {
  const from = ptOf(el)
  for (let pt = from - 0.5; pt >= MATH_PT.fitMin - 1e-6; pt -= 0.5) {
    el.style.fontSize = `${pt.toFixed(1)}pt`
    if (!over(el)) return true
  }
  el.style.fontSize = `${MATH_PT.fitMin}pt`
  return !over(el)
}

/** Lo que había antes de partir una fórmula, para deshacerlo al volver a ajustar (otro papel u otra letra). */
const original = new WeakMap<HTMLElement, string>()

/** Vuelve a dibujar la fórmula en modo de línea, que KaTeX puede partir. */
function breakable(el: HTMLElement): boolean {
  const tex = el.dataset.tex
  if (!tex) return false
  original.set(el, el.innerHTML)
  el.innerHTML = katex.renderToString(`\\displaystyle ${tex}`, { displayMode: false, throwOnError: false, strict: 'ignore' })
  el.classList.add('pd-math-wrap')
  return !over(el)
}

const render = (tex: string) => katex.renderToString(`\\displaystyle ${tex}`, { displayMode: false, throwOnError: false, strict: 'ignore' })

/** Una cadena de igualdades (o de ⇒) alineada: un renglón por relación, todas en la misma columna, y el
    último renglón (el resultado) enmarcado. `stacked`: el lado izquierdo va solo en su renglón. */
function chained(el: HTMLElement, stacked: boolean): boolean {
  const tex = el.dataset.tex
  const c = tex ? splitChain(tex) : null
  if (!c) return false
  if (!original.has(el)) original.set(el, el.innerHTML)
  const rows = c.rows
    .map((r, i) => {
      const final = i === c.rows.length - 1 ? ' pd-chain-final' : ''
      const lhs = i === 0 && !stacked ? render(c.lhs) : ''
      return `<span class="pd-chain-lhs">${lhs}</span><span class="pd-chain-rhs${final}">${render(`{} ${r.rel} ${r.rhs}`)}</span>`
    })
    .join('')
  const head = stacked ? `<span class="pd-chain-head">${render(c.lhs)}</span>` : ''
  el.innerHTML = `<span class="pd-chain${stacked ? ' pd-chain-stacked' : ''}">${head}${rows}</span>`
  el.classList.add('pd-math-chain')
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

/** Deja la hoja como la pintó React, sin los ajustes de una pasada anterior. */
function reset(root: HTMLElement) {
  for (const el of root.querySelectorAll<HTMLElement>('.pd-math')) {
    const html = original.get(el)
    if (html !== undefined) {
      el.innerHTML = html
      original.delete(el)
    }
    el.classList.remove('pd-math-wrap', 'pd-math-chain')
    el.style.fontSize = ''
    el.style.height = ''
    delete el.dataset.fit
  }
  for (const line of root.querySelectorAll('.pd-line-stack')) line.classList.remove('pd-line-stack')
  for (const t of root.querySelectorAll('.pd-table-tight')) t.classList.remove('pd-table-tight')
}

export interface FitReport {
  stacked: number
  shrunk: number
  wrapped: number
  scaled: number
}

export function fitDocument(root: HTMLElement): FitReport {
  reset(root)
  const report: FitReport = { stacked: 0, shrunk: 0, wrapped: 0, scaled: 0 }
  for (const el of root.querySelectorAll<HTMLElement>('.pd-math')) {
    if (!over(el)) continue
    const line = el.closest('.pd-line')
    if (line && !line.classList.contains('pd-line-bare') && !line.classList.contains('pd-line-stack')) {
      line.classList.add('pd-line-stack')
      report.stacked++
      if (!over(el)) continue
    }
    if (shrink(el)) {
      report.shrunk++
      continue
    }
    el.style.fontSize = ''
    // Una cadena de igualdades no se parte donde caiga: un renglón por «=» (o por ⇒) y el resultado enmarcado.
    if (splitChain(el.dataset.tex ?? '')) {
      if (chained(el, false) || chained(el, true) || shrink(el)) {
        report.wrapped++
        continue
      }
      scale(el)
      report.scaled++
      continue
    }
    if (breakable(el)) {
      report.wrapped++
      continue
    }
    if (shrink(el)) {
      report.wrapped++
      continue
    }
    scale(el)
    report.scaled++
  }
  // Un paso parejo: si una línea se redujo, las demás del paso bajan a esa misma letra (nunca suben).
  for (const group of root.querySelectorAll<HTMLElement>('.pd-step, .pd-lines')) {
    // Si una línea del paso llevó su nota debajo, todas la llevan: el paso no cambia de forma a mitad.
    const rows = [...group.querySelectorAll<HTMLElement>('.pd-line:not(.pd-line-bare)')]
    if (rows.some((r) => r.classList.contains('pd-line-stack'))) for (const r of rows) r.classList.add('pd-line-stack')
    const lines = [...group.querySelectorAll<HTMLElement>('.pd-line .pd-math:not(.pd-statement)')].filter((el) => !el.dataset.fit && !el.classList.contains('pd-math-wrap') && !el.classList.contains('pd-math-chain'))
    const sized = lines.filter((el) => el.style.fontSize)
    if (!sized.length) continue
    const min = Math.min(...sized.map(ptOf))
    for (const el of lines) if (ptOf(el) > min + 0.01) el.style.fontSize = `${min.toFixed(1)}pt`
  }
  for (const t of root.querySelectorAll<HTMLElement>('.pd-table-wrap')) {
    if (over(t)) t.classList.add('pd-table-tight')
  }
  return report
}

/** Los puntos de la letra del cuerpo, para pasarlos a píxeles en la vista previa. */
export const ptToPx = (pt: number) => pt * PT
