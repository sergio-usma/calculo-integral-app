/* El Final Boss le cuenta al agente qué se está viendo, igual que los demás ejercicios. */
import { useEffect } from 'react'
import { LATEX_HINT, useAgent } from '../agent/AgentContext'
import { STATEMENT } from '../engine/finalboss'

const REGION_TEX = '\\text{Región entre }y=4,\\ y=4-x^{2},\\ x=2'

export const BOSS_QUICK: [string, string][] = [
  ['Explica esta línea', 'Explícame con detalle la línea referenciada: qué hace, por qué es válida y qué álgebra hay escondida.'],
  ['¿Cómo se ve en 3D?', 'Explícame cómo se ve en el sólido lo que dice la línea referenciada y en qué debo fijarme al rotarlo.'],
  ['¿Por qué ese radio?', 'En la línea referenciada, ¿de dónde sale cada radio o distancia? Mídelos desde el eje paso a paso.'],
  ['¿Arandela o capa?', 'Explícame cómo decidir entre arandelas y capas cilíndricas en este ejercicio, con un ejemplo cotidiano.'],
  ['Álgebra de base', 'Qué reglas de álgebra necesito para entender la línea referenciada? Dame un mini-repaso con un ejemplo.'],
  ['Truco para recordarlo', 'Dame una regla mnemotécnica corta para no olvidar esta idea en el examen.'],
]

export const ATTEMPT_QUICK: [string, string][] = [
  ['Dame una pista corta', 'Dame UNA pista corta sobre el siguiente paso, sin darme la respuesta.'],
  ['¿Cómo dibujo el elemento?', 'Ayúdame a decidir cómo dibujar el elemento de integración, con preguntas, sin resolverlo.'],
  ['¿Qué es una arandela?', 'Explícame con un ejemplo cotidiano qué es una arandela de integración, sin resolver mi ejercicio.'],
]

interface Boss {
  id: string
  title: string
  method: string
  lines: string[]
  /** Lo que se está viendo o las reglas del momento. */
  extra: string
  quick?: [string, string][]
  /** Enunciado del proyecto: por defecto, el del Final Boss de Cálculo II. */
  statement?: string
  /** El enunciado en una fórmula corta, para la cabecera del agente. */
  statementTex?: string
}

export function useBossContext({ id, title, method, lines, extra, quick = BOSS_QUICK, statement = STATEMENT, statementTex = REGION_TEX }: Boss) {
  const { setProblem, selectRef } = useAgent()
  useEffect(() => {
    setProblem({ id, title, statement: statementTex, method, mathLines: lines, pyLines: [], extra: `ENUNCIADO COMPLETO: ${statement}\n${extra}`, quick })
    return () => setProblem(null)
  }, [id, title, method, lines, extra, quick, statement, statementTex, setProblem])
  useEffect(() => selectRef(null), [id, selectRef])
}

/** Citar y preguntar por una línea desde el visor de pasos. */
export function useLineActions() {
  const agent = useAgent()
  return {
    onSelectLine: (n: number, flat: { tex: string }[]) => agent.selectRef({ kind: 'L', n, text: flat[n - 1].tex }),
    onAsk: (n: number) => void agent.send(`Explícame con detalle la línea @L${n}: qué hace, por qué es válida y qué álgebra hay escondida.` + LATEX_HINT, undefined, { action: 'Explica esta línea' }),
  }
}
