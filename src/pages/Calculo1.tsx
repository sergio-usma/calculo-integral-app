import { ModuleLanding } from '../components/ui/ModuleLanding'

export function Calculo1() {
  return (
    <ModuleLanding
      module="calculo-1"
      title="Cálculo I"
      lead="El cálculo diferencial en orden: límites, la derivada, sus reglas y para qué sirve. Cada ejercicio está explicado línea por línea y genera variantes para practicar."
      actions={[
        { to: '/calculo-1/practica', label: 'Practicar', icon: 'pencil' },
        { to: '/calculo-1/examen', label: 'Examen de práctica', icon: 'check' },
        { to: '/consultar?modulo=calculo-1', label: 'Tablas y conceptos', icon: 'search' },
        { to: '/precalculo', label: '¿Te falta base? Pre-cálculo', icon: 'book' },
        { to: '/guia?modulo=calculo-1', label: 'Guía para imprimir', icon: 'printer' },
      ]}
    />
  )
}
