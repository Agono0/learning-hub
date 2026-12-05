import { describe, expect, it } from 'vitest'
import {
  DEFAULT_WPM,
  MIN_SESSION_SECONDS,
  MIN_SESSIONS,
  addSession,
  estimate,
  paceFrom,
  type ReadingSession,
} from '../src/reading/pace'

const sessions: ReadingSession[] = [
  { words: 300, seconds: 60 },
  { words: 600, seconds: 120 },
  { words: 450, seconds: 90 },
]

describe('reading time estimates (PRG-002)', () => {
  it('with no sessions the default is used and labeled as a default', () => {
    expect(paceFrom([])).toEqual({ wpm: DEFAULT_WPM, source: 'default' })
    const guess = estimate(4400, [])
    expect(guess).toEqual({ minutes: 20, source: 'default', labelKey: 'l6.pace.default' })
  })

  it("the reader's own pace is used once there are enough sessions", () => {
    expect(paceFrom(sessions)).toEqual({ wpm: 300, source: 'own' })
    expect(estimate(3000, sessions)).toEqual({
      minutes: 10,
      source: 'own',
      labelKey: 'l6.pace.own',
    })
    expect(MIN_SESSIONS).toBe(3)
  })

  it('a glance is not a session and would poison the average', () => {
    const glance: ReadingSession = { words: 2, seconds: 3 }
    expect(paceFrom([...sessions, glance])).toEqual({ wpm: 300, source: 'own' })
    expect(addSession([], glance)).toEqual([])
    expect(MIN_SESSION_SECONDS).toBe(30)
  })

  it('estimates can be turned off, and never appear in an exam', () => {
    expect(estimate(3000, sessions, { enabled: false })).toBeNull()
    expect(estimate(3000, sessions, { exam: true })).toBeNull()
    expect(estimate(0, sessions)).toBeNull()
  })
})
