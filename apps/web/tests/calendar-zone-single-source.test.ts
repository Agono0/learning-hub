/**
 * One place decides the planning zone and the day-start hour.
 *
 * `calendar.timezone` and `calendar.day-start-hour` were read directly by
 * `use-study-days` and `CoveragePaceCard` while `resolveCalendarPrefs` computed
 * the same two values from the same keys, including the "no saved zone means
 * this device's zone" fallback. Two places deciding one thing drift, and no
 * check could see it because both keys had readers.
 *
 * So the rule is mechanical: only `src/lib/use-calendar-prefs.ts` reads those
 * keys. A surface asks the resolver. This fails the moment one goes back to the
 * raw key, which is the failure that started it.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const OWNER = 'src/lib/use-calendar-prefs.ts'
const KEYS = ['calendar.timezone', 'calendar.day-start-hour']

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === '.next') continue
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p, out)
    else if (/\.(ts|tsx)$/.test(name)) out.push(p)
  }
  return out
}

const files = [...walk(join(WEB, 'app')), ...walk(join(WEB, 'src'))].filter(
  (p) =>
    !p.startsWith(join(WEB, 'app/settings')) && !p.startsWith(join(WEB, 'src/components/settings')),
)

describe('calendar zone single source', () => {
  it('keeps the resolver as the only reader of the zone keys', () => {
    const offenders: string[] = []
    for (const file of files) {
      const rel = relative(WEB, file)
      if (rel === OWNER) continue
      const text = readFileSync(file, 'utf8')
      for (const key of KEYS) {
        if (text.includes(`'${key}'`) || text.includes(`"${key}"`)) offenders.push(`${rel}: ${key}`)
      }
    }
    expect(offenders).toEqual([])
  })

  it('does not let a surface hardcode its own week start', () => {
    // The database calendar defaulted to Saturday for everyone, in English and
    // Arabic alike, while the setting was unread. It takes the start from the
    // resolver now; a hardcoded 6 in that file is the regression.
    const grid = readFileSync(join(WEB, 'src/components/databases/DatabaseCalendar.tsx'), 'utf8')
    expect(grid).toContain('useCalendarPrefs')
    expect(grid).not.toContain('useState<0 | 1 | 6>(6)')
  })

  it('has the resolver reading them, so the rule above is not vacuous', () => {
    const owner = readFileSync(join(WEB, OWNER), 'utf8')
    for (const key of KEYS) expect(owner).toContain(`'${key}'`)
  })
})
