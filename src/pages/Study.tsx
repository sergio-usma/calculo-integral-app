import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Inline } from '../components/Tex'
import { Row } from '../components/Sheet'
import { counter, dueLessons, getAlg, getCards, currentStreak, getPlan, savePlan } from '../app-storage'
import { ALL_ENTRIES } from '../content/cheatsheet'
import { lessonHref } from '../courses'
import { LESSONS } from '../engine/algebra'

const PLAN: { when: string; what: string; link?: string; to?: string }[] = [
  { when: 'Bloque 1 · 15 min', what: 'Diagnóstico de pre-cálculo y repaso de la lección más débil.', link: 'Pre-cálculo', to: '/precalculo' },
  { when: 'Bloque 2 · 15 min', what: 'Ejercicios resueltos 1 y 2, línea por línea y con «Modo foco».', link: 'Ejercicios resueltos', to: '/calculo-2' },
  { when: 'Pausa · 3 min', what: 'Levántate, toma agua, mira lejos. No uses el celular.' },
  { when: 'Bloque 3 · 15 min', what: 'Ejercicios 3 y 4 (exponencial y por partes). Dos tarjetas de memoria al terminar.', link: 'Tarjetas', to: '/consultar/tarjetas' },
  { when: 'Bloque 4 · 15 min', what: 'Ejercicio 5 (trigonométrica) con el triángulo dibujado en papel.', link: 'Ejercicio 5', to: '/calculo-2/resueltos/5' },
  { when: 'Bloque 5 · 15 min', what: 'Ejercicio 6 (fracciones parciales) y verifica $A$ y $B$ paso a paso.', link: 'Paso a paso', to: '/calculo-2/practica/6/G1?modo=pasos' },
  { when: 'Bloque 6 · 20 min', what: 'Áreas 7a, 7b y 7c: grafica a mano, marca cortes y verifica con la Casio.', link: 'Cómo usar la Casio', to: '/consultar?tema=casio' },
  { when: 'Bloque 6b · 20 min', what: 'Volúmenes de revolución: ejercicios I (esfera, discos) y II (arandelas). Dibuja el rectángulo y decide R y r antes de integrar.', link: 'Volumen I', to: '/calculo-2/resueltos/10' },
  { when: 'Bloque 7 · 15 min', what: 'Ejercicios «Parecido A» y «Parecido B» de lo que más te costó (sin mirar la solución).', link: 'Práctica', to: '/calculo-2/practica' },
  { when: 'Antes de dormir · 10 min', what: 'Tarjetas de memoria (solo las pendientes) y relee la tabla “qué método uso” de la hoja de fórmulas. Dormir bien consolida lo aprendido.', link: 'Hoja de fórmulas', to: '/consultar' },
  { when: 'Mañana · 30 min antes', what: 'Un modo examen corto: 2 integrales, 1 área y 1 volumen. Respira, escribe primero el método.', link: 'Examen', to: '/calculo-2/examen' },
]

const PLAN_1: typeof PLAN = [
  { when: 'Bloque 1 · 15 min', what: 'Repasa funciones y factorización: sin eso los límites no salen.', link: 'Pre-cálculo', to: '/precalculo' },
  { when: 'Bloque 2 · 15 min', what: 'Límites 1, 2 y 3, línea por línea.', link: 'Límite con factorización', to: '/calculo-1/resueltos/101' },
  { when: 'Bloque 3 · 15 min', what: 'Derivada por definición y la secante que se vuelve tangente (pestaña «Gráfica»).', link: 'Derivada por definición', to: '/calculo-1/resueltos/105?tab=graph' },
  { when: 'Bloque 4 · 20 min', what: 'Rectas tangente, normal y paralela. Hazlo entero en papel.', link: 'Rectas', to: '/calculo-1/resueltos/107' },
  { when: 'Bloque 5 · 15 min', what: 'Reglas: potencia, producto, cociente y cadena. Un «Parecido A» de cada una.', link: 'Practicar', to: '/calculo-1/practica/108/G1' },
  { when: 'Bloque 6 · 20 min', what: 'Extremos y optimización: dibuja, modela y deriva.', link: 'Optimización', to: '/calculo-1/resueltos/113' },
  { when: 'Antes de dormir · 10 min', what: 'Tarjetas de la tabla de derivadas.', link: 'Tarjetas', to: '/consultar/tarjetas?modulo=calculo-1' },
  { when: 'Mañana · 30 min antes', what: 'Un modo examen y repasa solo lo que falle.', link: 'Examen de Cálculo I', to: '/calculo-1/examen' },
]
/** Las casillas de Cálculo I se guardan a partir de este número, junto a las de Cálculo II. */
const OFFSET = 100

const TECHNIQUES = [
  ['Pomodoro 15/3', 'Trabaja 15 minutos con un solo objetivo y descansa 3. Pon un reloj o el temporizador del celular.'],
  ['Un paso a la vez', 'Activa «Modo foco» en el paso a paso. Tapa con la mano lo que viene. No leas dos pasos a la vez.'],
  ['Escribe, no solo leas', 'Cubre la solución y escribe la siguiente línea en papel antes de verla (recuperación activa).'],
  ['Espaciado', 'Repasa las tarjetas a los 10 min, 1 h y 6 h. Dormir después de repasar fija la memoria.'],
  ['Mnemotecnias', 'Cada fórmula de la hoja trae una frase. Invéntate una tuya: lo absurdo se recuerda.'],
  ['Checklist de examen', '1) escribe el método, 2) $u$ y $du$, o LIATE, 3) haz el cambio, 4) integra, 5) vuelve a $x$, 6) deriva para verificar.'],
  ['Casio como árbitro', 'Resuelve a mano; la calculadora solo confirma. Si no coincide: signos, paréntesis y RADIANES.'],
  ['Recompensa', 'Después de cada bloque, algo pequeño que disfrutes. Marca los bloques en esta lista.'],
]

export function Study() {
  const [done, setDone] = useState(getPlan)
  const streak = currentStreak()
  const toggle = (i: number) => {
    const n = done.includes(i) ? done.filter((x) => x !== i) : [...done, i]
    setDone(n)
    savePlan(n)
  }
  const cards = getCards()
  const known = ALL_ENTRIES.filter((e) => (cards[e.id]?.box ?? 1) >= 3).length
  const alg = getAlg()
  return (
    <div className="page">
      <Row>
        <h1>Plan y progreso</h1>
      </Row>
      <Row rule margin={<h2>Tu avance</h2>}>
        <dl className="stats">
          <div><dt>Racha</dt><dd>{streak} día{streak === 1 ? '' : 's'}</dd></div>
          <div><dt>Respuestas acertadas</dt><dd>{counter('solved')}</dd></div>
          <div><dt>Paso a paso terminados</dt><dd>{counter('quizzes')}</dd></div>
          <div><dt>Fórmulas dominadas</dt><dd>{known}/{ALL_ENTRIES.length}</dd></div>
        </dl>
      </Row>
      <Row rule margin={<h2>Pre-cálculo</h2>}>
        {dueLessons(cards).length > 0 && (
          <p className="note tip">
            <b>Para repasar hoy:</b> {dueLessons(cards).map((id) => LESSONS.find((l) => l.id === id)).filter((l) => !!l).map((l, i) => (
              <span key={l!.id}>{i ? ' · ' : ''}<Link to={lessonHref(l!.id)}>Repasa: {l!.title}</Link></span>
            ))}
          </p>
        )}
        <p className="muted">
          {LESSONS.filter((l) => alg[l.id]).length} de {LESSONS.length} temas practicados. <Link to="/precalculo">Ver el mapa completo</Link>
        </p>
        <ul className="nb-list">
          {LESSONS.filter((l) => alg[l.id]).map((l) => (
            <li key={l.id}>
              <Link className="nb-item nb-pair" to={lessonHref(l.id)}>
                <span className="nb-title">{l.title}</span>
                <span className="muted">{alg[l.id] ? `${alg[l.id].ok}/${alg[l.id].total}` : 'Sin practicar'}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Row>
      {([['Cálculo I', PLAN_1, OFFSET], ['Cálculo II', PLAN, 0]] as const).map(([name, plan, offset]) => (
        <Row key={name} rule margin={<h2>Plan para antes del examen de {name}</h2>}>
          {plan.map((p, k) => {
            const i = k + offset
            return (
              <label key={i} className={`plan-row ${done.includes(i) ? 'done' : ''}`}>
                <input type="checkbox" checked={done.includes(i)} onChange={() => toggle(i)} />
                <span><b>{p.when}</b>: <Inline>{p.what}</Inline> {p.to && <Link to={p.to}>{p.link}</Link>}</span>
              </label>
            )
          })}
        </Row>
      ))}
      <Row rule margin={<h2>Atención y memoria</h2>}>
        <p>Técnicas que ayudan mientras estudias.</p>
      </Row>
      {TECHNIQUES.map(([t, d]) => (
        <Row key={t} margin={<b>{t}</b>}>
          <p><Inline>{d}</Inline></p>
        </Row>
      ))}
    </div>
  )
}
