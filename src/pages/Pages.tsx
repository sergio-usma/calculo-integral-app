import { useMemo, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ProblemView } from '../components/ProblemView'
import { Row } from '../components/Sheet'
import { familiesOf, familyInfo, practiceHref, solvedHref } from '../courses'
import type { ModuleId } from '../courses'
import { parseFamily, parseLevel, parseSeed } from '../params'
import { NotFound } from './NotFound'
import { Solve } from '../components/Solve'
import { Md, Tex } from '../components/Tex'
import { FAMILIES, FAMILY_TITLE, LEVELS, PARCIAL_FAMILIES_IDS, TALLER_LABEL, VOLUME_FAMILIES_IDS, generate } from '../engine'
import { familyKind, levelLabel } from '../engine/types'
import type { Level } from '../engine/types'

export function Taller() {
  return (
    <div className="page">
      <Row>
        <h1>Ejercicios resueltos</h1>
        <p className="lead">Cada uno está explicado línea por línea. Míralo y después practica con otros parecidos.</p>
      </Row>
      <Row
        rule
        margin={
          <>
            <h2>Parcial final</h2>
            <p>Dos ejercicios tipo, justificados paso a paso. Estudia primero el resuelto y luego sube de nivel; en cada nivel puedes pedir otra variante.</p>
          </>
        }
      >
        <ul className="nb-list">
          {PARCIAL_FAMILIES_IDS.map((f) => {
            const p = generate(f, 'T')
            return (
              <li key={f} className="nb-entry">
                <b className="nb-code">{itemName(f)}</b>
                <div className="nb-tex">
                  <Tex>{p.statement}</Tex>
                </div>
                <small className="muted">{FAMILY_TITLE[f]}</small>
                <div className="row tight">
                  <Link className="btn btn-primary btn-big" to={solvedHref(f)}>Resuelto</Link>
                  {LEVELS.filter((l) => l !== 'T').map((l) => (
                    <Link key={l} className="btn btn-big" to={practiceHref(f, l)}>{levelLabel(f, l)}</Link>
                  ))}
                </div>
              </li>
            )
          })}
        </ul>
      </Row>
      <Row rule margin={<h2>Integrales y áreas</h2>}>
        <ExerciseList families={FAMILIES} />
      </Row>
      <Row
        rule
        margin={
          <>
            <h2>Volúmenes de revolución</h2>
            <p>Gira una región plana sobre el eje X y calcula el volumen del sólido: <b>I</b> con discos (la esfera) y <b>II</b> con arandelas (región entre dos curvas).</p>
          </>
        }
      >
        <ExerciseList families={VOLUME_FAMILIES_IDS} />
      </Row>
    </div>
  )
}

/** Ejercicios resueltos como renglones: cada uno es un enlace completo. `titled` muestra de qué trata en vez del método. */
export function ExerciseList({ families, titled }: { families: readonly number[]; titled?: boolean }) {
  return (
    <ul className="nb-list">
      {families.map((f) => {
        const p = generate(f, 'T')
        return (
          <li key={f}>
            <Link className="nb-item" to={solvedHref(f)}>
              <span className="nb-title">{itemName(f)}</span>
              <span className="muted">{titled ? FAMILY_TITLE[f] : p.method}</span>
              <span className="nb-tex">
                <Tex>{p.kind === 'area' ? p.statement.split(',\\quad')[0] + ',\\ \\dots' : p.statement}</Tex>
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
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
  const nav = useNavigate()
  const [sp] = useSearchParams()
  const attempting = sp.get('intento') === '1'
  const siblings = familiesOf(familyInfo(f).module)
  const at = siblings.findIndex((x) => x.id === f)
  const [prev, next] = [siblings[at - 1], siblings[at + 1]]
  return (
    <div className="page">
      <Row>
        <div className="crumbs">
          <Link to={`/${familyInfo(f).module}`}>← {familyInfo(f).module === 'fundamentos' ? 'Fundamentos' : 'Ejercicios resueltos'}</Link> / {itemName(f)}
        </div>
        <h1>
          {itemName(f)}
          {!attempting && ` · ${FAMILY_TITLE[f]}`}
        </h1>
      </Row>
      <ProblemView key={p.id} p={p} label={TALLER_LABEL[f]} />
      <div className="row">
        {prev && <button className="btn" onClick={() => nav(solvedHref(prev.id))}>Anterior</button>}
        <button className="btn" onClick={() => nav(practiceHref(f, 'G1'))}>Practicar variantes de este ejercicio</button>
        {next && <button className="btn" onClick={() => nav(solvedHref(next.id))}>Siguiente</button>}
      </div>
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
