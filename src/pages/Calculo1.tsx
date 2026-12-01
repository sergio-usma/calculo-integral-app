import { Link } from 'react-router-dom'
import { Row } from '../components/Sheet'
import { Inline } from '../components/Tex'
import { familiesOf } from '../courses'
import type { Group } from '../courses'
import { ExerciseList } from './Pages'

/** El temario en el orden en que se estudia; cada tramo con la idea que lo une. */
const UNITS: { group: Group; title: string; why: string }[] = [
  { group: 'limites', title: 'Límites y continuidad', why: 'A qué valor se acerca una función, aunque en el punto no exista.' },
  { group: 'derivada', title: 'La derivada', why: 'La pendiente como límite, $\\lim_{h\\to 0}\\frac{f(x+h)-f(x)}{h}$, y las rectas que salen de ella.' },
  { group: 'reglas', title: 'Reglas de derivación', why: 'Derivar sin repetir el límite cada vez.' },
  { group: 'aplicaciones', title: 'Aplicaciones', why: 'Para qué sirve: máximos, mínimos, curvas sin despejar y cantidades que cambian juntas.' },
]

export function Calculo1() {
  const all = familiesOf('calculo-1')
  return (
    <div className="page">
      <Row>
        <h1>Cálculo I: ejercicios resueltos</h1>
        <p className="lead">El cálculo diferencial en orden. Cada ejercicio está explicado línea por línea y genera variantes para practicar.</p>
        <p className="links">
          <Link to="/fundamentos">¿Te falta base? Repasa Fundamentos</Link>
          <Link to="/consultar?modulo=calculo-1">Tablas y conceptos</Link>
        </p>
      </Row>
      {UNITS.map((u) => (
        <Row
          key={u.group}
          rule
          margin={
            <>
              <h2>{u.title}</h2>
              <p>
                <Inline>{u.why}</Inline>
              </p>
            </>
          }
        >
          <ExerciseList families={all.filter((f) => f.group === u.group).map((f) => f.id)} titled />
        </Row>
      ))}
    </div>
  )
}
