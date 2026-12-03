---
version: 1
slug: "src-pages-home-tsx"
primary_target: "src/pages/Home.tsx"
related_targets: ["src/App.tsx","src/index.css"]
---

# Portada y sistema «Fichas plastificadas»

Alcance: `src/pages/Home.tsx` (portada, modo persuade) y el shell de `src/App.tsx`; el mundo se extiende a toda la app (las demás pantallas son operate/read). Construcción: en código (sin generación de imágenes).

Audiencia y tarea: estudiante de cálculo que parte de cero, posible TDAH, en celular o computador, en bloques de 15 minutos. Primera visita: elegir diagnóstico, repaso de examen o explorar. Regreso: continuar la siguiente lección con su duración en un toque. Prueba propia: cada ejercicio genera variantes verificadas («Otra variante»).

Decisiones del usuario: reemplazo total del cuaderno; color por módulo; portada con hero, continuar, módulos en fichas, herramientas y primera visita; sin desbordes ni barras de desplazamiento; flotantes mínimos (bolita radial en celular, «Volver arriba»); matemática con mínimo 18 px en pantalla y 7 pt en PDF; enunciado 1,2×; números de línea en círculo; un solo teclado que aparece al tocar el campo; PDF como página de libro en rejilla de 12 columnas.

## Direction contract

THESIS: La app es un juego de fichas plastificadas con pestaña de color, una por módulo, que se sacan del montón y se ponen al frente. Rechaza la portada de plataforma de cursos (héroe con foto + fila de tarjetas iguales) y el cuaderno anterior.

OWN-WORLD: Fondo de escritorio gris azulado (#e7ebf0; noche #0e1117), fichas blancas (noche #171b24) con contorno de 2 px de tinta (#111827), esquinas troqueladas de 22 px, perforación de argolla y un solo reflejo de plastificado. Pestañas de índice en el color del módulo: Pre-cálculo verde azulado #0f766e, Cálculo I magenta #be185d, Cálculo II índigo #3730a3, Consultar grafito #334155. Profundidad solo por superposición, sin sombras. Titulares en Barlow Condensed 800 en mayúsculas; texto en Atkinson Hyperlegible; matemática en KaTeX.

STORY: Ve dónde va (la ficha del frente con el problema grande), entiende que cada ejercicio se regenera con «Otra variante», sigue con «Continuar · ≈15 min»; o, la primera vez, elige diagnóstico, repaso o explorar. Abajo encuentra sus módulos como fichas con avance y las herramientas.

FIRST VIEWPORT: Celular: barra de tinta con el nombre y la hamburguesa; titular «Sigue la ficha de Cálculo II»; un abanico de cuatro fichas con pestañas escalonadas; al frente la del módulo actual con unidad, el enunciado centrado y grande, chips de duración y línea, «Continuar» (principal, color del módulo) y «Otra variante»; bolita radial abajo a la derecha. Computador: el abanico a la derecha y el titular con el avance general a la izquierda; las pestañas cambian la ficha del frente.

FORM: Fichas plastificadas y separadores con pestaña de la papelería; posición 7 de 7 en la lista propia (asignada por la tirada); seed:9c1c0b90975c4172. Mejoras tomadas de los rivales: profundidad solo por superposición (recorte en capas); el estado se ve en la pestaña, que se llena con las unidades terminadas (cuarto decorable); las bandas de color son estructura que se reapila según el ancho (barras de identidad); un solo eje de avance de Pre-cálculo a Cálculo II (inmersión).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
