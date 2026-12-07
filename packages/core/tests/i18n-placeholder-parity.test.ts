/**
 * The catalog placeholder rule, inside the suite (issue #3068).
 *
 * `npm run check:i18n` owns the whole parity check - key sets, empty values, brace
 * balance, the source-mention census - and it runs as an npm script, so nothing in
 * vitest ever applied its placeholder rule. A module test that compares placeholders
 * with its own `/\{(\w+)\}/g` therefore drifted from the guard: on #3060
 * `vault.import.unresolved` became a plural block carrying `count`, the module test's
 * regex could not see a block's argument, and the two checks disagreed about the same
 * string while the guard printed "i18n parity ok".
 *
 * This test applies the guard's own ICU-aware extractor to every key in both locales,
 * so a message whose arguments differ between English and Arabic fails here as well as
 * in the npm check. It does not replace the npm check: brace balance, empty values and
 * the census stay there.
 */
import { describe, expect, it } from 'vitest'
import { placeholderDiff, placeholders } from '../../../scripts/i18n-placeholders.mjs'
import { CATALOGS } from '../src/i18n/index'

const en = CATALOGS.en as Record<string, string>
const ar = CATALOGS.ar as Record<string, string>

describe('catalog placeholder parity', () => {
  it('gives every key the same placeholders in English and Arabic', () => {
    const mismatched: string[] = []
    for (const key of Object.keys(en)) {
      if (!(key in ar)) continue
      const diff = placeholderDiff(en[key], ar[key])
      if (diff.missingInRight.length > 0 || diff.onlyInRight.length > 0) {
        mismatched.push(
          `${key}: missing in ar [${diff.missingInRight.join(', ')}], only in ar [${diff.onlyInRight.join(', ')}]`,
        )
      }
    }
    // The first twenty are enough to show the shape; the count says how many there are.
    expect(mismatched.slice(0, 20)).toEqual([])
  })

  it('sees the argument of a plural block, which a bare {name} regex cannot', () => {
    expect(placeholders('{count, plural, one {# day} other {# days}}')).toEqual(['count'])
    expect(placeholders('{count, plural, one {# day} other {# days}} for {name}')).toEqual([
      'count',
      'name',
    ])
  })
})
