import { useMemo, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { KeyChips } from '../components/KeyChips'
import { ProblemView } from '../components/ProblemView'
import { Row } from '../components/Sheet'
import { familiesOf, familyInfo, practiceHref, solvedHref } from '../courses'
import type { ModuleId } from '../courses'
import { parseFamily, parseLevel, parseSeed } from '../params'
import { NotFound } from './NotFound'
import { Solve } from '../components/Solve'
import { Inline, Md, Tex } from '../components/Tex'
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

export function Casio() {
  return (
    <div className="page">
      <Row>
        <h1>Tu Casio fx-570ES PLUS</h1>
        <p className="lead">
          La calculadora puede <b>verificar</b> casi todo lo de este curso. No te da la antiderivada, pero sí valores numéricos para comprobar que tu respuesta es correcta.
        </p>
        <div className="note warn">
          <b>Nota de fiabilidad:</b> el modo (MODE 1 COMP, MODE 7 TABLE), SETUP→Rad, CALC y SOLVE están confirmados en el manual oficial de Casio. Los nombres exactos de teclas físicas pueden variar un poco según el idioma de tu equipo (busca los símbolos impresos).
        </div>
      </Row>
      <Block title="1. Antes de empezar: modo y radianes" keys={['MODE', '1 (COMP)']} text={'Todo se hace en modo COMP. Si vas a usar seno, coseno o $\\pi$ en una integral, pon RADIANES:'} keys2={['SHIFT', 'MODE (SETUP)', '4 (Rad)']} text2="Verás una R pequeña en la pantalla. Si olvidas esto, las integrales con seno/coseno darán mal. Es el error número 1." />
      <Block title={'2. Integral numérica $\\int$'} keys={['∫', 'f(X)', '▶', 'límite inferior', '▶', 'límite superior', '=']} text={'Escribe la variable con ALPHA + ) (aparece X). Ejemplo: $\\int_{0}^{2}(-X+4-X)\\,dX$ da $4$. Si sale “Time Out” o tarda, parte el intervalo en trozos. Con funciones con cruce, integra por separado cada región.'} />
      <Block title={'3. Derivada numérica $\\frac{d}{dx}$ (verificar tu antiderivada)'} keys={['SHIFT', '∫ (d/dx)', 'F(X)', '▶', 'a', '=']} text={'Escribe tu respuesta $F(X)$ y el punto $a$. El resultado debe ser igual a $f(a)$, el integrando evaluado en $a$. Si coincide en $2$ o $3$ puntos distintos, tu antiderivada es correcta. (Casio: no se pueden anidar $\\int$ ni $\\frac{d}{dx}$ dentro de otros.)'} />
      <Block title="4. CALC: evaluar sin reescribir" keys={['f(X)', 'CALC', '3', '=']} text={'Escribe la expresión una vez con $X$; CALC te pide el valor de $X$. Presiona la tecla de igual para evaluar y CALC de nuevo para probar otro valor. Perfecto para $F(b)-F(a)$.'} />
      <Block title="5. SOLVE: puntos de corte" keys={['f(X) − g(X)', 'SHIFT', 'CALC (SOLVE)', 'valor inicial', '=', '=']} text={'La calculadora resuelve $f(X)-g(X)=0$. Solo da UNA solución a la vez, cercana a tu valor inicial. Cambia el valor inicial para hallar los otros cortes. Con seno/coseno, ¡radianes!'} />
      <Block title="6. TABLE: ver quién está arriba" keys={['MODE', '7 (TABLE)', 'f(X) − g(X)', '=', 'Start', '=', 'End', '=', 'Step', '=']} text={'Muestra una tabla de valores. Positivo: $f$ está arriba; negativo: $g$ está arriba. Máximo $30$ filas (si ves Stack ERROR, aumenta el paso). Para volver: MODE 1.'} />
      <Block title={'7. Volumen de un sólido de revolución: $\\pi\\times\\int$'} keys={['SHIFT', '×10ˣ (π)', '×', '∫', '(R(X))² − (r(X))²', '▶', 'a', '▶', 'b', '=']} text={'Para discos usa solo $(R(X))^{2}$; para arandelas $(R(X))^{2}-(r(X))^{2}$, siempre cada radio elevado al cuadrado por separado y con paréntesis. Multiplica por $\\pi$ fuera de la integral. Compara con tu resultado exacto usando la tecla S⇔D. Si hay seno o coseno, ¡radianes!'} />
      <Block title={'8. Fracciones, $\\pi$, $e$, raíces y logaritmos'} keys={['a b/c', 'SHIFT', '×10ˣ (π)', 'SHIFT', 'ln (eˣ)', '√', 'ln']} text={'La tecla de fracción pone una fracción en la pantalla. $\\pi$ está en SHIFT + la tecla de potencia de diez. $e^{x}$ está en SHIFT + ln. Para convertir un resultado a decimal o fracción usa la tecla S⇔D.'} />
      <Block title="9. Estimar un límite (CALC)" keys={['f(X)', 'CALC', '2.001', '=', 'CALC', '1.999', '=']} text={'La calculadora no calcula límites. Escribe la función, evalúa muy cerca del punto por los dos lados y mira a qué valor se acercan los resultados. Para $x\\to\\infty$ usa valores grandes.'} />
      <Row rule margin={<h2>Estrategia para el examen</h2>}>
        <ol>
          <li>Resuelve <b>a mano</b> (eso da los puntos del procedimiento).</li>
          <li>Verifica la antiderivada con <b><Tex>{'\\frac{d}{dx}'}</Tex></b> en un punto.</li>
          <li>Para áreas, verifica con <b><Tex>{'\\int'}</Tex></b> y los cortes con <b>SOLVE</b>.</li>
          <li>Si el resultado de la Casio no coincide: revisa signos, paréntesis y que estés en <b>radianes</b>.</li>
        </ol>
        <p className="muted">
          Fórmula guía: <Tex>{'\\int_a^b f(x)\\,dx\\approx\\text{Casio}'}</Tex>
        </p>
        <Md>{'_Cada ejercicio de la app trae su sección “Comprueba con tu Casio” con las teclas y el valor esperado exactos._'}</Md>
      </Row>
    </div>
  )
}

function Block({ title, keys, text, keys2, text2 }: { title: string; keys: string[]; text: string; keys2?: string[]; text2?: string }) {
  return (
    <Row rule margin={<h2><Inline>{title}</Inline></h2>}>
      <KeyChips keys={keys} />
      <p><Inline>{text}</Inline></p>
      {keys2 && <KeyChips keys={keys2} />}
      {text2 && <p><Inline>{text2}</Inline></p>}
    </Row>
  )
}
