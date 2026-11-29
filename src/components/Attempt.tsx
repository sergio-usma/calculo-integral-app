import { useState } from 'react'
import type { Problem } from '../engine/types'
import { exerciseCode, markMastery, markSeen, saveLast, wasSeen } from '../progress'
import { Md, Tex } from './Tex'

/** "Lo intento en papel": sin método ni pasos a la vista; pistas y respuesta solo si se piden. */
export function Attempt({ p, onGiveUp }: { p: Problem; onGiveUp: () => void }) {
  const code = exerciseCode(p.family, p.level)
  // Si ya había abierto la solución de esta misma variante, acertar no cuenta como "sin mirar".
  const [seenBefore] = useState(() => wasSeen(p.id))
  const [hints, setHints] = useState(0)
  const [answer, setAnswer] = useState(false)
  const [solved, setSolved] = useState(false)
  const alone = !seenBefore && hints === 0

  const open = (what: 'hint' | 'answer') => {
    markMastery(code, 'intentado')
    markSeen(p.id)
    if (what === 'hint') setHints((n) => n + 1)
    else setAnswer(true)
  }
  const got = () => {
    markMastery(code, alone ? 'solo' : 'intentado')
    markSeen(p.id)
    const total = p.steps.reduce((n, st) => n + st.lines.length, 0)
    saveLast({ kind: 'problem', family: p.family, level: p.level, seed: Number(p.id.split('-')[2]), line: total, total })
    setSolved(true)
  }

  return (
    <div className="attempt">
      <p className="attempt-lead">Resuélvelo en tu cuaderno. Cuando tengas un resultado, compáralo.</p>
      {p.hints.slice(0, hints).map((h, i) => (
        <div key={i} className="note tip">
          <b>Pista {i + 1}:</b> <Md>{h}</Md>
        </div>
      ))}
      {answer && (
        <div className="panel" aria-live="polite">
          <h3>Respuesta</h3>
          <Tex block>{p.answer}</Tex>
        </div>
      )}
      {solved ? (
        <div className="panel ok" role="status">
          {alone ? 'Quedó marcado como resuelto sin mirar.' : 'Quedó marcado como intentado. Para marcarlo sin mirar, resuelve una variante nueva sin pistas.'}
        </div>
      ) : (
        <div className="row">
          {!answer ? (
            <button className="btn btn-primary btn-big" onClick={() => open('answer')}>
              Comparar con la respuesta
            </button>
          ) : (
            <button className="btn btn-primary btn-big" onClick={got}>
              Me salió
            </button>
          )}
          {!answer && hints < p.hints.length && (
            <button className="btn btn-big" onClick={() => open('hint')}>
              Pista {hints + 1} de {p.hints.length}
            </button>
          )}
          <button className="btn btn-big" onClick={onGiveUp}>
            Ver paso a paso
          </button>
        </div>
      )}
    </div>
  )
}
