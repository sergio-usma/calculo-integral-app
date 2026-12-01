import { Link } from 'react-router-dom'
import { Row } from './Sheet'
import { KeyChips } from './KeyChips'
import { Inline, Md, Tex } from './Tex'

/** Cómo usar la Casio fx-570ES PLUS en este curso: referencia dentro de Consultar. */
export function CasioGuide() {
  return (
    <div className="page casio-guide">
      <Row>
        <p className="links"><Link to="/consultar">← Hoja de fórmulas</Link></p>
        <h1>Usar la Casio fx-570ES PLUS</h1>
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
        <Md>{'_En cada ejercicio, activa el icono de la calculadora y cada paso comprobable trae sus teclas y el valor esperado exactos._'}</Md>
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
