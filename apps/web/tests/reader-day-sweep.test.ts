import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * A file that asks for the reader's day must not also compute a day by hand.
 *
 * #2586 found the reader's "today" answered three ways: a literal zone, the UTC
 * day (`toISOString().slice(0, 10)`), and the device's day by hand. Twelve
 * call sites now go through `@/lib/reader-day`, which builds the key with
 * core's `dayKeyInZone` from `calendar.timezone` and `calendar.day-start-hour`,
 * so a night learner whose day starts at 04:00 is still on yesterday's day at
 * 01:30. This is the ratchet that keeps them converted: a new
 * `toISOString().slice(0, 10)` or `split('T')[0]` in one of those files fails
 * here instead of quietly splitting the day in two for readers east or west of
 * the zone the author happened to be in.
 *
 * What this does NOT claim: it is not a whole-tree sweep. Two day-shaped
 * expressions elsewhere are deliberate and stay:
 *
 * - `apps/web/src/components/WeaknessHistoryPanel.tsx` (`utcDay`) is the key a
 *   snapshot was filed under on the server and is compared with the day the
 *   server echoes back. #4492 left it out on purpose: moving it to the reader's
 *   day would split one key space across two definitions.
 * - `apps/web/src/lib/certificate-export.ts` (`utcDay`) is the issue date on a
 *   certificate, which is the same date wherever the reader opens it.
 *
 * Both are outside the set below because neither asks for the reader's day.
 */

const WEB = resolve(__dirname, '..')
const ROOTS = [join(WEB, 'src'), join(WEB, 'app')]

/** The idiom #2586 replaced: a day taken from the instant's UTC rendering. */
const HAND_MADE_DAY = /toISOString\(\)\.slice\(0, ?10\)|split\('T'\)\[0\]/g

/**
 * Files that ask for the reader's day and still hold a day-shaped expression on
 * purpose. Every entry says what it is, so removing one has to be a decision.
 */
const ALLOWED: Record<string, string> = {
  'app/chunks/page.tsx':
    'addDays() adds days to a YYYY-MM-DD string in UTC so a DST edge cannot shift the plan by one; it formats a date it constructed, not "now".',
}

function sourceFiles(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry === '__snapshots__' || entry === '.next') continue
    const path = join(dir, entry)
    if (statSync(path).isDirectory()) sourceFiles(path, out)
    else if (/\.(ts|tsx)$/.test(entry) && !/\.(test|spec)\./.test(entry)) out.push(path)
  }
  return out
}

/** Every file that imports the reader's day helper: the set this ratchet governs. */
function readerDayFiles(): string[] {
  return ROOTS.flatMap((root) => sourceFiles(root))
    .filter((path) => /from '@\/lib\/reader-day'/.test(readFileSync(path, 'utf8')))
    .map((path) => relative(WEB, path))
    .sort()
}

describe("the reader's day is not computed by hand in the files that ask for it", () => {
  it('has a set worth governing, so a green run means something', () => {
    expect(readerDayFiles().length).toBeGreaterThanOrEqual(10)
  })

  it('no file that imports @/lib/reader-day also renders a day from the instant in UTC', () => {
    const offenders: string[] = []
    for (const file of readerDayFiles()) {
      const source = readFileSync(join(WEB, file), 'utf8')
      const hits = source.match(HAND_MADE_DAY)
      if (!hits) continue
      if (ALLOWED[file]) continue
      offenders.push(`${file}: ${hits.length} hand-made day key(s)`)
    }
    expect(offenders).toEqual([])
  })

  it('every exception still imports the helper and still holds its expression', () => {
    const governed = new Set(readerDayFiles())
    for (const [file, why] of Object.entries(ALLOWED)) {
      expect(why.length, `${file} needs a reason`).toBeGreaterThan(20)
      expect(governed.has(file), `${file} is listed but no longer asks for the reader's day`).toBe(
        true,
      )
      expect(readFileSync(join(WEB, file), 'utf8')).toMatch(HAND_MADE_DAY)
    }
  })
})
