/* Normas de composición de las fórmulas del papel, sin DOM: dónde se parte una cadena de igualdades
   al ajustar una fórmula al ancho (fit.ts). */

export interface Chain {
  /** Lo que va antes de la primera relación. */
  lhs: string
  /** Cada relación con su lado derecho: un renglón de la cadena. */
  rows: { rel: string; rhs: string }[]
}

const IMPLIES = new Set(['\\Rightarrow', '\\Longrightarrow', '\\implies'])
const EQUALS = new Set(['=', '\\approx'])

interface Cut {
  at: number
  end: number
  rel: string
}

/** Recorre la fórmula y devuelve las relaciones y los \quad de primer nivel (fuera de llaves, paréntesis,
    corchetes, \left…\right, entornos y \text{…}). */
function topLevel(tex: string): { cuts: Cut[]; quads: number } {
  const cuts: Cut[] = []
  let quads = 0
  let depth = 0
  const re = /\\text\{|\\begin(?![a-zA-Z])|\\end(?![a-zA-Z])|\\left(?![a-zA-Z])|\\right(?![a-zA-Z])|\\Longrightarrow(?![a-zA-Z])|\\Rightarrow(?![a-zA-Z])|\\implies(?![a-zA-Z])|\\approx(?![a-zA-Z])|\\q?quad(?![a-zA-Z])|\\[a-zA-Z]+|\\[{}]|\\.|[{}()[\]=]/g
  for (let m = re.exec(tex); m; m = re.exec(tex)) {
    const t = m[0]
    if (t === '\\text{') {
      let e = re.lastIndex
      for (let d = 1; e < tex.length && d > 0; e++) d += tex[e] === '{' && tex[e - 1] !== '\\' ? 1 : tex[e] === '}' && tex[e - 1] !== '\\' ? -1 : 0
      re.lastIndex = e
    } else if (t === '\\left' || t === '\\right') {
      depth += t === '\\left' ? 1 : -1
      const d = /^\s*(\\[a-zA-Z]+|\\[{}|]|.)/.exec(tex.slice(re.lastIndex))
      if (d) re.lastIndex += d[0].length
    } else if (t === '{' || t === '\\{' || t === '(' || t === '[' || t === '\\begin') depth++
    else if (t === '}' || t === '\\}' || t === ')' || t === ']' || t === '\\end') depth = Math.max(0, depth - 1)
    else if (depth === 0 && (t === '\\quad' || t === '\\qquad')) quads++
    else if (depth === 0 && (IMPLIES.has(t) || EQUALS.has(t))) cuts.push({ at: m.index, end: re.lastIndex, rel: t })
  }
  return { cuts, quads }
}

/** Parte una cadena de relaciones en renglones. Si hay implicaciones (⇒), corta solo en ellas; si no, en
    cada «=» (o ≈). `null` si no es una cadena: menos de dos relaciones, una lista separada por \quad
    («u = …,\quad v = …») o un lado vacío. */
export function splitChain(tex: string): Chain | null {
  const { cuts, quads } = topLevel(tex)
  if (quads > 0) return null
  const implies = cuts.filter((c) => IMPLIES.has(c.rel))
  const use = implies.length ? implies : cuts
  if (use.length < 2) return null
  const lhs = tex.slice(0, use[0].at).trim()
  const rows = use.map((c, i) => ({ rel: c.rel, rhs: tex.slice(c.end, i + 1 < use.length ? use[i + 1].at : tex.length).trim() }))
  if (!lhs || rows.some((r) => !r.rhs)) return null
  return { lhs, rows }
}
