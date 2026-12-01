/** The transport raises one event when the server says there is no usable owner session. */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AUTH_REQUIRED_EVENT, HubApiError, throwForStatus } from '@/lib/transport'

describe('401 sign-in codes', () => {
  afterEach(() => vi.unstubAllGlobals())

  function stubWindow() {
    const events: string[] = []
    vi.stubGlobal('window', { dispatchEvent: (e: Event) => events.push(e.type) })
    return events
  }

  it('fires the auth-required event and keeps the code on the error', () => {
    const events = stubWindow()
    let caught: unknown
    try {
      throwForStatus(401, JSON.stringify({ error: 'Sign in to continue', code: 'auth_required' }))
    } catch (e) {
      caught = e
    }
    expect(caught).toBeInstanceOf(HubApiError)
    expect((caught as HubApiError).code).toBe('auth_required')
    expect(events).toEqual([AUTH_REQUIRED_EVENT])
  })

  it('stays quiet for a 401 that is not a sign-in code and for other statuses', () => {
    const events = stubWindow()
    for (const [status, body] of [
      [401, { error: 'Step-up needed', code: 'step_up_required' }],
      [403, { error: 'Not allowed', code: 'not_owner' }],
      [500, { error: 'Internal error' }],
    ] as const) {
      expect(() => throwForStatus(status, JSON.stringify(body))).toThrow(HubApiError)
    }
    expect(events).toEqual([])
  })
})
