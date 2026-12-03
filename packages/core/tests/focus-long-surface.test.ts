/**
 * Unit C4 lane B, the long-session rules end to end (spec 08 file 17: AMB-1700 to AMB-1706, and
 * AMB-906 for the export).
 *
 * Each module has its own test; this one pins the chain the panel on /focus and the report on
 * /sessions rely on, because the parts have to agree on one number: a session that starts at 23:30
 * and ends at 01:10 is a hundred minutes on two days, and the report says a hundred, not a hundred
 * and twenty. If the split and the honest total ever disagree, this fails.
 */
import { describe, expect, it } from 'vitest'
import {
  MAX_CUSTOM_MINUTES,
  MIN_CUSTOM_MINUTES,
  clampLength,
  initialLength,
  lengthText,
  lengthValid,
} from '../src/focus/long/length'
import { EXTENSION_OPTIONS_MIN, MAX_EXTENSIONS, extend } from '../src/focus/long/extension'
import { plannedAndActual, timerDisplay } from '../src/focus/long/overtime'
import { crossedMidnight, splitAcrossDays, unusualLengthNote } from '../src/focus/long/day-boundary'
import {
  COUNTING_STATEMENT,
  focusedMinutes,
  totalMinutes,
} from '../src/focus/long/honest-reporting'
import { pauseInterval, pausePrompt, pausedTimeCounts } from '../src/focus/long/long-pause'
import {
  MAX_PROMPTS,
  PROMPT_AT_MINUTES,
  duePrompt,
  promptsDefaultOn,
} from '../src/focus/long/health-prompts'
import { CSV_COLUMNS, toCsv, toJson } from '../src/focus/session-journal-export'

/** A fixed instant, so the split is the same on every machine. */
const at = (iso: string) => Date.parse(iso)

describe('a long session across midnight', () => {
  it('splits onto the two days it was spent on, and the parts sum to the whole', () => {
    // 23:30 to 01:10 local, written in UTC with a zero offset so the day keys are exact.
    const start = at('2026-12-02T23:30:00Z')
    const end = at('2026-12-03T01:10:00Z')
    const slices = splitAcrossDays(start, end, 0)
    expect(slices.map((slice) => slice.day)).toEqual(['2026-12-02', '2026-12-03'])
    expect(slices.map((slice) => slice.minutes)).toEqual([30, 70])
    expect(slices.reduce((sum, slice) => sum + slice.minutes, 0)).toBe(100)
    expect(crossedMidnight(slices)).toBe(true)
  })

  it('does not claim a crossing when the session stays inside one day', () => {
    const slices = splitAcrossDays(at('2026-12-02T09:00:00Z'), at('2026-12-02T10:30:00Z'), 0)
    expect(slices).toEqual([{ day: '2026-12-02', minutes: 90 }])
    expect(crossedMidnight(slices)).toBe(false)
  })

  it('never yields a negative slice, whatever the offset', () => {
    const slices = splitAcrossDays(at('2026-12-02T22:00:00Z'), at('2026-12-03T03:00:00Z'), -120)
    expect(slices.every((slice) => slice.minutes >= 0)).toBe(true)
    expect(slices.reduce((sum, slice) => sum + slice.minutes, 0)).toBe(300)
  })
})

describe('the minutes the report states', () => {
  it('floors each session once instead of rounding it up', () => {
    // 59 s and 61 s are 0 and 1 minutes; the sum is 1, never 2.
    expect(focusedMinutes(59)).toBe(0)
    expect(focusedMinutes(61)).toBe(1)
    expect(totalMinutes([59, 61])).toBe(1)
    expect(COUNTING_STATEMENT).toMatch(/rounded down/)
  })

  it('counts a hundred-minute crossing as a hundred minutes, not a hundred and twenty', () => {
    const slices = splitAcrossDays(at('2026-12-02T23:30:00Z'), at('2026-12-03T01:10:00Z'), 0)
    const sliced = slices.reduce((sum, slice) => sum + slice.minutes, 0)
    expect(totalMinutes([sliced * 60])).toBe(100)
  })

  it('records planned and actual apart and labels the overtime', () => {
    expect(plannedAndActual(90, 105)).toEqual({
      plannedMinutes: 90,
      actualMinutes: 105,
      overtimeMinutes: 15,
    })
    expect(timerDisplay(90, 105)).toEqual({ kind: 'overtime', minutes: 15, label: 'overtime' })
    expect(timerDisplay(90, 60).kind).toBe('countdown')
    expect(timerDisplay(90, 90).kind).toBe('overtime')
  })

  it('says a session over eight hours is unusually long, once', () => {
    expect(unusualLengthNote(8 * 60, false)).toBeNull()
    expect(unusualLengthNote(8 * 60 + 1, false)).toContain('unusually long')
    expect(unusualLengthNote(8 * 60 + 1, true)).toBeNull()
  })
})

describe('planning the length', () => {
  it('starts a new session at the last used length, clamped into the range', () => {
    expect(initialLength(null)).toBe(25)
    expect(initialLength(45)).toBe(45)
    expect(initialLength(500)).toBe(MAX_CUSTOM_MINUTES)
    expect(initialLength(1)).toBe(MIN_CUSTOM_MINUTES)
  })

  it('accepts a preset or a custom value inside the range and nothing else', () => {
    expect(lengthValid(45)).toBe(true)
    expect(lengthValid(37)).toBe(true)
    expect(lengthValid(4)).toBe(false)
    expect(lengthValid(181)).toBe(false)
    expect(lengthValid(12.5)).toBe(false)
    expect(clampLength(1000)).toBe(MAX_CUSTOM_MINUTES)
  })

  it('writes ninety minutes as an hour and a half', () => {
    expect(lengthText(90)).toBe('1 hour 30 min')
    expect(lengthText(45)).toBe('45 min')
  })
})

describe('extending a running session', () => {
  it('moves the end without restarting the timer', () => {
    const result = extend({ extensions: [], plannedMinutes: 90, elapsedSeconds: 600, minutes: 10 })
    expect('refused' in result).toBe(false)
    if ('refused' in result) return
    expect(result.plannedMinutes).toBe(100)
    expect(result.chimeAtSeconds).toBe(6000)
    expect(result.restarted).toBe(false)
    expect(result.extensions).toEqual([{ minutes: 10, atSeconds: 600 }])
  })

  it('refuses a fourth extension and anything past three hours', () => {
    const full = Array.from({ length: MAX_EXTENSIONS }, () => ({ minutes: 5, atSeconds: 60 }))
    const tooMany = extend({
      extensions: full,
      plannedMinutes: 90,
      elapsedSeconds: 600,
      minutes: 5,
    })
    expect('refused' in tooMany).toBe(true)
    const tooLong = extend({
      extensions: [],
      plannedMinutes: 175,
      elapsedSeconds: 600,
      minutes: 10,
    })
    expect('refused' in tooLong).toBe(true)
  })

  it('refuses an amount that is not on offer', () => {
    const odd = extend({ extensions: [], plannedMinutes: 30, elapsedSeconds: 60, minutes: 7 })
    expect('refused' in odd).toBe(true)
    expect(EXTENSION_OPTIONS_MIN).toContain(5)
  })
})

describe('a long pause', () => {
  it('counts no paused time and asks once after half an hour', () => {
    expect(pausedTimeCounts(3600)).toBe(0)
    expect(pausePrompt(29, false)).toBeNull()
    expect(pausePrompt(30, false)).toContain('Paused for a while')
    expect(pausePrompt(30, true)).toBeNull()
  })

  it('records the interval it covered', () => {
    expect(pauseInterval(1000, 61_000)).toEqual({ fromMs: 1000, toMs: 61_000, seconds: 60 })
  })
})

describe('the prompts inside a long session', () => {
  it('is off by default under forty-five minutes and on above it', () => {
    expect(promptsDefaultOn(45)).toBe(false)
    expect(promptsDefaultOn(90)).toBe(true)
  })

  it('offers each minute once, at most twice, and never after a dismissal', () => {
    const empty = { shown: [], dismissed: [] }
    expect(duePrompt(empty, 10, true)).toBeNull()
    expect(duePrompt(empty, 50, true)).toBe(PROMPT_AT_MINUTES[0])
    const afterFirst = { shown: [50], dismissed: [] }
    expect(duePrompt(afterFirst, 60, true)).toBeNull()
    expect(duePrompt(afterFirst, 100, true)).toBe(PROMPT_AT_MINUTES[1])
    const twice = { shown: [50, 100], dismissed: [] }
    expect(duePrompt(twice, 120, true)).toBeNull()
    expect(duePrompt(empty, 50, false)).toBeNull()
    expect(MAX_PROMPTS).toBe(2)
  })
})

describe('the export', () => {
  const row = {
    sessionId: '7',
    startedAtIso: '2026-12-02T23:30:00.000Z',
    localDate: '2026-12-03',
    minutes: 100,
    sceneName: 'Rain, quiet',
    taskTitle: null,
    endedEarly: false,
  }

  it('writes the stable columns, a BOM and a quoted field with a comma', () => {
    const csv = toCsv([row])
    expect(csv.startsWith('\uFEFF')).toBe(true)
    expect(csv).toContain(CSV_COLUMNS.join(','))
    expect(csv).toContain('"Rain, quiet"')
  })

  it('carries the same rows into the backup under one version', () => {
    const backup = toJson([row], [])
    expect(backup.version).toBe(1)
    expect(backup.sessions).toHaveLength(1)
    expect(backup.sessions[0]?.sessionId).toBe('7')
  })
})
