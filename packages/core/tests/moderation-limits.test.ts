/** Social limits: the 21st question, the half limit for a new account, links and duplicates. */
import { describe, expect, it } from 'vitest'
import {
  HOURLY_LIMITS,
  NEW_ACCOUNT_MS,
  WINDOW_MS,
  checkDuplicate,
  checkLimit,
  checkLinks,
  contentHash,
  countLinks,
  liftActive,
  liftUntil,
  limitFor,
  validLiftReason,
} from '../src/moderation'

const NOW = Date.UTC(2026, 11, 1, 9, 0)
const OLD = NEW_ACCOUNT_MS * 10

describe('limitFor', () => {
  it('halves every limit for an account younger than a day', () => {
    expect(limitFor('question', OLD)).toBe(20)
    expect(limitFor('question', NEW_ACCOUNT_MS - 1)).toBe(10)
    expect(limitFor('report', NEW_ACCOUNT_MS - 1)).toBe(5)
    expect(limitFor('publish', 0)).toBe(5)
  })
})

describe('checkLimit', () => {
  it('lets the 20th question through and refuses the 21st with the reset time', () => {
    const windowStart = NOW
    expect(checkLimit({ action: 'question', used: 19, accountAgeMs: OLD, windowStart })).toEqual({
      ok: true,
    })
    expect(checkLimit({ action: 'question', used: 20, accountAgeMs: OLD, windowStart })).toEqual({
      ok: false,
      error: {
        code: 'limit_hit',
        limit: 20,
        windowMs: WINDOW_MS,
        resetsAt: windowStart + WINDOW_MS,
      },
    })
  })

  it('refuses a new account at half the limit', () => {
    const res = checkLimit({ action: 'question', used: 10, accountAgeMs: 1000, windowStart: NOW })
    expect(res.ok).toBe(false)
    if (!res.ok) expect(res.error).toMatchObject({ limit: 10 })
  })

  it('keeps the hourly table as the spec states it', () => {
    expect(HOURLY_LIMITS).toEqual({
      question: 20,
      answer: 40,
      publish: 10,
      join_request: 20,
      report: 10,
    })
  })
})

describe('links', () => {
  it('counts links and refuses more than three with the count', () => {
    expect(countLinks('see https://a.example and http://b.example')).toBe(2)
    expect(checkLinks('https://a.example')).toEqual({ ok: true })
    const many = 'https://a.example https://b.example https://c.example https://d.example'
    expect(checkLinks(many)).toEqual({
      ok: false,
      error: { code: 'too_many_links', count: 4, limit: 3 },
    })
  })
})

describe('duplicates', () => {
  it('catches the same text through its hash and points at the first item', () => {
    const seen = [{ hash: contentHash('Buy   now'), itemKey: 'm1' }]
    expect(checkDuplicate(' buy now ', seen)).toEqual({
      ok: false,
      error: { code: 'duplicate', firstItem: 'm1' },
    })
    expect(checkDuplicate('something else', seen)).toEqual({ ok: true })
  })
})

describe('lifts', () => {
  it('lasts 24 hours and needs a reason', () => {
    expect(liftActive(liftUntil(NOW), NOW + 1)).toBe(true)
    expect(liftActive(liftUntil(NOW), NOW + 24 * 3_600_000)).toBe(false)
    expect(validLiftReason('  ')).toBe(false)
    expect(validLiftReason('shared one message twice by mistake')).toBe(true)
  })
})
