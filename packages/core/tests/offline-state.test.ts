/**
 * Spec 16.74 PWS-004 rules 3 to 5: the two shapes of an offline answer are one state, the state speaks
 * once per screen rather than once per request, and a cached copy is marked as saved data.
 */
import { describe, expect, it } from 'vitest'
import {
  initialOfflineState,
  isOfflineError,
  reduceOffline,
  type OfflineState,
} from '../src/platform/offline-state'

function run(events: Array<Parameters<typeof reduceOffline>[1]>): {
  state: OfflineState
  notices: number
  announcements: number
} {
  let state = initialOfflineState()
  let notices = 0
  let announcements = 0
  for (const event of events) {
    const step = reduceOffline(state, event)
    state = step.state
    if (step.effects.notice) notices += 1
    if (step.effects.announce) announcements += 1
  }
  return { state, notices, announcements }
}

describe('isOfflineError', () => {
  it('recognizes the worker answer, status 503 with error offline', () => {
    expect(isOfflineError({ status: 503, error: 'offline' })).toBe(true)
  })

  it('does not treat a plain 503 as offline', () => {
    expect(isOfflineError({ status: 503 })).toBe(false)
    expect(isOfflineError({ status: 503, error: 'internal' })).toBe(false)
  })

  it('recognizes a thrown fetch error', () => {
    expect(isOfflineError(new TypeError('Failed to fetch'))).toBe(true)
  })

  it('ignores anything else', () => {
    expect(isOfflineError(null)).toBe(false)
    expect(isOfflineError(undefined)).toBe(false)
    expect(isOfflineError('offline')).toBe(false)
    expect(isOfflineError(new Error('boom'))).toBe(false)
    expect(isOfflineError({ status: 200 })).toBe(false)
  })

  it('honours a caller that has already decided', () => {
    expect(isOfflineError({ status: 0, offline: true })).toBe(true)
  })
})

describe('reduceOffline', () => {
  it('gives one notice and one announcement for twenty failures on one screen', () => {
    const events = Array.from({ length: 20 }, () => ({ type: 'failure' as const, at: 1000 }))
    const { state, notices, announcements } = run(events)
    expect(state.offline).toBe(true)
    expect(state.failures).toBe(20)
    expect(notices).toBe(1)
    expect(announcements).toBe(1)
  })

  it('marks a cached copy as saved data and keeps the time it was cached', () => {
    const step = reduceOffline(initialOfflineState(), { type: 'failure', at: 5000, cachedAt: 4000 })
    expect(step.state.showingSavedData).toBe(true)
    expect(step.state.cachedAt).toBe(4000)
    expect(step.effects.markSavedData).toBe(true)
  })

  it('does not mark saved data when the failure had no cache behind it', () => {
    const step = reduceOffline(initialOfflineState(), { type: 'failure', at: 5000 })
    expect(step.state.showingSavedData).toBe(false)
    expect(step.effects.markSavedData).toBe(false)
  })

  it('goes back online on a success and clears everything', () => {
    const offline = run([{ type: 'failure', at: 1 }]).state
    const step = reduceOffline(offline, { type: 'success' })
    expect(step.state).toEqual(initialOfflineState())
    expect(step.effects).toEqual({ notice: false, announce: false, markSavedData: false })
  })

  it('announces again after a drop, a recovery and a second drop', () => {
    const { notices, announcements, state } = run([
      { type: 'failure', at: 1 },
      { type: 'success' },
      { type: 'failure', at: 2 },
    ])
    expect(notices).toBe(2)
    expect(announcements).toBe(2)
    expect(state.offline).toBe(true)
  })

  it('hides the notice on dismiss without claiming the connection is back', () => {
    const offline = run([{ type: 'failure', at: 1 }]).state
    const step = reduceOffline(offline, { type: 'dismissed' })
    expect(step.state.noticeShown).toBe(false)
    expect(step.state.offline).toBe(true)
    const again = reduceOffline(step.state, { type: 'failure', at: 2 })
    expect(again.effects.notice).toBe(false)
  })
})
