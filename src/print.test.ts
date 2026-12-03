/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { judgeChallenge } from './capstone/judge'
import { FAMILY_LIST } from './courses'
import { ATTEMPT_1, CONCLUSIONS_1, DERIVATIVE_STEPS, FUNCTION_STEPS, SHAPE_STEPS, SUMMARY_ROWS, SUMMARY_STEPS, d2f, df, f, tangent } from './engine/capstone1'
import { LEVELS, generate } from './engine'
import { LESSONS } from './engine/algebra'
import { guideDoc, lessonDoc, problemDoc } from './print/builders'
import { niceStep, tracePaths } from './print/plot'
import { DEFAULT_OPTIONS, TYPE_PT, mathIn, texOk, textWidthMm, validateDoc } from './print/schema'
import type { PrintDoc, PrintOptions } from './print/schema'

const css = readFileSync('src/print/print.css', 'utf8')
const ALL: PrintOptions = { ...DEFAULT_OPTIONS, casio: true, workspace: true }

describe('tipografía del papel', () => {
  it('ningún tamaño del esquema baja de 10 pt y el cuerpo es 11 pt', () => {
    expect(Math.min(...Object.values(TYPE_PT))).toBeGreaterThanOrEqual(10)
    expect(TYPE_PT.body).toBe(11)
    expect(DEFAULT_OPTIONS.size).toBe(11)
  })

  it('en la hoja de estilos del documento toda letra va en pt y nunca por debajo de 10 pt', () => {

    // Reglas del documento (.pd…): las de la vista previa (.pv…) son de la pantalla, y las de la gráfica (.pl…) van en unidades del dibujo.
    const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, sel]) => /\.pd/.test(sel) && !/\.pl-/.test(sel))
    const sizes = rules.flatMap(([, sel, body]) => [...body.matchAll(/font(?:-size)?\s*:\s*([^;]+)/g)].map((m) => [sel.trim(), m[1].trim()]))
    expect(sizes.length).toBeGreaterThan(10)
    for (const [sel, value] of sizes) {
      if (/^(inherit|'|"|Atkinson|var\(--pd-size)/.test(value) || /^[A-Za-z'"]/.test(value) && !/\d/.test(value)) continue
      if (/calc\(var\(--pd-size/.test(value)) {
        expect(value, sel).toMatch(/\+\s*[\d.]+pt/)
        continue
      }
      // Un tamaño relativo solo vale si no achica (la matemática hereda su caja con 1em).
      const em = value.match(/^([\d.]+)em$/)
      if (em) {
        expect(Number(em[1]), `${sel}: ${value}`).toBeGreaterThanOrEqual(1)
        continue
      }
      const pt = value.match(/([\d.]+)pt/)
      if (/^\d/.test(value) || /\d+(\.\d+)?(px|em|rem|%)\b/.test(value.split('/')[0])) expect(pt, `${sel}: ${value}`).not.toBeNull()
      if (pt) expect(Number(pt[1]), `${sel}: ${value}`).toBeGreaterThanOrEqual(10)
    }
  })

  it('las gráficas usan 18 unidades por número: 10 pt impresos', () => {
    // 5 unidades por milímetro; 10 pt = 3.53 mm = 17.6 unidades.

    const tick = Number(css.match(/\.pl-tick \{ font-size: (\d+)px/)![1])
    expect(tick / 5).toBeGreaterThanOrEqual((10 * 25.4) / 72)
  })

  it('el área de texto de los dos papeles', () => {
    expect(textWidthMm('carta')).toBeCloseTo(179.9, 1)
    expect(textWidthMm('a4')).toBe(174)
  })
})

describe('el esquema repara lo que llega mal', () => {
  const base: PrintDoc = { kind: 'ejercicio', title: ' Prueba ', meta: ['a', ''], blocks: [], file: 'Ejercicio Ñandú: área' }

  it('completa notas, cambia fórmulas rotas por texto y quita lo vacío', () => {
    const { doc, issues } = validateDoc({
      ...base,
      blocks: [
        { t: 'section', title: 'Vacía', blocks: [{ t: 'text', md: '  ' }] },
        { t: 'steps', steps: [{ title: 'Paso', lines: ['x^2', '\\frac{1}{', ''], notes: ['uno'] }] },
        { t: 'table', head: ['a', 'b'], rows: [['1']] },
        { t: 'figure', caption: 'sin nada', alt: '' },
      ],
    })
    expect(doc.title).toBe('Prueba')
    expect(doc.meta).toEqual(['a'])
    expect(doc.file).toBe('ejercicio-nandu-area')
    const steps = doc.blocks.find((b) => b.t === 'steps')!
    if (steps.t !== 'steps') throw new Error()
    expect(steps.steps[0].lines).toHaveLength(2)
    expect(steps.steps[0].notes).toHaveLength(2)
    expect(texOk(steps.steps[0].lines[1])).toBe(true)
    const table = doc.blocks.find((b) => b.t === 'table')!
    if (table.t !== 'table') throw new Error()
    expect(table.rows[0]).toHaveLength(2)
    expect(doc.blocks.some((b) => b.t === 'section' || b.t === 'figure')).toBe(false)
    expect(issues.map((i) => i.problem).join('\n')).toMatch(/KaTeX/)
  })

  it('encuentra las fórmulas de un texto', () => {
    expect(mathIn('Sea $x^2$ y $$\n\\int x\\,dx\n$$ listo')).toEqual(['x^2', '\\int x\\,dx'])
  })
})

/** Sin correcciones: todas las fórmulas compilan y nada llega incompleto. */
const clean = (doc: PrintDoc, where: string) => {
  const { issues } = validateDoc(doc)
  expect(issues, `${where}\n${issues.map((i) => `${i.path}: ${i.problem}`).join('\n')}`).toEqual([])
}

describe('cada ejercicio de la app sale completo en PDF', () => {
  it.each(FAMILY_LIST.map((f) => [f.code, f.id] as const))('%s: resuelto, variante y taller', (_, id) => {
    for (const level of LEVELS) {
      const p = generate(id, level, 7)
      clean(problemDoc(p, ALL, p.title), `${p.id} resuelto`)
      clean(problemDoc(p, { ...ALL, solutions: false }, p.title), `${p.id} taller`)
    }
  })

  it('el QR lleva a la variante exacta, con su solución', () => {
    const doc = problemDoc(generate(4, 'H1', 33), ALL, 'x')
    expect(doc.href).toBe('/calculo-2/practica/4/H1?seed=33&ver=solucion')
    expect(problemDoc(generate(105, 'T'), ALL, 'x').href).toBe('/calculo-1/resueltos/105')
  })

  it('cada lección', () => {
    for (const l of LESSONS) clean(lessonDoc(l, ALL, `/precalculo/leccion/${l.id}`), l.id)
  })

  it('una guía con soluciones al final', () => {
    const problems = [generate(1, 'G1', 2), generate(107, 'H2', 5), generate(201, 'G2', 9)]
    const doc = guideDoc(problems, ALL, 'Taller', ['Mixto'])
    clean(doc, 'guía')
    expect(doc.blocks.filter((b) => b.t === 'exercise')).toHaveLength(3)
    expect(doc.student).toBe(true)
  })
})

describe('gráficas para el papel', () => {
  it('la curva se corta en la asíntota en vez de unir las dos ramas', () => {
    const paths = tracePaths(f, -4, 6, -8, 10)
    expect(paths).toHaveLength(2)
    expect(paths[0].at(-1)![0]).toBeLessThan(1)
    expect(paths[1][0][0]).toBeGreaterThan(1)
  })

  it('marcas de los ejes con pasos redondos', () => {
    expect(niceStep(10, 8)).toBe(1)
    expect(niceStep(18, 9)).toBe(2)
    expect(niceStep(100, 8)).toBe(10)
  })
})

describe('proyecto final de Cálculo I', () => {
  it('los números del enunciado', () => {
    expect(f(3)).toBe(4.5)
    expect(df(3)).toBe(0.75)
    expect(tangent(3)).toBe(f(3))
    expect(Math.abs(df(0))).toBe(0)
    expect(df(2)).toBe(0)
    expect(f(2)).toBe(4)
    expect(d2f(2)).toBe(2)
    expect(d2f(0)).toBe(-2)
    // La derivada numérica coincide con la fórmula.
    for (const x of [-2, 0.5, 1.5, 4]) expect((f(x + 1e-6) - f(x - 1e-6)) / 2e-6).toBeCloseTo(df(x), 5)
    expect(f(1.01)).toBeCloseTo(102.01, 6)
    expect(f(0.99)).toBeCloseTo(-98.01, 6)
    expect(f(3.1)).toBeCloseTo(4.576, 3)
    expect(tangent(3.1)).toBeCloseTo(4.575, 6)
    // La normal pasa por el punto de tangencia.
    expect((-4 / 3) * 3 + 17 / 2).toBeCloseTo(4.5, 10)
  })

  it('los errores reconocidos no son la respuesta y se reconocen', () => {
    for (const a of [ATTEMPT_1.slope, ATTEMPT_1.min]) {
      const ch = { value: a.value, slips: a.slips, otherwise: 'no' }
      expect(judgeChallenge(ch, a.value).ok).toBe(true)
      for (const [v, msg] of a.slips) {
        expect(Math.abs(v - a.value)).toBeGreaterThan(0.02)
        expect(judgeChallenge(ch, v)).toEqual({ ok: false, message: msg })
      }
    }
  })

  it('todo el procedimiento compila en KaTeX y cada línea tiene su nota', () => {
    for (const s of [...FUNCTION_STEPS, ...DERIVATIVE_STEPS, ...SHAPE_STEPS, ...SUMMARY_STEPS]) {
      expect(s.notes).toHaveLength(s.lines.length)
      for (const l of s.lines) expect(texOk(l), l).toBe(true)
      for (const t of [s.why, ...(s.notes ?? []), s.tip ?? '', s.warn ?? '']) for (const m of mathIn(t)) expect(texOk(m), m).toBe(true)
    }
    for (const r of SUMMARY_ROWS) expect(texOk(r.tex), r.tex).toBe(true)
    for (const c of CONCLUSIONS_1) for (const m of mathIn(c)) expect(texOk(m), m).toBe(true)
  })
})

describe('matemática del papel', () => {
  it('13 pt el procedimiento y el resultado, 15,6 pt el enunciado, 7,6 pt el mínimo de subíndices', async () => {
    const { MATH_PT } = await import('./print/schema')
    expect(MATH_PT.line).toBe(13)
    expect(MATH_PT.answer).toBe(MATH_PT.line)
    expect(MATH_PT.statement).toBeCloseTo(MATH_PT.line * 1.2, 5)
    // Los subíndices guardan la proporción de siempre: 7 pt sobre 12 pt.
    expect(MATH_PT.scriptMin).toBeCloseTo((7 * MATH_PT.line) / 12, 1)
    expect(MATH_PT.fitMin).toBeGreaterThanOrEqual(10)
    expect(css).toMatch(/\.pd \{ --math-min: 7\.6pt; \}/)
    // El tamaño va en la caja de la fórmula; KaTeX lo hereda (1em) y gana a la pantalla con «html body .pd».
    expect(css).toMatch(/\.pd \.pd-math \{ font-size: 13pt; \}/)
    expect(css).toMatch(/\.pd \.pd-math\.pd-statement \{ font-size: 15\.6pt;/)
    expect(css).toMatch(/html body \.pd :is\(\.katex, \.math-piece > \.katex, \.katex-display > \.katex\) \{ font-size: 1em; \}/)
  })

  it('la fórmula del procedimiento no se parte ni tiene márgenes a los lados (solo fit.ts la deja partir)', () => {
    const rule = /\.pd \.pd-math :is\(\.math-line, \.tex-block, \.math-wrap\) \{([^}]*)\}/.exec(css)?.[1] ?? ''
    expect(rule).toMatch(/padding-inline: 0/)
    expect(rule).toMatch(/white-space: nowrap/)
    expect(css).toMatch(/\.pd \.pd-math\.pd-math-wrap[^{]*\{ white-space: normal/)
  })

  it('validateDoc conserva el enunciado (statement) para imprimirlo más grande', () => {
    const { doc } = validateDoc({ kind: 'ejercicio', title: 'T', meta: [], file: 'T', blocks: [{ t: 'math', tex: 'x^2', statement: true }, { t: 'math', tex: 'y' }] })
    expect(doc.blocks[0]).toEqual({ t: 'math', tex: 'x^2', statement: true })
    expect(doc.blocks[1]).toEqual({ t: 'math', tex: 'y' })
  })
  it('el número de línea va en un anillo vacío que no se copia con la fórmula', () => {
    const rule = /\.pd-num \{([^}]*)\}/.exec(css)?.[1] ?? ''
    expect(rule).toMatch(/border: 0\.7pt solid/)
    expect(rule).toMatch(/border-radius/)
    expect(rule).toMatch(/user-select: none/)
    expect(rule).not.toMatch(/background/)
  })
})

describe('la rejilla de la página', () => {
  it.each(['carta', 'a4'] as const)('en %s, 12 columnas más sus separaciones dan el ancho de texto; riel + cuerpo + separación, también', async (paper) => {
    const { GRID, gridMm } = await import('./print/schema')
    const g = gridMm(paper)
    expect(g.col * GRID.cols + GRID.gutter * (GRID.cols - 1)).toBeCloseTo(textWidthMm(paper), 6)
    expect(g.rail + GRID.gutter + g.main).toBeCloseTo(textWidthMm(paper), 6)
  })

  it('el riel de las notas ocupa 5 de las 12 columnas (unos 72 mm en carta)', async () => {
    const { GRID, gridMm } = await import('./print/schema')
    expect(GRID.rail).toBe(5)
    expect(gridMm('carta').rail).toBeCloseTo(72.3, 0)
  })

  it('los recuadros van compactos: rótulo en línea al comienzo del texto y la cadena en renglones que se llenan', () => {
    expect(/\.pd-callout-label \{([^}]*)\}/.exec(css)?.[1]).toMatch(/float: left/)
    expect(/\.pd-chain-flow \{([^}]*)\}/.exec(css)?.[1]).toMatch(/flex-wrap: wrap/)
    expect(/\.pd-chain-seg \{([^}]*)\}/.exec(css)?.[1]).toMatch(/white-space: nowrap/)
    // En una guía, la lección del tema siguiente se separa del ejercicio anterior.
    expect(css).toContain('.pd-exercise + .pd-opener {')
  })

  it('validateDoc conserva los recuadros nuevos del paso y descarta los vacíos', () => {
    const { doc } = validateDoc({ kind: 'ejercicio', title: 'T', meta: [], file: 'T', blocks: [{ t: 'steps', steps: [{ title: 'P', lines: ['x=1'], idea: 'Porque sí: $x$.', remember: '   ', tip: '' }] }] })
    const step = (doc.blocks[0] as unknown as { steps: Record<string, unknown>[] }).steps[0]
    expect(step.idea).toBe('Porque sí: $x$.')
    expect(step).not.toHaveProperty('remember')
    expect(step).not.toHaveProperty('tip')
  })

  it('cada tipo de recuadro tiene un solo nombre y su estilo', async () => {
    const { TONE_LABEL } = await import('./print/schema')
    expect(Object.values(TONE_LABEL)).toEqual(['Consejo', 'Idea', 'Recuerda', 'Cuidado', 'Comprobado', 'Casio'])
    for (const tone of Object.keys(TONE_LABEL)) expect(css).toMatch(new RegExp(`\.pd-${tone} \{`))
  })
})
