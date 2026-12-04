/**
 * The device half of the dark mode schedule (THM-002).
 *
 * The time logic is tested in core; this file is about what the app stores and
 * what it hands the resolver: the default when nothing is saved, unreadable
 * values not breaking the theme, an override that round-trips as a date, and the
 * timer value the re-apply uses.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve as pathResolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  DEFAULT_DARK_SCHEDULE,
  THEME_OVERRIDE_KEY,
  THEME_SCHEDULE_KEY,
  clearOverride,
  msUntilNextSwitch,
  readOverride,
  readSchedule,
  resolveNow,
  writeOverride,
  writeSchedule,
  type KeyValueStore,
} from '../src/lib/theme-schedule-store'

const WEB = pathResolve(dirname(fileURLToPath(import.meta.url)), '..')
const web = (p: string) => readFileSync(join(WEB, p), 'utf8')
// The theme preference union is core's now (spec 25, `platform-calm-sensory`); the app imports it.
const core = (p: string) => readFileSync(pathResolve(WEB, '../../packages/core/src', p), 'utf8')

function store(
  seed: Record<string, string> = {},
): KeyValueStore & { data: Record<string, string> } {
  const data = { ...seed }
  return {
    data,
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => {
      data[k] = v
    },
  }
}

const CAIRO = 'Africa/Cairo'
const NIGHT = new Date('2026-12-02T22:00:00+02:00')
const DAY = new Date('2026-12-02T12:00:00+02:00')

describe('the stored schedule', () => {
  it('defaults to 20:00 to 07:00 when nothing is stored', () => {
    expect(readSchedule(store())).toEqual(DEFAULT_DARK_SCHEDULE)
  })

  it('round-trips and normalises an invalid window back to the default', () => {
    const s = store()
    expect(writeSchedule({ start: '22:30', end: '06:15' }, s)).toEqual({
      start: '22:30',
      end: '06:15',
    })
    expect(readSchedule(s)).toEqual({ start: '22:30', end: '06:15' })
    expect(writeSchedule({ start: 'nope', end: '06:15' }, s)).toEqual(DEFAULT_DARK_SCHEDULE)
    expect(readSchedule(s)).toEqual(DEFAULT_DARK_SCHEDULE)
  })

  it('survives unreadable JSON instead of taking the theme down with it', () => {
    expect(readSchedule(store({ [THEME_SCHEDULE_KEY]: '{not json' }))).toEqual(
      DEFAULT_DARK_SCHEDULE,
    )
    expect(readOverride(store({ [THEME_OVERRIDE_KEY]: '[]' }))).toBeNull()
    expect(
      readOverride(store({ [THEME_OVERRIDE_KEY]: '{"mode":"purple","at":"2026-12-02"}' })),
    ).toBeNull()
    expect(readOverride(store({ [THEME_OVERRIDE_KEY]: '{"mode":"dark","at":"nope"}' }))).toBeNull()
  })
})

describe('the manual override', () => {
  it('round-trips as a date, and clearing removes it', () => {
    const s = store()
    writeOverride('light', NIGHT, s)
    const back = readOverride(s)
    expect(back?.mode).toBe('light')
    expect(back?.at.toISOString()).toBe(NIGHT.toISOString())
    clearOverride(s)
    expect(readOverride(s)).toBeNull()
  })
})

describe('what the app resolves right now', () => {
  it('is dark inside the window and light outside it, in the given zone', () => {
    const s = store({ [THEME_SCHEDULE_KEY]: JSON.stringify({ start: '20:00', end: '07:00' }) })
    expect(resolveNow({ store: s, at: NIGHT, timeZone: CAIRO }).dark).toBe(true)
    expect(resolveNow({ store: s, at: DAY, timeZone: CAIRO }).dark).toBe(false)
  })

  it('lets a live override win, and stops holding once its window ends', () => {
    const s = store({ [THEME_SCHEDULE_KEY]: JSON.stringify({ start: '20:00', end: '07:00' }) })
    writeOverride('light', NIGHT, s)
    const held = resolveNow({ store: s, at: NIGHT, timeZone: CAIRO })
    expect(held.dark).toBe(false)
    expect(held.overrideHeld).toBe(true)
    const later = resolveNow({
      store: s,
      at: new Date('2026-12-03T21:00:00+02:00'),
      timeZone: CAIRO,
    })
    expect(later.overrideHeld).toBe(false)
    expect(later.dark).toBe(true)
  })

  it('arms the re-apply timer inside the next 26 hours', () => {
    const ms = msUntilNextSwitch({ at: DAY, timeZone: CAIRO, store: store() })
    expect(ms).toBeGreaterThan(0)
    expect(ms).toBeLessThanOrEqual(26 * 60 * 60 * 1000)
  })
})

describe('the wiring', () => {
  it('is a theme mode, applied by ThemeSync with a boundary timer', () => {
    const sync = web('src/components/ThemeSync.tsx')
    expect(core('platform-calm-sensory/index.ts')).toMatch(
      /ThemePreference = 'dark' \| 'light' \| 'system' \| 'e-ink' \| 'schedule'/,
    )
    expect(sync).toContain('type ThemePreference,')
    expect(sync).toContain("from '@learning-hub/core/platform-calm-sensory/index'")
    expect(sync).toContain("pref === 'schedule' ? resolveNow().dark")
    expect(sync).toContain('msUntilNextSwitch()')
    expect(sync).toContain('THEME_SCHEDULE_CHANGE_EVENT')
  })

  it('has its rows in Settings > Appearance, with the next change and both manual buttons', () => {
    expect(web('app/settings/sections/AppearanceSection.tsx')).toContain('<DarkScheduleRows />')
    const rows = web('src/components/settings/DarkScheduleRows.tsx')
    expect(rows).toContain('dark-schedule-next')
    expect(rows).toContain("manual('dark')")
    expect(rows).toContain("manual('light')")
    // The buttons write an override, not a mode change, or rule 2 would be false.
    expect(rows).toContain('writeOverride(mode)')
    expect(rows).not.toContain("writeStoredSetting('appearance")
  })

  it('is offered as a mode in the theme control', () => {
    expect(web('app/settings/page.tsx')).toContain("key: 'schedule'")
  })
})
