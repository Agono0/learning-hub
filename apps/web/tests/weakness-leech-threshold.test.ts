/**
 * One leech threshold for every surface (spec 46.06 MTC-605).
 *
 * The two routes used to carry their own numbers: the skills radar called a card a leech at 8
 * lapses, weakness-v2 at 5, so a card with 6 lapses was a leech in one list and not in the other.
 * Both now import LEECH_LAPSE_THRESHOLD from core. This test fails if either grows a number of its
 * own again, which is the regression the spec's test plan asks for.
 */
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { fileURLToPath } from 'node:url'

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const ROUTES = [
  'src/server/handlers/curriculum/skills/route.ts',
  'src/server/handlers/curriculum/skills/weakness-v2/route.ts',
]

describe('leech threshold is shared', () => {
  for (const rel of ROUTES) {
    it(`${rel} uses the core constant and no lapse number of its own`, () => {
      const src = readFileSync(join(WEB, rel), 'utf8')

      expect(src).toContain('LEECH_LAPSE_THRESHOLD')
      // A bare number in a lapse comparison is the divergence this test exists to catch.
      expect(src).not.toMatch(/lapses\s*>=\s*\d+/)
      expect(src).not.toMatch(/lapses\s*,\s*\d+\s*\)/)
    })
  }
})
