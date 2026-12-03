import { describe, expect, it } from 'vitest'
import {
  NOTICE_DEDUPE_MS,
  createOfflineTracker,
  isOfflineBody,
  isOfflineError,
  offlineWriteOutcome,
  staleNotice,
  transitionEvent,
} from '../src/platform/offline-notice'

describe('offline state', () => {
  it('reads the worker 503 body as offline', () => {
    expect(isOfflineError({ status: 503, body: { ok: false, error: 'offline' } })).toBe(true)
    expect(isOfflineBody({ ok: false, error: 'offline' })).toBe(true)
  })

  it('reads a thrown fetch error as the same state', () => {
    expect(isOfflineError(new TypeError('Failed to fetch'))).toBe(true)
  })

  it('does not read a server error or another body as offline', () => {
    expect(isOfflineError({ status: 500, body: { ok: false, error: 'offline' } })).toBe(false)
    expect(isOfflineError({ status: 503, body: { ok: false, error: 'boom' } })).toBe(false)
    expect(isOfflineError(new Error('validation'))).toBe(false)
    expect(isOfflineError(null)).toBe(false)
  })

  it('turns twenty failures on one screen into one notice and one announcement', () => {
    const tracker = createOfflineTracker()
    const results = Array.from({ length: 20 }, (_, i) => tracker.record(1000 + i * 10))
    expect(results.filter((r) => r.show)).toHaveLength(1)
    expect(results.filter((r) => r.announce)).toHaveLength(1)
    expect(results[0]?.key).toBe('pws.offline.notice')
  })

  it('shows again after the dedupe window, and again after a reset', () => {
    const tracker = createOfflineTracker()
    expect(tracker.record(0).show).toBe(true)
    expect(tracker.record(NOTICE_DEDUPE_MS).show).toBe(true)
    tracker.reset()
    expect(tracker.record(10).show).toBe(true)
  })

  it('marks a cached copy as saved data, with its time when known', () => {
    expect(staleNotice('Mon, 01 Dec 2026 21:00:00 GMT')).toEqual({
      key: 'pws.offline.savedData',
      at: 'Mon, 01 Dec 2026 21:00:00 GMT',
    })
    expect(staleNotice()).toEqual({ key: 'pws.offline.savedData' })
  })

  it('never reports an offline write as saved', () => {
    expect(offlineWriteOutcome('capture')).toEqual({
      queued: true,
      key: 'pws.offline.willSend',
      saved: false,
    })
    expect(offlineWriteOutcome('other')).toEqual({
      queued: false,
      key: 'pws.offline.writeFailed',
      saved: false,
    })
  })

  it('fires the transition event once, on the way offline only', () => {
    expect(transitionEvent(false, true)).toBe('net.offline_detected')
    expect(transitionEvent(true, true)).toBeUndefined()
    expect(transitionEvent(true, false)).toBeUndefined()
  })
})
