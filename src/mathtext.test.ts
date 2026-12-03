// Regla del proyecto: toda expresión, fórmula o símbolo matemático se escribe en LaTeX.
import katex from 'katex'
import { describe, expect, it } from 'vitest'
import { CHEATSHEET } from './content/cheatsheet'
import { ALL_FAMILIES, FAMILY_TITLE, LEVELS, generate } from './engine'
import { LESSONS, diagnostic } from './engine/algebra'
import { diagnose } from './engine/practice'
import { buildQuiz } from './engine/quiz'
import { rng } from './engine/util'

/** Símbolos que solo pueden aparecer dentro de $...$. */
const PLAIN = /[∫√π²³⁴½θΣ≈≠≤≥→⇒↔−°|]|\b(sin|cos|sen|tan|ln|sqrt|exp)\s?\(|\b[fFgGRr]\([xXabr−-]+\)|`/

/** Junta todos los fallos para verlos de una vez. */
const bad = new Set<string>()
function check(where: string, text: string | undefined) {
  if (!text) return
  const parts = text.split(/\$\$?/)
  if (parts.length % 2 !== 1) bad.add(`signos $ sin pareja | ${text}`)
  parts.forEach((part, i) => {
    if (i % 2) {
      try {
        katex.renderToString(part, { throwOnError: true, strict: 'ignore' })
      } catch {
        bad.add(`LaTeX que no compila (${where}) | ${part}`)
      }
    } else if (PLAIN.test(part)) bad.add(`sin LaTeX | ${text}`)
  })
}
const done = () => {
  const list = [...bad]
  bad.clear()
  expect(list).toEqual([])
}

describe('textos con matemática en LaTeX', () => {
  it('ejercicios: títulos, explicaciones, notas, pistas, preguntas y mensajes', () => {
    for (const family of ALL_FAMILIES) {
      check('familia', FAMILY_TITLE[family])
      for (const level of LEVELS)
        for (const seed of [1, 2, 5]) {
          const p = generate(family, level, seed)
          const at = (k: string) => `${p.id} ${k}`
          ;[p.title, p.method, p.methodWhy, p.task, p.area?.note, ...p.hints].forEach((t) => check(at('problema'), t))
          for (const s of p.steps) [s.title, s.why, s.tip, s.warn, ...(s.notes ?? [])].forEach((t) => check(at('paso'), t))
          for (const c of p.casio) [c.title, c.note].forEach((t) => check(at('casio'), t))
          for (const c of p.area?.curves ?? []) check(at('curva'), c.label.length > 2 ? c.label : undefined)
          for (const q of buildQuiz(p)) {
            ;[q.label, q.prompt, q.explain, ...q.hints, ...(q.choices ?? [])].forEach((t) => check(at(q.id), t))
            for (const wrong of ['u', '1', '(', 'x+']) check(at(`${q.id} mensaje`), diagnose(q, wrong))
          }
        }
    }
    done()
  })

  it('álgebra y cheatsheet', () => {
    for (const l of LESSONS) {
      ;[l.title, l.why, l.memory, l.example.title, l.idea, l.bridge].forEach((t) => check(l.id, t))
      for (const r of l.rules) check(l.id, r.say)
      for (const s of [...l.example.steps, ...(l.more ?? []).flatMap((m) => m.steps)]) check(l.id, s.say)
      for (const m of l.more ?? []) check(l.id, m.title)
      for (const m of l.mistakes) {
        check(l.id, m.why)
        check(l.id, `$${m.wrong}$ $${m.right}$`)
      }
      for (const v of l.visual ?? []) {
        check(`${l.id} ilustración`, v.caption)
        if (v.kind === 'table') for (const c of [...v.head, ...v.rows.flat()]) check(`${l.id} tabla`, c)
      }
      for (const r of [...l.rules, ...l.example.steps]) check(l.id, `$${r.tex}$`)
      for (let seed = 1; seed < 40; seed++) {
        for (const ex of [l.gen(rng(seed)), l.challenge(rng(seed))]) [ex.prompt, ex.hint, ex.explain, ...(ex.choices ?? [])].forEach((t) => check(`${l.id} ${seed}`, t))
      }
    }
    for (const { ex } of diagnostic(3)) check('diagnóstico', ex.prompt)
    for (const section of CHEATSHEET)
      for (const e of section.entries) [e.name, e.why, e.mnemonic].forEach((t) => check(e.id, t))
    done()
  })
})
