/**
 * Formato «un paso por renglón» para las respuestas del agente y la explicación de cada línea del
 * procedimiento. Es un plugin de remark, así que trabaja sobre el texto ya interpretado: no toca lo que hay dentro de fórmulas, código ni enlaces.
 *  - salto después de cada «:»
 *  - cada salto de línea que escriba el modelo se respeta
 *  - una fórmula que está sola en su renglón se centra
 * La regla que manda es no cortar una frase: la fórmula que forma parte de ella se queda dentro, y
 * si el modelo separó un valor corto a mitad de frase, se vuelve a unir. El número de un paso («1)»
 * o el de una lista) va con lo que le sigue. Los títulos y las tablas quedan como están.
 */

interface Node {
  type: string
  value?: string
  children?: Node[]
  /** Fórmula que ocupa su propio renglón, centrada. */
  centered?: boolean
  /** Salto que venía escrito en el texto (no el que se añade tras «:»). */
  soft?: boolean
}

const GREEK = 'alpha|beta|gamma|delta|epsilon|theta|lambda|mu|pi|rho|sigma|phi|varphi|omega|Delta|Omega|infty'
/** Un símbolo, número o diferencial suelto: $x$, $u$, $du$, $\theta$, $C_1$, $3.5$. */
const LONE = new RegExp(String.raw`^-?(d?(?:[A-Za-z]|\\(?:${GREEK}))(?:_\{?\w\}?)?'*|\d+(?:[.,]\d+)?)$`)
/** El número o la letra de un paso: «1)», «2.», «a)». */
const LABEL = /^(\d{1,2}[).]|[a-z]\))$/
/** Puntuación al final de una fórmula, escrita dentro de ella. */
const TAIL = /(?:\\text\{([.,;:])\}|([.,;:]))\s*$/

const BREAK = (soft = false): Node => ({ type: 'break', soft })
const TEXT = (value: string): Node => ({ type: 'text', value })
const isMath = (n?: Node) => n?.type === 'inlineMath' || n?.type === 'math'
const lastText = (n: Node): string => (n.type === 'text' ? (n.value ?? '') : n.children?.length ? lastText(n.children[n.children.length - 1]) : '')
const allText = (n: Node): string => (n.type === 'text' ? (n.value ?? '') : (n.children ?? []).map(allText).join(''))

/** Valor o expresión corta, de las que se leen dentro de una frase. */
const isShort = (n: Node) => (n.value ?? '').replace(/\s|\\[,;!]/g, '').length <= 28 && !/\n|\\(int|sum|lim|begin)/.test((n.value ?? '').trim())

/** Separa la fórmula de la puntuación que la cierra. */
function splitTail(value: string): [string, string] {
  const m = value.match(TAIL)
  return m ? [value.slice(0, m.index).trim(), m[1] ?? m[2]] : [value.trim(), '']
}

/** Una fórmula para meter en un párrafo: `inline` va con el texto; `display`, centrada en su renglón. */
function formula(value: string, mode: 'inline' | 'display'): Node {
  const data = { hName: 'code', hProperties: { className: ['language-math', `math-${mode}`] }, hChildren: [{ type: 'text', value }] }
  return { type: 'inlineMath', value, data, centered: mode === 'display' } as Node
}

/** Indica si lo que sigue continúa la misma frase. */
const continues = (next: Node | undefined) => !!next && /^[ \t]*[a-záéíóúñ,;(]/.test(next.type === 'paragraph' ? allText(next) : next.type === 'text' ? next.value! : '')

/**
 * Indica si la fórmula está metida a mitad de una frase: lo anterior no la ha terminado y, además,
 * la propia fórmula lleva puntuación o el texto sigue después.
 */
function midSentence(before: string, math: Node, next: Node | undefined): boolean {
  const b = before.trim()
  return !!b && !/[.:!?]$/.test(b) && !LABEL.test(b) && isShort(math) && (!!splitTail(math.value ?? '')[1] || continues(next))
}

/** Repara los bloques sueltos: los que parten una frase y los que van tras el número de un paso. */
function joinBlocks(nodes: Node[]): Node[] {
  const out: Node[] = []
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i]
    const prev = out[out.length - 1]
    if (n.type !== 'math') {
      out.push(n)
      continue
    }
    const [value, mark] = splitTail(n.value ?? '')
    const pieces = [formula(value, 'inline'), ...(mark ? [TEXT(mark)] : [])]
    const label = prev?.type === 'paragraph' && LABEL.test(allText(prev).trim())
    // Un número solo en su renglón es para Markdown un punto de lista vacío.
    const item = prev?.type === 'list' ? prev.children![prev.children!.length - 1] : undefined
    if (item && !item.children?.length && isShort(n)) item.children = [{ type: 'paragraph', children: pieces }]
    else if (prev?.type === 'paragraph' && ((label && isShort(n)) || midSentence(allText(prev), n, nodes[i + 1]))) {
      prev.children!.push(TEXT(' '), ...pieces)
      const next = nodes[i + 1]
      if (next?.type === 'paragraph' && (mark === ',' || continues(next))) {
        prev.children!.push(TEXT(' '), ...next.children!)
        i++
      }
    } else out.push(n)
  }
  return out
}

/** Parte un texto en los saltos de línea y después de cada «:» seguido de espacio. */
function splitText(value: string): Node[] {
  const out: Node[] = []
  value.split(/((?<=:)[ \t]+|[ \t]*\n[ \t]*)/).forEach((piece, i) => {
    if (i % 2) out.push(BREAK(piece.includes('\n') && !/:$/.test(lastText(out[out.length - 1] ?? TEXT('')))))
    else if (piece) out.push(TEXT(piece))
  })
  return out
}

/** Quita los saltos que el modelo puso a los lados de un valor que va a mitad de frase. */
function rejoin(kids: Node[]) {
  kids.forEach((n, i) => {
    if (n.type !== 'inlineMath') return
    const from = kids[i - 1]?.soft ? i - 2 : i - 1
    const to = kids[i + 1]?.soft ? i + 2 : i + 1
    const before = kids.slice(0, from + 1)
    if (before[before.length - 1]?.type === 'break') return
    const text = before.map((k) => (isMath(k) ? 'x' : allText(k))).join('')
    if (!midSentence(text, n, kids[to])) return
    if (kids[i - 1]?.soft) kids[i - 1] = TEXT(' ')
    if (kids[i + 1]?.soft) kids[i + 1] = TEXT(' ')
    // «$x^2$,» y salto: tras la coma la frase también sigue.
    const comma = kids[i + 1]?.type === 'text' && /^[,;]\s*$/.test(kids[i + 1].value!)
    if (comma && kids[i + 2]?.soft && continues(kids[i + 3])) kids[i + 2] = TEXT(' ')
  })
}

/**
 * Quita los saltos que sobran (repetidos, en los extremos o junto a una fórmula centrada, que ya
 * ocupa su renglón) y los espacios pegados a un salto.
 */
function tidy(nodes: Node[]): Node[] {
  const out: Node[] = []
  const drop = () => {
    while (out[out.length - 1]?.type === 'break') out.pop()
  }
  for (const n of nodes) {
    const prev = out[out.length - 1]
    const atStart = !prev || prev.type === 'break' || !!prev.centered
    if (n.type === 'break') {
      if (atStart) continue
      if (prev.type === 'text') prev.value = prev.value!.trimEnd()
      out.push(n)
    } else if (n.type === 'text') {
      const value = atStart ? n.value!.trimStart() : n.value!
      if (value) out.push({ ...n, value })
    } else {
      if (n.centered) drop()
      out.push(n)
    }
  }
  drop()
  return out
}

/** `afterMarker`: es lo primero de un punto de lista, así que va en el renglón de su número. */
function walk(node: Node, afterMarker = false) {
  if (!node.children || node.type === 'heading' || node.type === 'table') return
  node.children.forEach((c, i) => walk(c, i === 0 && (node.type === 'listItem' || afterMarker)))
  node.children = joinBlocks(node.children)
  // «3)» seguido de $$ es para Markdown una lista: la fórmula va en el renglón del número.
  const [first, ...rest] = node.children
  if (node.type === 'listItem' && first?.type === 'math' && isShort(first)) node.children = [{ type: 'paragraph', children: [formula(first.value!, 'inline')] }, ...rest]
  if (!node.children.some((c) => c.type === 'text' || c.type === 'inlineMath' || c.type === 'strong' || c.type === 'emphasis')) return

  const kids = node.children.flatMap((c) => (c.type === 'text' ? splitText(c.value ?? '') : [c]))
  rejoin(kids)
  // Solo un párrafo empieza renglón: dentro de una negrita no se sabe qué hay alrededor.
  const block = node.type === 'paragraph'
  const out: Node[] = []
  for (let i = 0; i < kids.length; i++) {
    const n = kids[i]
    const line = out.slice(out.map((k) => k.type === 'break' || !!k.centered).lastIndexOf(true) + 1)
    const label = LABEL.test(line.map(allText).join('').trim()) && !line.some(isMath)
    // El salto que el modelo escribe justo después de «1)» sobra.
    if (n.type === 'break' && label) {
      out.push(TEXT(' '))
      continue
    }
    if (block && n.type === 'inlineMath' && !LONE.test((n.value ?? '').trim())) {
      const next = kids[i + 1]
      const mark = next?.type === 'text' ? (next.value!.match(/^[.,;:!?]+/)?.[0] ?? '') : ''
      const rest = mark ? next!.value!.slice(mark.length) : next?.type === 'text' ? next.value! : ''
      const after = !next || next.type === 'break' || (next.type === 'text' && !rest.trim() && (!kids[i + 2] || kids[i + 2].type === 'break'))
      const alone = !line.map((k) => (isMath(k) ? 'x' : allText(k))).join('').trim() && after
      if (alone && !(afterMarker && !out.length)) {
        out.push(formula(mark ? `${n.value}\\text{${mark}}` : n.value!, 'display'))
        if (mark) kids[i + 1] = TEXT(rest)
        continue
      }
    }
    out.push(n)
    // «**Paso 1:** texto» y «Entonces:$x$»: el salto va después del elemento que acaba en «:».
    const next = kids[i + 1]
    if (next && n.type !== 'break' && /:\s*$/.test(lastText(n)) && !(next.type === 'text' && /^\d/.test(next.value!))) out.push(BREAK())
  }
  node.children = tidy(out)
}

export function remarkStepLines() {
  return (tree: unknown) => walk(tree as Node)
}
