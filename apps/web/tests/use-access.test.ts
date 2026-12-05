/** The pure half of the access hook (spec 11 PRM-102 rules 2, 3 and 5). */
import { describe, expect, it } from 'vitest'
import { ACCESS_CACHE_TTL_MS } from '@learning-hub/core/workspace'
import { ACCESS_CHANGED_EVENT, applyAccess, nextReadAt, type AccessState } from '@/lib/use-access'

const access = (over: Partial<AccessState> = {}): AccessState => ({
  role: 'editor',
  revision: 1,
  canRead: true,
  canWrite: true,
  readOnly: false,
  ...over,
})

describe('PRM-102 client access', () => {
  it('names the server event a role change is announced on', () => {
    expect(ACCESS_CHANGED_EVENT).toBe('workspace.access.changed')
  })

  it('reads again a minute after the last answer at the latest', () => {
    expect(nextReadAt(access(), 1_000)).toBe(1_000 + ACCESS_CACHE_TTL_MS)
  })

  it('announces a downgrade and keeps the draft', () => {
    const applied = applyAccess(
      access(),
      access({ role: 'viewer', canWrite: false, readOnly: true }),
    )
    expect(applied.announceDowngrade).toBe(true)
    expect(applied.keepDraft).toBe(true)
    expect(applied.state.readOnly).toBe(true)
  })

  it('says nothing when the role widens or stays the same', () => {
    expect(
      applyAccess(access({ role: 'viewer' }), access({ role: 'admin' })).announceDowngrade,
    ).toBe(false)
    expect(applyAccess(access(), access()).announceDowngrade).toBe(false)
    expect(applyAccess(null, access({ role: 'viewer' })).announceDowngrade).toBe(false)
  })
})
