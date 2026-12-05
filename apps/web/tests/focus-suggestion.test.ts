/** The suggestion's pure parts (AMB-1803, F18): history mapping, accept, and the stored state. */
import { describe, expect, it } from 'vitest'
import {
  accept,
  afterEnabled,
  afterIgnore,
  pastSessionsFrom,
  readSuggestionState,
  suggest,
  suggestionStateKey,
} from '@learning-hub/core/focus/plan-handoff/suggestion'

describe('history', () => {
  it('reads the hour from when the session started and drops unlabeled ones', () => {
    const rows = [
      {
        startedAt: new Date(2026, 10, 1, 9, 10).toISOString(),
        plannedMinutes: 25,
        taskLabel: ' Maths ',
      },
      {
        startedAt: new Date(2026, 10, 2, 9, 10).toISOString(),
        plannedMinutes: 25,
        taskLabel: null,
      },
    ]
    expect(pastSessionsFrom(rows)).toEqual([{ minutes: 25, task: 'Maths', hour: 9 }])
  })
})

describe('accepting and the stored state', () => {
  it('accept hands back task and length only', () => {
    const s = suggest({
      pastSessions: Array.from({ length: 5 }, () => ({ minutes: 20, task: 'X', hour: 9 })),
      hour: 9,
      dayHasAnyBlock: false,
      enabled: true,
      ignores: 0,
    })
    expect(s?.basisCount).toBe(5)
    expect(accept(s!)).toEqual({ minutes: 20, task: 'X' })
  })

  it('counts two ignores, then stays hidden until re-enabled', () => {
    let st = readSuggestionState(null)
    st = afterIgnore(afterIgnore(afterIgnore(st)))
    expect(st.ignores).toBe(2)
    expect(afterEnabled(st, false).ignores).toBe(2)
    expect(afterEnabled(st, true)).toEqual({ enabled: true, ignores: 0 })
  })

  it('falls back to the default on bad storage and keys per user', () => {
    expect(readSuggestionState('{nope')).toEqual({ enabled: true, ignores: 0 })
    expect(readSuggestionState('{"ignores":99,"enabled":false}')).toEqual({
      enabled: false,
      ignores: 2,
    })
    expect(suggestionStateKey('a')).not.toBe(suggestionStateKey('b'))
  })
})
