/** A tutor stopping and returning (SOC-1106). Fake clock, no I/O. */
import { describe, expect, it } from 'vitest'
import {
  STOP_GUIDANCE_WINDOW_MS,
  STOP_NOTICE_LEAD_MS,
  buildStopRecord,
  judgeResume,
  learnersToNotify,
  stopCancelsSession,
  suggestsGuidance,
} from '../src/tutoring/lifecycle'

const DAY = 86_400_000
const NOW = Date.UTC(2026, 11, 20)

describe('stopCancelsSession', () => {
  it('cancels a session that has not started', () => {
    expect(stopCancelsSession(NOW + DAY, NOW)).toBe(true)
  })
  it('keeps a session already under way or held', () => {
    expect(stopCancelsSession(NOW, NOW)).toBe(false)
    expect(stopCancelsSession(NOW - DAY, NOW)).toBe(false)
  })
})

describe('learnersToNotify', () => {
  it('counts the sessions inside the seven day lead', () => {
    expect(learnersToNotify([NOW + DAY, NOW + STOP_NOTICE_LEAD_MS, NOW + 8 * DAY], NOW)).toBe(2)
  })
  it('tells nobody about a session outside the lead or already past', () => {
    expect(learnersToNotify([NOW + 8 * DAY, NOW - DAY], NOW)).toBe(0)
  })
  it('tells nobody when there is nothing scheduled', () => {
    expect(learnersToNotify([], NOW)).toBe(0)
  })
})

describe('suggestsGuidance', () => {
  it('suggests after a missed session inside thirty days', () => {
    expect(suggestsGuidance([NOW - 3 * DAY], NOW)).toBe(true)
  })
  it('stays quiet when the missed session is older than the window', () => {
    expect(suggestsGuidance([NOW - STOP_GUIDANCE_WINDOW_MS - DAY], NOW)).toBe(false)
  })
  it('stays quiet with no missed sessions', () => {
    expect(suggestsGuidance([], NOW)).toBe(false)
  })
})

describe('buildStopRecord', () => {
  it('records the time and the declined count, with no resume yet', () => {
    expect(buildStopRecord(NOW, 4)).toEqual({ stoppedAt: NOW, declinedCount: 4, resumedAt: null })
  })
  it('never records a negative count', () => {
    expect(buildStopRecord(NOW, -2).declinedCount).toBe(0)
  })
})

describe('judgeResume', () => {
  it('refuses a return with no windows set', () => {
    expect(judgeResume(0)).toEqual({ ok: false, reason: 'no_windows' })
  })
  it('accepts a return once a window exists', () => {
    expect(judgeResume(1)).toEqual({ ok: true })
  })
})
