---
version: 1
slug: "src-pages-home-tsx"
primary_target: "src/pages/Home.tsx"
related_targets: ["src/App.tsx"]
---

# Inicio y menú (identidad "cuaderno cuadriculado")

Alcance: `src/pages/Home.tsx`, menú en `src/App.tsx`, tokens en `src/index.css`. Modo: operate. Construcción: en código.

Audiencia y tarea: alguien que parte de cero, con poca atención disponible, en celular o computador. Primera visita: elegir "Voy desde cero" o "Tengo examen pronto". Regreso: retomar donde iba con un toque.

Aprobado por la persona usuaria: versión nocturna del cuaderno según el tema del dispositivo; "Lo intento en papel" oculta la ayuda (el campo de respuesta se define en el paso de práctica y quiz); código estable por ejercicio (E1, E1-G1) y tres estados de dominio (visto, intentado, resuelto sin mirar). Se quitan "(TDAH)" y el nombre de la institución.

Estados del inicio: primera visita; ejercicio a medias; ejercicio terminado ("Ahora uno parecido, sin mirar"); álgebra o quiz a medias; datos borrados o dañados = primera visita.

Pendiente para pasos posteriores: práctica y quiz, visor en celular, resto de pantallas, guardar examen y respuestas del quiz, rutas inexistentes, accesibilidad, textos.

## Direction contract

THESIS: El inicio no es un menú: es la hoja donde ibas, con tu procedimiento real y la línea que sigue. Rechaza la rejilla de tarjetas y la portada de plataforma de cursos.

OWN-WORLD: Papel casi blanco con cuadrícula muy tenue (noche: papel azul tinta), tinta azul para acciones, línea de margen roja, resaltado amarillo en la línea actual, Andika para texto, KaTeX para la matemática. El porqué vive en el margen. Controles estándar.

STORY: Entiende dónde está, ve lo que ya escribió y sigue; o elige una de dos rutas viendo con qué empieza cada una.

FIRST VIEWPORT: Barra superior azul con Inicio, Aprender, Practicar, Examen, Consultar (en celular, barra inferior). Debajo, la hoja: margen a la izquierda con el porqué; a la derecha el título "Ibas en la línea N", el enunciado, las líneas vistas, la actual resaltada y marcada por forma, y los botones "Ver la línea N+1" (principal) y "Lo intento en papel". En primera visita ocupan la hoja las dos rutas.

FORM: El cuaderno cuadriculado con margen; posición 1 de 7 en la lista propia, elegido como carta "pick"; seed:aecf6f5919a8e641.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
