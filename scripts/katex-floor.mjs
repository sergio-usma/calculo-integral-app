// Genera src/styles/math-floor.css a partir de la hoja de KaTeX: cada regla que cambia el tamaño de
// letra dentro de una fórmula (subíndices, exponentes, límites de integrales, fracciones pequeñas)
// pasa a `max(var(--math-min), Xem)`. Así ningún número baja del mínimo (18 px en pantalla, 7 pt en el
// PDF) aunque KaTeX lo dibuje al 50 % o al 70 % de la base.
//
// Uso: node scripts/katex-floor.mjs  (se vuelve a correr si se actualiza KaTeX; una prueba lo vigila).
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const css = readFileSync(`${root}node_modules/katex/dist/katex.css`, 'utf8')

const rules = []
for (const m of css.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
  const selector = m[1].replace(/\/\*[\s\S]*?\*\//g, '').trim()
  if (!/reset-size\d+\.size\d+/.test(selector)) continue
  const size = /font-size:\s*([\d.]+em)/.exec(m[2])
  if (!size) continue
  const em = Number.parseFloat(size[1])
  // Solo lo que achica: lo que agranda ya queda por encima del mínimo.
  if (em >= 1) continue
  const scoped = selector.split(',').map((x) => `html ${x.replace(/\s+/g, ' ').trim()}`).join(', ')
  rules.push(`${scoped} { font-size: max(var(--math-min, 0px), ${size[1]}); }`)
}

const out = `/* Generado por scripts/katex-floor.mjs a partir de katex.css: no editar a mano.
   Ningún subíndice, exponente ni límite baja de --math-min. El prefijo html gana a katex.css, que llega después. */
${rules.join('\n')}
`
writeFileSync(`${root}src/styles/math-floor.css`, out)
console.log(`math-floor.css: ${rules.length} reglas`)
