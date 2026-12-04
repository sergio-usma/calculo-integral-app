import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { keypadReducer } from './components/keypad/KeypadProvider'
import type { KeypadRequest } from './components/keypad/KeypadProvider'
import { smartKeys } from './components/Keypad'

const walk = (dir: string): string[] => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]))
const tsx = walk('src').filter((f) => f.endsWith('.tsx'))
const req = (owner: string, vars: string[]): KeypadRequest => ({ owner, keys: smartKeys({ vars }), press: () => {}, field: {} as HTMLElement, slot: null, focus: () => {} })

describe('un solo teclado', () => {
  it('solo el dock lo dibuja (MathField solo si no hay proveedor, fuera de la app)', () => {
    const drawers = tsx.filter((f) => /<Keypad\b/.test(readFileSync(f, 'utf8'))).map((f) => f.split('\\').join('/'))
    expect(drawers.sort()).toEqual(['src/components/MathField.tsx', 'src/components/keypad/KeypadDock.tsx'])
    expect(readFileSync('src/components/MathField.tsx', 'utf8')).toMatch(/\{!kp && withPad && <Keypad/)
  })

  it('el shell monta un solo dock dentro del proveedor', () => {
    const app = readFileSync('src/App.tsx', 'utf8')
    expect(app.match(/<KeypadDock \/>/g)).toHaveLength(1)
    expect(app.indexOf('<KeypadProvider>')).toBeLessThan(app.indexOf('<Shell />'))
  })

  it('está oculto hasta que un campo lo pide', () => {
    expect(keypadReducer(null, { type: 'close' })).toBeNull()
  })

  it('al cambiar de campo se mueve con él y cambia sus teclas', () => {
    const a = req('a', ['x'])
    const b = req('b', ['x', 'y'])
    let s = keypadReducer(null, { type: 'attach', request: a })
    expect(s?.owner).toBe('a')
    s = keypadReducer(s, { type: 'attach', request: b })
    expect(s?.owner).toBe('b')
    expect(s?.keys.map((k) => k.tex)).toContain('y')
    // El campo anterior, al perder el foco, no se lleva el teclado del nuevo.
    s = keypadReducer(s, { type: 'detach', owner: 'a' })
    expect(s?.owner).toBe('b')
    s = keypadReducer(s, { type: 'detach', owner: 'b' })
    expect(s).toBeNull()
  })

  it('el fijo del panel no se cierra al salir del campo, solo al desmontarse', () => {
    let s = keypadReducer(null, { type: 'attach', request: { ...req('a', ['x']), pinned: true } })
    s = keypadReducer(s, { type: 'detach', owner: 'a' })
    expect(s?.owner).toBe('a')
    s = keypadReducer(s, { type: 'release', owner: 'b' })
    expect(s?.owner).toBe('a')
    s = keypadReducer(s, { type: 'release', owner: 'a' })
    expect(s).toBeNull()
  })
})
