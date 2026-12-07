/**
 * Two code sets a panel renders as catalog sentences (#6386).
 *
 * The publish sheet's warnings and a re-certification failure were both typed `string`, so the keys
 * the panel looked up could drift from the codes the producers emit and nothing failed: an unknown
 * code rendered as an empty callout or a bare number with no sentence. Each set is now named where
 * the code is produced - `SITE_DATABASE_WARNING_CODES`, `RECERT_FAILURE_CODES` - and this compares
 * each set to its lane catalog in both locales, both ways, so a code cannot land without its
 * sentence and a sentence cannot outlive its code.
 */
import { describe, expect, it } from 'vitest'
import { LANE_FILES } from '@learning-hub/core/i18n/catalogs/lanes/files'
import { RECERT_FAILURE_CODES } from '@learning-hub/core/courses'
import { SITE_DATABASE_WARNING_CODES } from '../src/lib/sites-warning-codes'

const laneEn: Record<string, string> = Object.assign(
  {},
  ...Object.values(LANE_FILES).map((lane) => lane.en),
)
const laneAr: Record<string, string> = Object.assign(
  {},
  ...Object.values(LANE_FILES).map((lane) => lane.ar),
)

/** The codes the catalog carries under one prefix, sorted. */
const catalogCodes = (prefix: string): string[] =>
  Object.keys(laneEn)
    .filter((key) => key.startsWith(prefix))
    .map((key) => key.slice(prefix.length))
    .sort()

const CASES = [
  {
    what: 'publish-sheet warning',
    prefix: 'l7.sites.databases.warning.',
    codes: SITE_DATABASE_WARNING_CODES,
  },
  {
    what: 're-certification failure',
    prefix: 'l9.recert.why.',
    codes: RECERT_FAILURE_CODES,
  },
]

describe('a named code set and its catalog keys hold each other (#6386)', () => {
  for (const { what, prefix, codes } of CASES) {
    it(`every ${what} code has a sentence in English and Arabic`, () => {
      for (const code of codes) {
        expect(laneEn[`${prefix}${code}`], `${prefix}${code} en`).toBeTypeOf('string')
        expect(laneAr[`${prefix}${code}`], `${prefix}${code} ar`).toBeTypeOf('string')
      }
    })

    it(`no ${what} sentence exists without a code`, () => {
      expect(catalogCodes(prefix)).toEqual([...codes].sort())
    })
  }
})
