import { readFileSync } from 'node:fs'
import { dirname, join, resolve as pathResolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { emitPaletteCss } from '../scripts/emit-theme-css.mjs'

/**
 * One source for the palettes (theme foundation).
 *
 * The seven palettes used to be declared twice inside app/globals.css, hand
 * copied, so a palette edit had to be made in two places and any drift between
 * the copies was invisible. They now live once, in src/ui/theme/palettes.json,
 * and app/theme-palettes.css is generated from it. These tests are the lock:
 *
 * 1. the committed CSS equals what the emitter produces from the JSON,
 * 2. every palette declares the full token set the app resolves through,
 * 3. globals.css declares no palette block of its own any more (the ratchet
 *    that stops the second copy growing back).
 *
 * Node-only (fs), like the contrast lock beside it.
 */

const here = dirname(fileURLToPath(import.meta.url))
const WEB = pathResolve(here, '..')

const json = JSON.parse(readFileSync(join(WEB, 'src/ui/theme/palettes.json'), 'utf8')) as {
  default: string
  order: string[]
  palettes: Record<string, Record<string, string>>
}
const generated = readFileSync(join(WEB, 'app/theme-palettes.css'), 'utf8')
const globals = readFileSync(join(WEB, 'app/globals.css'), 'utf8')

/** Every token a palette has to answer for: the accent roles, the tint the
 *  neutral ramp is mixed from, and the six hub surfaces. */
const REQUIRED = [
  '--tint',
  '--ac-strong',
  '--ac-mid',
  '--ac-soft',
  '--ac-deep',
  '--hub-bg',
  '--hub-panel',
  '--hub-panel-2',
  '--hub-sunken',
  '--hub-border',
  '--hub-border-strong',
]

describe('theme palettes have one source', () => {
  it('the committed CSS is what the emitter produces from the JSON', () => {
    expect(generated).toBe(emitPaletteCss())
  })

  it('every palette declares the full token set', () => {
    for (const name of json.order) {
      const vars = json.palettes[name]
      expect(vars, `palette ${name} is missing from the JSON`).toBeTruthy()
      for (const token of REQUIRED) {
        expect(vars[token], `${name} does not declare ${token}`).toBeTruthy()
      }
    }
  })

  it('the default palette is one of the palettes, and it lands on :root', () => {
    expect(json.order).toContain(json.default)
    expect(generated).toContain(`:root,\n[data-theme='${json.default}'] {`)
  })

  it('the generated file has exactly one block per palette, and no others', () => {
    const selectors = [...generated.matchAll(/\[data-theme='([a-z]+)'\]/g)].map((m) => m[1])
    expect(selectors.sort()).toEqual([...json.order].sort())
  })

  it('globals.css declares no palette block of its own', () => {
    expect(globals).not.toMatch(/\[data-theme=['"]/)
  })
})
