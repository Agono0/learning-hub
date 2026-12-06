/**
 * The worklog week tab steps back in calendar days, not in 24-hour slices.
 *
 * Zone: `America/New_York`, which springs forward on 2026-03-08 at 02:00 local. The instant used is
 * 00:30 local on 2026-03-10 (04:30Z, EDT): the first hour of a day in the week after the change,
 * which is when a fixed 24-hour step lands on the wrong calendar day.
 *
 * Six calendar days back from 10 March is 4 March. Six 24-hour slices are not: at this instant they
 * reach 23:30 on 3 March, one day early, which is the eight-day week the tab used to show. The first
 * test states both numbers with the zone named, so the claim is checkable without trusting the
 * machine's own zone. The second is a source check, because the page itself needs a browser: it
 * pins the page to the shared core builder rather than to its own arithmetic.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { addDaysToDayKey, dayKeyInZone } from '@learning-hub/core/time-prefs/zone'

const ZONE = 'America/New_York'
/** 2026-03-10 00:30 EDT, two days after the change on 8 March at 02:00. */
const AT = new Date('2026-03-10T04:30:00Z')

const PAGE = join(__dirname, '..', 'app', 'worklog', 'page.tsx')

describe('the worklog week range', () => {
  it('starts six calendar days back in the first hour after midnight, past a spring-forward', () => {
    expect(dayKeyInZone(AT, ZONE)).toBe('2026-03-10')
    expect(addDaysToDayKey(dayKeyInZone(AT, ZONE), -6)).toBe('2026-03-04')
    // What the 24-hour stepping produced at the same instant: 23:30 on 3 March, seven days back.
    expect(dayKeyInZone(new Date(AT.getTime() - 6 * 86_400_000), ZONE)).toBe('2026-03-03')
  })

  it('takes the page onto the shared builder, off its own day arithmetic', () => {
    const page = readFileSync(PAGE, 'utf8')
    expect(page, 'the page builds its own day key again').not.toContain('function localDayKey')
    expect(page, 'the page steps by 24-hour slices again').not.toContain('86_400_000')
    expect(page).toMatch(
      /import \{[^}]*\blocalDayKey\b[^}]*\} from '@learning-hub\/core\/time-prefs\/zone'/,
    )
    expect(page, 'the week tab no longer steps the day key').toMatch(
      /localDayKey\(now, zone, range === 'day' \? 0 : -6\)/,
    )
  })
})
