import { Link } from 'react-router-dom'
import { Row } from '../components/Sheet'

export function NotFound() {
  return (
    <div className="page">
      <Row>
        <h1>Esta página no existe</h1>
        <p className="lead">El enlace puede estar incompleto o ser de una versión anterior. Tu progreso sigue guardado.</p>
        <div className="links">
          <Link to="/">Ir al inicio</Link>
          <Link to="/taller">Ver los ejercicios resueltos</Link>
          <Link to="/practica">Practicar</Link>
        </div>
      </Row>
    </div>
  )
}
