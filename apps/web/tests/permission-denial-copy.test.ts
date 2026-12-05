/** Denial copy table, outcome view and client view (spec 11.38, PRM-420 to PRM-429). */
import { describe, expect, it } from 'vitest'
import {
  ARABIC_PART_CAP,
  DENIAL_CODES,
  DENIAL_COPY,
  clientDenialView,
  denialBody,
  denialParts,
  ltrRun,
  missingItemParts,
  outcomeView,
  releaseGaps,
} from '@learning-hub/core/permissions/denial-copy'

const vars = { action: { en: 'open this', ar: 'فتح هذا' }, item: 'Biology notes', date: '2026-06-01' }

describe('denial copy table', () => {
  it('has one row for every denial code (PRM-420)', () => {
    for (const code of DENIAL_CODES) {
      expect(DENIAL_COPY.some((row) => row.code === code)).toBe(true)
    }
  })

  it('keeps each Arabic part within the 160 character cap (PRM-423 rule 5)', () => {
    for (const code of DENIAL_CODES) {
      const parts = denialParts(code, 'ar', { action: { en: 'a', ar: 'فتح' }, item: 'ملاحظات', date: '2026-06-01' })
      expect(parts).not.toBeNull()
      for (const part of Object.values(parts!)) {
        expect(part.length).toBeLessThanOrEqual(ARABIC_PART_CAP)
      }
    }
  })

  it('wraps ids in left-to-right isolates (Arabic copy rule)', () => {
    expect(ltrRun('abc')).toBe('⁦abc⁩')
  })

  it('shows the same text for a missing item and a denied item (PRM-421 rule 4)', () => {
    expect(missingItemParts('Biology notes', 'en')).toEqual(
      denialParts('not_shared', 'en', { action: { en: '', ar: '' }, item: 'Biology notes' }),
    )
  })

  it('reports every row as unreviewed until a reviewer records a date (release gate)', () => {
    expect(releaseGaps().length).toBeGreaterThanOrEqual(DENIAL_CODES.length)
  })

  it('returns null for an unknown code instead of a generic line (PRM-422 rule 5)', () => {
    expect(denialParts('no_such_code', 'en', vars)).toBeNull()
  })
})

describe('outcome view', () => {
  it('turns only a decision into a denial (PRM-426)', () => {
    expect(outcomeView({ kind: 'allowed' })).toEqual({ view: 'none' })
    expect(outcomeView({ kind: 'decision_denied', code: 'role_insufficient' })).toEqual({
      view: 'denial',
      code: 'role_insufficient',
    })
    expect(outcomeView({ kind: 'unavailable', reason: 'timeout' })).toEqual({ view: 'error' })
    expect(outcomeView({ kind: 'unavailable', reason: 'server_error' })).toEqual({ view: 'error' })
  })
})

describe('client denial view', () => {
  it('shows the body message and the code for an unknown code', () => {
    const body = denialBody({ code: 'future_code', lang: 'en', vars, requestId: 'req_1' })
    expect(body).toBeNull()
    const view = clientDenialView(
      { code: 'future_code', message: 'Base message.', request_id: 'req_1' },
      DENIAL_CODES,
    )
    expect(view.known).toBe(false)
    expect(view.text).toBe('Base message.')
    expect(view.code).toBe('future_code')
    expect(view.requestId).toBe('req_1')
  })

  it('builds a body with the code and request id for a known code', () => {
    const body = denialBody({ code: 'not_shared', lang: 'en', vars, requestId: 'req_2' })
    expect(body).not.toBeNull()
    expect(body!.code).toBe('not_shared')
    expect(body!.request_id).toBe('req_2')
  })
})
