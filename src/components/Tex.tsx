import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import katex from 'katex'
import 'katex/dist/katex.min.css'
import ReactMarkdown from 'react-markdown'
import rehypeKatex from 'rehype-katex'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import { normalizeMath } from '../agent/mathfix'
import { remarkStepLines } from '../agent/steplines'

/** LaTeX puro (una expresión). En bloque, nunca se desborda: la dibuja `MathBlock`. */
export function Tex({ children, block = false }: { children: string; block?: boolean }) {
  if (block) return <MathBlock tex={children} as="span" className="tex-block" />
  // Una frase en \text o dos fórmulas separadas por \quad cambian de renglón como el texto de al lado.
  const html = splitBreaks(children, false).map((p) => renderInline(p.tex)).join(' ')
  return <span className="tex-inline" dangerouslySetInnerHTML={{ __html: html }} />
}

function renderInline(tex: string): string {
  try {
    return katex.renderToString(tex, { displayMode: false, throwOnError: false, strict: 'ignore', trust: false })
  } catch {
    return tex
  }
}

/** Un trozo de primer nivel de una fórmula; `wide` si lo separaba un \quad (va con más aire). */
export interface MathPiece {
  tex: string
  wide: boolean
}

/**
 * Parte una fórmula en sus trozos de primer nivel, donde puede cambiar de renglón sin confundir:
 * en cada \quad o \qquad («f(x)=2\sin x,\quad g(x)=…») y, si `commas`, tras cada coma de una lista
 * («2,3,5,7,\dots»). Nunca dentro de llaves, paréntesis, corchetes, \{…\}, \left…\right ni entornos.
 * La coma queda al final de su trozo.
 */
export function splitBreaks(tex: string, commas = true): MathPiece[] {
  const out: MathPiece[] = []
  let depth = 0
  let start = 0
  /** Lo que se antepone al trozo siguiente (la última palabra de un \text partido). */
  let carry = ''
  const re = /\\text\{|\\begin(?![a-zA-Z])|\\end(?![a-zA-Z])|\\left(?![a-zA-Z])|\\right(?![a-zA-Z])|\\[{}]|[{}()[\]]|\\q?quad(?![a-zA-Z])|,/g
  const cut = (end: number, next: number, wide: boolean) => {
    out.push({ tex: carry + tex.slice(start, end), wide })
    carry = ''
    start = next
  }
  for (let m = re.exec(tex); m; m = re.exec(tex)) {
    const t = m[0]
    if (t === '\\text{') {
      // Una frase en \text{…} de primer nivel puede cambiar de renglón entre palabras.
      let e = re.lastIndex
      for (let d = 1; e < tex.length && d > 0; e++) d += tex[e] === '{' && tex[e - 1] !== '\\' ? 1 : tex[e] === '}' && tex[e - 1] !== '\\' ? -1 : 0
      const phrase = tex.slice(re.lastIndex, e - 1)
      const words = phrase.trim().split(/\s+/)
      // El espacio que separaba la frase de la matemática de al lado se conserva.
      const lead = /^\s/.test(phrase) ? ' ' : ''
      const trail = /\s$/.test(phrase) ? ' ' : ''
      if (depth === 0 && words.length > 1) {
        cut(m.index, e, false)
        out[out.length - 1].tex += `\\text{${lead}${words[0]}}`
        for (const w of words.slice(1, -1)) out.push({ tex: `\\text{${w}}`, wide: false })
        carry = `\\text{${words[words.length - 1]}${trail}}`
      }
      re.lastIndex = e
    } else if (t === '\\left' || t === '\\right') {
      // El delimitador que sigue a \left o \right no cuenta aparte.
      depth += t === '\\left' ? 1 : -1
      const d = /^\s*(\\[a-zA-Z]+|\\[{}|]|.)/.exec(tex.slice(re.lastIndex))
      if (d) re.lastIndex += d[0].length
    } else if (t === '{' || t === '\\{' || t === '(' || t === '[' || t === '\\begin') depth++
    else if (t === '}' || t === '\\}' || t === ')' || t === ']' || t === '\\end') depth = Math.max(0, depth - 1)
    else if (depth === 0 && (t === '\\quad' || t === '\\qquad')) cut(m.index, m.index + t.length, true)
    else if (depth === 0 && t === ',' && commas) cut(m.index + 1, m.index + 1, false)
  }
  out.push({ tex: carry + tex.slice(start), wide: false })
  // `wide` es el aire que va después del trozo: si el trozo quedó vacío («,quad»), pasa al anterior.
  const kept: MathPiece[] = []
  for (const p of out) {
    const t = p.tex.trim()
    if (t) kept.push({ tex: t, wide: p.wide })
    else if (p.wide && kept.length) kept[kept.length - 1].wide = true
  }
  return kept
}

/** Solo los trozos separados por \quad (los enunciados con varias funciones). */
export const splitPieces = (tex: string): string[] => splitBreaks(tex, false).map((p) => p.tex)

/** Estilo grande (\displaystyle) en modo de línea, para que KaTeX pueda partir tras «=», «+» o «−». */
function renderLine(tex: string): string {
  try {
    return katex.renderToString(`\\displaystyle ${tex}`, { displayMode: false, throwOnError: false, strict: 'ignore', trust: false })
  } catch {
    return tex
  }
}

/** Matemática en bloque que nunca se desborda ni se desplaza: se dibuja en estilo grande pero en modo
    de línea, así KaTeX la deja partir después de cada «=», «+» o «−». Si aun así un trozo indivisible
    no cabe, el enunciado baja de 1,2× al tamaño del procedimiento (nunca más). */
export function MathBlock({ tex, statement = false, align = 'center', label, as: Tag = 'div', className }: { tex: string; statement?: boolean; align?: 'center' | 'left'; label?: string; /** `span` dentro de un botón. */ as?: 'div' | 'span'; className?: string }) {
  const box = useRef<HTMLElement>(null)
  const [tight, setTight] = useState(false)
  const setBox = (el: HTMLElement | null) => {
    box.current = el
  }
  // Varios trozos: cada uno va entero a su renglón; solo se parte por dentro si solo no cabe.
  const html = useMemo(() => {
    const pieces = splitBreaks(tex)
    return pieces.length > 1 ? pieces.map((p) => `<span class="math-piece${p.wide ? ' is-wide' : ''}">${renderLine(p.tex)}</span>`).join(' ') : renderLine(tex)
  }, [tex])
  useLayoutEffect(() => {
    const el = box.current
    if (!el || !statement) return
    const check = () => {
      const room = el.clientWidth - 8
      const widest = Math.max(0, ...[...el.querySelectorAll<HTMLElement>('.katex .katex-base')].map((b) => b.getBoundingClientRect().width))
      setTight((was) => (was ? widest * (31.2 / 26) > room : widest > room))
    }
    check()
    const ro = new ResizeObserver(check)
    ro.observe(el)
    return () => ro.disconnect()
  }, [html, statement])
  return (
    <Tag
      ref={setBox}
      className={`${statement ? 'math-statement' : 'math-line'} math-wrap${tight ? ' is-tight' : ''}${align === 'left' ? ' is-left' : ''}${className ? ` ${className}` : ''}`}
      role={label ? 'figure' : undefined}
      aria-label={label}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}

/** El signo de puntuación que sigue a una fórmula no puede quedar solo al inicio de un renglón:
    se une a la fórmula en un tramo que no se parte. */
const PUNCT = /^[.,;:!?)]»”]+/
type HNode = { type: string; tagName?: string; value?: string; properties?: Record<string, unknown>; children?: HNode[] }
const isKatex = (n: HNode) => n.type === 'element' && ([] as unknown[]).concat(n.properties?.className ?? []).includes('katex')
function glue(node: HNode) {
  const kids = node.children
  if (!kids) return
  for (let i = 0; i < kids.length; i++) {
    const k = kids[i]
    const next = kids[i + 1]
    if (isKatex(k) && next?.type === 'text' && PUNCT.test(next.value ?? '')) {
      const p = PUNCT.exec(next.value!)![0]
      next.value = next.value!.slice(p.length)
      kids[i] = { type: 'element', tagName: 'span', properties: { className: ['nobr'] }, children: [k, { type: 'text', value: p }] }
    } else glue(k)
  }
}
const rehypeGlue = () => (tree: HNode) => glue(tree)

/** Texto con markdown y $LaTeX$ mezclados. `steps` separa paso a paso (chat del agente y explicación de cada línea). */
export function Md({ children, steps = false }: { children: string; steps?: boolean }) {
  return (
    <div className="md">
      <ReactMarkdown remarkPlugins={steps ? [remarkMath, remarkGfm, remarkStepLines] : [remarkMath, remarkGfm]} rehypePlugins={[[rehypeKatex, { throwOnError: false, strict: 'ignore' }], rehypeGlue]}>
        {normalizeMath(children)}
      </ReactMarkdown>
    </div>
  )
}

/** Texto de una línea con $LaTeX$: títulos, etiquetas y avisos cortos. */
export function Inline({ children }: { children: string }) {
  return (
    <>
      {children.split('$').map((part, i, all) => {
        if (i % 2 === 0) return i > 0 && PUNCT.test(part) ? part.replace(PUNCT, '') : part
        const p = PUNCT.exec(all[i + 1] ?? '')?.[0]
        return p ? (
          <span key={i} className="nobr">
            <Tex>{part}</Tex>
            {p}
          </span>
        ) : (
          <Tex key={i}>{part}</Tex>
        )
      })}
    </>
  )
}
