import { describe, expect, it } from 'vitest'
import { isSameCaptureUrl, normalizeCaptureUrl, pickClipUrl } from '../src/capture'

describe('normalizeCaptureUrl', () => {
  it('removes tracking parameters and sorts the rest', () => {
    expect(normalizeCaptureUrl('https://Example.com/a?utm_source=x&b=2&a=1&fbclid=z')).toBe(
      'https://example.com/a?a=1&b=2',
    )
  })
  it('drops default ports, credentials and #top', () => {
    expect(normalizeCaptureUrl('https://user:pw@example.com:443/p#top')).toBe(
      'https://example.com/p',
    )
    expect(normalizeCaptureUrl('http://example.com:80/p')).toBe('http://example.com/p')
  })
  it('keeps a real fragment and a non-default port', () => {
    expect(normalizeCaptureUrl('https://example.com:8443/p#sec-2')).toBe(
      'https://example.com:8443/p#sec-2',
    )
  })
  it('rejects non-web input', () => {
    for (const bad of ['javascript:alert(1)', 'file:///etc/passwd', 'not a url', '/relative', '']) {
      expect(normalizeCaptureUrl(bad)).toBeNull()
    }
  })
  it('keeps a percent-encoded Arabic path in its encoded form', () => {
    const out = normalizeCaptureUrl('https://example.com/مرحبا?utm_medium=x')
    expect(out).toBe('https://example.com/%D9%85%D8%B1%D8%AD%D8%A8%D8%A7')
  })
})

describe('isSameCaptureUrl', () => {
  it('treats normalization-only differences as the same page', () => {
    expect(
      isSameCaptureUrl('https://a.com/x?b=1&a=2&utm_campaign=q', 'https://A.com:443/x?a=2&b=1'),
    ).toBe(true)
  })
  it('does not match different pages or invalid input', () => {
    expect(isSameCaptureUrl('https://a.com/x', 'https://a.com/y')).toBe(false)
    expect(isSameCaptureUrl('nope', 'nope')).toBe(false)
  })
})

describe('pickClipUrl', () => {
  it('prefers a same-site canonical link', () => {
    expect(pickClipUrl('https://www.site.com/a?utm_x=1', '/canonical-a')).toBe(
      'https://www.site.com/canonical-a',
    )
  })
  it('ignores a canonical on another site', () => {
    expect(pickClipUrl('https://site.com/a', 'https://evil.net/a')).toBe('https://site.com/a')
  })
  it('ignores the canonical when the setting is off', () => {
    expect(pickClipUrl('https://site.com/a', 'https://site.com/b', false)).toBe(
      'https://site.com/a',
    )
  })
  it('returns null for a non-web tab', () => {
    expect(pickClipUrl('chrome://extensions', null)).toBeNull()
  })
})
