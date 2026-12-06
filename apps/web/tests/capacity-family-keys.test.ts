import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { SIZE_FAMILIES } from '@learning-hub/core/diagnostics/size'
import { en as spaceEn } from '@learning-hub/core/i18n/catalogs/lanes/w2-diagnostics-space'

/**
 * The capacity screen names a size family through a table, not through a key built from the id
 * (#2590).
 *
 * The defect class: `t(`diagnostics.space.family.${family}`)`, a key assembled by interpolation, so a
 * family with no copy reached the reader as a raw identifier inside a sentence and nothing failed.
 * The screen now maps each family to its key in `Record<SizeFamily, string>`, which means a family
 * added to core's `SIZE_FAMILIES` fails the build until its copy exists.
 *
 * `tKnown` itself is on main from #4528 (`apps/web/src/lib/t-known.ts`) and is tested where the
 * panels that use it are; this file holds the capacity screen to the table it needs.
 */

const PAGE = resolve(__dirname, '../app/diagnostics/capacity/page.tsx')
const page = () => readFileSync(PAGE, 'utf8')

describe('the size families the capacity screen names', () => {
  it('every family core reports has copy in the catalog', () => {
    const missing = SIZE_FAMILIES.filter(
      (family) => !spaceEn[`diagnostics.space.family.${family}` as keyof typeof spaceEn],
    )
    expect(missing).toEqual([])
  })

  it('the page maps every family to its own key', () => {
    // The key may be written quoted or bare, since `rest` is a valid identifier.
    const unmapped = SIZE_FAMILIES.filter(
      (family) =>
        !new RegExp(
          `(?:'${family}'|\\b${family}\\b)\\s*:\\s*'diagnostics\\.space\\.family\\.${family}'`,
        ).test(page()),
    )
    expect(unmapped).toEqual([])
  })

  it('the map is typed against the union, so a new family cannot slip through', () => {
    expect(page()).toContain('const FAMILY_KEYS: Record<SizeFamily, string> = {')
  })

  it('the key is looked up in the table, never assembled from the id', () => {
    expect(page()).not.toContain('`diagnostics.space.family.${family}`')
    expect(page()).toContain('FAMILY_KEYS[family as SizeFamily]')
  })

  it('an id outside the union falls back to the id itself, not to a wrong label', () => {
    expect(page()).toContain('(SIZE_FAMILIES as readonly string[]).includes(family)')
  })
})
