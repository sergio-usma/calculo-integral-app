/* Guía para imprimir: un profesor (o quien estudia) elige ejercicios de un módulo y sale un taller en
   PDF, cada ejercicio con su QR para verlo paso a paso en la app. */
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Row } from '../components/Sheet'
import { familiesOf, familyInfo } from '../courses'
import type { ModuleId } from '../courses'
import { generate } from '../engine'
import { LEVEL_LABEL } from '../engine/types'
import type { Level } from '../engine/types'
import { MODULE_NAME, guideDoc } from '../print/builders'
import { PrintAction, usePrintable } from '../print/PrintContext'
import type { Printable } from '../print/PrintContext'

const MODULES: ModuleId[] = ['precalculo', 'calculo-1', 'calculo-2']
const LEVELS: Level[] = ['G1', 'G2', 'H1', 'H2']

export function Guia() {
  const [sp, setSp] = useSearchParams()
  const module: ModuleId = MODULES.find((m) => m === sp.get('modulo')) ?? 'calculo-2'
  const families = useMemo(() => familiesOf(module), [module])
  const [chosen, setChosen] = useState<Set<number>>(() => new Set(families.slice(0, 4).map((f) => f.id)))
  const [level, setLevel] = useState<Level>('G1')
  const [each, setEach] = useState(1)
  const [batch, setBatch] = useState(1)
  const [title, setTitle] = useState('')
  const name = title.trim() || `Taller de ${MODULE_NAME[module]}`

  const pickModule = (m: ModuleId) => {
    setSp({ modulo: m }, { replace: true })
    setChosen(new Set(familiesOf(m).slice(0, 4).map((f) => f.id)))
  }
  const toggle = (id: number) =>
    setChosen((s) => {
      const next = new Set(s)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  // Variantes nuevas y reproducibles: la misma tanda da siempre los mismos ejercicios (y los mismos QR).
  const problems = useMemo(
    () => families.filter((f) => chosen.has(f.id)).flatMap((f) => Array.from({ length: each }, (_, k) => generate(f.id, level, batch * 100 + k + 1))),
    [families, chosen, each, level, batch],
  )
  const printable = useMemo<Printable | null>(
    () =>
      problems.length
        ? {
            what: 'la guía',
            options: ['theory', 'solutions', 'notes', 'workspace'],
            defaults: { solutions: false, workspace: true },
            build: (o) => guideDoc(problems, o, name, [MODULE_NAME[module], `${problems.length} ejercicios`, LEVEL_LABEL[level]]),
          }
        : null,
    [problems, name, module, level],
  )
  usePrintable(printable)

  return (
    <div className="page">
      <Row>
        <h1>Guía para imprimir</h1>
        <p className="lead">Arma un taller con ejercicios del módulo. Sale en PDF, listo para repartir: cada ejercicio lleva un código QR que lo abre paso a paso en la app.</p>
      </Row>
      <Row rule margin={<h2>Módulo</h2>}>
        <div className="seg seg-modules" role="group" aria-label="Módulo">
          {MODULES.map((m) => (
            <button key={m} type="button" className={`seg-b ${m === module ? 'on' : ''}`} aria-pressed={m === module} onClick={() => pickModule(m)}>
              {MODULE_NAME[m]}
            </button>
          ))}
        </div>
      </Row>
      <Row
        rule
        margin={
          <>
            <h2>Ejercicios</h2>
            <p>{chosen.size} de {families.length} elegidos</p>
          </>
        }
      >
        <p className="links">
          <button type="button" className="btn" onClick={() => setChosen(new Set(families.map((f) => f.id)))}>Todos</button>
          <button type="button" className="btn" onClick={() => setChosen(new Set())}>Ninguno</button>
        </p>
        <ul className="guide-list">
          {families.map((f) => (
            <li key={f.id}>
              <label className="check">
                <input type="checkbox" checked={chosen.has(f.id)} onChange={() => toggle(f.id)} />
                <span>
                  <b>{familyInfo(f.id).name}</b> · {f.title}
                </span>
              </label>
            </li>
          ))}
        </ul>
      </Row>
      <Row rule margin={<h2>Variantes</h2>}>
        <div className="guide-options">
          <div className="seg" role="group" aria-label="Dificultad">
            {LEVELS.map((l) => (
              <button key={l} type="button" className={`seg-b ${l === level ? 'on' : ''}`} aria-pressed={l === level} onClick={() => setLevel(l)}>
                {LEVEL_LABEL[l]}
              </button>
            ))}
          </div>
          <label className="guide-field">
            Variantes de cada uno
            <select value={each} onChange={(e) => setEach(Number(e.target.value))}>
              {[1, 2, 3].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
          <button type="button" className="btn" onClick={() => setBatch(batch + 1)}>Otros números</button>
        </div>
        <label className="guide-field guide-title">
          Título de la guía
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={`Taller de ${MODULE_NAME[module]}`} autoComplete="off" />
        </label>
      </Row>
      <Row margin={<b>{problems.length} {problems.length === 1 ? 'ejercicio' : 'ejercicios'}</b>}>
        <PrintAction printable={printable ?? undefined} className="btn btn-primary btn-big btn-with-icon">
          Ver e imprimir la guía
        </PrintAction>
        <p className="muted">En la vista previa eliges si lleva las soluciones al final, el espacio para resolver y el papel.</p>
      </Row>
    </div>
  )
}
