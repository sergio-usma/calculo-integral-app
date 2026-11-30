import katex from 'katex'
import 'katex/dist/katex.min.css'
import ReactMarkdown from 'react-markdown'
import rehypeKatex from 'rehype-katex'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import { normalizeMath } from '../agent/mathfix'
import { remarkStepLines } from '../agent/steplines'

/** LaTeX puro (una expresión). */
export function Tex({ children, block = false }: { children: string; block?: boolean }) {
  let html: string
  try {
    html = katex.renderToString(children, { displayMode: block, throwOnError: false, strict: 'ignore', trust: false })
  } catch {
    html = children
  }
  return <span className={block ? 'tex-block' : 'tex-inline'} dangerouslySetInnerHTML={{ __html: html }} />
}

/** Texto con markdown y $LaTeX$ mezclados. `steps` separa paso a paso (chat del agente y explicación de cada línea). */
export function Md({ children, steps = false }: { children: string; steps?: boolean }) {
  return (
    <div className="md">
      <ReactMarkdown remarkPlugins={steps ? [remarkMath, remarkGfm, remarkStepLines] : [remarkMath, remarkGfm]} rehypePlugins={[[rehypeKatex, { throwOnError: false, strict: 'ignore' }]]}>
        {normalizeMath(children)}
      </ReactMarkdown>
    </div>
  )
}

/** Texto de una línea con $LaTeX$: títulos, etiquetas y avisos cortos. */
export function Inline({ children }: { children: string }) {
  return (
    <>
      {children.split('$').map((part, i) => (i % 2 ? <Tex key={i}>{part}</Tex> : part))}
    </>
  )
}
