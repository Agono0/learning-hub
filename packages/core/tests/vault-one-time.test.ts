import { describe, expect, it } from 'vitest'
import {
  DEFAULT_EXPIRY,
  DEFAULT_READ_LIMIT,
  EXPIRY_CHOICES,
  EXPIRY_MS,
  READ_LIMIT_CHOICES,
  buildOneTimeLink,
  claimRead,
  createOneTimeHeader,
  creatorReadStatus,
  displayTitle,
  oneTimeReadRecord,
  oneTimeState,
  parseOneTimeLink,
  remainingReads,
  revokeOneTime,
  searchableFields,
  servicePartCarriesKey,
} from '../src/private-vault/one-time'

const NOW = new Date('2026-12-01T12:00:00.000Z')
const LATER = new Date('2026-12-01T12:00:01.000Z')

function header(
  limit: 1 | 3 | 'unlimited' = 1,
  expiry: 'one_hour' | 'one_day' | 'seven_days' = 'one_day',
) {
  return createOneTimeHeader({ itemId: 'itm_1', readLimit: limit, expiry, now: NOW })
}

describe('a one time secret and its header (ENC-540)', () => {
  it('starts with one read, a one day expiry, no reads and no title', () => {
    const h = header()
    expect(h.readLimit).toBe(DEFAULT_READ_LIMIT)
    expect(DEFAULT_EXPIRY).toBe('one_day')
    expect(h.readCount).toBe(0)
    expect(h.title).toBeNull()
    expect(h.expiresAt).toBe('2026-12-02T12:00:00.000Z')
    expect(displayTitle(h)).toEqual({ title: null, placeholder: true })
  })

  it('offers exactly one, three and unlimited reads', () => {
    expect(READ_LIMIT_CHOICES).toEqual([1, 3, 'unlimited'])
  })

  it('refuses a limit or an expiry that is not offered', () => {
    expect(() => createOneTimeHeader({ itemId: 'x', now: NOW, readLimit: 5 as never })).toThrow(
      'bad_read_limit',
    )
    expect(() =>
      createOneTimeHeader({ itemId: 'x', now: NOW, expiry: 'one_year' as never }),
    ).toThrow('bad_expiry')
  })

  it('is not searchable', () => {
    expect(searchableFields()).toEqual([])
  })

  it('shows the creator name once the item is named', () => {
    const named = { ...header(), title: 'Handover password' }
    expect(displayTitle(named)).toEqual({ title: 'Handover password', placeholder: false })
  })
})

describe('expiry choices (ENC-541 rule 5, ENC-544)', () => {
  it('offers one hour, one day and seven days with one day as the default', () => {
    expect(EXPIRY_CHOICES).toEqual(['one_hour', 'one_day', 'seven_days'])
    expect(EXPIRY_MS.one_hour).toBe(3_600_000)
    expect(EXPIRY_MS.one_day).toBe(86_400_000)
    expect(EXPIRY_MS.seven_days).toBe(604_800_000)
    expect(DEFAULT_EXPIRY).toBe('one_day')
  })

  it('is expired at the expiry instant and active a millisecond before', () => {
    const h = header()
    const at = new Date(h.expiresAt)
    expect(oneTimeState(h, new Date(at.getTime() - 1))).toBe('active')
    expect(oneTimeState(h, at)).toBe('expired')
    expect(remainingReads(h, at)).toBe(0)
  })
})

describe('claiming a read (ENC-542)', () => {
  it('counts the read before anything is decrypted and marks the last one used', () => {
    const first = claimRead(header(), NOW)
    expect(first.ok).toBe(true)
    expect(first.header?.readCount).toBe(1)
    expect(first.header?.usedAt).toBe(NOW.toISOString())
    expect(oneTimeState(first.header!, NOW)).toBe('used')
  })

  it('gives three reads for a limit of three and then refuses', () => {
    let h = header(3)
    for (let i = 1; i <= 3; i += 1) {
      const claim = claimRead(h, NOW)
      expect(claim.ok).toBe(true)
      h = claim.header!
      expect(h.readCount).toBe(i)
      expect(remainingReads(h, NOW)).toBe(3 - i)
    }
    const refused = claimRead(h, NOW)
    expect(refused.ok).toBe(false)
    expect(refused.refusal).toBe('used')
    expect(refused.header).toBeNull()
  })

  it('never runs out when the limit is unlimited', () => {
    let h = header('unlimited')
    for (let i = 0; i < 50; i += 1) {
      const claim = claimRead(h, NOW)
      expect(claim.ok).toBe(true)
      h = claim.header!
    }
    expect(h.readCount).toBe(50)
    expect(h.usedAt).toBeNull()
    expect(remainingReads(h, NOW)).toBe('unlimited')
  })

  it('gives one success and one refusal when two reads race on the last read', () => {
    // The service keeps the header and applies a claim only if readCount has not moved under it.
    let stored = header(1)
    const claimOnService = (now: Date): boolean => {
      const seen = stored
      const result = claimRead(seen, now)
      if (!result.ok) return false
      if (stored.readCount !== seen.readCount) return false
      stored = result.header!
      return true
    }
    const first = claimOnService(NOW)
    const second = claimOnService(LATER)
    expect([first, second]).toEqual([true, false])
    expect(stored.readCount).toBe(1)
    expect(claimRead(stored, LATER).refusal).toBe('used')
  })

  it('refuses an expired or revoked secret', () => {
    const expired = header()
    expect(claimRead(expired, new Date(expired.expiresAt)).refusal).toBe('expired')
    const revoked = revokeOneTime(header(), NOW)
    expect(claimRead(revoked, NOW).refusal).toBe('revoked')
    expect(oneTimeState(revoked, NOW)).toBe('revoked')
  })
})

describe('revoking the link (ENC-541 rule 4)', () => {
  it('records the time once and keeps the first time', () => {
    const once = revokeOneTime(header(), NOW)
    expect(once.revokedAt).toBe(NOW.toISOString())
    expect(revokeOneTime(once, LATER).revokedAt).toBe(NOW.toISOString())
  })
})

describe('what a read records (ENC-543)', () => {
  it('holds a time and nothing else', () => {
    expect(oneTimeReadRecord(NOW)).toEqual({ readAt: NOW.toISOString() })
  })

  it('cannot be given a reader identity', () => {
    const record = oneTimeReadRecord(NOW)
    expect(Object.keys(record)).toEqual(['readAt'])
    // @ts-expect-error a read record has no reader field, by design (ENC-543 rule 6)
    const reader = record.readerId
    expect(reader).toBeUndefined()
  })

  it('shows the creator the time and the count and no name', () => {
    const h = claimRead(header(3), NOW).header!
    expect(creatorReadStatus(h, null)).toEqual({ read: false, readAt: null, count: 1 })
    const status = creatorReadStatus(h, oneTimeReadRecord(LATER))
    expect(status).toEqual({ read: true, readAt: LATER.toISOString(), count: 1 })
    expect(JSON.stringify(status)).not.toContain('usr_')
  })
})

describe('the link (ENC-541)', () => {
  it('carries the key only after the fragment marker', () => {
    const link = buildOneTimeLink('https://app.example.com/', 'itm_1', 'WRAPPEDKEY')
    expect(link).toBe('https://app.example.com/s/itm_1#WRAPPEDKEY')
    const parsed = parseOneTimeLink(link)!
    expect(parsed.itemId).toBe('itm_1')
    expect(parsed.fragment).toBe('WRAPPEDKEY')
    expect(parsed.servicePart).toBe('https://app.example.com/s/itm_1')
    expect(parsed.servicePart).not.toContain('WRAPPEDKEY')
    expect(servicePartCarriesKey(link)).toBe(false)
  })

  it('flags a hand built link that puts the key in the query', () => {
    expect(servicePartCarriesKey('https://app.example.com/s/itm_1?key=WRAPPEDKEY')).toBe(true)
    expect(servicePartCarriesKey('https://app.example.com/s/itm_1')).toBe(false)
  })

  it('refuses to build a link with no key and reads a link with no fragment', () => {
    expect(() => buildOneTimeLink('https://app.example.com', 'itm_1', '')).toThrow(
      'missing_fragment',
    )
    expect(parseOneTimeLink('https://app.example.com/s/itm_1')).toEqual({
      itemId: 'itm_1',
      fragment: null,
      servicePart: 'https://app.example.com/s/itm_1',
    })
    expect(parseOneTimeLink('https://app.example.com/settings')).toBeNull()
  })
})
