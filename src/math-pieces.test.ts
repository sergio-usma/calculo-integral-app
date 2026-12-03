import { describe, expect, it } from 'vitest'
import { splitBreaks, splitPieces } from './components/Tex'

const texs = (t: string) => splitBreaks(t).map((p) => p.tex)

describe('dónde puede cambiar de renglón una fórmula', () => {
  it('entre funciones separadas por \quad, con la coma al final de su trozo y aire ancho después', () => {
    expect(splitPieces(String.raw`f(x)=2\sin x,\quad g(x)=\sin(x-\pi)`)).toEqual([String.raw`f(x)=2\sin x,`, String.raw`g(x)=\sin(x-\pi)`])
    expect(splitBreaks(String.raw`f(x)=x,\quad g(x)=1`)).toEqual([{ tex: 'f(x)=x,', wide: true }, { tex: 'g(x)=1', wide: false }])
  })
  it('tras cada coma de una lista', () => {
    expect(texs(String.raw`2,3,5,7,\dots`)).toEqual(['2,', '3,', '5,', '7,', String.raw`\dots`])
  })
  it('nunca dentro de llaves, paréntesis, corchetes, conjuntos, \left…\right ni entornos', () => {
    for (const t of [String.raw`\frac{a\quad b}{2}`, String.raw`\left(a,\quad b\right)`, String.raw`\begin{pmatrix}1\quad 2\end{pmatrix}`, '(a,b)', '[0,1)', String.raw`\{1,2,3\}`, String.raw`\left\{x,y\right\}`, 'f(x,y)'])
      expect(texs(t)).toEqual([t])
  })
  it('un conjunto entre otros trozos queda entero', () => {
    expect(texs(String.raw`A=\{1,2\},\quad B=[0,1)`)).toEqual([String.raw`A=\{1,2\},`, 'B=[0,1)'])
  })
  it('sin trozos vacíos', () => {
    expect(splitPieces(String.raw`\qquad x=1 \qquad`)).toEqual(['x=1'])
  })
})

describe('frases en \text', () => {
  it('una frase de primer nivel cambia de renglón entre palabras', () => {
    expect(texs(String.raw`\text{¿Dudas? Prueba con un número.}`)).toEqual([String.raw`\text{¿Dudas?}`, String.raw`\text{Prueba}`, String.raw`\text{con}`, String.raw`\text{un}`, String.raw`\text{número.}`])
  })
  it('con matemática antes y después, cada lado queda pegado a su palabra', () => {
    expect(texs(String.raw`x=2\text{ si y solo si }y=3`)).toEqual([String.raw`x=2\text{ si}`, String.raw`\text{y}`, String.raw`\text{solo}`, String.raw`\text{si }y=3`])
  })
  it('las comas dentro del texto no parten, ni el texto de una sola palabra', () => {
    expect(texs(String.raw`\text{a,b}`)).toEqual([String.raw`\text{a,b}`])
    expect(texs(String.raw`\frac{\text{dos palabras}}{2}`)).toEqual([String.raw`\frac{\text{dos palabras}}{2}`])
  })
})
