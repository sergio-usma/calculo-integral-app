/* De lo que muestra cada pantalla a un documento del esquema. Aquí no hay estilos: solo contenido. */
import type { CalcResult } from '../calc/ops'
import { bookPlace, lessonFor, sourceOf } from '../content/book'
import { familyInfo, practiceHref, solvedHref } from '../courses'
import { unitTitle } from '../engine/algebra'
import type { Lesson } from '../engine/algebra'
import { latexToExpr } from '../engine/latex'
import type { Level, Problem, Step } from '../engine/types'
import { levelLabel } from '../engine/types'
import { rng } from '../engine/util'
import { plotFromArea, plotFromPlot } from './plot'
import type { PlotSpec } from './plot'
import type { Block, PrintDoc, PrintOptions, PrintStep } from './schema'

export const MODULE_NAME = { precalculo: 'Pre-cálculo', 'calculo-1': 'Cálculo I', 'calculo-2': 'Cálculo II' } as const

export const toPrintSteps = (steps: Step[]): PrintStep[] => steps.map((s) => ({ title: s.title, why: s.why, lines: s.lines, notes: s.notes, tip: s.tip, warn: s.warn }))

/** La instrucción que acompaña al enunciado, igual que en pantalla. */
export function taskOf(p: Problem): string | undefined {
  if (p.kind === 'area') return 'Encuentra el área de la región comprendida entre las gráficas de las funciones dadas.'
  if (p.kind === 'volume') return p.task ?? 'Halla el volumen del sólido que se forma al hacer girar sobre el eje X la región plana limitada por las gráficas dadas.'
  if (p.kind === 'diff') return p.task
  return undefined
}

export const statementOf = (p: Problem) => (p.kind === 'integral' ? `${p.statement}\\,` : p.statement)

export function plotOf(p: Problem): PlotSpec | null {
  if (p.plot) return plotFromPlot(p.plot)
  if (p.area) return plotFromArea(p.area)
  return null
}

/** La dirección del ejercicio en la app: el resuelto, o esa variante exacta con su solución. */
export function problemHref(p: Problem): string {
  const [, level, seed] = p.id.split('-')
  return level === 'T' ? solvedHref(p.family) : practiceHref(p.family, level as Level, `seed=${seed}&ver=solucion`)
}

/** Procedimiento, resultado y comprobación de un ejercicio. `start` sigue la numeración de líneas. */
export function solutionBlocks(p: Problem, o: PrintOptions): Block[] {
  const plot = plotOf(p)
  const blocks: Block[] = [{ t: 'text', md: `**Método: ${p.method}.** ${p.methodWhy}` }]
  if (plot) blocks.push({ t: 'figure', plot, caption: p.kind === 'diff' ? 'Gráfica del ejercicio.' : 'La región y las curvas del ejercicio.', alt: `Gráfica de ${p.title}` })
  blocks.push({ t: 'steps', steps: toPrintSteps(p.steps), start: 1 })
  blocks.push({ t: 'answer', tex: p.answer })
  if (p.verification.length) blocks.push({ t: 'heading', text: p.diff ? 'Comprobación' : 'Verificación: derivar la respuesta' }, ...p.verification.map((v): Block => (v.includes('$') ? { t: 'text', md: v } : { t: 'math', tex: v })))
  if (o.casio && p.casio.length) blocks.push({ t: 'heading', text: 'Comprobar con la Casio' }, ...p.casio.map((c): Block => ({ t: 'keys', title: c.title, keys: c.keys, expect: c.expect })))
  if (p.review) {
    blocks.push({ t: 'heading', text: 'Antes de entregar' })
    blocks.push({ t: 'list', items: p.review.steps.map((x) => `Comprueba que ${x.charAt(0).toLowerCase()}${x.slice(1)}`) })
    blocks.push({ t: 'note', tone: 'warn', label: 'Dónde se falla', md: p.review.risks.map((x) => `- ${x}`).join('\n') })
  }
  return blocks
}

/** La lección del tema, como la página de un libro: apertura, idea, fórmulas, ruta, recuadros y fuentes.
    Vacía si la familia no tiene lección. */
export function topicBlocks(family: number): Block[] {
  const l = lessonFor(family)
  const place = bookPlace(family)
  if (!l || !place) return []
  const blocks: Block[] = [
    { t: 'opener', ...place, title: l.title, goals: l.goals },
    ...l.idea.map((md): Block => ({ t: 'prose', md })),
  ]
  if (l.keys.length) blocks.push({ t: 'heading', text: 'Fórmulas clave' }, { t: 'lines', lines: l.keys.map((k) => k.tex), notes: l.keys.map((k) => k.say) })
  if (l.route.length) blocks.push({ t: 'heading', text: 'La ruta' }, { t: 'list', ordered: true, items: l.route })
  if (l.boxes.length) blocks.push({ t: 'boxes', items: l.boxes.map((b) => ({ t: 'note', tone: b.tone, label: b.label, md: b.md })) })
  blocks.push({ t: 'sources', items: l.sources.map((id) => sourceOf(id)) })
  return blocks
}

/** Un ejercicio solo: resuelto o, sin la solución, como taller para resolver en la hoja. */
export function problemDoc(p: Problem, o: PrintOptions, title: string): PrintDoc {
  const info = familyInfo(p.family)
  const [, level, seed] = p.id.split('-')
  const task = taskOf(p)
  const theory = o.theory ? topicBlocks(p.family) : []
  const place = bookPlace(p.family)
  const blocks: Block[] = [
    ...theory,
    {
      t: 'example',
      label: theory.length && place ? `Ejemplo ${place.lesson}` : 'Enunciado',
      blocks: [{ t: 'math', tex: statementOf(p), statement: true }, ...(task ? [{ t: 'text', md: task } as Block] : [])],
    },
  ]
  if (o.workspace || !o.solutions) blocks.push({ t: 'workspace', lines: o.solutions ? 12 : 22 })
  if (o.solutions) blocks.push({ t: 'section', title: 'Solución paso a paso', blocks: solutionBlocks(p, o) })
  else if (p.hints.length) blocks.push({ t: 'section', title: 'Pistas, de menos a más', blocks: [{ t: 'list', ordered: true, items: p.hints }] })
  return {
    kind: 'ejercicio',
    title,
    module: info.module,
    meta: [MODULE_NAME[info.module], level === 'T' ? info.topic : `${levelLabel(p.family, level as Level)}, variante ${seed}`],
    href: problemHref(p),
    student: !o.solutions,
    blocks,
    file: `${info.code}-${level}-${seed}-${o.solutions ? 'resuelto' : 'taller'}`,
  }
}

// ---------------------------------------------------------------- guía de varios ejercicios

/** Guía o taller: varios ejercicios, cada uno con su QR; las soluciones, si se piden, al final. */
export function guideDoc(problems: Problem[], o: PrintOptions, title: string, meta: string[]): PrintDoc {
  // Con la teoría, cada tema nuevo abre con su lección antes de su primer ejercicio; no se repite.
  const seen = new Set<number>()
  const exercises: Block[] = problems.flatMap((p, i): Block[] => {
    const lesson = o.theory && !seen.has(p.family) ? topicBlocks(p.family) : []
    seen.add(p.family)
    return [
      ...lesson,
      {
        t: 'exercise',
        n: i + 1,
        title: p.title,
        statement: statementOf(p),
        task: taskOf(p),
        href: problemHref(p),
        blocks: o.workspace ? [{ t: 'workspace', lines: 16 }] : [],
      },
    ]
  })
  const blocks: Block[] = [
    { t: 'text', md: 'Resuelve cada ejercicio en la hoja, sin mirar la solución. Si te atascas, escanea su código: la app lo abre paso a paso, con pistas y con el agente.' },
    ...exercises,
  ]
  if (o.solutions) {
    blocks.push({
      t: 'section',
      title: 'Respuestas',
      page: true,
      blocks: [{ t: 'table', head: ['Ejercicio', 'Respuesta'], math: true, rows: problems.map((p, i) => [`${i + 1}. ${familyInfo(p.family).name}`, p.answer]) }],
    })
    problems.forEach((p, i) => blocks.push({ t: 'section', title: `Solución del ejercicio ${i + 1}`, page: i === 0, blocks: solutionBlocks(p, o) }))
  }
  const module = problems.length ? familyInfo(problems[0].family).module : undefined
  return { kind: 'guia', title, meta, module, student: true, blocks, file: title }
}

// ---------------------------------------------------------------- lección

export function lessonDoc(l: Lesson, o: PrintOptions, href: string): PrintDoc {
  const r = rng(l.id.length * 977 + 3)
  const practice = Array.from({ length: 4 }, () => l.gen(r))
  const blocks: Block[] = [
    { t: 'section', title: 'La idea', blocks: [{ t: 'text', md: l.idea }, { t: 'text', md: `**Por qué importa:** ${l.why}` }] },
    { t: 'section', title: 'Reglas', blocks: [{ t: 'lines', lines: l.rules.map((x) => x.tex), notes: l.rules.map((x) => x.say) }] },
    {
      t: 'section',
      title: 'Ejemplo paso a paso',
      blocks: [{ t: 'text', md: l.example.title }, { t: 'lines', lines: l.example.steps.map((s) => s.tex), notes: l.example.steps.map((s) => s.say), start: l.rules.length + 1 }],
    },
    { t: 'note', tone: 'warn', wide: true, label: 'Errores frecuentes', md: l.mistakes.map((m) => `- Mal: $${m.wrong}$ · Bien: $${m.right}$. ${m.why}`).join('\n') },
    { t: 'note', tone: 'remember', wide: true, md: l.memory },
    { t: 'section', title: 'Y en Cálculo…', blocks: [{ t: 'text', md: l.bridge }] },
    {
      t: 'section',
      title: 'Practica',
      blocks: [{ t: 'list', ordered: true, items: practice.map((x) => x.prompt) }, ...(o.workspace ? [{ t: 'workspace', lines: 14 } as Block] : [])],
    },
  ]
  if (o.solutions) blocks.push({ t: 'section', title: 'Respuestas de la práctica', blocks: [{ t: 'list', ordered: true, items: practice.map((x) => x.explain) }] })
  return { kind: 'leccion', title: l.title, module: 'precalculo', meta: [`Pre-cálculo: ${unitTitle(l.unit)}`], href, blocks, file: `leccion-${l.id}` }
}

// ---------------------------------------------------------------- calculadora

const CALC_COLORS = ['#1f5fa8', '#c0392b', '#2c6e3f', '#8a6100']

export function calcDoc(res: CalcResult, href: string, view: [number, number, number, number] | null): PrintDoc {
  const steps = res.steps.map((s) => ({ title: s.title, why: s.why, lines: s.lines, notes: s.notes }))
  const blocks: Block[] = [{ t: 'section', title: 'Operación', blocks: [{ t: 'math', tex: res.input_tex }] }]
  // El exacto y su decimal en el mismo renglón, como en la pantalla.
  const solved: Block[] = [{ t: 'answer', tex: res.decimal ? `${res.result_tex}\\approx ${res.decimal}` : res.result_tex }]
  if (res.alt.length) solved.push({ t: 'heading', text: 'Otras formas del resultado' }, ...res.alt.map((tex): Block => ({ t: 'math', tex })))
  if (res.plot && view) {
    const plot: PlotSpec = {
      view,
      curves: res.plot.curves.map((c, i) => {
        let expr = 'NaN'
        try {
          expr = latexToExpr(c.tex)
        } catch {
          /* la curva no se dibuja */
        }
        return { expr, color: CALC_COLORS[i % CALC_COLORS.length], dashed: c.dashed, label: c.label ? `${c.label}` : c.tex }
      }),
      regions: res.plot.region ? [{ ...res.plot.region, top: safeExpr(res.plot.region.top), bottom: safeExpr(res.plot.region.bottom) }] : undefined,
      points: res.plot.marks?.map((m) => ({ x: m.x, y: m.y })),
    }
    solved.push({ t: 'figure', plot, caption: 'Gráfica de la operación.', alt: `Gráfica de ${res.title}` })
  }
  if (steps.length) solved.push({ t: 'heading', text: 'Paso a paso' }, { t: 'steps', steps })
  solved.push({ t: 'note', tone: res.check.ok ? 'ok' : 'warn', label: res.check.ok ? 'Comprobado' : 'Revisar', md: res.check.text || (res.check.ok ? 'El resultado se comprobó por otro camino.' : 'La comprobación por otro camino no coincide.') })
  if (res.check.lines.length) solved.push(...res.check.lines.map((tex): Block => ({ t: 'math', tex })))
  blocks.push({ t: 'section', title: 'Resultado', blocks: solved })
  return { kind: 'calculo', title: res.title, meta: ['Calculadora'], href, blocks, file: `calculo-${res.title}` }
}

/** Las expresiones de la región vienen en LaTeX o en texto de mathjs. */
function safeExpr(s: string): string {
  try {
    return /\\/.test(s) ? latexToExpr(s) : s
  } catch {
    return 'NaN'
  }
}

// ---------------------------------------------------------------- agente

export function agentDoc(question: string, answer: string, context: string | null): PrintDoc {
  const blocks: Block[] = []
  if (question.trim()) blocks.push({ t: 'section', title: 'La pregunta', blocks: [{ t: 'text', md: question }] })
  blocks.push({ t: 'section', title: 'La explicación', blocks: [{ t: 'text', md: answer, steps: true }] })
  return { kind: 'agente', title: context ? `Explicación: ${context}` : 'Explicación del agente', meta: ['Agente de la app'], blocks, file: 'explicacion-del-agente' }
}

