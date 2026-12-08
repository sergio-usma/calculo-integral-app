---
name: Cálculo desde cero
description: "El cuaderno cuadriculado: papel, tinta azul, margen rojo y resaltador para aprender integrales línea por línea."
colors:
  paper: "#fdfdfb"
  grid: "#e4eef5"
  sheet-white: "#ffffff"
  graphite: "#2b2b2b"
  graphite-soft: "#525c6b"
  rule-line: "#c9d9e6"
  ink-blue: "#1f3a93"
  on-ink: "#ffffff"
  margin-red: "#d9534f"
  correction-red: "#a8322e"
  highlighter: "#fff1b8"
  ok-wash: "#e8f3e6"
  ok-line: "#2c6e3f"
  warn-wash: "#fbeae9"
  warn-line: "#a8322e"
  tip-wash: "#fff6d1"
  tip-line: "#8a6100"
  night-paper: "#141a2a"
  night-grid: "#1e2740"
  night-sheet: "#1b2338"
  night-chalk: "#e9ebf2"
  night-chalk-soft: "#adb6c9"
  night-rule-line: "#35425f"
  night-ink-blue: "#a9bcff"
  night-on-ink: "#101628"
  night-bar: "#0e1322"
  night-margin-red: "#c4625f"
  night-correction-red: "#f3a6a2"
  night-highlighter: "#4b4320"
  night-code-bg: "#161d30"
  night-ok-wash: "#17321f"
  night-ok-line: "#86d19a"
  night-warn-wash: "#3d2024"
  night-warn-line: "#f3a6a2"
  night-tip-wash: "#39321a"
  night-tip-line: "#e5c266"
typography:
  display:
    fontFamily: "Andika, 'Segoe UI', system-ui, sans-serif"
    fontSize: "2.75rem"
    fontWeight: 700
    lineHeight: 1.2
  headline:
    fontFamily: "Andika, 'Segoe UI', system-ui, sans-serif"
    fontSize: "2rem"
    fontWeight: 700
    lineHeight: 1.2
  title:
    fontFamily: "Andika, 'Segoe UI', system-ui, sans-serif"
    fontSize: "1.35rem"
    fontWeight: 700
    lineHeight: 1.3
  body:
    fontFamily: "Andika, 'Segoe UI', system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Andika, 'Segoe UI', system-ui, sans-serif"
    fontSize: "0.92rem"
    fontWeight: 400
    lineHeight: 1.55
  math-line:
    fontFamily: "KaTeX_Main, 'Times New Roman', serif"
    fontSize: "1.7rem"
  mono:
    fontFamily: "'Cascadia Mono', Consolas, 'Courier New', monospace"
    fontSize: "0.86rem"
    lineHeight: 1.55
rounded:
  sm: "6px"
  md: "8px"
  lg: "10px"
  xl: "12px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  grid-cell: "32px"
  margin-column: "280px"
components:
  button-primary:
    backgroundColor: "{colors.ink-blue}"
    textColor: "{colors.on-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "7px 13px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "color-mix(in srgb, #1f3a93 78%, #2b2b2b)"
  button-secondary:
    backgroundColor: "{colors.sheet-white}"
    textColor: "{colors.graphite}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "7px 13px"
  line-current:
    backgroundColor: "{colors.highlighter}"
    textColor: "{colors.graphite}"
    rounded: "{rounded.md}"
  line-number-current:
    backgroundColor: "{colors.ink-blue}"
    textColor: "{colors.on-ink}"
    size: "30px"
  topbar:
    backgroundColor: "{colors.ink-blue}"
    textColor: "{colors.on-ink}"
    height: "68px"
  tabbar-active:
    backgroundColor: "{colors.on-ink}"
    textColor: "{colors.ink-blue}"
    height: "60px"
  subnav-active:
    backgroundColor: "{colors.highlighter}"
    textColor: "{colors.graphite}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "40px"
  field:
    backgroundColor: "{colors.sheet-white}"
    textColor: "{colors.graphite}"
    rounded: "{rounded.md}"
    padding: "9px 10px"
---

# Design System: Cálculo desde cero

## Overview

**Creative North Star: "El cuaderno cuadriculado"**

La interfaz es la hoja donde la persona estaba trabajando. Papel casi blanco con una cuadrícula muy tenue, tinta azul para lo que se puede tocar, una línea de margen roja y un resaltador amarillo sobre lo que importa ahora. El texto va en Andika, una letra pensada para quien empieza a leer, y la matemática en KaTeX, grande. De noche es el mismo cuaderno sobre papel azul tinta; el cambio sigue el tema del dispositivo y no hay selector propio.

La densidad es baja y la acción siguiente es evidente. Esto responde al compromiso de producto de diseñar para dificultades de atención y memoria. El porqué de cada paso se escribe en el margen, junto a la línea que explica. Este mundo reemplaza una identidad anterior en azul marino y naranja, que ya no forma parte del sistema.

**Estado de adopción.** Todas las pantallas se componen como hoja: filas con el porqué o la etiqueta en el margen y el trabajo a la derecha (`src/components/Sheet.tsx`). Quedan como cajas solo los controles, las gráficas, el procedimiento del visor, las teclas de la Casio y los bloques de código.

**Key Characteristics:**
- Una hoja continua sobre la cuadrícula, sin cajas, en todas las pantallas.
- Margen a la izquierda con el porqué; trabajo a la derecha.
- La posición actual se marca con resaltador y con forma (número en círculo lleno).
- Matemática grande, siempre en KaTeX.
- Controles estándar, planos y sin adornos.
- Claro y oscuro con los mismos roles de color.

## Colors

Papel, tinta, margen y resaltador: cada color tiene un oficio de cuaderno. Los valores diurnos son los de la cabecera; cada rol tiene su par `night-*`, que se aplica con `prefers-color-scheme: dark`.

### Primary
- **Tinta azul** (`ink-blue`): acciones, enlaces, títulos `h1`, barra superior, botón flotante, número de la línea actual, marcas de dominio y foco de teclado. De noche pasa a un azul claro (`night-ink-blue`) con texto oscuro encima, y las barras usan un azul casi negro (`night-bar`).

### Secondary
- **Resaltador** (`highlighter`): "estás aquí" o "esto elegiste". Línea actual, subsección activa, selección de texto, línea actual del depurador, opción marcada, mensaje propio en el agente.
- **Rojo de margen** (`margin-red`): la línea vertical del margen en el inicio y en el icono de la app. Nada más.

### Tertiary
- **Verde de acierto** (`ok-wash`, `ok-line`): confirmaciones y respuestas correctas.
- **Rojo de corrección** (`correction-red`, `warn-wash`, `warn-line`): errores y advertencias. Es un rojo distinto del de margen, legible como texto.
- **Ocre de pista** (`tip-wash`, `tip-line`): pistas y notas al lado del procedimiento.

### Neutral
- **Papel** (`paper`): fondo de la página.
- **Cuadrícula** (`grid`): líneas de 1px cada 32px sobre todo el `body`.
- **Hoja blanca** (`sheet-white`): controles, campos, subnavegación y paneles.
- **Grafito** (`graphite`): texto principal.
- **Grafito suave** (`graphite-soft`): texto secundario, números de línea, explicaciones de líneas no actuales.
- **Renglón** (`rule-line`): bordes, divisores y barras de desplazamiento.

### Named Rules
**Regla del margen.** El rojo de margen (`margin-red`) solo dibuja la línea del margen. Nunca es texto, botón ni estado.

**Regla del resaltador.** El amarillo marca una posición o una elección, no decora. En una hoja se resalta una sola línea.

**Regla de la forma.** Ningún estado se lee solo por el color: la línea actual lleva además un número en círculo lleno, y el dominio es anillo vacío (visto), medio lleno (intentado) o lleno (resuelto sin mirar), siempre con su nombre escrito.

## Typography

**Display Font:** Andika (con Segoe UI y system-ui)
**Body Font:** Andika (con Segoe UI y system-ui)
**Label/Mono Font:** Cascadia Mono (con Consolas y Courier New), solo para código, campos de texto heredados, teclas de la Casio y temporizador del examen

**Character:** Una sola familia de formas claras y distinguibles, en pesos 400 y 700, alojada en la propia app (`src/assets/fonts/`) para que funcione sin conexión. La matemática la pone KaTeX con su serif, y el contraste entre ambas separa lo que se lee de lo que se calcula.

### Hierarchy
- **Display** (700, 2.75rem en computador y 1.9rem en celular, 1.2): título de la hoja del inicio ("Ibas en la línea N").
- **Headline** (700, 2rem, 1.2; 1.5rem por debajo de 800px): `h1` de las demás pantallas, en tinta azul y con `text-wrap: balance`.
- **Title** (700, 1.35rem, 1.3): `h2` de rutas y secciones. Bajo la hoja principal baja a 1.1rem.
- **Body** (400, 17px, 1.55): texto corrido. Los párrafos guía se limitan a 62–70ch.
- **Label** (400, 0.92rem): texto del margen, botones y texto secundario (0.9–0.95rem).
- **Math** (KaTeX): enunciado 2rem y líneas 1.7rem en computador; 1.45rem y 1.3rem en celular. Fuera de la hoja, KaTeX va a 1.1em del texto.

### Named Rules
**Regla de las dos voces.** Andika dice y KaTeX calcula. Toda expresión, función, fórmula o símbolo se escribe en LaTeX, también en pistas, mensajes y etiquetas de campos. Las respuestas se escriben en el campo de fórmulas, no como código. Excepciones: teclas de la Casio, código Python, etiquetas dentro de las gráficas y listas desplegables.

**Regla de la línea ancha.** Una fórmula que no cabe se desplaza dentro de su propia línea; la página nunca se desplaza de lado.

## Layout

La hoja es una pila de filas. Cada fila tiene un margen y un cuerpo.

- **Computador (800px o más):** margen de 280px alineado a la derecha, línea roja continua de 2px de arriba abajo y cuerpo con 32px de sangría. Las explicaciones de línea pasan al margen, alineadas a la izquierda. El inicio se limita a 1040px; las demás pantallas, a 1100px.
- **Celular (base):** una sola columna, sin línea roja. La nota del margen va encima de su bloque; la explicación de una línea va debajo de ella, con 46px de sangría. Las acciones de la hoja quedan fijas abajo, separadas por un borde superior de 1px `rule-line` (en computador no son fijas ni llevan borde).
- **Ritmo:** pasos de 4, 8, 12, 16 y 24px; unos 32px entre la hoja principal y lo que va debajo. La cuadrícula del fondo es de 32px, pero el contenido no se ajusta a ella renglón por renglón.
- **Altura táctil:** líneas de 52px (60px en computador), enlaces sueltos y botones de al menos 44px.
- **Puntos de quiebre:** 800px es el cambio principal (botón flotante a menú superior). Hay ajustes en 359px, 979px, 1100px y 1500px (panel del agente). El visor de pasos usa su versión angosta hasta 900px de ancho o 500px de alto; por debajo de 500px de alto la barra superior mide 52px.

## Elevation & Depth

El sistema es plano. La profundidad se expresa con la cuadrícula al fondo, bordes de 1px y lavados de color. En el inicio no hay ninguna sombra. Las barras de navegación se separan por color pleno, no por sombra.

### Shadow Vocabulary
- **Panel superpuesto** (`box-shadow: -8px 0 24px rgba(0,0,0,.3)`): solo el panel del agente cuando flota sobre la página, entre 800px y 1099px (o ampliado por debajo de 1500px). Cuando es columna fija no tiene sombra.

### Named Rules
**Regla del papel plano.** Nada se levanta del papel salvo lo que de verdad tapa otra cosa.

## Shapes

Esquinas suaves y pequeñas, de herramienta y no de juguete: 8px en botones, campos, resaltado y subnavegación; 6px en etiquetas y notas pequeñas; 10 a 12px en gráficas y bloques de código; píldora (999px) solo en las sugerencias del agente. Los círculos se reservan para posición y dominio: número de línea actual (30px) y marca de dominio (16px). Los trazos son de 1px; la línea de margen, de 2px.

## Components

Controles estándar y reconocibles; la personalidad la ponen el papel y la tinta.

### Buttons
- **Shape:** esquinas suaves (8px), borde de 1px.
- **Primary:** tinta azul con texto `on-ink`, peso fuerte. En la hoja mide 48px de alto en computador y 44px en celular. Una sola acción principal por decisión: al retomar hay una en la hoja; en la primera visita, una por cada ruta.
- **Secondary:** hoja blanca, borde `rule-line`, texto grafito.
- **Hover / Focus:** el primario oscurece mezclando la tinta con el grafito (78/22); el secundario tiñe su borde de azul. El foco de teclado es un contorno de 3px en tinta azul separado 2px; dentro de las barras usa el color del texto, hacia adentro.
- **Disabled:** opacidad 0.45.

### Navigation
- **Barra superior** (56px en celular, 68px en computador): tinta azul, nombre de la app a la izquierda, las secciones y, a la derecha, las herramientas como botones con icono y borde translúcido que se invierten al estar activos: "Graficar", "Calculadora" y "Agente". **Ajustes** va solo, al extremo derecho, como un engranaje en un círculo de borde completo: ahí se configura el agente. Las herramientas muestran su nombre desde 1200px (Agente desde 1000px); por debajo, solo el icono, con nombre accesible y tooltip. En celular la barra queda en el nombre de la app y el Agente.
- **Secciones:** seis: Inicio, Pre-cálculo, Cálculo I, Cálculo II, Graficar y Consultar. Los módulos no tienen color propio. En computador, las cinco primeras (sin Graficar, que es un botón) van arriba como texto, con la activa en negrita y subrayado de 3px. En celular no hay barras fijas abajo: un **botón flotante** redondo de 56px (abajo a la derecha, sobre el área segura) abre una hoja inferior (`NavFab`, un `dialog` que atrapa el foco y se cierra con Escape, tocando fuera o al navegar) con las herramientas (Graficar, Calculadora, Agente), cada sección con sus subpáginas como chips de 44px y Ajustes al final. El botón se aparta mientras se escribe, y las barras fijas de abajo le dejan 72px a la derecha.
- **Subsección:** en computador, segunda fila sobre hoja blanca con lo que se hace dentro de la sección (en Inicio: Hoy, Ruta y Plan y progreso; en un módulo: Aprender, Practicar y Examen; en Cálculo II, además Final); la activa lleva resaltador y negrita.

### Inputs / Fields
- **Style:** borde de 1px `rule-line`, hoja blanca, 8px de radio y 16px de letra en los campos de formulario.
- **Focus:** contorno azul general.

### Enlaces y listas de enlaces
Subrayados, en tinta azul, con 3px de separación. Las rutas alternativas se listan en fila, sin tarjetas, con 44px de alto.

### La hoja (componente distintivo)
- **Cabecera:** título que dice dónde va la persona, código estable del ejercicio (E1, E1-G1), método y avance, y el enunciado grande.
- **Líneas:** lista numerada que muestra como máximo las tres últimas vistas en computador y solo la anterior y la actual por debajo de 800px, con el conteo de las anteriores. La actual lleva resaltador de lado a lado, número en círculo lleno y explicación en grafito.
- **Margen:** nombre del paso en tinta azul y negrita, y debajo la razón de la línea.
- **Acciones:** "Ver la línea N+1" (principal) y "Lo intento en papel".
- **Primera visita:** dos rutas apiladas en la misma hoja, cada una con la condición en el margen, una muestra de la matemática con la que empieza y su botón.
- **Marcas de dominio:** anillo vacío, medio o lleno en tinta azul, con código y nombre del estado.

### Práctica (intentar, paso a paso, cerrar)
Un solo recorrido sobre la hoja: enunciado, instrucción, respuesta y pistas graduadas. La respuesta final solo aparece después de las pistas. En computador las pistas van en el margen; en celular, debajo de la respuesta. "Comprobar" (principal) y "Pista N de M" quedan fijos abajo en celular. En computador forman una sola barra con las acciones secundarias («Ir paso a paso», «Ver la solución», «Pista del agente») a la derecha, bajo una única línea. Un fallo dice qué revisar en `correction-red`; un acierto usa el lavado verde y marca el dominio.

### Campo de fórmulas y teclado matemático
- **Campo:** hoja blanca, borde de 2px, radio de 10px, mínimo 56px de alto, matemática a 1.4rem. Al enfocar, borde y contorno en tinta azul; con error, borde rojo y mensaje debajo.
- **Teclado:** siempre visible bajo el campo, en reemplazo del teclado flotante de la librería. Teclas de al menos 44px, borde de 1px, 8px de radio, etiquetadas en KaTeX y con nombre para lectores de pantalla.
- **Un solo teclado (`smartKeys`):** la misma distribución en toda la app (respuestas, examen, Final Boss, Graficar y Calculadora), igual en cualquier ancho y sin columna lateral: 7 8 9 DEL ▢ ▢ / 4 5 6 × ln log□ / 1 2 3 − □/□ □ⁿ / 0 . ★ + □² √□ / π e ▢ ▢ |□| eˣ, y una última fila con Funciones (2 celdas), ( ) ← →. DEL va arriba, junto a los números, como en una calculadora; las operaciones × − + en una columna con un tinte leve de tinta azul (nunca «·», que se confunde con el punto, y sin ÷ porque la fracción divide; escrito con el teclado físico, ÷ se sigue leyendo).
- **Huecos que se adaptan:** la forma nunca cambia; cambian los huecos. Arriba a la derecha, los nombres de la fila («f(x)», «F(x)», en tinta azul) o, sin nombres, las teclas propias de la operación (∫, d/dx…); junto a π y e, las variables (x, y, θ, u…); ★ es «;» cuando la respuesta lleva varios valores y ×10ˣ en lo demás. Lo que falte se llena con ⁿ√□, □⁻¹, □³ y ∛□; lo que sobre sigue en filas completas tras la de Funciones. Ejemplos: el examen pone «F(x)» junto a DEL y x junto a π y e; un número pone raíces y potencias.
- **Funciones plegadas:** sin/arcsin, cos/arccos, tan/arctan y sec/csc, cada columna una pareja (ln y log□ ya están a la vista), y después las teclas de la operación que no cupieron arriba.
- **Rejilla completa:** ningún teclado deja huecos y todas las teclas de una fila miden lo mismo. Una prueba (`src/lead.test.ts`) comprueba cada contexto: rejilla llena, las mismas teclas fijas en el mismo sitio, |□| y eˣ presentes y un solo punto.
- **Lado izquierdo:** cuando la respuesta es una función o una recta, el campo nace con su nombre ya escrito («f(x)=», «y=», «F(x)=», «f'(x)=», «z=», «x(t)=») y la fila de contexto trae una tecla en tinta azul que lo pone o lo cambia al principio; la tecla muestra solo el nombre («g(x)») y escribe también el «=». En «Graficar» del plano la tecla se numera (f, g, h, p…) y ofrece también «f(y)=» para x en función de y. Es un hábito, no una regla: si se borra, la respuesta se corrige igual y no aparece ningún aviso: solo la tecla del nombre queda subrayada con el resaltador del cuaderno (`--mark`), sin texto ni movimiento, y su nombre accesible dice que la fórmula aún no lo tiene. Se apaga en Ajustes → Escritura. Las respuestas que son un número (área, volumen, límite) no llevan lado izquierdo.

### Visor de pasos
- **Una sola barra:** fija abajo en todos los tamaños. A la izquierda, el procedimiento: Reiniciar, Siguiente paso y Continuar solo con icono (nombre accesible y tooltip con su atajo), "Atrás" con su palabra, "Siguiente línea" como única acción principal y el contador. Tras un filete, la ruta del ejercicio resuelto: Anterior, Practicar variantes y Siguiente ejercicio (`PathTrail`). En angosto quedan Atrás (icono), Siguiente línea, el contador y un menú «⋯» con la ruta que se abre a todo el ancho sobre la barra. En las otras pestañas la barra lleva solo la ruta; mientras se intenta, la barra es la de «Comprobar» y la ruta va al final, sin fijarse.
- **Computador:** procedimiento a la izquierda; explicación y variables en un panel lateral que acompaña el desplazamiento.
- **Angosto o bajo:** una columna; la explicación va justo debajo de la línea actual, con borde azul. Los controles secundarios están en "Más controles" y las variables en un desplegable al final.
- **Línea:** la actual lleva resaltador y contorno azul. El punto de parada se dibuja de 14px dentro de un área táctil de 44px. Una fórmula larga se reduce hasta 0.72em antes de desplazarse.

### Secante que se vuelve tangente (Cálculo I)
En la pestaña «Gráfica» de las derivadas: la curva en tinta azul, la secante en rojo y, al pedirla, la tangente punteada en verde. Un control deslizante acerca $Q$ a $P$ y debajo se leen $h$ y la pendiente. Nada se anima solo. Las gráficas de Cálculo I se limitan a 760px de ancho.

### Gráficas en toda la app
- **El estándar es el de «Graficar»:** cualquier gráfica (ejercicios resueltos, examen, Final Boss, Calculadora) lleva sobre el dibujo la misma esquina de iconos abajo a la derecha (restablecer, alejar, acercar y pantalla completa; en el 3D también vistas e imagen) y la leyenda abajo a la izquierda. Ningún botón con texto sobre una gráfica: lo que necesita palabras (las vistas del sólido) va en una paleta que nace del icono.
- **Por qué:** una sola manera de mover, acercar y ampliar en toda la app; los iconos no compiten con lo que se dibuja.

### Iconos
- **Origen:** SVG propios en `src/components/Icon.tsx`, un solo trazo (1.75, redondeado, `currentColor`), autoalojados: funcionan sin conexión y heredan el tema.
- **Uso:** las acciones principales y las de la barra de práctica llevan icono y texto (`Lbl` dentro de un botón `btn-with-icon`). Solo icono, con `aria-label` y `title`, donde el espacio manda (Ajustes y Agente en pantalla angosta). Nunca un icono solo para una acción nueva o poco repetida.
- **Acciones obvias, sin palabra:** cerrar y descargar van solo con icono (`pop-icon`, 40 px; 44 px táctil), con `aria-label` y `title`. Cerrar es una × blanca sobre rojo de corrección fijo (`#a8322e`, igual en los dos temas) en la cabecera del cajón; descargar, a su lado, con el borde de siempre.
- **Estado:** el marcador de dominio (`MasteryMark`) usa forma: anillo punteado (sin empezar), vacío (visto), medio (intentado), lleno (sin mirar), siempre con su palabra al lado.

### La ruta
- **Qué es:** un índice del cuaderno, no una portada de curso: `/ruta` lista, por módulo, las unidades del temario (`src/path.ts`) como filas de la hoja. El margen dice para qué sirve la unidad; a la derecha van el conteo, una barra de avance y sus lecciones y ejercicios en orden.
- **Qué sigue:** una sola acción principal, «Continuar», lleva a lo siguiente no intentado; ese renglón va resaltado y marcado con «Sigue». Solo la unidad actual llega abierta.
- **Avance:** una unidad se completa al intentar todos sus ejercicios y aprender sus lecciones (70 % de aciertos). Mirar la solución no cuenta. Nada se guarda aparte: sale del dominio por ejercicio.
- **En el ejercicio:** «Unidad: n de m» en las migas y Anterior/Siguiente siguen la ruta, aunque cambie de unidad.

### Pre-cálculo (`/precalculo`)
- **Lección:** siempre el mismo orden, una fila de la hoja por parte: la idea (letra más grande, con raya azul a la izquierda), «Míralo», las reglas en tarjetas, el ejemplo que se revela paso a paso, los errores frecuentes («✗ Mal» tachado en rojo junto a «✓ Bien»), la práctica, el mini reto, «Y en Cálculo…» con raya verde y la tarjeta resumen. Las opciones múltiples son botones de 48px en rejilla; lo demás usa el campo de fórmulas.
- **Ilustraciones (`src/components/precalc/`):** SVG propios, sin red, con los colores de la app (`--blue`, `--red`, `--ok-line`, `--tip-line`) y `aria-label`. Cada una se mueve con un control grande (barra, chips o un botón que avanza el paso): recta numérica, conjuntos y Venn, barras de fracciones, árbol de factores, valor posicional, rectángulo que se factoriza, balanza, plano (cuadrantes, pendiente, cortes, distancia), transformaciones con a, h y k, círculo unitario arrastrable, triángulo rectángulo, escalera de logaritmos, límite, secante y área, máquina de funciones y triángulo cualquiera. Debajo, una frase que dice lo que se ve.
- **Ayudas para TDAH:** «Modo enfoque» muestra una parte a la vez, con barra de avance y Anterior/Siguiente; «Letra grande» sube el tamaño de todo. Las dos se recuerdan (`ci.enfoque`, `ci.letra`). Las animaciones son cortas y se apagan con `prefers-reduced-motion`.
- **Tono:** fallar nunca dice «Incorrecto»: «Todavía no, pero vas cerca» y la explicación; acertar varía el elogio. Tres aciertos seguidos celebran el tema dominado.
- **Glosario flotante:** botón redondo abajo a la izquierda en celular (con texto en computador), que abre un panel lateral con los términos de la lección y un buscador que ignora tildes. Se cierra con Escape o tocando fuera.

### Modo acompañante de la Casio
- **Idea:** la calculadora no tiene página propia. Un interruptor con el icono de la calculadora (apagado por defecto, se recuerda) muestra, bajo el paso que se puede comprobar, una nota plegada con las teclas (`KeyChips`) y el valor esperado, sobre fondo de «idea» (`tip`).
- **Dónde:** en el visor de pasos junto a la explicación de la línea, y en la práctica bajo la barra de acciones. Mientras se intenta solo se ofrece preparar la calculadora: las demás notas traen valores que delatarían el resultado.
- **Colocación:** `placeCasio` reparte las comprobaciones: preparar al inicio, explorar (cortes, tablas) al principio y verificar al final.
- **Guía:** las teclas de siempre viven en Consultar (`?tema=casio`).

### Graficar (`/graficar`)
- **Qué es:** la calculadora de gráficas, abierta a todo público y sin depender del Final Boss. Cuatro modos en pestañas con icono: Plano, Sólido de revolución, Superficie y Paramétricas.
- **Mesa de trabajo:** el dibujo, grande y fijo bajo la barra, ocupa el centro de la pantalla; a su derecha va solo lo que se escribe (fórmulas y teclado, límites, eje, resultado) en bloques con filete (`Workspace`, `WsSection`), separados del dibujo por la línea roja del margen. Sobre el dibujo solo queda la **esquina** vertical de 40 px abajo a la derecha (ajustar, restablecer, «+» sobre «−», pantalla completa). Todo lo demás va en **una sola barra de iconos bajo el dibujo** (`Tools`): primero los **elementos de integración** (ojo para mostrarlos, − / + que repiten al mantenerlos, un **deslizador logarítmico** de 1 a 80 con topes suaves en 1, 4, 8, 16, 32 y 64, y la cantidad), con la lectura en símbolos (Σ suma, ∫ exacto, Δ diferencia); luego, tras un filete, el conmutador de vista, las vistas 3D y las capas. **Sin palabras en la barra:** cada icono dice su nombre en un globo propio (`.ws-tip`) al pasar el cursor, con el foco del teclado o **manteniéndolo pulsado** con el dedo o el lápiz (esa pulsación no dispara el botón), y es su nombre accesible. Botones de 48 px (52 en táctil). En angosto: fila del deslizador, fila de la lectura y los iconos en rejilla pareja. Las herramientas con ajustes abren un **cajón** bajo la barra (`ToolMenu`): solo uno abierto, se cierra con la × roja, con Escape o tocando fuera. **El cajón no tiene título** (el botón marcado en la barra ya lo dice): el contenido usa todo el ancho y la esquina derecha lleva, en fila (en columna en angosto), el **ojo** para mostrar u ocultar lo que el cajón ajusta, sus acciones (descargar, volver a trazar) y la ×. Dentro, **iconos en lugar de frases**: interruptores de icono (`IconToggle`), elecciones dibujadas (`IconChoice`, con muestras de color `Swatch` para «por superficie», «por distancia», «por altura» y «un color»), deslizadores en una fila con su icono o su letra (`Slider icon`/`glyph`), flechas ↑ ↓ y un botón ⇅ para la curva de arriba y la de abajo, los límites y los botones «usar como» dibujados como las asas *a* y *b*, los puntos como fichas P₁(0, 0) con 2 decimales y sus asas, qué se corta solo en el globo, los tramos como [0, 1] y las vistas solo con su dibujo. El nombre de cada cosa va en el globo y para el lector de pantalla. Solo quedan palabras donde dicen algo que no se puede dibujar (un aviso). **En Plano**, Puntos de corte y Área van en una columna arriba a la izquierda del dibujo (`.ws-lead`, gemela de la esquina de zoom: 40 px, botones cuadrados); la barra de abajo queda solo con el deslizador de elementos. En computador (mesa junto al panel), sus cajones se abren **sobre el dibujo**, a la derecha de la columna y a la altura de su propio icono (`.ws-tray-over`, hasta 720 px de ancho); en celular siguen bajo la barra. Los límites *a* y *b* se muestran con 2 decimales y, al enfocarlos, con su valor completo (el guardado no se redondea; una expresión como `pi/4` se deja tal cual). **La primera vez** que se abre cada cajón, el globo recorre sus iconos diciendo su nombre (1,3 s cada uno; cualquier toque o tecla lo corta; se recuerda en `ci.graficar.tour.*`). **«Área»** va en dos filas: arriba / abajo por la letra y el color de la curva (la fórmula está en la leyenda) con ⇅, y los límites *a* y *b* (campo de 7 a 9 caracteres) con los tramos [0, 1] al lado; el valor del área se lee en el dibujo y en la leyenda, no en el cajón. **Un icono, un significado:** la flecha circular es solo «restablecer la vista»; el ángulo girado tiene su propio icono (dos rayos y un arco) y «trazar desde cero» es |▷. **Precisión:** resultados con 4 decimales (área, volumen, Σ ∫ Δ) y coordenadas de puntos con 2. **Muestras de color** (`.swatch-*`): reproducen los colores reales del dibujo 3D (`PAPER` y `DEPTH` en `src/solid/scene.ts`), no son paleta de la interfaz. **El panel de funciones de Plano, como calculadora:** la cabecera junta el título y su nota a la izquierda y, a la derecha, el botón de añadir función (icono ƒ⁺, 48 px, en el color del módulo); el ojo (color de la curva) flota dentro del campo, a la izquierda y centrado, y quitar una función es la papelera que flota arriba a la derecha: la pantalla ocupa todo el ancho, el mismo del teclado. La letra de cada fórmula se achica sola para caber (de 36 px —30 en celular— hasta 26 px, para que los exponentes no bajen de 18 px); más larga que eso, se corre dentro del campo siguiendo el cursor, sin barra. **En computador** (mesa de dos columnas) el teclado está **siempre** al pie del panel, del ancho del panel, estático (no flota sobre las funciones) (`.ws-keys`, `pinned` en `KeypadProvider`): escribe en la fila marcada con el borde del módulo (la primera, si no se ha tocado otra) y tocar otra fila se lo pasa; Escape solo devuelve el foco. El teclado va justo bajo las funciones (12 px) y es la variante **completa** del teclado único (`full`): las funciones siempre a la vista y sin la tecla «Funciones/Ocultar»; sus dos celdas se llenan con ⁿ√□ y □⁻¹. El panel manda la altura y el dibujo la sigue (terminan a la par); la mesa no pasa de 90vh ni de lo que queda de ventana bajo las pestañas (`--ws-max`), así que con una o dos funciones se ve todo sin desplazarse desde 1280 × 800 (filas de 30 px de letra, 28 y teclas de 40 px en ventanas de hasta 820 px de alto). El panel está **fijo** arriba junto al dibujo (`position: sticky`, la misma regla del dibujo) y la página termina justo bajo la mesa, así que en una ventana normal no se desplaza nada. En ventanas bajas las teclas se encogen de 44 a 38 px (`--key-h`, medido por Workspace) y, si aun así no cabe bajo las pestañas, al desplazar el título se va y la mesa entera queda pegada bajo la barra superior. Con más funciones el dibujo se queda en el tope y la página crece. En celular sigue siendo la hoja de abajo con «Listo». **Teclado sin huecos, en toda la app:** las funciones plegadas son 6 parejas (sin/arcsin, cos/arccos, tan/arctan, sec/csc, cot/tanh, sinh/cosh) en las mismas 6 columnas de la calculadora (3 parejas por fila en un teclado de menos de 380 px, el del celular); con las teclas de una operación (Calculadora) la fila se completa con repuestos (`foldedKeys`). Ninguna fila deja celdas vacías. La gráfica plana acepta pellizco con dos dedos. El cambio de una a dos columnas se decide con el ancho de la página (no el de la ventana): con el panel del agente abierto pasa solo a una columna. En una columna el dibujo va primero, fijo y bajo, para ver el resultado mientras se escribe. Lo secundario (las imágenes) va a todo el ancho debajo.
- **Vista inicial del plano:** encuadra los cortes (con los ejes y entre curvas) y los deja al centro, con aire alrededor y en la proporción real del dibujo; sin cortes, muestra lo importante de las curvas. Se vuelve a encuadrar solo si la persona no ha movido la vista.
- **Alturas:** en el plano, con dos columnas, el dibujo mide lo mismo que el panel (sin pasar del alto de la pantalla); las funciones plegadas del teclado reservan su sitio, así que abrirlas no cambia la altura.
- **Panel:** los límites («desde | hasta») van en dos columnas, con campos a todo el ancho; los conmutadores (eje de giro, tipo de curva) ocupan el ancho del panel; los ejemplos son botones de 40 px (44 en táctil).
- **Celular:** el dibujo fijo nunca tapa lo que se escribe: al tocar una fila, la página baja lo justo para dejarla bajo el dibujo, con el teclado debajo. En pantallas bajas el dibujo cede sitio. La leyenda de la gráfica plana queda libre de los botones de la esquina.
- **Entradas:** una fila por fórmula (`GraphInputs`), cada una con su campo y una pastilla de color que oculta o muestra la curva. Hay **un solo teclado** (`Keypad`) para todas las filas: escribe en donde está el cursor; su fila de nombres trae el lado izquierdo de esa fila y las variables del modo. Los ejemplos y las filas nuevas nacen con su nombre: «f(x)=», «g(x)=», «z=», «x(t)=». Los límites se escriben como números (`pi/2`, `2*pi`).
- **Dibujo:** el plano usa `Graph`; el 3D, el escenario general (`src/graph/stage.ts`) con la paleta del cuaderno, de noche también. Los números de los ejes se esconden tras el sólido. Los números y etiquetas de los ejes son parte del dibujo: no se seleccionan como texto al arrastrar. El giro y el zoom no cambian la cámara cuando se edita un control: solo una fórmula nueva vuelve a encuadrar.
- **Imágenes:** siete vistas fijas (cuatro isométricas: noreste, noroeste, sureste y suroeste; frente, planta y lateral), cada una encuadrada con las esquinas de la caja del dibujo, sobre papel blanco y sin conexión; descargables una a una o en una hoja con todas y los datos.
- **Sólido de revolución:** el eje decide el método (perpendicular a las franjas, arandelas o discos; paralelo, capas); la integral se escribe con las fórmulas de la persona y el volumen se calcula con integración adaptativa. «Valor exacto con SymPy» usa Python en el navegador y necesita internet la primera vez.
- **Propia y fuera de línea:** Graficar no depende de GeoGebra ni de otro servicio: todo se dibuja en la app. Lo escrito se recuerda en el navegador y un enlace lleva la gráfica a otra persona.

### Graficar · Sólido de revolución (`/graficar`, pestaña `#gtab-solido`)
Una mesa de trabajo (`Workspace fill`, `src/pages/GraficarSolid.tsx`) donde el dibujo manda y todo lo demás se reparte en zonas fijas. Modo: operar.
- **Pestañas** (`.gtabs`): cuatro columnas iguales con icono y nombre, borde de 2 px y esquinas del sistema (`--radius-m`); cada una de 64 px de alto como mínimo. La activa se rellena con el color del módulo; la que se señala con el cursor, con el resaltador (`--mark`). Se recorren con flechas.
- **Mesa de dos columnas:** el dibujo a la izquierda y el panel a la derecha (22 px entre ambos); la mesa mide `--ws-max`, el panel se desplaza por dentro sin barra visible. En una columna (ancho de la página, no de la ventana) el dibujo va primero. Bajo la mesa, a todo el ancho, la sección «Imágenes» (diez vistas) separada por un filete.
- **Sobre el dibujo, tres piezas flotantes** con panel blanco, filete de 1 px y esquinas de 12 px: (1) **riel** arriba a la izquierda (`.ws-lead`, 48 px de ancho, 6 px de relleno, 5 px entre botones, botones cuadrados de 48 px con esquinas de 9 px), de arriba abajo: conmutador vertical *Región plana* / *Sólido en 3D*; filete; aspecto del sólido, vistas, girar sin parar, trazar el giro desde cero; filete; ángulo girado, elemento de integración, separar. (2) **Esquina de zoom** abajo a la derecha (`.ws-corner`, 40 px). (3) **Lectura** Σ · Volumen · Δ abajo, centrada entre las dos columnas de iconos (`.s3d-legend`, deja 64 px a cada lado).
- **Barra bajo el dibujo** (`Tools`): solo lo de los elementos de integración: ojo, − / +, deslizador de 1 a 80 y la cantidad; en 3D se suma «rayos-x». Sin palabras: cada icono dice su nombre en el globo (`.ws-tip`). Botones de 48 px (52 en táctil; los del riel, 56).
- **Cajones** (`ToolMenu`): se abren bajo la barra o sobre el dibujo a la derecha del riel; solo uno abierto; sin título. Contienen interruptores y elecciones dibujadas (`IconToggle`, `IconChoice` con `Swatch`) y deslizadores con su icono (`Slider`, con restablecer). Ojo, acciones y × rojo a la derecha. Los de ajuste fino (ángulo, elemento, separar) van **anclados** (`dock`): ocupan el sitio de los elementos mientras están abiertos.
- **Panel «Región y eje de giro»:** una sola línea (`.gs-modes`, 8 px entre grupos) con dos conmutadores segmentados: cómo se escribe la región, *f(x)* | *g(y)* (proporción 2), y el eje, *x* · *y* · *y=k* · *x=k* (proporción 4); botones de 44 px. Debajo, las dos fórmulas (`GraphInputs`, curva de arriba y de abajo con el teclado único) y la **fila de límites**: «x desde», «x hasta» y «Entre los cortes» en tres columnas (con *k* queda en cuatro); campos de 44 px, 16 px de letra, cifras tabulares.
- **Panel «Resultado»:** Método → integral en `Tex` centrada → **Volumen** (1,35 rem, azul, el dato principal) → Área, en filas de rótulo (5,5 rem) y valor, con la forma exacta y su decimal en el mismo renglón; las notas en `tip`; «Valor exacto con SymPy» solo mientras falte lo exacto. Si algo falla, una lista corta en rojo en lugar del resultado, y el dibujo muestra el mismo aviso en un recuadro de rayas.
- **Región plana:** no es otra pantalla: es la pestaña Plano (`PlaneMode`) con el mismo riel y dos añadidos, la sección «Eje de giro» y el reflejo de la región sobre el eje.
- **Celular:** el riel pierde sus filetes, el ojo del sólido pasa al final de la fila del cajón de aspecto, y las herramientas se agrupan en una fila de siete bajo el dibujo.

- **Superficie y Paramétricas siguen la misma mesa** (`GraficarSurface.tsx`, `GraficarParametric.tsx`): `Workspace fill`, riel arriba a la izquierda y esquina de zoom; sin barra bajo el dibujo (no hay elementos de integración). Superficie: conmutador vertical 3D / Curvas de nivel, y en el riel Aspecto, vistas, filete, Calidad y Plano de corte (en niveles, solo el plano de corte). Paramétricas: el riel lleva Aspecto (solo superficie) y las vistas. Tipo (Curva (t) | Superficie (u, v)) en una línea `gs-modes`; límites y dominio en filas de dos campos de 44 px (`gp-area-pair`); ayudas en el icono «i»; resultado en filas `gs-res` («z mínima», «z máxima», «Corte», este último en azul y 1,35 rem). Con menos de cinco iconos, la fila del celular (`ws-rail-solo`) los junta y centra.

**The Sin Palabras Rule.** Las herramientas del dibujo son iconos con globo; las palabras solo viven en el panel (rótulos, fórmulas, resultado) y en los avisos.
**The Una Línea Rule.** Lo que se elige entre pocas opciones (método, eje) es un conmutador segmentado en una sola fila; nunca una lista desplegable.
**The Dato Principal Rule.** En «Resultado», el volumen es lo único en 1,35 rem y azul; el área y el método quedan en el tamaño del texto.

### Calculadora (`/calculadora`)
- **Una hoja, no un tablero:** filas de la hoja con su título en el margen: Operación, Escribe, Ejemplos (o lo último calculado) y, al resolver, Interpretado como, Resultado, Gráfica, Paso a paso, Comprobación y Python. Nada de tarjetas.
- **Operación:** chips con icono agrupados por asignatura (Álgebra, Cálculo diferencial, Cálculo integral, Álgebra lineal, Cálculo vectorial); el activo, relleno de tinta azul. «Automático» reconoce la operación desde lo escrito (`\int`, `\frac{d}{dx}`, `\lim`, matrices, `
abla`, «=»). En celular los chips bajan de línea: nunca se esconden en un desplazamiento lateral.
- **Escribir:** el teclado único (`smartKeys`) con las teclas de la operación arriba a la derecha y en Funciones (∫, d/dx, lim, matriz 2×2 y 3×3, det, ∇, ∞, «=», coma). Los datos de cada operación (límites de integración, punto, orden, variables) van en casillas de texto que aceptan «pi/2» y «oo». Las matrices eligen la acción en un `seg`.
- **Fotos:** «Foto» (cámara trasera), «Imagen» y pegar con Ctrl+V. La imagen se reduce a 1280 px en JPEG y la lee el agente (su propia clave, o la ruta `/transcribe` del agente incluido, con el mismo modelo del chat). Lo leído queda **en el campo para revisarlo**: nunca se resuelve sin confirmar.
- **Motor:** SymPy en el navegador (`src/calc/calc.py`, vía Pyodide), que empieza a descargarse al abrir la página. Cada resultado trae una comprobación por otro camino (diferencias centradas, cuadratura, derivar la antiderivada, multiplicar `A x`), marcada en verde o, si no coincide, en rojo con la invitación a revisarlo con el agente.
- **Paso a paso:** el visor de siempre; el agente conoce la operación y cada línea, con preguntas rápidas propias (método, ejemplo parecido, errores comunes, otro camino).
- **Gráfica:** el estándar de Graficar, con la región sombreada en las definidas y un enlace «Abrir en Graficar» con las mismas curvas.
- **Dirección compartible:** `?q=<LaTeX>&op=<operación>&p=<datos>`; las últimas 12 operaciones quedan en `ci.calc.history`.

### Regla del centro
Lo que se **mira** (tablas, gráficas con su leyenda y sus controles, figuras comparadas) va centrado y con ancho máximo (900px). Lo que se **lee** (títulos, texto, procedimiento, formularios) sigue alineado a la izquierda, como en la hoja. La gráfica del examen queda a la izquierda, junto a sus campos.

### La hoja en las demás pantallas
- **Fila:** margen y cuerpo. Desde 800px el margen mide 220px (280px desde 980px), con la línea roja a su derecha; en celular va encima del cuerpo, sin línea.
- **Separación:** una línea de 1px `rule-line` entre secciones. Sin tarjetas, sombras ni elevación.
- **Listas:** renglones separados por líneas; todo el renglón es el enlace y mide al menos 44px.
- **Qué va al margen:** el porqué de una regla o de un paso, la instrucción numerada del examen, el nombre de la sección o el estado (nota, racha, tiempo).
- **Curvas:** los colores de las gráficas salen de la identidad (`src/components/paint.ts`): primera curva en tinta azul y segunda en rojo, con sus versiones nocturnas.
- **Controles:** acción con icono propio (ver «Iconos»); sin emojis ni caracteres como iconos. Excepción: las teclas físicas de la Casio.

### Teclado, lector de pantalla y texto ampliado
- Todo lo que se toca se alcanza con teclado: las líneas del visor y de Python son botones y los cortes del examen también se pueden escribir.
- El teclado matemático es una sola parada de Tab; dentro se recorre con las flechas.
- Una opción o cabecera que es solo una fórmula lleva su nombre en palabras (`src/speak.ts`).
- El tamaño de letra del navegador se respeta. Con el texto muy grande la barra superior pasa a dos filas y la inferior se desplaza.

### Final Boss (`/calculo-2/final`)
- **Orden:** la región, giro en X, giro en Y, comparar, GeoGebra e informe. Una parte a la vez; el enunciado completo solo se muestra en la primera y en las demás queda plegado.
- **Misma pedagogía que el resto:** en cada giro primero se intenta (campo de fórmulas, pistas graduadas, pista del agente) y después se abre el **visor de pasos** de la app, línea por línea, con «Pregúntale al agente». Cada línea lleva su explicación y no se saltan operaciones.
- **Procedimiento y laboratorio:** el dibujo sigue la línea actual (plano al presentar la región y el elemento; 3D al girarlo, sumar y ver el sólido). En computador el visor va a la izquierda y el dibujo acompaña a la derecha; desde 1400px de pantalla, si el visor mide 780px o más, la explicación de la línea sale a un panel fijo de 320px a su izquierda (si no, va bajo la línea, separada 10px); en celular el dibujo queda arriba y las vistas y la leyenda aparecen al abrir «Mover y colorear el sólido».
- **Colores:** un color por frontera, igual en el dibujo plano y en el 3D: parábola `--fb-curva`, recta de arriba `--fb-arriba`, recta vertical `--fb-lado`, caras del corte `--fb-cara`; `--red` para el eje de giro y `--fb-radius` para las medidas. También se puede colorear por distancia al eje o con un solo color. De noche cambian con el resto; las imágenes del informe se generan siempre sobre blanco.
- **Vitrina:** «Solo el sólido» quita ejes, región y rótulos y añade una sombra suave; «Girar sin parar» da una vuelta lenta, solo mientras el lienzo está a la vista y nunca arranca solo.
- **Cámara:** los dos sólidos se miran desde la misma distancia, así que se comparan a la misma escala.
- **Rótulos:** dentro de las gráficas son texto dibujado (excepción a KaTeX); fuera, todo va en KaTeX.
- **Informe:** hoja blanca imprimible; nombre y curso no se guardan.
- **GeoGebra:** se carga solo al pedirlo, dentro de un marco propio, y lleva «Made with GeoGebra®». Abre con el panel de fórmulas cerrado (queda su tirador), sin el plano gris, con el eje Y vertical, el sólido centrado y los botones de inicio y zoom.

### Panel del agente
- **Tus mensajes:** a la derecha, sobre resaltador. Si los escribió un botón, se lee la acción en negrita, su detalle y la línea citada en KaTeX; las instrucciones que viajan al modelo no se muestran.
- **Cabecera:** 56px fijos. Título y modelo en una línea cada uno (se recortan con puntos suspensivos) y cuatro botones de icono: historial, conversación nueva, ampliar o reducir y cerrar. Iconos propios de trazo 1.8, con nombre y aviso al pasar el cursor; 44px al tacto y 38px con ratón.
- **Anchos en computador:** abre siempre en 400px (ampliar vale hasta cerrarlo); 400px normal y 1040px ampliado (un 160 % más). El ampliado flota sobre la página y desde 1800px el contenido se aparta para dejarle su columna; la conversación se limita a 820px.
- **Respuestas del agente y explicación de cada línea** (panel «¿Qué pasa en esta línea?» y, en celular, bajo la línea): un paso por renglón. Salto después de cada «:», la fórmula que está sola en su renglón se centra, y **nunca se corta una frase** (lo que forma parte de ella se queda dentro; un valor corto que el modelo separó se vuelve a unir; la que sigue al número de un paso va a su lado). Se respetan los saltos que escriba el modelo. Se pide en las instrucciones del agente y además lo asegura el chat (`agent/steplines.ts`).

## Do's and Don'ts

### Do:
- **Do** usar los tokens CSS de `src/index.css` (`--blue`, `--mark`, `--margin`, `--ink`) para que el modo nocturno funcione solo.
- **Do** componer pantallas nuevas como hoja: porqué en el margen, trabajo a la derecha, filas sin cajas.
- **Do** dar una sola acción principal por decisión y, al retomar, mantenerla a mano en celular.
- **Do** marcar posición y estado con forma y texto además del color.
- **Do** escribir la matemática con KaTeX y dejar que una fórmula larga se desplace en su propia línea.
- **Do** mantener todo autoalojado (letra, iconos) para que funcione sin conexión.

### Don't:
- **Don't** usar el rojo de margen para texto, botones o errores; para eso está `correction-red`.
- **Don't** volver a la identidad azul marino y naranja.
- **Don't** convertir el inicio en una rejilla de tarjetas ni en una portada de plataforma de cursos.
- **Don't** usar emojis ni caracteres como iconos.
- **Don't** añadir sombras o elevación al contenido de la hoja.
- **Don't** nombrar una institución ni poner etiquetas diagnósticas en la interfaz.
