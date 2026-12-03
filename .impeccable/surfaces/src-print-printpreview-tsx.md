---
version: 1
slug: "src-print-printpreview-tsx"
primary_target: "src/print/PrintPreview.tsx"
related_targets: ["src/print/PrintDocView.tsx"]
---

# Documento imprimible (PDF) de toda la app

Modo: Read. Superficie: el documento que sale de cualquier pantalla (ejercicio, lección, cálculo, respuesta del agente, proyecto final, guía o taller) y su vista previa. Lo leen estudiantes en papel y profesores que lo reparten.

Decisiones confirmadas (2026-12-02): texto en Computer Modern (CMU Serif, autoalojada) con títulos en Andika; papel Carta por defecto (A4 opcional); QR y dirección escrita para abrir cada ejercicio paso a paso en la app.

Restricciones: letra mínima 10 pt, 11 pt por defecto; nada cortado ni partido a mitad de fórmula, figura o paso; fórmulas en KaTeX con la regla de pasos del agente.

## Direction contract

THESIS: La página del cuaderno pasada a libro de cálculo. Rechaza el «imprimir la pantalla» (botones, barras, fondos) y el PDF de informe genérico con portada y tabla.

OWN-WORLD: Papel blanco, tinta casi negra en Computer Modern, títulos en Andika azul tinta, el porqué de cada línea en la columna de margen separada por la línea roja del cuaderno, número de paso en círculo azul lleno, resultado sobre resaltador amarillo con borde completo, espacio de trabajo con la cuadrícula del cuaderno.

STORY: Quien lo lee ve el enunciado, entiende cada línea con su porqué al lado y llega al resultado marcado; si se atasca, escanea el QR y sigue en la app esa misma línea.

FIRST VIEWPORT: Cabecera con título grande a la izquierda y el QR de 22 mm a la derecha con su dirección; debajo, metadatos en una línea; luego el enunciado a ancho de medida y el primer paso.

FORM: Libro de texto de una columna con margen de notas. seed: none (pinned) «Libro LaTeX», «Carta», «Código QR y dirección».

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
