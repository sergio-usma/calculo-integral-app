/* «Graficar» le cuenta al agente qué se está viendo, igual que los ejercicios. */
import { useEffect } from 'react'
import { useAgent } from '../agent/AgentContext'

export const GRAPH_QUICK: [string, string][] = [
  ['¿Qué estoy viendo?', 'Explícame con palabras sencillas qué se está dibujando ahora y cómo leerlo.'],
  ['¿Cómo lo hago a mano?', 'Dime cómo plantearía esto a mano en el cuaderno, paso a paso, sin darme el resultado final todavía.'],
  ['¿Arandela o capa?', 'Explícame cómo decidir entre discos, arandelas y capas cilíndricas para esta región y este eje.'],
  ['Comprobar el resultado', '¿Cómo puedo comprobar este resultado con otro método o con la calculadora?'],
]

interface Props {
  id: string
  title: string
  /** Lo que se está calculando, en LaTeX. */
  statement: string
  method: string
  lines: string[]
  /** Lo que se está viendo y los resultados, en texto. */
  extra: string
}

export function useGraphAgent({ id, title, statement, method, lines, extra }: Props) {
  const { setProblem, selectRef } = useAgent()
  const key = lines.join('\n')
  useEffect(() => {
    setProblem({ id, title, statement, method, mathLines: key ? key.split('\n') : [], pyLines: [], extra, quick: GRAPH_QUICK })
    return () => setProblem(null)
  }, [id, title, statement, method, key, extra, setProblem])
  useEffect(() => selectRef(null), [id, selectRef])
}
