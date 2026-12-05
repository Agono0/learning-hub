import { describe, expect, it } from 'vitest'
import {
  PLAN_REQUEST_TTL_DAYS,
  canSeeRequest,
  cleanText,
  decideAsk,
  decideOutcome,
  isExpired,
  isMoot,
  memberAskNotice,
  ownerPriceNotice,
  NO_PRICE_FACTS,
} from '../src/billing/plan-requests'

const NOW = '2026-12-01T10:00:00.000Z'
const base = {
  limitKey: 'hosted_storage_bytes',
  reason: 'need space',
  planTo: 'paid',
  currentPlan: 'free',
  existingOpen: null,
  now: NOW,
}

describe('decideAsk (PLC-001)', () => {
  it('creates, with an expiry the stated number of days out', () => {
    const d = decideAsk(base)
    expect(d).toMatchObject({ ok: true, action: 'create', reason: 'need space' })
    if (d.ok)
      expect(Date.parse(d.expiresAt) - Date.parse(NOW)).toBe(PLAN_REQUEST_TTL_DAYS * 86_400_000)
  })
  it('updates when an open ask exists for the same limit (rule 4)', () => {
    expect(decideAsk({ ...base, existingOpen: { id: 'r1' } })).toMatchObject({
      ok: true,
      action: 'update',
    })
  })
  it('refuses unknown limits, unknown plans, same plan, empty and long reasons', () => {
    expect(decideAsk({ ...base, limitKey: 'nope' })).toMatchObject({
      ok: false,
      code: 'unknown_limit',
    })
    expect(decideAsk({ ...base, planTo: 'gold' })).toMatchObject({
      ok: false,
      code: 'unknown_plan',
    })
    expect(decideAsk({ ...base, currentPlan: 'paid' })).toMatchObject({
      ok: false,
      code: 'not_an_upgrade',
    })
    expect(decideAsk({ ...base, reason: '  \u202e ' })).toMatchObject({
      ok: false,
      code: 'reason_required',
    })
    expect(decideAsk({ ...base, reason: 'x'.repeat(400) })).toMatchObject({
      ok: false,
      code: 'reason_too_long',
    })
  })
  it('strips control and bidi override characters', () => {
    expect(cleanText('a\u202eb\n\tc')).toBe('a b c')
  })
})

describe('decideOutcome (PLC-002)', () => {
  const open = { state: 'open' as const, memberId: 'm1' }
  it('needs a note to decline, not to approve', () => {
    expect(
      decideOutcome({ request: open, deciderId: 'o', outcome: 'decline', note: '' }),
    ).toMatchObject({ ok: false, code: 'note_required' })
    expect(
      decideOutcome({
        request: open,
        deciderId: 'o',
        outcome: 'decline',
        note: 'not this quarter',
      }),
    ).toEqual({ ok: true, note: 'not this quarter' })
    expect(
      decideOutcome({ request: open, deciderId: 'o', outcome: 'approve', note: null }),
    ).toEqual({ ok: true, note: null })
  })
  it('refuses a request that is no longer open', () => {
    for (const state of ['approved', 'declined', 'expired', 'moot'] as const) {
      expect(
        decideOutcome({
          request: { ...open, state },
          deciderId: 'o',
          outcome: 'approve',
          note: null,
        }),
      ).toMatchObject({ ok: false, code: 'not_open' })
    }
  })
})

describe('expiry, moot and visibility', () => {
  it('expires at the stated time', () => {
    const r = { state: 'open' as const, expiresAt: NOW }
    expect(isExpired(r, NOW)).toBe(true)
    expect(isExpired(r, '2026-12-01T09:59:59.000Z')).toBe(false)
    expect(isExpired({ ...r, state: 'approved' }, NOW)).toBe(false)
  })
  it('is moot when the limit no longer bites', () => {
    const r = { state: 'open' as const, limitKey: 'published_pages' }
    expect(isMoot(r, new Set())).toBe(true)
    expect(isMoot(r, new Set(['published_pages']))).toBe(false)
  })
  it('lets deciders see all and a member see only their own (PLC-003 rule 4)', () => {
    const request = { memberId: 'm1' }
    expect(canSeeRequest({ viewerId: 'o', viewerCanDecide: true, request })).toBe(true)
    expect(canSeeRequest({ viewerId: 'm1', viewerCanDecide: false, request })).toBe(true)
    expect(canSeeRequest({ viewerId: 'm2', viewerCanDecide: false, request })).toBe(false)
  })
  it('promises nothing and never invents a price', () => {
    expect(memberAskNotice().text).toMatch(/owner decides/)
    expect(ownerPriceNotice(NO_PRICE_FACTS).text).toMatch(/No price is available/)
    expect(ownerPriceNotice({ ...NO_PRICE_FACTS, priceDifferenceMinor: 500 }).text).toMatch(
      /can change/,
    )
  })
})
