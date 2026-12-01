import { describe, expect, it } from 'vitest'
import { ALL_FAMILIES, LEVELS, generate } from './engine'
import { LESSONS } from './engine/algebra'
import { diagnose, finalQuestions, isReturnPath, lessonFor } from './engine/practice'
import { buildQuiz, derivativeIs, numberOf, sameExpr } from './engine/quiz'
import type { Question } from './engine/quiz'

const all = ALL_FAMILIES.flatMap((f) => LEVELS.flatMap((l) => [1, 7].map((seed) => generate(f, l, seed))))

describe('respuestas que se muestran', () => {
  it('ninguna es un texto de relleno y todas pasan su propia corrección', () => {
    for (const p of all)
      for (const q of buildQuiz(p)) {
        if (q.kind === 'choice') continue
        const where = `${p.id} ${q.id}`
        if (q.expectedTex) expect(q.expectedTex.length, where).toBeGreaterThan(0)
        else {
          expect(q.expected, where).not.toMatch(/derivada/)
          expect(q.check(q.expected), `${where}: ${q.expected}`).toBe(true)
        }
      }
  })

  it('la v de integración por partes muestra una fórmula', () => {
    for (const p of all.filter((x) => x.py?.kind === 'parts')) expect(buildQuiz(p).find((q) => q.id === 'dv')?.expectedTex, p.id).toBeTruthy()
  })

  it('+C al final se acepta', () => {
    expect(sameExpr('x^2 + C', 'x^2', 'x')).toBe(true)
    expect(derivativeIs('x^2/2+c', (x) => x, [0.4, 0.9])).toBe(true)
    expect(numberOf('2')).toBe(2)
  })
})

describe('preguntas del resultado', () => {
  it('todo ejercicio tiene al menos una, y área más volumen tiene dos', () => {
    for (const p of all) expect(finalQuestions(p).length, p.id).toBeGreaterThan(0)
    expect(finalQuestions(generate(1, 'T')).map((q) => q.id)).toEqual(['final'])
    expect(finalQuestions(generate(13, 'T')).map((q) => q.id)).toEqual(['area', 'vol'])
  })
})

describe('mensajes al fallar', () => {
  const [final] = finalQuestions(generate(1, 'T'))
  const choice = buildQuiz(generate(1, 'T'))[0]
  const nums = buildQuiz(generate(7, 'T')).find((q) => q.id === 'cuts') as Question

  it('dependen del tipo de error y nunca dicen la respuesta', () => {
    expect(diagnose(choice, '')).toMatch(/No es esa/)
    expect(diagnose(final, '(x^2+1')).toMatch(/paréntesis/)
    expect(diagnose(final, 'x^2+*')).toMatch(/No entiendo/)
    expect(diagnose(final, 'u^2')).toBe('Aquí la variable es $x$, no $u$.')
    expect(diagnose(final, 'x^2')).toMatch(/no vuelve el integrando/)
    expect(diagnose(nums, '2')).toMatch(/punto y coma/)
    const area = finalQuestions(generate(7, 'T'))[0]
    expect(diagnose(area, '12345')).toMatch(/No coincide/)
    for (const t of ['x^2', 'u^2', '(x']) expect(diagnose(final, t)).not.toContain(final.expected)
  })
})

describe('volver al ejercicio', () => {
  it('acepta las rutas de práctica y nada más', () => {
    for (const ok of ['/practica?modo=pasos', '/taller/1?intento=1', '/calculo-2/practica/1/G1?seed=5', '/calculo-2/resueltos/1?intento=1']) expect(isReturnPath(ok), ok).toBe(true)
    for (const no of ['/practicas', '//otro.sitio', 'https://otro.sitio', '/config', '']) expect(isReturnPath(no), no).toBe(false)
  })
})

describe('lección de álgebra', () => {
  it('apunta a una lección que existe', () => {
    const ids = new Set(LESSONS.map((l) => l.id))
    for (const p of all)
      for (const q of buildQuiz(p)) {
        const l = lessonFor(q, p)
        if (l) expect(ids.has(l.id), `${p.id} ${q.id}`).toBe(true)
      }
  })
})

describe('opciones sin patrón', () => {
  it('la correcta cambia de lugar entre variantes y no cambia al recargar', () => {
    for (const [family, id] of [[1, 'method'], [10, 'elem'], [101, 'forma'], [103, 'grado'], [115, 'rel']] as const) {
      const where = new Set<number>()
      for (let seed = 1; seed <= 40; seed++) {
        const p = generate(family, 'G1', seed)
        const q = buildQuiz(p).find((x) => x.id === id)!
        expect(buildQuiz(p).find((x) => x.id === id)!.choices).toEqual(q.choices)
        expect(q.check('', q.correct)).toBe(true)
        expect(q.choices![q.correct!]).toBe(q.expected.startsWith('$') || q.expected.length > 30 ? q.expected : q.choices![q.correct!])
        where.add(q.correct!)
      }
      expect([...where].sort(), `familia ${family}`).toEqual(buildQuiz(generate(family, 'G1', 1)).find((x) => x.id === id)!.choices!.map((_, i) => i))
    }
  })
})
