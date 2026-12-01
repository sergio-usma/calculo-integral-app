/* Práctica en un solo recorrido: qué se pide, qué se dice al fallar y qué ayuda se ofrece. */
import { parse } from 'mathjs/number'
import { LESSONS } from './algebra'
import type { Lesson } from './algebra'
import { buildQuiz, dropLeft, normalizeInput } from './quiz'
import type { Question } from './quiz'
import type { Problem } from './types'

/** Solo rutas internas de ejercicios, para el enlace "Volver a tu ejercicio". */
export const isReturnPath = (path: string) => /^\/(practica|taller|(calculo-[12]|fundamentos)\/(practica|resueltos))([/?]|$)/.test(path)

/** Preguntas que piden el resultado del ejercicio (área y volumen pueden ir juntos). */
export function finalQuestions(p: Problem): Question[] {
  return buildQuiz(p).filter((q) => q.final || q.id === 'final' || q.id === 'area' || q.id === 'vol')
}

const CONSTANTS = ['pi', 'e']

const balanced = (s: string) => {
  let open = 0
  for (const c of s) {
    if (c === '(') open++
    if (c === ')' && --open < 0) return false
  }
  return open === 0
}

/** Letras que la persona usó y que la pregunta no admite. */
function strangeSymbols(src: string, v: string): string[] | null {
  try {
    const node = parse(normalizeInput(src))
    const names = new Set<string>()
    node.traverse((n, _path, parent) => {
      const s = n as unknown as { type: string; name?: string }
      const isFunctionName = (parent as unknown as { type?: string; fn?: unknown })?.type === 'FunctionNode' && (parent as unknown as { fn: unknown }).fn === n
      if (s.type === 'SymbolNode' && !isFunctionName && s.name !== v && !CONSTANTS.includes(s.name!)) names.add(s.name!)
    })
    return [...names]
  } catch {
    return null
  }
}

/** Nombre de variable como se escribe en LaTeX. */
const sym = (name: string) => (name === 'theta' ? '$\\theta$' : `$${name}$`)

/** Qué revisar según el tipo de error. No revela la respuesta. */
export function diagnose(q: Question, answer: string): string {
  if (q.kind === 'choice') return 'No es esa. Mira una pista y vuelve a elegir.'
  const text = dropLeft(answer)
  if (!balanced(text)) return 'Revisa si falta abrir o cerrar un paréntesis.'
  if (q.kind === 'nums') {
    const parts = text.split(';')
    if (parts.length === 1 && q.expected.includes(';')) return 'Escribe todos los valores y sepáralos con punto y coma.'
    if (parts.length !== q.expected.split(';').length) return 'Revisa cuántos valores son; las pistas te ayudan.'
    return 'No coincide. Revisa signos y escribe los valores de menor a mayor.'
  }
  const v = q.kind === 'expr' ? (q.v ?? 'x') : ''
  const strange = strangeSymbols(text, v)
  if (!strange) return 'No entiendo lo que escribiste. Revisa que no falte ningún número ni signo.'
  if (strange.length) {
    if (q.kind === 'num') return `Aquí va un número, sin letras como ${sym(strange[0])}.`
    return `Aquí la variable es ${sym(v)}, no ${sym(strange[0])}.`
  }
  if (q.id === 'final') return 'Al derivar tu respuesta no vuelve el integrando. Revisa signos y constantes.'
  if (q.id === 'du') return 'Esa no es la derivada de $u$. Deriva término a término.'
  if (q.id === 'dv') return 'Al derivar tu $v$ no vuelve $dv$.'
  if (q.kind === 'num') return 'No coincide. Revisa signos y límites.'
  return 'No coincide. Revisa signos y paréntesis.'
}

/** Lección de álgebra que más ayuda con esa pregunta, si la hay. */
export function lessonFor(q: Question, p: Problem): Lesson | null {
  if (p.asks) return LESSONS.find((l) => l.id === q.lesson) ?? null
  const answer = q.expected + (p.fExpr ?? '')
  const byAnswer = /log/.test(answer) ? 'logs' : /sin|cos|tan/.test(answer) ? 'trig' : 'potencias'
  const ids: Record<string, string> = {
    u: 'potencias',
    du: byAnswer,
    dv: byAnswer,
    g: 'despejar',
    final: byAnswer,
    x: 'trig',
    A: 'despejar',
    B: 'despejar',
    C: 'despejar',
    cuts: /pi/.test(q.expected) ? 'trig' : 'factorizar',
    top: 'signos',
    h: p.py?.kind === 'trig' ? 'trig' : 'signos',
    dV: 'potencias',
    area: 'fracciones',
    vol: 'fracciones',
  }
  return LESSONS.find((l) => l.id === ids[q.id]) ?? null
}
