---
version: 1
slug: "src-pages-graficarsolid-tsx"
primary_target: "src/pages/GraficarSolid.tsx"
related_targets: ["src/pages/Graficar.tsx", "src/components/Workspace.tsx", "src/components/StageKit.tsx", "src/styles/features.css"]
---

# Graficar · Sólido de revolución

Alcance: pestaña `#gtab-solido` de `#/graficar`. Modo: operate. Registrada en DESIGN.md («Graficar · Sólido de revolución»); documentación de lo ya construido, sin cambios de interfaz.

## Brief registrado

- El dibujo (3D o región plana) ocupa el centro y manda la altura (`--ws-max`); el panel de la derecha solo trae lo que se escribe y el resultado.
- Herramientas del dibujo: riel de iconos arriba a la izquierda, esquina de zoom abajo a la derecha, barra de elementos de integración bajo el dibujo. Sin palabras; globo al pasar, enfocar o mantener pulsado.
- Panel: «Región y eje de giro» (método y eje en una línea, fórmulas, límites) → «Resultado» (método, integral, volumen, área) → «Imágenes» a todo el ancho.
- Cajones sin título, con iconos y deslizadores; los de ajuste fino anclados en la barra.
- «Región plana» reutiliza Plano con el eje de giro y el reflejo.

## Direction contract

THESIS: Se ve el sólido y se lee el volumen sin salir de la pantalla.

OWN-WORLD: El del cuaderno (DESIGN.md): papel, tinta azul, margen rojo, resaltador; controles estándar.

FIRST VIEWPORT: Pestañas, sólido a la izquierda con su riel, fórmulas y límites a la derecha, resultado a la vista en 1280 × 800.

FORM: seed: none (pinned) — documentación de lo existente.
