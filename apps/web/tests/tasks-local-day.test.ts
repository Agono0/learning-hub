/**
 * The task surfaces read the reader's day, not a UTC slice of the clock (#3143).
 *
 * `new Date().toISOString().slice(0, 10)` is the UTC date. Used as "today" it is wrong for the first
 * hours of the reader's day east of UTC and for the last hours west of it, and `doneAt` is an
 * instant, so `doneAt.startsWith(day)` answers the same UTC question twice. The fix is the shape the
 * app already has for day boundaries: `dayKeyInZone` with the zone from `useCalendarPrefs()` on the
 * client, and the zone travelling with the request to the handler, the rollup and the CLI.
 *
 * The day-boundary assertions here are the issue's own examples; the rest is a source check, because
 * the pages need a browser and the handler needs a database.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { dayKeyInZone } from '@learning-hub/core/time-prefs/zone'

const WEB = join(__dirname, '..')
const REPO = join(WEB, '..', '..')

const PAGES = [
  'app/tasks/page.tsx',
  'app/tasks/projects/page.tsx',
  'app/tasks/projects/detail/page.tsx',
  'app/tasks/tags/page.tsx',
  'app/tasks/tags/detail/page.tsx',
  'app/tasks/finish-day/page.tsx',
].map((p) => join(WEB, p))

const HANDLER = join(WEB, 'src', 'server', 'handlers', 'tasks-finish-day', 'route.ts')
const ROLLUP = join(REPO, 'packages', 'db', 'src', 'repos', 'tasks-rollups.ts')
const CLI = join(REPO, 'apps', 'cli', 'src', 'commands', 'tasks-reports.ts')

const read = (file: string) => readFileSync(file, 'utf8')

describe("the day boundary is the reader's", () => {
  it('puts a 01:30 Cairo completion on the day the reader is in', () => {
    // 23:30 UTC on 4 December is 01:30 on 5 December in Cairo (UTC+2, no daylight saving).
    const at = new Date('2026-12-04T23:30:00Z')
    expect(at.toISOString().slice(0, 10)).toBe('2026-12-04')
    expect(dayKeyInZone(at, 'Africa/Cairo')).toBe('2026-12-05')
  })

  it('puts a 22:00 New York completion on the day the reader is in', () => {
    // 02:00 UTC on 5 December is 21:00 on 4 December in New York (EST, UTC-5).
    const at = new Date('2026-12-05T02:00:00Z')
    expect(dayKeyInZone(at, 'America/New_York')).toBe('2026-12-04')
  })

  it('agrees with UTC for a reader whose zone is UTC', () => {
    const at = new Date('2026-12-05T02:00:00Z')
    expect(dayKeyInZone(at, 'UTC')).toBe('2026-12-05')
  })
})

describe('no surface takes its today from the UTC slice', () => {
  it('leaves the pages on the calendar zone', () => {
    for (const page of PAGES) {
      const text = read(page)
      expect(text, page).toMatch(/dayKeyInZone\(new Date\(\), (prefs\.)?zone\)/)
      expect(text, page).toContain('useCalendarPrefs()')
      expect(text, page).not.toContain('setToday(new Date().toISOString()')
    }
  })

  it('carries the zone to the handler, the rollup and the CLI', () => {
    const handler = read(HANDLER)
    expect(handler).toContain('dayKeyInZone(new Date(), zone)')
    expect(handler).toMatch(/zone: z\.string\(\)/)
    expect(handler).toContain('dayKeyInZone(new Date(t.doneAt), zone) === day')

    const rollup = read(ROLLUP)
    expect(rollup).toMatch(/dayKeyInZone\(new Date\(doneAt\), zone\) === day/)
    expect(rollup).toContain('completedOnDay(t.doneAt, day, zone)')

    const cli = read(CLI)
    expect(cli).toContain('dayKeyInZone(new Date(), processZone())')
    expect(cli).toContain('finishDay(day, undefined, processZone())')
  })

  it('keeps day-key arithmetic on date-only strings, which is correct', () => {
    // `tomorrowOf` parses a `YYYY-MM-DD` key as UTC midnight and adds a day: that is arithmetic on a
    // day key, not a reading of the clock, so it stays.
    expect(read(join(WEB, 'app/tasks/finish-day/page.tsx'))).toContain('export function tomorrowOf')
  })
})
