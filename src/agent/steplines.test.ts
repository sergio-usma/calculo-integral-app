import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Md } from '../components/Tex'

const html = (md: string, steps = true) => renderToStaticMarkup(createElement(Md, { steps, children: md }))
const breaks = (md: string) => (html(md).match(/<br\/>/g) ?? []).length
const centered = (md: string) => (html(md).match(/class="katex-display"/g) ?? []).length
const paragraphs = (md: string) => (html(md).match(/<p>/g) ?? []).length
/** El texto de cada renglón, sin las fórmulas. */
const text = (md: string) =>
  html(md)
    .split(/<br\/>|<\/p>|<\/li>/)
    .map((l) => l.replace(/<[^>]+>/g, '').trim())
    .filter(Boolean)

describe('un paso por renglón en el agente', () => {
  it('salta después de «:»', () => {
    expect(text('Primero: derivamos. Luego: integramos.')).toEqual(['Primero:', 'derivamos. Luego:', 'integramos.'])
  })
  it('salta después de un «:» en negrita', () => {
    expect(text('**Paso 1:** elegir la variable')).toEqual(['Paso 1:', 'elegir la variable'])
    expect(text('**Paso 2**: derivar')).toEqual(['Paso 2:', 'derivar'])
  })
  it('no parte horas ni proporciones, ni mete saltos al final', () => {
    expect(breaks('A las 10:30 la razón es 1:2')).toBe(0)
    expect(breaks('Estos son los pasos:')).toBe(0)
  })

  it('no corta una frase para sacar una fórmula', () => {
    for (const md of [
      'Por eso aparecen $0$, $-\\frac{r}{2}$, $0$, $\\frac{r}{2}$, $r$.',
      'Cada columna es un punto $(x,y)$ que se puede dibujar.',
      'Columna $x=-r$:',
      'Aquí se usa que $r>0$, entonces sale.',
      'La función solo depende de $x^2$, así que es **par**.',
      'tecla $\\sqrt{}$, luego $3$, luego $\\div 2$, luego $\\times 3$.',
      'Es una tabla de la curva $y=\\sqrt{r^2-x^2}$.',
      'Comprobación con tu Casio (usa $r=3$)',
    ]) {
      expect(centered(md), md).toBe(0)
      expect(breaks(md), md).toBe(0)
    }
  })
  it('vuelve a unir un valor que el modelo separó a mitad de frase', () => {
    for (const md of [
      '- Cada columna es un punto\n\n  $$\n  (x,y)\n  $$\n\n  que se puede dibujar.',
      'Aquí se usa que\n$$\nr>0,\n$$\nentonces sale.',
      'Columna\n$$\nx=-r:\n$$',
      'La función depende de\n$x^2$,\nasí que es par.',
      'luego\n$$\n\\times 3.\n$$',
    ]) {
      expect(centered(md), md).toBe(0)
      expect(breaks(md), md).toBe(0)
      expect(paragraphs(md), md).toBeLessThanOrEqual(1)
    }
  })
  it('centra la fórmula que está sola en su renglón, con su puntuación y sin renglones vacíos', () => {
    const md = 'Como:\n$\\frac{\\sqrt3}{2}<1$.\nDespués: $y=\\sqrt{r^2-x^2}$\n$$y=1+x$$'
    expect(centered(md)).toBe(3)
    expect(html(md)).toContain('&lt;1\\text{.}')
    expect(breaks(md)).toBe(0) // la fórmula centrada ya ocupa su renglón
  })
  it('deja los bloques del procedimiento como bloques', () => {
    expect(centered('La derivada es\n$$\n\\frac{1}{x}\n$$')).toBe(1)
    expect(centered('Tenemos\n$$\n\\int x\\ln x\\,dx\n$$\ny seguimos.')).toBe(1)
    expect(centered('Raíz:\n$$\ny=r.\n$$')).toBe(1)
  })

  it('no separa el número del paso de lo que le sigue', () => {
    for (const md of ['**1)** $x=-r$', '**1) $x=-r$**', '**1)**\n$x=-r$', '**1)**\n\n$$\nx=-r\n$$', '1. $x=0$']) {
      expect(breaks(md), md).toBe(0)
      expect(centered(md), md).toBe(0)
    }
  })
  it('en una lista, la fórmula en bloque va junto a su número', () => {
    for (const md of ['3)\n$$\nx=0\n$$', '3)\n\n$$\nx=0\n$$', '- \n  $$\n  x=0\n  $$']) {
      expect(centered(md), md).toBe(0)
      expect(breaks(md), md).toBe(0)
    }
  })
  it('no toca «:» dentro de fórmulas ni código', () => {
    expect(breaks('Mira `a: b` aquí')).toBe(0)
    expect(breaks('$$\nf: x\n$$')).toBe(0)
  })
  it('respeta los saltos que escribe el modelo y las listas', () => {
    expect(text('uno\ndos')).toEqual(['uno', 'dos'])
    expect(text('- Regla: sumar\n- Regla: restar')).toEqual(['Regla:', 'sumar', 'Regla:', 'restar'])
  })
  it('no cambia títulos ni tablas', () => {
    expect(breaks('## Paso: uno\n\n| a: b | $x^2$ |\n| --- | --- |\n| c: d | e |')).toBe(0)
  })
  it('fuera del agente el texto queda igual', () => {
    expect(html('Nota: vale $x^2$ siempre', false)).not.toContain('<br')
  })
})
