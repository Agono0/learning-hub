/**
 * What a failed load of a public page tells the visitor (#2840).
 *
 * Only a 403 is a refusal and only a missing page is "gone". A server fault, a rate limit, a
 * timeout or no network says nothing about the page, so it must never read as "taken down".
 */
import { describe, expect, it } from 'vitest'
import { HubApiError } from '@/lib/transport'
import { refusalFor } from '@/components/public/Reader'

describe('refusalFor', () => {
  it('keeps the two answers that are about the page', () => {
    expect(refusalFor(new HubApiError(403, 'forbidden'))).toBe('denied')
    expect(refusalFor(new HubApiError(404, 'not found'))).toBe('gone')
    expect(refusalFor(new HubApiError(410, 'gone'))).toBe('gone')
  })

  it('does not call a server or network fault a taken-down page', () => {
    for (const status of [500, 502, 503, 429, 408]) {
      expect(refusalFor(new HubApiError(status, 'x'))).toBe('unavailable')
    }
    expect(refusalFor(new TypeError('Failed to fetch'))).toBe('unavailable')
  })
})
