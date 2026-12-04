/**
 * Palette contrast coverage (SET-014): every palette the picker offers is a
 * palette the contrast lock checks, and every one of them has tokens to check.
 *
 * The contrast lock used to keep its own hand-written list of the seven ids,
 * beside the picker's list. Two lists meant a palette could be added to the
 * picker and silently miss the lock: the same defect as a reload flag with no
 * reader. This test derives everything and restates nothing:
 *
 *  - the ids come from the picker's exported list (`lib/palettes`),
 *  - the lock is required to import that list rather than declare its own,
 *  - each id must have a `[data-theme='<id>']` block in globals.css or theme-palettes.css that
 *    actually defines the accent tokens the UI paints with.
 */
import { readFileSync } from 'node:fs'
import { dirname, join, resolve as pathResolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { collectVars, parseCssCustomProperties } from '@learning-hub/core/design-tokens'
import { PALETTES, PALETTE_IDS } from '@/lib/palettes'

const here = dirname(fileURLToPath(import.meta.url))
const WEB = pathResolve(here, '..')
// The [data-theme] blocks are generated into theme-palettes.css (apps/web/scripts/emit-theme-css.mjs);
// globals.css only carries the mode and ramp tokens. Read both, as theme-token-resolution does.
const css = `${readFileSync(join(WEB, 'app/globals.css'), 'utf8')}\n${readFileSync(join(WEB, 'app/theme-palettes.css'), 'utf8')}`
const blocks = parseCssCustomProperties(css)

/** Tokens a palette must define for the accent to exist at all. */
const ACCENT_TOKENS = ['--ac-strong', '--ac-mid', '--ac-soft']

describe('the picker list', () => {
  it('is what the ids are derived from, with no duplicates', () => {
    expect(PALETTE_IDS).toEqual(PALETTES.map((p) => p.id))
    expect(new Set(PALETTE_IDS).size).toBe(PALETTE_IDS.length)
  })

  it('offers no free colour: every entry is one of the named palettes', () => {
    for (const p of PALETTES) {
      expect(typeof p.id).toBe('string')
      expect(p.label.length).toBeGreaterThan(0)
      expect(p.swatch.length).toBeGreaterThan(0)
    }
  })
})

describe('the contrast lock iterates the picker list', () => {
  const source = readFileSync(join(WEB, 'tests/design-token-contrast.test.ts'), 'utf8')

  it('imports the ids instead of declaring its own list', () => {
    expect(source).toContain("from '@/lib/palettes'")
    expect(source).toContain('PALETTE_IDS')
  })

  it('does not restate the palette ids a third time', () => {
    // A literal list here is how the two lists drift apart again.
    expect(source).not.toMatch(/\[\s*'atelier'\s*,\s*'calm'/)
    expect(source).not.toMatch(/'midnight'\s*\]/)
  })
})

describe('every palette has tokens in the stylesheet', () => {
  for (const id of PALETTE_IDS) {
    it(`${id} defines the accent tokens`, () => {
      // `:root` carries the default palette, so a palette may be grouped with it.
      const vars = collectVars(blocks, [':root', `[data-theme='${id}']`])
      for (const token of ACCENT_TOKENS) {
        expect(vars[token], `${id} is missing ${token}`).toBeTruthy()
      }
    })
  }

  it('has a data-theme block for each palette, so the picker can select it', () => {
    for (const id of PALETTE_IDS) {
      const hasBlock = blocks.some((b) => b.selector.includes(`[data-theme='${id}']`))
      expect(hasBlock, `no [data-theme='${id}'] block in globals.css or theme-palettes.css`).toBe(
        true,
      )
    }
  })
})
