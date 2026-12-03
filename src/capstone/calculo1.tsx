/* Proyecto final de Cálculo I: el estudio completo de una función racional, una parte a la vez. */
import { GeoGebraGraph } from '../components/GeoGebraGraph'
import { Row } from '../components/Sheet'
import { Tex } from '../components/Tex'
import { ATTEMPT_1, CONCLUSIONS_1, DERIVATIVE_STEPS, FUNCTION_STEPS, GGB_1, SHAPE_STEPS, STATEMENT_1, STATEMENT_1_TEX, SUMMARY_ROWS, SUMMARY_STEPS } from '../engine/capstone1'
import { toPrintSteps } from '../print/builders'
import { PlotSvg } from '../print/plot'
import type { PlotSpec } from '../print/plot'
import type { Block, PrintDoc, PrintOptions } from '../print/schema'
import { CapstonePage, ChallengeThenSteps, CompareTable, ConclusionList, StepsPart } from './template'
import type { Capstone, Challenge } from './template'

const BASE = '/calculo-1/final'
const VIEW: PlotSpec['view'] = [-4, 6, -8, 10]

type Show = 'base' | 'tangente' | 'extremos' | 'todo'

/** La gráfica de f con lo que pide cada parte. Los colores son los de la región del Final Boss de Cálculo II. */
export function plotFor(show: Show): PlotSpec {
  const tangent = show === 'tangente' || show === 'todo'
  const extremes = show === 'extremos' || show === 'todo'
  return {
    view: VIEW,
    curves: [
      { expr: 'x^2/(x-1)', color: 'var(--fb-curva)', label: 'f(x)=\\dfrac{x^{2}}{x-1}' },
      { expr: 'x+1', color: 'var(--fb-lado)', dashed: true, label: 'y=x+1' },
      ...(tangent ? [{ expr: '3/4*x+9/4', color: 'var(--fb-arriba)', dashed: true, label: 'y=\\tfrac{3}{4}x+\\tfrac{9}{4}' }] : []),
    ],
    vlines: [{ x: 1, label: 'x = 1' }],
    points: [
      ...(extremes ? [{ x: 0, y: 0, label: 'máx (0, 0)' }, { x: 2, y: 4, label: 'mín (2, 4)' }] : [{ x: 0, y: 0, label: '(0, 0)' }]),
      ...(tangent ? [{ x: 3, y: 4.5, label: 'T (3, 4.5)' }] : []),
    ],
  }
}

const FIGURE_LABEL: Record<Show, string> = {
  base: 'Gráfica de f con la asíntota vertical x igual a 1 y la oblicua y igual a x más 1',
  tangente: 'Gráfica de f con la recta tangente en x igual a 3',
  extremos: 'Gráfica de f con el máximo local en el origen y el mínimo local en (2, 4)',
  todo: 'Gráfica completa de f con asíntotas, extremos y tangente',
}

function Figure({ show }: { show: Show }) {
  const spec = plotFor(show)
  return (
    <div className="cp-figure">
      <PlotSvg spec={spec} label={FIGURE_LABEL[show]} />
      <ul className="cp-legend">
        {spec.curves.map((c) => (
          <li key={c.expr}>
            <svg className="cp-swatch" viewBox="0 0 24 8" aria-hidden="true">
              <line x1="1" x2="23" y1="4" y2="4" stroke={c.color} strokeWidth="3" strokeDasharray={c.dashed ? '5 3' : undefined} />
            </svg>
            <Tex>{c.label!}</Tex>
          </li>
        ))}
      </ul>
    </div>
  )
}

const context = (id: string, title: string, method: string, sees: string) => ({ id, title: `Proyecto final: ${title}`, method, sees, statement: STATEMENT_1, statementTex: STATEMENT_1_TEX })

const challenge = (id: string, what: string, prompt: string, answerLabel: string, answerTex: string, a: (typeof ATTEMPT_1)['slope']): Challenge => ({
  id,
  what,
  prompt,
  answerLabel,
  answerTex,
  value: a.value,
  hints: a.hints,
  slips: a.slips,
  otherwise: 'No coincide. Revisa la derivada, los signos y la sustitución.',
  statement: STATEMENT_1,
  statementTex: STATEMENT_1_TEX,
})

const SLOPE = challenge('final1-derivada', 'la pendiente de la recta tangente en x = 3', 'Deriva $f$ en tu cuaderno y escribe aquí la **pendiente de la recta tangente** a la gráfica en $x=3$.', 'Pendiente de la tangente en x = 3', "m=f'(3)=\\dfrac{3}{4}", ATTEMPT_1.slope)
const MINIMUM = challenge('final1-forma', 'el valor mínimo local de f', 'Encuentra los puntos críticos, estudia el signo de $f\'$ y escribe aquí el **valor mínimo local** de $f$.', 'Valor mínimo local de f', 'f(2)=4', ATTEMPT_1.min)

// ---------------------------------------------------------------- el PDF del proyecto

function buildDoc(o: PrintOptions): PrintDoc {
  const fig = (show: Show, caption: string): Block => ({ t: 'figure', plot: plotFor(show), caption, alt: FIGURE_LABEL[show] })
  const work = (lines: number): Block[] => (o.solutions ? [] : [{ t: 'workspace', lines }])
  // Sin saltos de hoja forzados: cada parte sigue a la anterior y nada se parte a mitad de un paso o una figura.
  const part = (title: string, _page: boolean, solved: Block[], blank: Block[]): Block => ({ t: 'section', title, blocks: o.solutions ? solved : blank })
  const blocks: Block[] = [
    { t: 'section', title: 'Enunciado', blocks: [{ t: 'text', md: STATEMENT_1 }] },
    part('1. La función: dominio, cortes y asíntotas', false, [fig('base', 'La función y sus dos asíntotas.'), { t: 'steps', steps: toPrintSteps(FUNCTION_STEPS) }], [{ t: 'text', md: 'Halla el dominio, los cortes con los ejes y las asíntotas con límites.' }, ...work(20)]),
    part('2. La derivada y la recta tangente', true, [{ t: 'steps', steps: toPrintSteps(DERIVATIVE_STEPS) }, { t: 'answer', label: 'Tangente en x = 3', tex: 'y=\\dfrac{3}{4}x+\\dfrac{9}{4}' }, fig('tangente', 'La recta tangente en $x=3$.')], [{ t: 'text', md: 'Deriva $f$ por definición y con la regla del cociente. Halla la recta tangente y la normal en $x=3$.' }, ...work(22)]),
    part('3. Crecimiento, extremos y concavidad', true, [{ t: 'steps', steps: toPrintSteps(SHAPE_STEPS) }, { t: 'answer', label: 'Extremos', tex: '\\text{máximo local }(0,\\,0),\\qquad\\text{mínimo local }(2,\\,4)' }, fig('extremos', 'Máximo y mínimo locales.')], [{ t: 'text', md: 'Estudia el signo de $f\'$ y de $f\'\'$: intervalos de crecimiento, extremos locales y concavidad.' }, ...work(22)]),
    part('4. Juntar todo', true, [{ t: 'table', head: ['', 'Resultado'], math: true, rows: SUMMARY_ROWS.map((r) => [r.label, r.tex]) }, { t: 'steps', steps: toPrintSteps(SUMMARY_STEPS) }, fig('todo', 'La gráfica completa.')], [{ t: 'text', md: 'Traza la gráfica con todo lo anterior y explica qué aporta cada herramienta.' }, ...work(20)]),
    part('5. Conclusiones', false, [{ t: 'list', ordered: true, items: CONCLUSIONS_1 }], work(12)),
  ]
  return { kind: 'proyecto', title: 'Estudio completo de una función', module: 'calculo-1', meta: ['Cálculo I', 'Final Boss'], href: BASE, student: true, blocks, file: 'proyecto-final-calculo-1' }
}

export const CAPSTONE_1: Capstone = {
  module: 'calculo-1',
  base: BASE,
  title: 'Final Boss',
  subject: 'Cálculo I · Estudio completo de una función',
  statement: STATEMENT_1,
  parts: [
    {
      id: 'funcion',
      label: 'La función',
      render: () => <StepsPart steps={FUNCTION_STEPS} figure={<Figure show="base" />} figureLabel="Gráfica de la función" label="La función" context={context('final1-funcion', 'la función', 'Dominio, cortes y asíntotas con límites', 'la gráfica de f con sus dos asíntotas.')} />,
    },
    {
      id: 'derivada',
      label: 'La derivada',
      render: (ctx) => (
        <ChallengeThenSteps ctx={ctx} partId="derivada" heading="La derivada y la tangente en x = 3" solvedTitle={<>La derivada: <Tex>{"f'(x)=\\dfrac{x(x-2)}{(x-1)^{2}}"}</Tex></>} ch={SLOPE} figure={<Figure show="tangente" />} steps={DERIVATIVE_STEPS} context={context('final1-derivada', 'la derivada', 'Definición, regla del cociente y recta tangente', 'la gráfica de f con la recta tangente en x = 3.')} />
      ),
    },
    {
      id: 'forma',
      label: 'Extremos y forma',
      render: (ctx) => (
        <ChallengeThenSteps ctx={ctx} partId="forma" heading="Crecimiento, extremos y concavidad" solvedTitle={<>Extremos: máximo <Tex>{'(0,0)'}</Tex> y mínimo <Tex>{'(2,4)'}</Tex></>} ch={MINIMUM} figure={<Figure show="extremos" />} steps={SHAPE_STEPS} context={context('final1-forma', 'extremos y forma', 'Signo de la primera y la segunda derivada', 'la gráfica de f con el máximo y el mínimo locales.')} />
      ),
    },
    {
      id: 'juntar',
      label: 'Juntar todo',
      render: () => (
        <section aria-labelledby="final1-summary">
          <h2 id="final1-summary">Todo en una gráfica</h2>
          <CompareTable head={['Resultado']} rows={SUMMARY_ROWS.map((r) => ({ label: r.label, cells: [r.tex] }))} />
          <StepsPart steps={SUMMARY_STEPS} figure={<Figure show="todo" />} figureLabel="Gráfica completa" label="Juntar todo" context={context('final1-juntar', 'juntar todo', 'Gráfica completa y resumen', 'la gráfica completa de f.')} />
          <Row rule margin={<h2>Conclusiones</h2>}>
            <ConclusionList items={CONCLUSIONS_1} />
          </Row>
        </section>
      ),
    },
    {
      id: 'geogebra',
      label: 'GeoGebra',
      render: () => (
        <section aria-labelledby="final1-ggb">
          <h2 id="final1-ggb">La misma gráfica en GeoGebra</h2>
          <GeoGebraGraph commands={GGB_1} view={VIEW} label="la función, sus asíntotas y la tangente" />
        </section>
      ),
    },
  ],
  print: { what: 'el proyecto final', options: ['solutions', 'notes'], defaults: { solutions: true, notes: true }, build: buildDoc },
}

export function Capstone1() {
  return <CapstonePage capstone={CAPSTONE_1} />
}
