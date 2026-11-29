---
version: 1
slug: "src-components-solve-tsx"
primary_target: "src/components/Solve.tsx"
related_targets: ["src/pages/Pages.tsx"]
---

# Práctica en un solo recorrido

Alcance: `src/components/Solve.tsx` (variantes, antiguo quiz y "Lo intento en papel"), `src/pages/Pages.tsx` (Practicar), `src/engine/practice.ts`. Modo: operate. Construcción: en código, dentro de la identidad "cuaderno cuadriculado" (DESIGN.md).

## Brief aprobado

- Intento: enunciado, campo de respuesta y vista previa, sin método ni pasos. Comprobar, pista o ir paso a paso. La solución completa solo después de usar las pistas.
- Paso a paso: una pregunta a la vez, con avance. La respuesta de una pregunta solo tras sus tres pistas y al pedirla.
- Cierre: resultado, cómo le fue, respuesta, "Otra variante, sin mirar" y solución paso a paso.
- Al fallar nunca se marca la correcta; reintentos sin límite; mensaje según el tipo de error.
- Autocompletado solo de sintaxis, vista previa "Así lo leo yo", pista del agente (si está configurado). Sin temporizador. Enlace a la lección de álgebra por pregunta, con regreso a la misma pregunta.
- La pregunta en la hoja y las pistas en el margen (en celular, antes de los botones o debajo). Botón principal siempre a la vista en celular. Sin emojis.
- +C aceptado. Área y volumen: dos campos. Salir a la mitad devuelve a la misma pregunta.
- Menú: Practicar = Ejercicios y Tarjetas. Los enlaces al quiz abren el paso a paso.
- "Sin mirar": resultado correcto en Intento, sin pistas, en una variante cuya solución no se haya visto. Los fallos no lo impiden.
- Se conservan niveles y selector (plegado en celular). Ejercicios resueltos, examen y matemática sin cambios.

## Direction contract

THESIS: Primero se intenta; la ayuda se gana pidiéndola. Rechaza el cuestionario que marca la respuesta y la solución abierta de entrada.

OWN-WORLD: El del cuaderno: hoja sobre cuadrícula, margen rojo con las pistas, tinta azul, resaltador amarillo para pistas, Andika y KaTeX, controles estándar.

STORY: Resuelve en papel, escribe, comprueba, y si no sale baja un escalón (pista, paso a paso, solución) sin que nadie le regale el resultado.

FIRST VIEWPORT: Selector (plegado en celular), el enunciado grande y el campo de respuesta con "Comprobar" a la vista.

FORM: seed: none (pinned) — "construye el brief de práctica y quiz"; extensión del mundo ya establecido.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
