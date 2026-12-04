import { describe, expect, it } from 'vitest'
import {
  OUTSIDE_SHARE_MAX_DAYS,
  SHARE_LINK_LIMITS,
  deletedUnderALink,
  forwardedThread,
  groupShare,
  noteAboutContents,
  outsideRecipient,
  recipientView,
  revokedShare,
  sentItemLink,
  shareLinkLimits,
  vaultTheRecipientCannotOpen,
} from '../src/private-vault/share-link'

describe('share link limits', () => {
  it('states the six things a sent item cannot promise', () => {
    expect(shareLinkLimits()).toEqual(SHARE_LINK_LIMITS)
    expect(SHARE_LINK_LIMITS.length).toBe(6)
    expect(OUTSIDE_SHARE_MAX_DAYS).toBe(30)
  })
})

describe('sentItemLink', () => {
  it('carries the item id and a token and no key material', () => {
    const link = sentItemLink({ recipientHasShare: true })
    expect(link.carriesKeyMaterial).toBe(false)
    expect(link.carriesItemIdAndShareToken).toBe(true)
    expect(link.bodyHoldsCiphertext).toBe(false)
    expect(link.reflectsLaterChanges).toBe(true)
    expect(link.forwardsTheLinkWithTheMessage).toBe(true)
  })

  it('needs a share when the recipient has none', () => {
    expect(sentItemLink({ recipientHasShare: true }).needsAShareOrAnExpiringLink).toBe(true)
    expect(sentItemLink({ recipientHasShare: false }).needsAShareOrAnExpiringLink).toBe(false)
  })
})

describe('recipientView', () => {
  it('shows the name and no body preview', () => {
    const view = recipientView({ hasTheKey: true })
    expect(view.showsTheName).toBe(true)
    expect(view.showsABodyPreview).toBe(false)
    expect(view.keepsTheItemId).toBe(true)
    expect(view.checksAccessOnTheRecipientsDevice).toBe(true)
    expect(view.showsTheAccessMessage).toBe(false)
  })

  it('shows the access message without the key', () => {
    const locked = recipientView({ hasTheKey: false })
    expect(locked.showsTheAccessMessage).toBe(true)
    expect(locked.asksToSignInOnADeviceWithoutTheVault).toBe(true)
  })
})

describe('outsideRecipient', () => {
  it('refuses an outside link with no expiry or one past thirty days', () => {
    expect(outsideRecipient({ expiryDays: null, addressBound: true }).refused).toBe(true)
    expect(outsideRecipient({ expiryDays: 31, addressBound: true }).refused).toBe(true)
    expect(outsideRecipient({ expiryDays: 30, addressBound: true }).refused).toBe(false)
    expect(outsideRecipient({ expiryDays: 7, addressBound: true }).requiresAnExpiry).toBe(true)
  })

  it('binds the link to the address and admits a forwarding mailbox defeats it', () => {
    expect(
      outsideRecipient({ expiryDays: 7, addressBound: true }).mailboxForwardingDefeatsTheBinding,
    ).toBe(false)
    expect(
      outsideRecipient({ expiryDays: 7, addressBound: false }).mailboxForwardingDefeatsTheBinding,
    ).toBe(true)
    expect(outsideRecipient({ expiryDays: 7, addressBound: true }).asksForACodeAtTheirAddress).toBe(
      true,
    )
    expect(outsideRecipient({ expiryDays: 7, addressBound: true }).createdAtSendTime).toBe(true)
  })
})

describe('forwardedThread', () => {
  it('carries the link and gives no access without a share', () => {
    const forward = forwardedThread({ readerHasShare: false })
    expect(forward.carriesTheLink).toBe(true)
    expect(forward.givesAccessWithoutAShare).toBe(false)
    expect(forward.convertsAForwardIntoAShare).toBe(false)
    expect(forward.showsTheOriginalSender).toBe(true)
  })

  it('tells the sender once when access is asked for', () => {
    expect(forwardedThread({ readerHasShare: true }).givesAccessWithoutAShare).toBe(true)
    expect(forwardedThread({ readerHasShare: false }).tellsTheSenderOnceOnARequest).toBe(true)
  })
})

describe('deletedUnderALink', () => {
  it('shows the ended line and destroys the key with the delete', () => {
    const deleted = deletedUnderALink({ restoredFromAHold: false })
    expect(deleted.showsTheEndedLine).toBe(true)
    expect(deleted.showsAReason).toBe(false)
    expect(deleted.keyDestroyedWithTheDelete).toBe(true)
    expect(deleted.notifiesTheSender).toBe(false)
  })

  it('works again when a hold restores the item', () => {
    const restored = deletedUnderALink({ restoredFromAHold: true })
    expect(restored.showsTheEndedLine).toBe(false)
    expect(restored.worksAgainAfterARestore).toBe(true)
  })
})

describe('revokedShare', () => {
  it('ends access without editing or recalling the message', () => {
    const revoked = revokedShare()
    expect(revoked.appliesOnTheNextRequest).toBe(true)
    expect(revoked.editsTheMessage).toBe(false)
    expect(revoked.showsTheAccessEndedLine).toBe(true)
    expect(revoked.invalidatesALinkTokenAtOnce).toBe(true)
    expect(revoked.recallsTheMessage).toBe(false)
    expect(revoked.notesTheRevokeTimeForTheSender).toBe(true)
  })
})

describe('groupShare', () => {
  it('covers a member who joins later and ends at removal', () => {
    expect(groupShare({ joinedLater: true, removed: false }).reachesALaterMember).toBe(true)
    expect(groupShare({ joinedLater: true, removed: true }).reachesALaterMember).toBe(false)
    expect(groupShare({ joinedLater: true, removed: true }).endsAtRemoval).toBe(true)
    expect(groupShare({ joinedLater: false, removed: false }).coversFutureMembers).toBe(true)
  })

  it('shows the group name only and refuses picking members out', () => {
    const group = groupShare({ joinedLater: false, removed: false })
    expect(group.showsTheGroupNameOnly).toBe(true)
    expect(group.letsTheSenderPickMembersOutOfTheGroup).toBe(false)
    expect(group.widerThanTheMessage).toBe(true)
  })
})

describe('noteAboutContents', () => {
  it('warns once without blocking and never reads the body', () => {
    const warned = noteAboutContents({ noteMatchesName: true })
    expect(warned.warnsOnce).toBe(true)
    expect(warned.namesTheMatchedWord).toBe(true)
    expect(warned.blocksTheSend).toBe(false)
    expect(warned.readsTheBody).toBe(false)
    expect(warned.checkedOnTheClient).toBe(true)
    expect(warned.catchesAContentHintWithoutTheName).toBe(false)
  })

  it('stays quiet when the note does not match', () => {
    expect(noteAboutContents({ noteMatchesName: false }).warnsOnce).toBe(false)
  })
})

describe('vaultTheRecipientCannotOpen', () => {
  it('refuses at compose time naming the vault and not the item', () => {
    const refused = vaultTheRecipientCannotOpen({ recipientIsAMember: false, atComposeTime: true })
    expect(refused.refused).toBe(true)
    expect(refused.namesTheVault).toBe(true)
    expect(refused.namesTheItem).toBe(false)
    expect(refused.offersToMoveToASharedVault).toBe(true)
    expect(refused.checkedAtComposeAndAtSend).toBe(true)
  })

  it('lets a member through and keeps the draft on a late refusal', () => {
    expect(
      vaultTheRecipientCannotOpen({ recipientIsAMember: true, atComposeTime: true }).refused,
    ).toBe(false)
    expect(
      vaultTheRecipientCannotOpen({ recipientIsAMember: true, atComposeTime: true }).namesTheVault,
    ).toBe(false)
    expect(
      vaultTheRecipientCannotOpen({ recipientIsAMember: false, atComposeTime: false })
        .leavesTheDraftIntact,
    ).toBe(true)
  })
})
