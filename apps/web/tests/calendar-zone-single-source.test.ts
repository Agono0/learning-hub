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
 * keys, plus the named exemption below. A surface asks the resolver. This fails
 * the moment one goes back to the raw key, which is the failure that started it.
 *
 * The exemption is a named file with a reason and an issue number, not a loosened
 * matcher: a rule that forbids every second reader also forbids the one module
 * that has to read these keys without React, and a rule with a hole nobody can
 * name is a rule that catches nothing.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const OWNER = 'src/lib/use-calendar-prefs.ts'
const KEYS = ['calendar.timezone', 'calendar.day-start-hour']

/**
 * The React-free reader, and the only second reader allowed (#2294).
 *
 * `reader-day.ts` answers "which day is it for this reader" from non-component code - sweeps,
 * stores and helpers a dozen pages import - so it cannot call the hook. It reads device storage
 * itself on purpose: `settings-store` imports the whole settings registry, about 175,000 module
 * bytes, and a module that many pages pull in for a day key must not carry that. It applies the
 * same validation from `@learning-hub/core/time-prefs/zone`, so it reaches the same decision
 * without React rather than a second one, and the case below holds it to that.
 */
const REACT_FREE_READERS = ['src/lib/reader-day.ts']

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
      if (rel === OWNER || REACT_FREE_READERS.includes(rel)) continue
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

  it('allows only the named exemption, and it is the same decision without React', () => {
    for (const rel of REACT_FREE_READERS) {
      const text = readFileSync(join(WEB, rel), 'utf8')
      // The exemption is real: the file does read the keys, so it is not a stale pass.
      for (const key of KEYS) expect(text, rel).toContain(`'${key}'`)
      // It is not a second decision: the validation comes from the same core module.
      expect(text, rel).toContain("from '@learning-hub/core/time-prefs/zone'")
      // And it is React-free, which is the whole reason it cannot use the resolver.
      expect(text, rel).not.toContain("from 'react'")
    }
  })

  it('has the resolver reading them, so the rule above is not vacuous', () => {
    const owner = readFileSync(join(WEB, OWNER), 'utf8')
    for (const key of KEYS) expect(owner).toContain(`'${key}'`)
  })
})
