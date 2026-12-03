import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getAlg } from '../app-storage'
import { Icon } from '../components/Icon'
import { Row } from '../components/Sheet'
import { UnitRow } from '../components/UnitRow'
import { PATH, MODULE_NAME, itemHref, itemTitle, nextItem } from '../path'
import { getMastery } from '../progress'
import type { ModuleId } from '../courses'

const MODULES: ModuleId[] = ['precalculo', 'calculo-1', 'calculo-2']

/** Todo el temario en orden, con el avance de cada unidad y lo siguiente por hacer. */
export function Ruta() {
  const [mastery] = useState(getMastery)
  const [alg] = useState(getAlg)
  const next = nextItem(mastery, alg)
  return (
    <div className="page">
      <Row>
        <h1>Tu ruta</h1>
        <p className="lead">Del pre-cálculo a las integrales, en el orden en que se estudia. Una unidad se completa cuando intentas todos sus ejercicios.</p>
        {next ? (
          <Link className="btn btn-primary btn-big btn-with-icon" to={itemHref(next.item)}>
            <Icon name="next" />
            <span>Continuar: {itemTitle(next.item)}</span>
          </Link>
        ) : (
          <p role="status"><b>Completaste toda la ruta.</b> Repasa lo que más te costó en «Consultar» o practica variantes nuevas.</p>
        )}
      </Row>
      {MODULES.map((m) => (
        <section key={m} className="ruta-module" data-module={m} aria-label={MODULE_NAME[m]}>
          <Row>
            <h2 className="path-module">{MODULE_NAME[m]}</h2>
          </Row>
          <div className="syllabus">
          {PATH.filter((u) => u.module === m).map((u) => (
            <UnitRow key={u.id} unit={u} mastery={mastery} alg={alg} next={next?.unit.id === u.id ? next.item : undefined} open={next?.unit.id === u.id} />
          ))}
          </div>
        </section>
      ))}
    </div>
  )
}
