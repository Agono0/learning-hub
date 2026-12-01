/** Reconnect behaviour (spec 08 file 23, AMB-2301). */
import { describe, expect, it } from 'vitest'
import {
  ATTENTION_AFTER_FAILURES,
  FLUSH_GAP_MS,
  afterFailure,
  flushNotice,
  flushOrder,
  reconnected,
  resolvePlanConflict,
  rewritesSyncedRecords,
} from '../src/focus/offline/reconnect'

describe('detecting a reconnect', () => {
  it('trusts a request that worked, not the browser flag', () => {
    expect(reconnected(true, false)).toBe(true)
    expect(reconnected(false, true)).toBe(false)
  })

  it('flushes oldest first, one at a time, with a gap', () => {
    expect(
      flushOrder([{ createdAtMs: 3 }, { createdAtMs: 1 }, { createdAtMs: 2 }]).map(
        (i) => i.createdAtMs,
      ),
    ).toEqual([1, 2, 3])
    expect(FLUSH_GAP_MS).toBe(200)
  })
})

describe('what the user sees', () => {
  it('says nothing during a session and one line after it', () => {
    expect(flushNotice({ duringSession: true, syncedCount: 4, alreadyShown: false })).toBeNull()
    expect(flushNotice({ duringSession: false, syncedCount: 1, alreadyShown: false })).toBe(
      '1 item synced.',
    )
    expect(flushNotice({ duringSession: false, syncedCount: 3, alreadyShown: false })).toBe(
      '3 items synced.',
    )
    expect(flushNotice({ duringSession: false, syncedCount: 3, alreadyShown: true })).toBeNull()
  })
})

describe('failures and conflicts', () => {
  it('keeps the item queued and asks for attention at the third failure', () => {
    expect(ATTENTION_AFTER_FAILURES).toBe(3)
    expect(afterFailure(0)).toEqual({ queued: true, failures: 1, needsAttention: false })
    expect(afterFailure(2)).toEqual({ queued: true, failures: 3, needsAttention: true })
  })

  it('adds the offline minutes and keeps the remote plan edit', () => {
    const resolved = resolvePlanConflict({ localMinutes: 10, remoteMinutes: 25 })
    expect(resolved.minutes).toBe(35)
    expect(resolved.kept).toBe('remote')
    expect(resolved.historyNote).toMatch(/offline/)
  })

  it('never rewrites what already synced', () => {
    expect(rewritesSyncedRecords()).toBe(false)
  })
})
