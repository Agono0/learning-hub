/** @file packages/core/tests/offline-errors.test.ts — what an action does with no connection (OFS-006). */
import { describe, expect, it } from 'vitest'
import {
  decideOffline,
  outboxLabel,
  retryOnReconnect,
  shouldAnnounceFailure,
} from '../src/offlineuse/errors'

describe('decideOffline', () => {
  it('keeps a write and says it will send', () => {
    expect(decideOffline('create')).toEqual({
      outcome: 'queued',
      reasonKey: 'a16.offline.errors.willSend',
      retryOnReconnect: true,
    })
    expect(decideOffline('edit').outcome).toBe('queued')
    expect(decideOffline('delete').outcome).toBe('queued')
  })

  it('refuses a read with the reason, because there is nothing to keep', () => {
    expect(decideOffline('read')).toEqual({
      outcome: 'refused',
      reasonKey: 'a16.offline.errors.readNeedsNetwork',
      retryOnReconnect: false,
    })
  })
})

describe('outboxLabel', () => {
  it('counts what is waiting, in the singular and the plural', () => {
    expect(outboxLabel(1)).toEqual({ key: 'a16.offline.errors.oneWaiting', params: { count: 1 } })
    expect(outboxLabel(7)).toEqual({ key: 'a16.offline.errors.manyWaiting', params: { count: 7 } })
    expect(outboxLabel(-2).params.count).toBe(0)
  })
})

describe('shouldAnnounceFailure', () => {
  it('announces the first failure and not the twentieth', () => {
    expect(shouldAnnounceFailure(false)).toBe(true)
    expect(shouldAnnounceFailure(true)).toBe(false)
  })
})

describe('retryOnReconnect', () => {
  it('retries a queued write when the connection is back, and never a refused read', () => {
    expect(retryOnReconnect(decideOffline('create'), true)).toBe(true)
    expect(retryOnReconnect(decideOffline('create'), false)).toBe(false)
    expect(retryOnReconnect(decideOffline('read'), true)).toBe(false)
  })
})
