import { describe, expect, it } from 'vitest'
import {
  SHARE_INTAKE_MAX_TEXT,
  classifyShareFailure,
  failedBadge,
  findLinkInText,
  isRetryableShareFailure,
  parseShare,
} from '../src/capture'

describe('parseShare', () => {
  it('uses the url value and strips tracking', () => {
    const r = parseShare({ title: 'Post', url: 'https://a.com/x?utm_source=t' })
    expect(r).toEqual({
      ok: true,
      capture: {
        text: 'Post',
        sourceUrl: 'https://a.com/x',
        sourceTitle: 'Post',
        tags: ['shared'],
        truncated: false,
      },
    })
  })
  it('finds a link inside text when url is empty (Android)', () => {
    const r = parseShare({ text: 'Worth reading https://a.com/y.' })
    expect(r.ok && r.capture.sourceUrl).toBe('https://a.com/y')
    expect(r.ok && r.capture.text).toBe('Worth reading https://a.com/y.')
  })
  it('keeps the link as text when the share is only a link', () => {
    const r = parseShare({ text: 'https://a.com/z' })
    expect(r.ok && r.capture.text).toBe('https://a.com/z')
  })
  it('refuses a blocked url and an empty share', () => {
    expect(parseShare({ url: 'javascript:alert(1)' })).toEqual({ ok: false, reason: 'blocked_url' })
    expect(parseShare({ title: '  ', text: '', url: '' })).toEqual({ ok: false, reason: 'empty' })
  })
  it('cuts long text and flags it', () => {
    const r = parseShare({ text: 'a'.repeat(SHARE_INTAKE_MAX_TEXT + 5) })
    expect(r.ok && r.capture.text.length).toBe(SHARE_INTAKE_MAX_TEXT)
    expect(r.ok && r.capture.truncated).toBe(true)
  })
})

describe('findLinkInText', () => {
  it('returns null without a link and trims punctuation', () => {
    expect(findLinkInText('no link')).toBeNull()
    expect(findLinkInText('see (https://a.com/p), ok')).toBe('https://a.com/p')
  })
})

describe('share failures', () => {
  it('maps statuses and offline', () => {
    expect(classifyShareFailure({ offline: true })).toBe('offline')
    expect(classifyShareFailure({ status: 413 })).toBe('too_large')
    expect(classifyShareFailure({ status: 415 })).toBe('unsupported_type')
    expect(classifyShareFailure({ status: 502 })).toBe('server_error')
  })
  it('retries only offline and server errors', () => {
    expect(isRetryableShareFailure('offline')).toBe(true)
    expect(isRetryableShareFailure('too_large')).toBe(false)
    expect(isRetryableShareFailure('blocked_url')).toBe(false)
  })
  it('caps the badge at 9+', () => {
    expect(failedBadge(0)).toBe('')
    expect(failedBadge(3)).toBe('3')
    expect(failedBadge(12)).toBe('9+')
  })
})
