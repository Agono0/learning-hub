/**
 * A 403 that is about the seat is not a failure (#7592).
 *
 * A member's own settings page calls six endpoints that admit no member session, and every panel
 * they feed drew a red "something failed" with a retry that answered the same 403. This pins the
 * two things the fix rests on: which codes count as a seat refusal, and that both sentences exist
 * in both languages rather than reaching a member as `s4.failure.seat.ownerOnly`.
 */
import { describe, expect, it } from 'vitest'
import { createTranslator, ensureCatalog } from '@learning-hub/core/i18n/index'
import { loadFailureNotice } from '@/lib/load-failure'
import { seatRefusalKey, seatRefusalOf } from '@/lib/seat-refusal'

/** The shape `throwForStatus` builds (`HubApiError`): a status and the server's code. */
const denial = (code: string, status = 403) =>
  Object.assign(new Error('Not allowed'), { status, code })

describe('a 403 that is about the seat', () => {
  it('reads the two seat codes, and leaves every other refusal a failure', () => {
    expect(seatRefusalOf(denial('not_owner'))).toBe('owner')
    expect(seatRefusalOf(denial('capability_missing'))).toBe('capability')
    // A workspace mismatch is a bug in the request, not a boundary: it keeps the failure words.
    expect(seatRefusalOf(denial('wrong_workspace'))).toBeNull()
    // The status decides: a 500 carrying a seat code is still a server failure.
    expect(seatRefusalOf(denial('not_owner', 500))).toBeNull()
    expect(seatRefusalOf(new Error('plain'))).toBeNull()
  })

  it('resolves both sentences in English and in Arabic, translated rather than falling back', async () => {
    await ensureCatalog('ar')
    const en = createTranslator('en').t
    const ar = createTranslator('ar').t
    for (const refusal of ['owner', 'capability'] as const) {
      const key = seatRefusalKey(refusal)
      expect(en(key, { what: 'your settings' }), key).not.toBe(key)
      expect(ar(key, { what: 'إعداداتك' }), key).not.toBe(key)
      expect(ar(key, { what: 'إعداداتك' }), key).not.toBe(en(key, { what: 'your settings' }))
    }
  })

  it('gives a seat refusal no retry, a neutral tone and no dotted key', () => {
    const notice = loadFailureNotice(denial('not_owner'), { what: 'failure.what.settings' })
    expect(notice.canRetry).toBe(false)
    expect(notice.tone).toBe('neutral')
    expect(notice.title).toContain('workspace owner')
    expect(notice.title).toContain('your settings')
    expect(notice.title).not.toContain('failure.what')
  })
})
