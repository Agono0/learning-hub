import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { SIZE_FAMILIES } from '@learning-hub/core/diagnostics/size'
import { en as spaceEn } from '@learning-hub/core/i18n/catalogs/lanes/w2-diagnostics-space'
import { ar as spaceAr } from '@learning-hub/core/i18n/catalogs/lanes/w2-diagnostics-space.ar'

/**
 * Every size family the capacity screen can print has copy, in both locales (#2590).
 *
 * The screen names a family through `FAMILY_KEY`, and that table is built from `SIZE_FAMILIES`
 * itself - `Object.fromEntries(SIZE_FAMILIES.map(...))` - so a family added to the union always
 * gets a key and nothing fails to compile. That is the right shape for the key, and it is also why
 * a missing catalog entry is silent: the key exists, `t()` finds nothing under it, and the reader
 * gets a blank or the key itself in the middle of a sentence. Arabic is where it shows first,
 * because the English catalog is the one people read while building.
 *
 * This file is the missing half: it holds the catalog to the union, in both locales.
 */
const PAGE = resolve(__dirname, '../app/diagnostics/capacity/page.tsx')

describe('the size families the capacity screen names', () => {
  it.each([
    ['en', spaceEn],
    ['ar', spaceAr],
  ])('%s has copy for every family in SIZE_FAMILIES', (_locale, catalog) => {
    const missing = SIZE_FAMILIES.filter((family) => {
      const copy = catalog[`diagnostics.space.family.${family}` as keyof typeof catalog]
      return typeof copy !== 'string' || copy.trim() === ''
    })
    expect(missing).toEqual([])
  })

  it('the fallback family has copy too, because an unknown id falls back to it', () => {
    for (const catalog of [spaceEn, spaceAr]) {
      const copy = catalog['diagnostics.space.family.rest' as keyof typeof catalog]
      expect(typeof copy).toBe('string')
      expect(copy.trim()).not.toBe('')
    }
  })

  it('the page builds its family table from the union rather than listing families by hand', () => {
    // A hand-written map is how a family gets left out: the union grows, the map does not, and the
    // screen prints the id. Generated from SIZE_FAMILIES, the two cannot drift.
    const page = readFileSync(PAGE, 'utf8')
    expect(page).toContain('Object.fromEntries(')
    expect(page).toMatch(/SIZE_FAMILIES\.map\(/)
  })
})
