import { Link } from 'react-router-dom'
import { Row } from '../components/Sheet'
import { Inline } from '../components/Tex'

/** Temario en el orden en que se va a estudiar. */
const SYLLABUS: [string, string][] = [
  ['Límites', 'A qué valor se acerca una función: $\\lim_{x\\to a} f(x)$.'],
  ['Continuidad', 'Cuándo una gráfica se puede dibujar sin levantar el lápiz.'],
  ['Derivada por definición', 'La pendiente como límite: $\\lim_{h\\to 0}\\frac{f(x+h)-f(x)}{h}$.'],
  ['Rectas tangente, normal y paralela', 'Con la derivada y un punto, la ecuación de la recta.'],
  ['Reglas de derivación y regla de la cadena', 'Derivar sin repetir el límite cada vez.'],
  ['Trigonométricas, exponenciales y logarítmicas', 'Las derivadas que más se usan después.'],
  ['Extremos, concavidad y optimización', 'Máximos, mínimos y la mejor opción de un problema.'],
  ['Implícita, razones relacionadas y L’Hôpital', 'Cuando $y$ no está despejada o el límite queda $\\frac{0}{0}$.'],
]

export function Calculo1() {
  return (
    <div className="page">
      <Row>
        <h1>Cálculo I: diferencial</h1>
        <p className="lead">Este módulo está en construcción. Todavía no hay lecciones ni ejercicios: abajo está lo que va a tener y en qué orden.</p>
        <Link className="btn btn-primary btn-big" to="/fundamentos">Mientras tanto, repasar Fundamentos</Link>
      </Row>
      <Row rule margin={<h2>Temario</h2>}>
        <ol className="nb-list">
          {SYLLABUS.map(([title, what]) => (
            <li key={title} className="nb-entry">
              <b>{title}</b>
              <span className="muted"><Inline>{what}</Inline></span>
            </li>
          ))}
        </ol>
      </Row>
    </div>
  )
}
