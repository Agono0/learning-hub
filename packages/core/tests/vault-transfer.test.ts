import { describe, expect, it } from 'vitest'

import {
  LINK_MAX_EXPIRY_DAYS,
  TRANSFER_CONFLICT_RULE,
  TRANSFER_LIMITS,
  afterRevoke,
  askForAccess,
  checkedAtBothTimes,
  composeItemLink,
  convertsForwardedLinkToShare,
  createsNewShareForExistingReader,
  deleteTimeShownToRecipient,
  endedLink,
  failedSendKeepsDraft,
  firstOpenNotice,
  forwardCountKnown,
  forwardedLinkAccess,
  groupShare,
  laterMemberCanOpen,
  linkCreatedAt,
  messageCarriesCiphertext,
  messageRecord,
  noteCheckReadsBody,
  noteWarning,
  pickIndividualFromGroup,
  recipientView,
  refusalNamesVault,
  restoredFromHold,
  revokeShare,
  senderNotifiedOnDelete,
} from '../src/private-vault/transfer'

const at = 1_700_000_000_000
const day = 86_400_000

const base = {
  itemId: 'item-1',
  token: 'tok-1',
  recipientHasAccess: true,
  at,
  recipientCanUnwrap: true,
  vaultId: 'vault-1',
}

describe('transfer: a sent item is a link', () => {
  it('carries the item id and a token and no key material', () => {
    const result = composeItemLink(base)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.link.itemId).toBe('item-1')
    expect(result.link.carriesKeyMaterial).toBe(false)
    expect(result.link.expiry).toBeNull()
    expect(result.composerLine.key).toBe('vault.transfer.readsCurrentVersion')
    expect(messageCarriesCiphertext()).toBe(false)
    expect(createsNewShareForExistingReader()).toBe(false)
    expect(linkCreatedAt()).toBe('send')
  })

  it('says the recipient needs a share when they have none', () => {
    const result = composeItemLink({ ...base, recipientHasAccess: false })
    if (!result.ok) throw new Error('expected link')
    expect(result.composerLine.key).toBe('vault.transfer.recipientNeedsShare')
  })
})

describe('transfer: an outside recipient', () => {
  it('needs an expiry of at most thirty days and binds the address', () => {
    expect(LINK_MAX_EXPIRY_DAYS).toBe(30)
    expect(composeItemLink({ ...base, outsideAddress: 'a@b.c', expiryDays: null })).toMatchObject({
      ok: false,
      reason: 'expiry_required',
    })
    expect(composeItemLink({ ...base, outsideAddress: 'a@b.c', expiryDays: 31 })).toMatchObject({
      ok: false,
      reason: 'expiry_too_long',
    })
    const ok = composeItemLink({ ...base, outsideAddress: 'a@b.c', expiryDays: 7 })
    expect(ok.ok).toBe(true)
    if (!ok.ok) return
    expect(ok.link.boundAddress).toBe('a@b.c')
    expect(ok.link.expiry).toBe(at + 7 * day)
    expect(ok.composerLine.key).toBe('vault.transfer.outsideLinkWithCode')
    expect(firstOpenNotice()).toEqual({ key: 'vault.transfer.firstOpen' })
  })
})

describe('transfer: what the recipient sees', () => {
  it('shows the name and no preview, and the access message without access', () => {
    expect(recipientView({ name: 'Payroll', hasAccess: true, deviceHasVault: true })).toEqual({
      name: 'Payroll',
      preview: null,
      prompt: { key: 'vault.transfer.openPrompt' },
      accessMessage: null,
    })
    expect(
      recipientView({ name: 'Payroll', hasAccess: false, deviceHasVault: true }).accessMessage,
    ).toEqual({
      key: 'vault.transfer.accessMessage',
    })
    expect(
      recipientView({ name: 'Payroll', hasAccess: true, deviceHasVault: false }).accessMessage,
    ).toEqual({
      key: 'vault.transfer.signIn',
    })
    expect(messageRecord('item-1')).toEqual({ itemId: 'item-1', body: null })
  })
})

describe('transfer: a forwarded thread', () => {
  it('gives no access without a share and never converts the link', () => {
    expect(forwardedLinkAccess(false)).toEqual({ access: false })
    expect(forwardedLinkAccess(true)).toEqual({ access: true })
    expect(convertsForwardedLinkToShare()).toBe(false)
    expect(askForAccess('Payroll').params.item).toBe('Payroll')
    expect(forwardCountKnown()).toBe(false)
  })
})

describe('transfer: an item deleted under a message', () => {
  it('shows a plain ended line and no title, and a hold restore brings it back', () => {
    expect(endedLink()).toEqual({ key: 'vault.transfer.itemEnded', reason: null, title: null })
    expect(restoredFromHold()).toEqual({ linkWorks: true })
    expect(deleteTimeShownToRecipient()).toBe(false)
    expect(senderNotifiedOnDelete()).toBe(false)
  })
})

describe('transfer: a revoke', () => {
  it('ends access and leaves the message in place', () => {
    expect(revokeShare()).toEqual({
      tokenInvalidated: true,
      messageEdited: false,
      recordNotesRevokeAt: true,
    })
    expect(afterRevoke()).toEqual({ key: 'vault.transfer.accessEnded' })
  })
})

describe('transfer: a group', () => {
  it('covers future members and offers no individual pick', () => {
    expect(groupShare().coversFutureMembers).toBe(true)
    expect(laterMemberCanOpen()).toBe(true)
    expect(pickIndividualFromGroup()).toEqual({ offered: false, alternative: 'person_share' })
  })
})

describe('transfer: a note about the contents', () => {
  it('warns once when the note names the item or an attachment, and never blocks', () => {
    const named = noteWarning({
      note: 'here is the payroll file',
      itemName: 'Payroll',
      attachmentNames: [],
    })
    expect(named.shown).toBe(true)
    expect(named.matchedWord).toBe('Payroll')
    expect(named.blocks).toBe(false)
    const attached = noteWarning({
      note: 'see contract.pdf attached',
      itemName: 'Payroll',
      attachmentNames: ['contract.pdf'],
    })
    expect(attached.matchedWord).toBe('contract.pdf')
    expect(
      noteWarning({ note: 'see the thing', itemName: 'Payroll', attachmentNames: [] }).shown,
    ).toBe(false)
    expect(noteCheckReadsBody()).toBe(false)
  })
})

describe('transfer: a vault the recipient cannot open', () => {
  it('refuses at compose, names the vault, and keeps the draft on a failed send', () => {
    expect(composeItemLink({ ...base, recipientCanUnwrap: false })).toMatchObject({
      ok: false,
      reason: 'recipient_cannot_open',
    })
    expect(refusalNamesVault('vault-1').params.vault).toBe('vault-1')
    expect(checkedAtBothTimes()).toBe(true)
    expect(failedSendKeepsDraft()).toEqual({ messageSent: false, draftIntact: true })
  })
})

describe('transfer: the limits', () => {
  it('states seven limits and resolves a conflict for security', () => {
    expect(TRANSFER_LIMITS).toHaveLength(7)
    expect(new Set(TRANSFER_LIMITS).size).toBe(7)
    expect(TRANSFER_CONFLICT_RULE.resolvesFor).toBe('security')
  })
})
