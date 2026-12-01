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
          <Link to="/fundamentos">Fundamentos</Link>
          <Link to="/calculo-2">Ejercicios resueltos</Link>
          <Link to="/consultar">Consultar</Link>
        </div>
      </Row>
    </div>
  )
}
