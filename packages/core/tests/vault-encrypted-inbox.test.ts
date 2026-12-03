import { describe, expect, it } from 'vitest'
import {
  ENCRYPTED_INBOX_LIMITS,
  ENVELOPE_FIELDS,
  INBOX_KEY_ROTATION_DAYS,
  encryptedInboxLimits,
  forwardedMessage,
  inboxAttachment,
  inboxAudit,
  inboxMessage,
  inboxRetention,
  inboxSearch,
  lostInboxDevice,
  outsideSender,
  restrictedThread,
} from '../src/private-vault'

describe('encrypted inbox limits', () => {
  it('states the six things an encrypted inbox cannot promise', () => {
    expect(encryptedInboxLimits()).toEqual(ENCRYPTED_INBOX_LIMITS)
    expect(ENCRYPTED_INBOX_LIMITS.length).toBe(6)
    expect(ENCRYPTED_INBOX_LIMITS).toContain('cannotHideTheEnvelope')
  })

  it('returns the same list on every call', () => {
    expect(encryptedInboxLimits()).toBe(ENCRYPTED_INBOX_LIMITS)
  })
})

describe('inboxMessage', () => {
  it('encrypts to the inbox key and stores no body', () => {
    const message = inboxMessage({ isMember: true, addedAfterTheHistory: true })
    expect(message.encryptedToTheInboxKey).toBe(true)
    expect(message.serviceStoresABody).toBe(false)
    expect(message.wrappedForEachMember).toBe(true)
    expect(message.newMemberReadsTheWholeHistory).toBe(true)
  })

  it('keeps only the five envelope fields and rotates every ninety days', () => {
    expect(ENVELOPE_FIELDS).toEqual(['sender', 'recipient', 'time', 'sizeBand', 'threadId'])
    expect(INBOX_KEY_ROTATION_DAYS).toBe(90)
    expect(inboxMessage({ isMember: true, addedAfterTheHistory: false }).rotationDays).toBe(90)
    expect(
      inboxMessage({ isMember: false, addedAfterTheHistory: false }).newMemberReadsTheWholeHistory,
    ).toBe(false)
  })
})

describe('restrictedThread', () => {
  it('shows the subject and hides the body without the thread key', () => {
    const restricted = restrictedThread({ memberHasTheThreadKey: false })
    expect(restricted.ownThreadKey).toBe(true)
    expect(restricted.visibleInTheListWithSubjectAndTime).toBe(true)
    expect(restricted.bodyAvailable).toBe(false)
    expect(restricted.subjectStaysVisible).toBe(true)
  })

  it('rotates independently of the inbox key', () => {
    expect(restrictedThread({ memberHasTheThreadKey: true }).rotationIndependentOfTheInbox).toBe(
      true,
    )
    expect(restrictedThread({ memberHasTheThreadKey: true }).bodyAvailable).toBe(true)
  })
})

describe('inboxAttachment', () => {
  it('rides the message key and is scanned on the device', () => {
    const safe = inboxAttachment({ deviceScanFlagsIt: false })
    expect(safe.derivedFromTheMessageKey).toBe(true)
    expect(safe.scannedOnTheRecipientDevice).toBe(true)
    expect(safe.opened).toBe(true)
    expect(safe.serviceCanScanIt).toBe(false)
  })

  it('does not open a flagged file and says so once', () => {
    const flagged = inboxAttachment({ deviceScanFlagsIt: true })
    expect(flagged.opened).toBe(false)
    expect(flagged.personToldOnce).toBe(true)
    expect(flagged.exactSizeInTheEnvelope).toBe(false)
    expect(flagged.forwardReEncryptsUnderTheNewKey).toBe(true)
  })
})

describe('outsideSender', () => {
  it('marks the message and shows the raw address', () => {
    const outside = outsideSender({ hasAKeyRelationship: false })
    expect(outside.outsideMarkerShown).toBe(true)
    expect(outside.showsTheRawAddress).toBe(true)
    expect(outside.showsASenderDisplayNameAsIdentity).toBe(false)
    expect(outside.showsItAsAnUnverifiedLabel).toBe(true)
  })

  it('refuses a secret in the clear and offers a plain message', () => {
    const outside = outsideSender({ hasAKeyRelationship: false })
    expect(outside.secretReplyPossible).toBe(false)
    expect(outside.refusesToSendASecretInTheClear).toBe(true)
    expect(outside.offersAPlainMessageWithAWarning).toBe(true)
    expect(outsideSender({ hasAKeyRelationship: true }).secretReplyPossible).toBe(true)
  })
})

describe('forwardedMessage', () => {
  it('is a new message that does not widen the original audience', () => {
    const forward = forwardedMessage()
    expect(forward.decryptsAndReEncryptsOnTheSenderDevice).toBe(true)
    expect(forward.serviceSeesTwoMessages).toBe(true)
    expect(forward.widensTheOriginalAudience).toBe(false)
    expect(forward.recordCarriesABody).toBe(false)
  })

  it('carries provenance and is not bound by the original thread rule', () => {
    expect(forwardedMessage().recordsProvenance).toBe(true)
    expect(forwardedMessage().forwardIsRestrictedByTheOriginalsThreadRule).toBe(false)
  })
})

describe('inboxSearch', () => {
  it('searches on the device and never returns a body from a restricted thread', () => {
    const restricted = inboxSearch({ hasTheThreadKey: false, deviceHasSynced: true })
    expect(restricted.queryLeavesTheDevice).toBe(false)
    expect(restricted.bodyMatchReturned).toBe(false)
    expect(restricted.subjectShownForARestrictedThread).toBe(true)
    expect(restricted.snippetShownForARestrictedThread).toBe(false)
  })

  it('searches nothing before a sync', () => {
    const fresh = inboxSearch({ hasTheThreadKey: true, deviceHasSynced: false })
    expect(fresh.searchesNothingBeforeASync).toBe(true)
    expect(fresh.indexed).toBe(false)
    expect(fresh.serverSideSearchEndpoint).toBe(false)
  })
})

describe('inboxRetention', () => {
  it('destroys the key only when nothing remains under it', () => {
    expect(
      inboxRetention({ messagesUnderTheKey: 3, heldMessagesUnderTheKey: 0 }).destroysTheKey,
    ).toBe(false)
    expect(
      inboxRetention({ messagesUnderTheKey: 0, heldMessagesUnderTheKey: 0 }).destroysTheKey,
    ).toBe(true)
  })

  it('keeps the key while a held message needs it and never sets retention per message', () => {
    const held = inboxRetention({ messagesUnderTheKey: 0, heldMessagesUnderTheKey: 1 })
    expect(held.destroysTheKey).toBe(false)
    expect(held.legalHoldSuspendsDeletion).toBe(true)
    expect(held.perMessageRetention).toBe(false)
    expect(held.recordCarriesTheSubject).toBe(false)
  })
})

describe('lostInboxDevice', () => {
  it('rotates the key for the remaining members and leaves membership alone', () => {
    const lost = lostInboxDevice({ deviceConnected: false })
    expect(lost.rotatesTheInboxKey).toBe(true)
    expect(lost.wrapsForRemainingMembersOnly).toBe(true)
    expect(lost.membershipUnchanged).toBe(true)
    expect(lost.cachedCopyOnTheLostDeviceReachable).toBe(true)
  })

  it('keeps old messages readable under the old key', () => {
    expect(lostInboxDevice({ deviceConnected: true }).oldMessagesStayReadableUnderTheOldKey).toBe(
      true,
    )
    expect(lostInboxDevice({ deviceConnected: true }).cachedCopyOnTheLostDeviceReachable).toBe(
      false,
    )
  })
})

describe('inboxAudit', () => {
  it('records membership and rotation and never a read or a subject', () => {
    const audit = inboxAudit({ readReportRequested: true })
    expect(audit.records).toContain('rotation')
    expect(audit.recordsARead).toBe(false)
    expect(audit.carriesASubject).toBe(false)
    expect(audit.carriesABody).toBe(false)
    expect(audit.readReportAuditedWithAReason).toBe(true)
  })
})
