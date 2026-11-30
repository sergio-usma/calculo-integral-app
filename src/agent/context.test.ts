import { describe, expect, it } from 'vitest'
import { buildContext, SYSTEM } from './AgentContext'

const problem = { id: '10', title: 't', statement: 's', method: 'm', mathLines: ['x=1'], pyLines: ['print(x)'] }

describe('lo que recibe el agente', () => {
  it('no lleva el código Python si no se pregunta por él', () => {
    expect(buildContext(problem, [], 'Explícame @L1')).not.toContain('print(x)')
  })
  it('lo lleva al pedirlo o al citar una línea P', () => {
    expect(buildContext(problem, [], 'Relaciona esta línea con el código Python')).toContain('P1: print(x)')
    expect(buildContext(problem, [{ kind: 'P', n: 1, text: 'print(x)' }], 'Explícame')).toContain('P1: print(x)')
  })
  it('pide no añadir apartados de Python ni de calculadora', () => {
    expect(SYSTEM).toContain('NO incluyas apartados sobre Python')
    expect(SYSTEM).toContain('NO incluyas comprobaciones con la calculadora')
    expect(SYSTEM).not.toContain('indica cómo verificar')
  })
})
