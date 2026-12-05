import { describe, expect, it } from 'vitest'
import {
  clampToChannel,
  issueLeveledInviteToken,
  levelAllows,
  remixCredit,
  verifyLeveledInviteToken,
  LEVELED_TOKEN_FORMAT,
  type RecipientLevel,
} from '../src/template-package/recipient'
import { checkLicence, LICENCE_TEXT_MAX } from '../src/template-package/licence'
import { planInstall, type ExistingCopy } from '../src/template-package/install-plan'
import { issueInviteToken } from '../src/share-channels/engine'

const SECRET = 'channel-secret-one-0123456789'
const CHANNEL = 'chan-42'
const CC = { kind: 'share-with-credit', text: '' } as const

describe('recipient levels (VTB-435)', () => {
  it('view never allows install or remix', () => {
    expect(levelAllows('view', 'view')).toBe(true)
    expect(levelAllows('view', 'install')).toBe(false)
    expect(levelAllows('view', 'remix', true)).toBe(false)
  })

  it('install allows install but not remix', () => {
    expect(levelAllows('install', 'install')).toBe(true)
    expect(levelAllows('install', 'remix', true)).toBe(false)
  })

  it('remix is off by default and needs the creator setting on', () => {
    expect(levelAllows('remix', 'remix')).toBe(false)
    expect(levelAllows('remix', 'remix', true)).toBe(true)
  })

  it('a link channel never grants more than install', () => {
    expect(clampToChannel('link', 'remix')).toBe('install')
    expect(clampToChannel('link', 'view')).toBe('view')
    expect(clampToChannel('invite', 'remix')).toBe('remix')
  })

  it('remix credit names the original creator and licence, and only when remix is allowed', () => {
    expect(
      remixCredit({ level: 'remix', remixOn: false, creatorHandle: 'amal', licence: CC }),
    ).toBeNull()
    expect(
      remixCredit({ level: 'install', remixOn: true, creatorHandle: 'amal', licence: CC }),
    ).toBeNull()
    expect(
      remixCredit({ level: 'remix', remixOn: true, creatorHandle: 'amal', licence: CC }),
    ).toEqual({ creatorHandle: 'amal', licence: CC })
  })
})

describe('leveled invite tokens (VTB-435)', () => {
  it('round-trips each level and matches the lh3 format', () => {
    const levels: RecipientLevel[] = ['view', 'install', 'remix']
    for (const level of levels) {
      const token = issueLeveledInviteToken(CHANNEL, SECRET, level)
      expect(LEVELED_TOKEN_FORMAT.test(token)).toBe(true)
      expect(verifyLeveledInviteToken(CHANNEL, SECRET, token)).toBe(level)
    }
  })

  it('a changed level letter fails the signature check', () => {
    const view = issueLeveledInviteToken(CHANNEL, SECRET, 'view')
    const raised = view.replace(/^lh3\.v\./, 'lh3.r.')
    expect(verifyLeveledInviteToken(CHANNEL, SECRET, raised)).toBeNull()
  })

  it('a token for another channel is refused', () => {
    const token = issueLeveledInviteToken(CHANNEL, SECRET, 'install')
    expect(verifyLeveledInviteToken('chan-99', SECRET, token)).toBeNull()
  })

  it('rotating the secret refuses every token issued before it', () => {
    const old = issueLeveledInviteToken(CHANNEL, SECRET, 'remix')
    const rotated = 'rotated-channel-secret-abcdef0123'
    expect(verifyLeveledInviteToken(CHANNEL, rotated, old)).toBeNull()
    expect(
      verifyLeveledInviteToken(
        CHANNEL,
        rotated,
        issueLeveledInviteToken(CHANNEL, rotated, 'remix'),
      ),
    ).toBe('remix')
  })

  it('the old lh2 invite token is not accepted as a leveled token', () => {
    const legacy = issueInviteToken(CHANNEL, SECRET)
    expect(verifyLeveledInviteToken(CHANNEL, SECRET, legacy)).toBeNull()
  })

  it('a short secret or a malformed token is refused without throwing', () => {
    expect(verifyLeveledInviteToken(CHANNEL, 'short', 'lh3.v.abc')).toBeNull()
    expect(verifyLeveledInviteToken(CHANNEL, SECRET, 'lh3.x.AAAAAAAAAAAAAAAAAAAAAA')).toBeNull()
    expect(() => issueLeveledInviteToken(CHANNEL, 'short', 'view')).toThrow()
  })
})

describe('licence line (VTB-440)', () => {
  it('accepts a listed kind with optional text', () => {
    expect(checkLicence({ kind: 'share-with-credit', text: '  note  ' })).toEqual({
      ok: true,
      licence: { kind: 'share-with-credit', text: 'note' },
    })
  })

  it('refuses an unknown kind, a custom licence without text, and text over the limit', () => {
    expect(checkLicence({ kind: 'cc0', text: '' })).toEqual({ ok: false, code: 'unknown-kind' })
    expect(checkLicence({ kind: 'custom', text: '  ' })).toEqual({
      ok: false,
      code: 'text-required',
    })
    expect(
      checkLicence({ kind: 'share-with-credit', text: 'x'.repeat(LICENCE_TEXT_MAX + 1) }),
    ).toEqual({ ok: false, code: 'text-too-long' })
    expect(checkLicence('share-with-credit')).toEqual({ ok: false, code: 'not-an-object' })
  })
})

describe('planInstall (VTB-440)', () => {
  const base = { copyId: 'copy-new', templateId: 'tpl-1' }
  const existing: ExistingCopy[] = [{ id: 'copy-old', templateId: 'tpl-2' }]

  it('needs a recipient choice', () => {
    expect(planInstall({ ...base, recipient: undefined, existing })).toEqual({
      ok: false,
      code: 'recipient-required',
    })
  })

  it('refuses an unknown level', () => {
    expect(planInstall({ ...base, recipient: { level: 'own', licence: null }, existing })).toEqual({
      ok: false,
      code: 'bad-level',
    })
  })

  it('a view recipient never installs', () => {
    expect(planInstall({ ...base, recipient: { level: 'view', licence: null }, existing })).toEqual(
      {
        ok: false,
        code: 'view-only',
      },
    )
  })

  it('refuses a second install of the same template and names the existing copy', () => {
    const dup = [{ id: 'copy-first', templateId: 'tpl-1' }]
    expect(
      planInstall({ ...base, recipient: { level: 'install', licence: null }, existing: dup }),
    ).toEqual({ ok: false, code: 'duplicate', existingId: 'copy-first' })
  })

  it('a copy does not count as a duplicate of itself', () => {
    const self = [{ id: 'copy-new', templateId: 'tpl-1' }]
    expect(
      planInstall({ ...base, recipient: { level: 'install', licence: null }, existing: self }),
    ).toEqual({ ok: true, level: 'install', licence: null })
  })

  it('accepts a creator who stated no licence, and refuses a malformed one', () => {
    expect(
      planInstall({ ...base, recipient: { level: 'install', licence: null }, existing }),
    ).toEqual({ ok: true, level: 'install', licence: null })
    expect(
      planInstall({ ...base, recipient: { level: 'install', licence: { kind: 'x' } }, existing }),
    ).toEqual({ ok: false, code: 'licence-invalid', licenceCode: 'unknown-kind' })
  })

  it('issuing an lh2 token still works after the leveled format was added', () => {
    expect(issueInviteToken(CHANNEL, SECRET)).toMatch(/^lh2\./)
  })
})
