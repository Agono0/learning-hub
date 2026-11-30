/** Capture upload retry rules (spec 17.68): classification gaps, delays, state, row actions. */
import { describe, expect, it } from 'vitest'
import { appError, classifyError } from '../src/errors'
import {
  CAPTURE_MAX_ATTEMPTS,
  HIDDEN_PAUSE_MS,
  captureRetryDelayMs,
  captureShouldRetry,
  dueForAttempt,
  liveAnnouncement,
  manualRetry,
  newCaptureItem,
  recordAttemptFailure,
  recordUploaded,
  retryAllIds,
  retryPausedWhileHidden,
  rowAction,
  statusLine,
  stopAllForSignIn,
} from '../src/capture/retry'

describe('classification gaps (RTY-001)', () => {
  it('maps 429, 409 and 413 to their own codes', () => {
    expect(classifyError({ status: 429 }).code).toBe('rate_limited')
    expect(classifyError({ status: 409 }).code).toBe('conflict')
    expect(classifyError({ status: 413 }).code).toBe('too_large')
  })
  it('only rate limiting can retry', () => {
    expect(classifyError({ status: 429 }).canRetry).toBe(true)
    expect(classifyError({ status: 409 }).canRetry).toBe(false)
    expect(classifyError({ status: 413 }).canRetry).toBe(false)
  })
  it('keeps 404 without retry and 500 with retry', () => {
    expect(classifyError({ status: 404 }).canRetry).toBe(false)
    expect(classifyError({ status: 500 }).canRetry).toBe(true)
  })
  it('never puts server text in a title', () => {
    const e = classifyError({ status: 413, message: 'secret server path /srv/x' })
    expect(e.title).not.toContain('secret')
    expect(e.recovery).not.toContain('secret')
  })
  it('offline still wins', () => {
    expect(classifyError({ status: 413 }, { online: false }).code).toBe('offline')
  })
})

describe('captureRetryDelayMs', () => {
  it('doubles from 800 to the 15 s cap with no jitter at 0.5', () => {
    const d = [1, 2, 3, 4, 5, 6].map((a) => captureRetryDelayMs(a, 0.5))
    expect(d).toEqual([800, 1600, 3200, 6400, 12800, 15000])
  })
  it('jitters by at most 25 percent either way', () => {
    expect(captureRetryDelayMs(1, 0)).toBe(600)
    expect(captureRetryDelayMs(1, 0.9999)).toBeLessThanOrEqual(1000)
    expect(captureRetryDelayMs(3, 0)).toBe(2400)
  })
  it('Retry-After beats the computed delay', () => {
    expect(captureRetryDelayMs(1, 0.5, 30)).toBe(30_000)
    expect(captureRetryDelayMs(1, 0.5, 0)).toBe(800)
    expect(captureRetryDelayMs(1, 0.5, Number.NaN)).toBe(800)
  })
})

describe('captureShouldRetry', () => {
  it('never retries a POST without a client id', () => {
    expect(captureShouldRetry(appError('server'), 1, false)).toBe(false)
  })
  it('retries up to five attempts with a client id and stops on a 400', () => {
    expect(captureShouldRetry(appError('server'), 4, true)).toBe(true)
    expect(captureShouldRetry(appError('server'), CAPTURE_MAX_ATTEMPTS, true)).toBe(false)
    expect(captureShouldRetry(classifyError({ status: 400 }), 1, true)).toBe(false)
  })
})

describe('recordAttemptFailure and friends', () => {
  const base = newCaptureItem('a', 'cid-a', 1000)
  it('schedules the next attempt and counts', () => {
    const n = recordAttemptFailure(base, appError('server'), 10_000, { random: 0.5 })
    expect(n).toMatchObject({ state: 'retrying', attempts: 1, lastCode: 'server', nextAt: 10_800 })
  })
  it('uses Retry-After on a 429', () => {
    const n = recordAttemptFailure(base, appError('rate_limited'), 0, {
      random: 0.5,
      retryAfterSec: 30,
    })
    expect(n.nextAt).toBe(30_000)
  })
  it('fails after the last attempt', () => {
    let item = base
    for (let i = 0; i < CAPTURE_MAX_ATTEMPTS; i++) {
      item = recordAttemptFailure(item, appError('server'), 0, { random: 0.5 })
    }
    expect(item.state).toBe('failed')
    expect(item.attempts).toBe(CAPTURE_MAX_ATTEMPTS)
    expect(item.nextAt).toBeNull()
  })
  it('fails at once without a client id', () => {
    const item = recordAttemptFailure(newCaptureItem('b', null, 0), appError('server'), 0, {
      random: 0.5,
    })
    expect(item.state).toBe('failed')
  })
  it('a manual retry starts a fresh count', () => {
    const failed = { ...base, state: 'failed' as const, attempts: 5, lastCode: 'server' as const }
    expect(manualRetry(failed)).toMatchObject({ state: 'queued', attempts: 0, lastCode: null })
  })
  it('upload success clears the schedule', () => {
    const r = recordAttemptFailure(base, appError('server'), 0, { random: 0.5 })
    expect(recordUploaded(r)).toMatchObject({ state: 'uploaded', nextAt: null })
  })
})

describe('row actions and retry all', () => {
  const failed = (id: string, code: Parameters<typeof appError>[0], createdAt: number) => ({
    ...newCaptureItem(id, 'c', createdAt),
    state: 'failed' as const,
    lastCode: code,
  })
  it('offers Retry, Edit or sign in by code', () => {
    expect(rowAction(failed('1', 'server', 0))).toBe('retry')
    expect(rowAction(failed('1', 'validation', 0))).toBe('edit')
    expect(rowAction(failed('1', 'too_large', 0))).toBe('edit')
    expect(rowAction(failed('1', 'unauthorized', 0))).toBe('sign_in')
    expect(rowAction(failed('1', 'not_found', 0))).toBe('none')
    expect(rowAction(failed('1', 'conflict', 0))).toBe('none')
    expect(rowAction(newCaptureItem('q', 'c', 0))).toBe('none')
  })
  it('retry all picks only retryable failures, oldest first', () => {
    const items = [
      failed('late', 'server', 300),
      failed('edit', 'validation', 100),
      failed('early', 'offline', 200),
      newCaptureItem('queued', 'c', 50),
    ]
    expect(retryAllIds(items)).toEqual(['early', 'late'])
  })
  it('unauthorized stops everything unfinished and asks once', () => {
    const items = [newCaptureItem('a', 'c', 1), recordUploaded(newCaptureItem('b', 'c', 2))]
    const r = stopAllForSignIn(items)
    expect(r.showSignInBanner).toBe(true)
    expect(r.items[0]).toMatchObject({ state: 'failed', lastCode: 'unauthorized' })
    expect(r.items[1].state).toBe('uploaded')
    expect(stopAllForSignIn([r.items[1]]).showSignInBanner).toBe(false)
  })
})

describe('scheduling and the hidden pause', () => {
  it('pauses only after a minute hidden', () => {
    expect(retryPausedWhileHidden(null, 5_000_000)).toBe(false)
    expect(retryPausedWhileHidden(0, HIDDEN_PAUSE_MS)).toBe(false)
    expect(retryPausedWhileHidden(0, HIDDEN_PAUSE_MS + 1)).toBe(true)
  })
  it('lists due items oldest first and none while paused', () => {
    const a = { ...newCaptureItem('a', 'c', 20), state: 'retrying' as const, nextAt: 100 }
    const b = newCaptureItem('b', 'c', 10)
    const c = { ...newCaptureItem('c', 'c', 5), state: 'retrying' as const, nextAt: 9999 }
    expect(dueForAttempt([a, b, c], 150, null).map((i) => i.id)).toEqual(['b', 'a'])
    expect(dueForAttempt([a, b, c], 150, 0).map((i) => i.id)).toEqual(['b', 'a'])
    expect(dueForAttempt([a, b, c], 70_000, 0)).toEqual([])
  })
})

describe('status text and announcements', () => {
  it('says what is happening', () => {
    expect(statusLine(newCaptureItem('a', 'c', 0), 0)).toBe('Waiting to upload')
    const r = {
      ...newCaptureItem('a', 'c', 0),
      state: 'retrying' as const,
      attempts: 1,
      nextAt: 2000,
    }
    expect(statusLine(r, 0)).toBe('Retrying in 2 seconds (attempt 2 of 5)')
    expect(statusLine({ ...r, nextAt: 100 }, 0)).toBe('Retrying in 1 second (attempt 2 of 5)')
  })
  it('announces state changes and stays quiet on ticks', () => {
    const q = newCaptureItem('a', 'c', 0)
    const r = recordAttemptFailure(q, appError('server'), 0, { random: 0.5 })
    expect(liveAnnouncement(q, r)).toBe('Upload failed, retrying shortly.')
    expect(liveAnnouncement(r, { ...r, nextAt: 5 })).toBeNull()
    expect(
      liveAnnouncement(r, recordAttemptFailure(r, appError('server'), 0, { random: 0.5 })),
    ).toBeNull()
    expect(liveAnnouncement(r, recordUploaded(r))).toBe('Capture uploaded.')
    expect(liveAnnouncement(undefined, q)).toBe('Capture saved. Waiting to upload.')
  })
})
