import { useMemo, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { getAlg } from '../app-storage'
import { ProblemView } from '../components/ProblemView'
import { UnitRow } from '../components/UnitRow'
import { followingItem, itemHref, itemTitle, nextItem, precedingItem, unitOf, unitsOf } from '../path'
import type { PathItem } from '../path'
import { getMastery } from '../progress'
import { Row } from '../components/Sheet'
import { familiesOf, familyInfo, practiceHref, solvedHref } from '../courses'
import type { ModuleId } from '../courses'
import { parseFamily, parseLevel, parseSeed } from '../params'
import { NotFound } from './NotFound'
import { Solve } from '../components/Solve'
import { Md, Tex } from '../components/Tex'
import { FAMILY_TITLE, LEVELS, TALLER_LABEL, generate } from '../engine'
import { familyKind, levelLabel } from '../engine/types'
import type { Level } from '../engine/types'
import { problemDoc } from '../print/builders'
import { usePrintable } from '../print/PrintContext'
import type { Printable } from '../print/PrintContext'

export function Taller() {
  const [mastery] = useState(getMastery)
  const [alg] = useState(getAlg)
  const next = nextItem(mastery, alg)
  return (
    <div className="page">
      <Row>
        <h1>Cálculo II: ejercicios resueltos</h1>
        <p className="lead">Cada uno está explicado línea por línea. Míralo y después practica con otros parecidos.</p>
        <p className="links">
          <Link to="/calculo-1">¿Te falta base? Repasa Cálculo I</Link>
          <Link to="/ruta">Ver toda la ruta</Link>
          <Link to="/guia?modulo=calculo-2">Armar una guía para imprimir</Link>
        </p>
      </Row>
      {unitsOf('calculo-2').map((u) => (
        <UnitRow key={u.id} unit={u} mastery={mastery} alg={alg} next={next?.unit.id === u.id ? next.item : undefined} open />
      ))}
    </div>
  )
}

const itemName = (f: number) => familyInfo(f).name

/** El módulo de la dirección (`/calculo-1/…`). */
const useModule = (): ModuleId => useLocation().pathname.split('/')[1] as ModuleId

export function TallerItem() {
  const { fam } = useParams()
  const [sp] = useSearchParams()
  const module = useModule()
  const f = parseFamily(fam)
  if (f === null) return <NotFound />
  // Un ejercicio escrito bajo el módulo que no es: se lleva al suyo.
  if (familyInfo(f).module !== module) return <Navigate to={solvedHref(f, String(sp) || undefined)} replace />
  return <SolvedExercise key={f} f={f} />
}

function SolvedExercise({ f }: { f: number }) {
  const p = useMemo(() => generate(f, 'T'), [f])
  const [sp] = useSearchParams()
  const attempting = sp.get('intento') === '1'
  const item: PathItem = { kind: 'family', id: f }
  const unit = unitOf(item)
  const [prev, next] = [precedingItem(item), followingItem(item)]
  const place = unit ? unit.items.findIndex((i) => i.kind === 'family' && i.id === f) + 1 : 0
  usePrintable(useMemo<Printable>(() => ({ what: 'este ejercicio', options: ['solutions', 'notes', 'workspace', 'casio'], build: (o) => problemDoc(p, o, `${itemName(f)} · ${FAMILY_TITLE[f]}`) }), [p, f]))
  return (
    <div className="page">
      <Row>
        <div className="crumbs">
          <Link to={`/${familyInfo(f).module}`}>← {familyInfo(f).module === 'precalculo' ? 'Pre-cálculo' : 'Ejercicios resueltos'}</Link> / {itemName(f)}
          {unit && <span className="muted"> · {unit.title}: {place} de {unit.items.length}</span>}
        </div>
        <h1>
          {itemName(f)}
          {!attempting && ` · ${FAMILY_TITLE[f]}`}
        </h1>
      </Row>
      <ProblemView key={p.id} p={p} label={TALLER_LABEL[f]} trail={{ prev: prev ? { to: itemHref(prev), title: itemTitle(prev) } : undefined, next: next ? { to: itemHref(next), title: itemTitle(next) } : undefined, practice: practiceHref(f, 'G1') }} />
    </div>
  )
}

export function Practica() {
  const { fam, level } = useParams()
  const [sp] = useSearchParams()
  const module = useModule()
  const f = parseFamily(fam ?? String(familiesOf(module)[0].id))
  const lv = parseLevel(level ?? 'G1')
  if (f === null || lv === null) return <NotFound />
  if (familyInfo(f).module !== module) return <Navigate to={practiceHref(f, lv, String(sp) || undefined)} replace />
  return <Practice key={module} f={f} lv={lv} />
}

function Practice({ f, lv }: { f: number; lv: Level }) {
  const nav = useNavigate()
  const [sp, setSp] = useSearchParams()
  // En celular el selector va plegado para que el ejercicio quede arriba.
  const [choosing, setChoosing] = useState(() => window.matchMedia('(min-width: 800px)').matches)
  // La solución se ve al pedirla (o al volver a una línea); si no, se practica.
  const solution = sp.get('intento') !== '1' && (sp.has('line') || sp.get('ver') === 'solucion')
  const seed = parseSeed(sp.get('seed'))
  const another = () =>
    setSp((q) => {
      q.set('seed', String(Math.floor(Math.random() * 100000) + 1))
      for (const k of ['line', 'ver', 'modo', 'tab', 'intento']) q.delete(k)
      return q
    }, { replace: true })
  const p = useMemo(() => generate(f, lv, seed), [f, lv, seed])
  // Mientras se practica, el PDF sale como taller (sin la solución); con la solución a la vista, resuelto.
  usePrintable(
    useMemo<Printable>(
      () => ({ what: 'este ejercicio', options: ['solutions', 'notes', 'workspace', 'casio'], defaults: { solutions: solution }, build: (o) => problemDoc(p, o, `${familyInfo(f).name} · ${FAMILY_TITLE[f]}`) }),
      [p, f, solution],
    ),
  )
  return (
    <div className="page">
      <h1>Practicar</h1>
      <details className="chooser" open={choosing} onToggle={(e) => setChoosing(e.currentTarget.open)}>
        <summary>
          {familyKind(f)} {TALLER_LABEL[f]} · {levelLabel(f, lv)} · Cambiar
        </summary>
      <div className="panel selectors">
        <label>
          Ejercicio
          <select value={f} onChange={(e) => nav(practiceHref(Number(e.target.value), lv))}>
            {familiesOf(familyInfo(f).module).map(({ id: x }) => (
              <option key={x} value={x}>
                {TALLER_LABEL[x]} · {solution ? FAMILY_TITLE[x] : familyKind(x)}
              </option>
            ))}
          </select>
        </label>
        <div className="seg" role="group" aria-label="Nivel">
          {LEVELS.map((l) => (
            <button key={l} className={l === lv ? 'seg-b on' : 'seg-b'} onClick={() => nav(practiceHref(f, l))}>
              {levelLabel(f, l)}
            </button>
          ))}
        </div>
        <button className="btn" onClick={another} disabled={lv === 'T'}>
          Otra variante
        </button>
      </div>
      <p className="muted">
        {familyInfo(f).parcial ? <><b>Básico</b> → <b>Experto</b>: de límites sencillos a regiones desplazadas o no simétricas.</> : <><b>Parecido</b> = la misma dificultad del ejercicio base, con otros números · <b>Reto</b> = {familyInfo(f).kind === 'diff' ? 'más difícil o un caso distinto.' : <>más difícil (trigonometría, <Tex>{'\\pi'}</Tex>, dos pasos).</>}</>} Variante #{seed}.
      </p>
      </details>
      {solution ? (
        <ProblemView key={p.id} p={p} label={`${TALLER_LABEL[f]}${lv}`} />
      ) : (
        <>
          <div className="solve-statement">
            <Tex block>{p.statement}</Tex>
            {p.kind === 'area' && <p>Encuentra el área de la región comprendida entre las gráficas.</p>}
            {p.kind === 'volume' && <Md>{p.task ?? 'Halla el volumen del sólido que se forma al girar la región sobre el eje X.'}</Md>}
            {p.kind === 'diff' && <Md>{p.task!}</Md>}
          </div>
          <Solve
            key={p.id}
            p={p}
            onSolution={() =>
              setSp((q) => {
                q.delete('intento')
                q.delete('modo')
                q.set('ver', 'solucion')
                return q
              }, { replace: true })
            }
          />
        </>
      )}
    </div>
  )
}
