// La Calculadora: cómo se reconoce la operación escrita y cómo se arma la petición al motor (sin Python).
import { describe, expect, it } from 'vitest'
import { DEFAULT_PARAMS, OPS, OP_KEYS, buildRequest, cleanParam, detect, group, matrixOf, nestIntegral, splitTop } from './calc/ops'
import { fitSize } from './calc/image'
import { transcribeMessages } from './agent/client'

describe('reconocer la operación', () => {
  it('integrales indefinidas, definidas, impropias y en otra variable', () => {
    expect(detect('\\int x\\,e^{x}\\,dx')).toMatchObject({ op: 'integral', params: { var: 'x', a: '', b: '' } })
    expect(detect('\\int x\\,e^{x}\\,dx').body.trim()).toBe('x\\,e^{x}')
    expect(detect('\\int_{0}^{1}x^{2}\\,dx').params).toMatchObject({ a: '0', b: '1' })
    expect(detect('\\int_0^\\pi\\sin x\\,dx').params).toMatchObject({ a: '0', b: 'pi' })
    expect(detect('\\int_{-\\infty}^{\\infty}e^{-x^{2}}\\mathrm{d}x').params).toMatchObject({ a: '-oo', b: 'oo' })
    expect(detect('\\int\\cos\\theta\\,d\\theta').params.var).toBe('theta')
  })

  it('integral doble: el primer diferencial es el de adentro', () => {
    const d = detect('\\int_{0}^{1}\\int_{0}^{x}xy\\,dy\\,dx')
    expect(d.op).toBe('double')
    expect(d.params).toMatchObject({ var: 'y', a: '0', b: 'x', var2: 'x', a2: '0', b2: '1' })
    expect(d.body.trim()).toBe('xy')
  })

  it('una ∫ dentro de otra lleva dy y luego dz; la triple se avisa, no se pierde una', () => {
    const INT = '\\int #0\\,dx'
    expect(nestIntegral('', INT)).toBe(INT)
    expect(nestIntegral('\\int ', INT)).toBe('\\int #0\\,dy')
    expect(nestIntegral('\\int x\\,e^{x}', INT)).toBe('\\int #0\\,dy')
    expect(nestIntegral('\\int \\int ', INT)).toBe('\\int #0\\,dz')
    expect(nestIntegral('\\int x\\,dx+', INT)).toBe(INT)
    expect(nestIntegral('\\int ', 'x')).toBe('x')
    expect(detect('\\int\\int\\int x\\,dz\\,dy\\,dx').error).toMatch(/triple/)
    expect(buildRequest('auto', '\\int\\int\\int x\\,dz\\,dy\\,dx', DEFAULT_PARAMS)).toHaveProperty('error')
  })

  it('derivadas, de orden n y parciales', () => {
    expect(detect('\\frac{d}{dx}\\left(\\sin\\left(x^{2}\\right)\\right)')).toMatchObject({ op: 'derivative', params: { var: 'x', order: '1' } })
    expect(detect('\\frac{d^{2}}{dx^{2}}x^{3}').params.order).toBe('2')
    expect(detect('\\frac{\\partial}{\\partial y}x^{2}y').params.var).toBe('y')
  })

  it('límites, también laterales y en el infinito', () => {
    expect(detect('\\lim_{x\\to0}\\frac{\\sin x}{x}')).toMatchObject({ op: 'limit', params: { var: 'x', point: '0', side: '' } })
    expect(detect('\\lim_{x\\to\\infty}\\frac{1}{x}').params.point).toBe('oo')
    expect(detect('\\lim_{x\\to0^{+}}\\ln x').params).toMatchObject({ point: '0', side: '+' })
    expect(detect('\\lim_{t\\rightarrow2}t^{2}').params).toMatchObject({ var: 't', point: '2' })
  })

  it('matrices, vectorial, ecuaciones y lo demás', () => {
    expect(detect('\\det\\begin{pmatrix}1&2\\\\3&4\\end{pmatrix}').params.action).toBe('det')
    expect(detect('\\begin{pmatrix}1&2\\\\3&4\\end{pmatrix}^{-1}').params.action).toBe('inverse')
    expect(detect('\\begin{pmatrix}1&2\\\\3&4\\end{pmatrix}').params.action).toBe('rref')
    expect(detect('\\nabla\\cdot\\left(x^{2},yz,z\\right)').op).toBe('divergence')
    expect(detect('\\nabla\\times\\left(y,-x,z\\right)').op).toBe('curl')
    expect(detect('\\nabla\\left(x^{2}y\\right)').op).toBe('gradient')
    expect(detect('x^{2}-5x+6=0').op).toBe('solve')
    expect(detect('2x+y=5;x-y=1').op).toBe('solve')
    expect(detect('\\frac{x^{2}-1}{x-1}').op).toBe('simplify')
    // Un nombre delante («f(x)=») no la vuelve una ecuación.
    expect(detect('f(x)=x^{2}').op).toBe('simplify')
  })
})

describe('la petición al motor', () => {
  it('lleva las expresiones en la sintaxis del evaluador', () => {
    expect(buildRequest('auto', '\\int_{0}^{1}x\\,e^{x}\\,dx', DEFAULT_PARAMS)).toEqual({ op: 'integral', expr: 'x*e^(x)', var: 'x', a: '0', b: '1' })
    expect(buildRequest('auto', '\\lim_{x\\to0}\\frac{\\sin x}{x}', DEFAULT_PARAMS)).toEqual({ op: 'limit', expr: '((sin(x))/(x))', var: 'x', point: '0', side: '' })
    expect(buildRequest('auto', '2x+y=5;x-y=1', DEFAULT_PARAMS)).toMatchObject({ op: 'solve', exprs: ['2*x+y=5', 'x-y=1'] })
    expect(buildRequest('auto', '\\nabla\\cdot\\left(x^{2},yz,z\\right)', DEFAULT_PARAMS)).toMatchObject({ op: 'divergence', exprs: ['x^(2)', 'y*z', 'z'] })
  })

  it('en una operación elegida, las casillas mandan', () => {
    expect(buildRequest('integral', 'x^{2}', { ...DEFAULT_PARAMS, a: 'π', b: '∞' })).toEqual({ op: 'integral', expr: 'x^(2)', var: 'x', a: 'pi', b: 'oo' })
    expect(buildRequest('derivative', 'x^{3}', { ...DEFAULT_PARAMS, order: '2' })).toMatchObject({ order: 2 })
    expect(buildRequest('matrix', '\\begin{pmatrix}1&2\\\\3&4\\end{pmatrix}', { ...DEFAULT_PARAMS, action: 'eigen' })).toEqual({ op: 'matrix', matrix: [['1', '2'], ['3', '4']], action: 'eigen' })
    expect(buildRequest('double', 'xy', DEFAULT_PARAMS)).toHaveProperty('error')
    expect(buildRequest('auto', '', DEFAULT_PARAMS)).toHaveProperty('error')
    expect(buildRequest('matrix', '\\begin{pmatrix}1&\\placeholder{}\\\\3&4\\end{pmatrix}', DEFAULT_PARAMS)).toHaveProperty('error')
  })

  it('utilidades de lectura', () => {
    expect(group('{a{b}c}d', 0)).toEqual(['a{b}c', 7])
    expect(group('\\pi x', 0)).toEqual(['\\pi', 3])
    expect(splitTop('f(x,y),g,{a,b}', ',')).toEqual(['f(x,y)', 'g', '{a,b}'])
    expect(cleanParam('-∞')).toBe('-oo')
    expect(cleanParam('π/2')).toBe('pi/2')
    expect(matrixOf('\\begin{bmatrix}1&x^{2}\\\\0&1\\end{bmatrix}')).toEqual([['1', 'x^(2)'], ['0', '1']])
  })

  it('cada operación tiene ejemplos que se leen y teclas propias', () => {
    for (const op of OPS) {
      expect(OP_KEYS[op.id].length, op.id).toBeGreaterThan(0)
      for (const ex of op.examples) {
        const req = buildRequest(op.id, ex.latex, { ...DEFAULT_PARAMS, ...ex.params })
        expect(req, `${op.id}: ${ex.latex}`).not.toHaveProperty('error')
        expect(JSON.stringify(req), `${op.id}: ${ex.latex}`).not.toContain('?')
      }
    }
  })
})

describe('foto o imagen', () => {
  it('se reduce sin deformarla y sin agrandarla', () => {
    expect(fitSize(4000, 3000, 1280)).toEqual([1280, 960])
    expect(fitSize(900, 1600, 1280)).toEqual([720, 1280])
    expect(fitSize(640, 480, 1280)).toEqual([640, 480])
  })

  it('el mensaje para leerla lleva la imagen y pide solo LaTeX', () => {
    const [system, user] = transcribeMessages('data:image/jpeg;base64,AAAA')
    expect(system.role).toBe('system')
    expect(String(system.content)).toMatch(/LaTeX/)
    expect(user.content).toEqual([
      { type: 'text', text: expect.any(String) },
      { type: 'image_url', image_url: { url: 'data:image/jpeg;base64,AAAA' } },
    ])
  })
})
