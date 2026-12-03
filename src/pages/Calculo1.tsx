import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getAlg } from '../app-storage'
import { Row } from '../components/Sheet'
import { UnitRow } from '../components/UnitRow'
import { nextItem, unitsOf } from '../path'
import { getMastery } from '../progress'

export function Calculo1() {
  const [mastery] = useState(getMastery)
  const [alg] = useState(getAlg)
  const next = nextItem(mastery, alg)
  return (
    <div className="page">
      <Row>
        <h1>Cálculo I: ejercicios resueltos</h1>
        <p className="lead">El cálculo diferencial en orden. Cada ejercicio está explicado línea por línea y genera variantes para practicar.</p>
        <p className="links">
          <Link to="/precalculo">¿Te falta base? Repasa Pre-cálculo</Link>
          <Link to="/consultar?modulo=calculo-1">Tablas y conceptos</Link>
          <Link to="/ruta">Ver toda la ruta</Link>
          <Link to="/guia?modulo=calculo-1">Armar una guía para imprimir</Link>
        </p>
      </Row>
      {unitsOf('calculo-1').map((u) => (
        <UnitRow key={u.id} unit={u} mastery={mastery} alg={alg} next={next?.unit.id === u.id ? next.item : undefined} open />
      ))}
    </div>
  )
}
