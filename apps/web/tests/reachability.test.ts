import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { bannerMessage, isDegraded, nextReachability } from '@/lib/reachability'

/** The words the pill ends up showing, resolved the way the component resolves them. */
function said(state: Parameters<typeof bannerMessage>[0], pending: number, locale = 'en') {
  const line = bannerMessage(state, pending)
  if (!line) return null
  const { t } = createTranslator(locale)
  return line.count === undefined ? t(line.key) : t(line.key, { count: line.count })
}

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

  it('names the catalog line, and the count when the line needs one', () => {
    expect(bannerMessage('online', 0)).toBeNull()
    expect(bannerMessage('offline', 0)).toEqual({ key: 'reachabilityBanner.offline' })
    expect(bannerMessage('unreachable', 0)).toEqual({ key: 'reachabilityBanner.unreachable' })
    expect(bannerMessage('offline', 1)).toEqual({
      key: 'reachabilityBanner.offline.waiting',
      count: 1,
    })
    expect(bannerMessage('unreachable', 3)).toEqual({
      key: 'reachabilityBanner.unreachable.waiting',
      count: 3,
    })
    expect(bannerMessage('online', 2)).toEqual({ key: 'reachabilityBanner.sending', count: 2 })
  })

  it('the line says what happens to work, not just that the network is down', () => {
    expect(said('offline', 0)).toContain('Changes will not save')
    expect(said('unreachable', 0)).toContain('Changes will not save')
    // A save attempted while degraded is lost: nothing on the default write path keeps it.
    // `sendOrQueue` is the only code that would, and it has no production caller.
    expect(said('offline', 0)).not.toContain('Saves are kept')
    expect(said('unreachable', 0)).not.toContain('Saves are kept')
    expect(said('offline', 1)).toContain('1 change is waiting')
    expect(said('offline', 3)).toContain('3 changes are waiting')
    expect(said('online', 2)).toContain('Sending 2 waiting changes')
  })
})
