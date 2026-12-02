import { describe, expect, it } from 'vitest'
import { isDegraded, nextReachability } from '@/lib/reachability'

/**
 * `navigator.onLine` is not the same question as "can we reach the server": a captive
 * portal and a dead dev server both report online. These pin the state machine that
 * combines the browser's flag with what the last request actually did.
 */
describe('reachability', () => {
  it('a browser offline event wins over a stale success', () => {
    expect(nextReachability('online', { type: 'browser-offline' })).toBe('offline')
    expect(nextReachability('unreachable', { type: 'browser-offline' })).toBe('offline')
  })

  it('coming back online does not claim the server answers', () => {
    // From offline we have no evidence about the server yet, so we are unreachable until
    // a request comes back.
    expect(nextReachability('offline', { type: 'browser-online' })).toBe('unreachable')
    expect(nextReachability('online', { type: 'browser-online' })).toBe('online')
  })

  it('a failed request is unreachable even while the browser says online', () => {
    expect(nextReachability('online', { type: 'request-unreachable' })).toBe('unreachable')
  })

  it('any answer at all proves the server is there', () => {
    expect(nextReachability('unreachable', { type: 'request-succeeded' })).toBe('online')
    expect(nextReachability('offline', { type: 'request-succeeded' })).toBe('online')
  })

  it('only the online state is quiet', () => {
    expect(isDegraded('online')).toBe(false)
    expect(isDegraded('offline')).toBe(true)
    expect(isDegraded('unreachable')).toBe(true)
  })
})
