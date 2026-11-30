import { describe, expect, it } from 'vitest'
import {
  availableStates,
  effectiveLevelForPerson,
  linkLevelDiffers,
  openersLast7Days,
  revokeLink,
  setLinkState,
  type LinkAccess,
} from '../src/pages/link-access'

describe('link access', () => {
  const link: LinkAccess = { state: 'workspace', level: 'view', address: 'https://x/abc' }

  it('disables anyone on a page holding a private vault item, with the reason', () => {
    const options = availableStates({ hasPrivateVaultItem: true })
    const anyone = options.find((entry) => entry.state === 'anyone')
    expect(anyone).toEqual({
      state: 'anyone',
      enabled: false,
      reasonKey: 'share.link.vault-blocks-anyone',
    })
    expect(options.filter((entry) => entry.enabled)).toHaveLength(2)
  })

  it('warns that anyone can forward the link and keeps the address', () => {
    const result = setLinkState({ link, state: 'anyone', hasPrivateVaultItem: false })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.warningKey).toBe('share.link.anyone-warning')
    expect(result.link.address).toBe('https://x/abc')
  })

  it('refuses anyone on a vault page', () => {
    expect(setLinkState({ link, state: 'anyone', hasPrivateVaultItem: true })).toEqual({
      ok: false,
      key: 'share.link.state-unavailable',
    })
  })

  it('applies the higher of the link level and the direct level', () => {
    expect(effectiveLevelForPerson({ link, direct: 'comment', isWorkspaceMember: true })).toBe(
      'comment',
    )
    expect(effectiveLevelForPerson({ link, direct: null, isWorkspaceMember: true })).toBe('view')
    expect(effectiveLevelForPerson({ link, direct: null, isWorkspaceMember: false })).toBeNull()
    const anyone: LinkAccess = { state: 'anyone', level: 'comment', address: 'a' }
    expect(effectiveLevelForPerson({ link: anyone, direct: null, isWorkspaceMember: false })).toBe(
      'comment',
    )
    const off: LinkAccess = { state: 'off', level: 'comment', address: 'a' }
    expect(effectiveLevelForPerson({ link: off, direct: 'view', isWorkspaceMember: true })).toBe(
      'view',
    )
    expect(effectiveLevelForPerson({ link: off, direct: null, isWorkspaceMember: true })).toBeNull()
  })

  it('revokes by making a new address and keeps the state', () => {
    const revoked = revokeLink(link, 'https://x/new')
    expect(revoked).toEqual({ state: 'workspace', level: 'view', address: 'https://x/new' })
  })

  it('shows openers for 7 days only when analytics are on', () => {
    expect(openersLast7Days(12, true)).toBe(12)
    expect(openersLast7Days(12, false)).toBeNull()
  })

  it('notes when the link level differs from the best direct level', () => {
    expect(linkLevelDiffers(link, 'edit')).toBe(true)
    expect(linkLevelDiffers(link, 'view')).toBe(false)
    expect(linkLevelDiffers(link, null)).toBe(false)
  })
})
