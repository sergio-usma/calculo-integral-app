import type { Mastery } from '../progress'

/** Anillo punteado (sin empezar), vacío (visto), medio lleno o lleno: el estado se lee por la forma, no solo por el color. */
export function MasteryMark({ state }: { state: Mastery | 'nada' }) {
  return (
    <svg className={`mark mark-${state}`} viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <circle cx="8" cy="8" r="6.5" strokeDasharray={state === 'nada' ? '2.4 2.4' : undefined} />
      {state === 'intentado' && <path d="M8 1.5a6.5 6.5 0 0 1 0 13z" />}
      {state === 'solo' && <circle className="full" cx="8" cy="8" r="6.5" />}
    </svg>
  )
}
