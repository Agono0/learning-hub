/**
 * One local-day builder (#2905).
 *
 * The class audit found four web modules each deciding "today" for themselves. Three read the
 * device's calendar fields and the metrics one stepped by 24-hour slices, which lands on the wrong
 * calendar day in the first hour of a daylight-change week. They now all go through
 * `localDayKey` in core, and this pins that: no module in the set may hand-roll the arithmetic
 * again, whatever it names the result.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const WEB = join(__dirname, '..')

const FILES = [
  'src/lib/focus-plan.ts',
  'app/worklog/page.tsx',
  'app/quotes/page.tsx',
  'app/metrics/page.tsx',
]

const read = (path: string) => readFileSync(join(WEB, path), 'utf8')

describe('the four web day-key builders', () => {
  for (const path of FILES) {
    it(`${path} asks core for the day key`, () => {
      const source = read(path)
      expect(source).toContain("from '@learning-hub/core/time-prefs/zone'")
      expect(source).toContain('localDayKey')
      expect(source, 'a 24-hour slice is not a calendar day').not.toContain('86_400_000')
      expect(source, 'the day arithmetic belongs in core').not.toMatch(/getMonth\(\)\s*\+\s*1/)
    })
  }
})
