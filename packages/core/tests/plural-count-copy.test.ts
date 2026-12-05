/**
 * @file packages/core/tests/plural-count-copy.test.ts
 * @description The counts a learner reads select on the number in both languages.
 *
 * These two values were baselined by the widened count rule: the English puts a plural noun after
 * the argument and the value never selects on it, so every count a reader sees went through one
 * fixed form - "1 lapses", "11 lapses" and "2 lapses" all the same shape.
 */
import { describe, expect, it } from 'vitest'
import { analyse } from '../../../scripts/plural-rules.mjs'
import { ar as a11Ar } from '../src/i18n/catalogs/lanes/a11-weakness-radar.ar'
import { en as a11En } from '../src/i18n/catalogs/lanes/a11-weakness-radar'
import { ar as a14Ar } from '../src/i18n/catalogs/lanes/a14-hand-marks.ar'
import { en as a14En } from '../src/i18n/catalogs/lanes/a14-hand-marks'

const CASES: [string, string, Record<string, string>, Record<string, string>][] = [
  ['a11.weakness.leeches.emptyBody', 'lapses', a11En, a11Ar],
  ['a14.hand.plan.summary', 'placed', a14En, a14Ar],
]

describe('a count a learner reads selects on the number', () => {
  for (const [key, arg, en, ar] of CASES) {
    it(`${key} pluralises {${arg}} in both languages`, () => {
      expect(analyse(en[key]!).blocks.get(arg), `en ${key}`).toBe('plural')
      expect(analyse(ar[key]!).blocks.get(arg), `ar ${key}`).toBe('plural')
    })
  }
})
