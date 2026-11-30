/** A run keeps the limit it started with, and an interruption is never a zero (LMS-173). */
import { describe, expect, it } from 'vitest'
import {
  RESUME_WINDOW_SECONDS,
  captureRun,
  feedsCompletion,
  freshRunAfterInterrupt,
  interruptRun,
  remainingSeconds,
  resumeRun,
} from '../src/courses/timed-runs'

const start = Date.UTC(2026, 0, 10, 9, 0, 0)

describe('a timed run', () => {
  it('captures the accommodated limit at start and resumes with the rest of it', () => {
    const run = captureRun({
      id: 'r1',
      attemptId: 'att1',
      baseSeconds: 3600,
      factor: { kind: 'percent', percent: 25 },
      now: start,
    })
    expect(run.limitSeconds).toBe(4500)
    const half = start + 2250 * 1000
    const interrupted = interruptRun(run, half)
    expect(interrupted.state).toBe('interrupted')
    const resumed = resumeRun(interrupted, half + 60 * 1000)
    expect(resumed.ok).toBe(true)
    if (resumed.ok) expect(resumed.remainingSeconds).toBe(2250 - 60)
  })

  it('keeps the recorded limit when the accommodation is withdrawn in between', () => {
    const run = captureRun({
      id: 'r1',
      attemptId: 'att1',
      baseSeconds: 3600,
      factor: { kind: 'percent', percent: 50 },
      now: start,
    })
    const interrupted = interruptRun(run, start + 1000 * 1000)
    const resumed = resumeRun(interrupted, start + 1000 * 1000 + 30 * 1000)
    expect(resumed.ok).toBe(true)
    if (resumed.ok) {
      expect(resumed.run.limitSeconds).toBe(5400)
      expect(resumed.remainingSeconds).toBe(5400 - 1030)
    }
  })

  it('refuses a resume after the window and offers a fresh run under the same limit', () => {
    const run = captureRun({ id: 'r1', attemptId: 'att1', baseSeconds: 600, now: start })
    const interrupted = interruptRun(run, start + 60 * 1000)
    const late = resumeRun(interrupted, start + 60 * 1000 + (RESUME_WINDOW_SECONDS + 1) * 1000)
    expect(late).toEqual({ ok: false, code: 'window_closed' })
    const fresh = freshRunAfterInterrupt(interrupted, { id: 'r2', now: start + 3600 * 1000 })
    expect(fresh.limitSeconds).toBe(600)
    expect(fresh.state).toBe('running')
  })

  it('never counts an interrupted attempt as a zero', () => {
    expect(feedsCompletion('interrupted')).toBe(false)
    expect(feedsCompletion('running')).toBe(false)
    expect(feedsCompletion('submitted')).toBe(true)
  })

  it('reads remaining time from the run own start and limit', () => {
    const run = captureRun({ id: 'r1', attemptId: 'att1', baseSeconds: 100, now: start })
    expect(remainingSeconds(run, start + 40 * 1000)).toBe(60)
    expect(remainingSeconds(run, start + 200 * 1000)).toBe(0)
  })
})
