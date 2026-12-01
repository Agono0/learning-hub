/**
 * @file packages/core/tests/deep-link-validate.test.ts
 * @description Unknown, malformed and foreign links (spec 16.12 DPL-005).
 *
 * The cases follow the rules in order: a good link is ok, another host is foreign rather than broken, a
 * link that is not a URL at all is malformed, and a link to something the map does not know is its own
 * verdict so the app can land on the nearest parent instead of a blank screen.
 */

import { describe, expect, it } from 'vitest'
import { validateLink } from '../src/deep-links/validate'

const BASE = 'https://hub.example.test'

describe('DPL-005 unknown, malformed and foreign links', () => {
  it('accepts a link the map knows on our own host', () => {
    expect(validateLink(BASE, `${BASE}/pages/p-1`)).toBe('ok')
    expect(validateLink(BASE, `${BASE}/settings`)).toBe('ok')
  })

  it('calls another host foreign, not broken', () => {
    expect(validateLink(BASE, 'https://other.test/pages/p-1')).toBe('foreign')
  })

  it('calls a non URL malformed', () => {
    expect(validateLink(BASE, 'nonsense')).toBe('malformed')
    expect(validateLink(BASE, 'mailto:someone@example.test')).toBe('malformed')
  })

  it('gives an unknown target its own verdict', () => {
    expect(validateLink(BASE, `${BASE}/invoices/1`)).toBe('unknown_target')
    expect(validateLink(BASE, `${BASE}/pages/p-1/extra`)).toBe('unknown_target')
  })
})
