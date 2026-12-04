/**
 * A grant without an expiry (spec 09 COL-1171).
 *
 * A permanent grant is a real case - it is the grant that never lapses - and it must schedule nothing. This is the case
 * that made `expiryNotices` a type error: the guards narrowed `grant.expiresAtMs` to a number, but the property was
 * read again inside a `.map` closure, where that narrowing does not survive, so the arithmetic was `number | null` to
 * the compiler. The behaviour was already right; the types were not, and a type error in an expiry path is the kind
 * that hides until someone changes the code around it.
 */
import { describe, expect, it } from 'vitest'
import { expiryNotices } from '../src/access/expiry-notice'

const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR

describe('a grant with no expiry', () => {
  it('schedules no notices and does not throw', () => {
    const grant: { expiresAtMs: number | null } = { expiresAtMs: null }
    expect(expiryNotices(grant, Date.UTC(2026, 0, 1), { extendById: 'owner' })).toEqual([])
  })

  it('sits beside a dated grant without changing what that one schedules', () => {
    const now = Date.UTC(2026, 0, 1)
    const grants: { expiresAtMs: number | null }[] = [
      { expiresAtMs: null },
      { expiresAtMs: now + 3 * DAY },
    ]
    const scheduled = grants.map((grant) => expiryNotices(grant, now, { extendById: 'owner' }))
    expect(scheduled[0]).toEqual([])
    expect(scheduled[1]?.map((notice) => notice.leadMs)).toEqual([DAY, HOUR])
    expect(scheduled[1]?.every((notice) => notice.atMs === now + 3 * DAY - notice.leadMs)).toBe(
      true,
    )
  })
})
