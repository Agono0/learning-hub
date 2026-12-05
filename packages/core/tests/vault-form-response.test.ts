import { describe, expect, it } from 'vitest'
import {
  ENCRYPTED_FORM_LIMITS,
  FORM_EXPORT_BATCH_SIZE,
  SENSITIVE_FORM_RETENTION_DAYS,
  anonymousResponder,
  encryptedFormLimits,
  formExport,
  formOwnerLeft,
  formRecord,
  formResponse,
  formRetention,
  formReviewer,
  responseAttachment,
  unreadableResponse,
} from '../src/private-vault'

describe('encrypted form limits', () => {
  it('states the six things an encrypted form cannot promise', () => {
    expect(encryptedFormLimits()).toEqual(ENCRYPTED_FORM_LIMITS)
    expect(ENCRYPTED_FORM_LIMITS.length).toBe(6)
    expect(ENCRYPTED_FORM_LIMITS).toContain('cannotHideAResponseFromTheOwner')
  })

  it('returns the same list on every call', () => {
    expect(encryptedFormLimits()).toBe(ENCRYPTED_FORM_LIMITS)
  })
})

describe('formResponse', () => {
  it('is encrypted on the responder device and opened on the owners', () => {
    const response = formResponse({ responderSavesACopy: false })
    expect(response.encryptedOnTheResponderDevice).toBe(true)
    expect(response.onlyTheOwnersKeyOpensIt).toBe(true)
    expect(response.serviceHoldsTheOwnersKey).toBe(false)
    expect(response.plaintextReturnsToTheService).toBe(false)
  })

  it('keeps a copy only if the responder saves one and records no answers', () => {
    expect(formResponse({ responderSavesACopy: true }).responderKeepsACopy).toBe(true)
    expect(formResponse({ responderSavesACopy: false }).responderKeepsACopy).toBe(false)
    expect(formResponse({ responderSavesACopy: true }).recordHoldsAnswersOrFieldNames).toBe(false)
  })
})

describe('anonymousResponder', () => {
  it('needs no account and cannot decrypt its own response afterwards', () => {
    const anonymous = anonymousResponder()
    expect(anonymous.needsNoAccount).toBe(true)
    expect(anonymous.usesAOneTimeSymmetricKey).toBe(true)
    expect(anonymous.deletesTheOneTimeKeyAfterSubmit).toBe(true)
    expect(anonymous.canDecryptItsOwnResponseAfterwards).toBe(false)
  })

  it('gives a removal reference that is not a key and is shown once', () => {
    const anonymous = anonymousResponder()
    expect(anonymous.referenceLetsThemAskForRemoval).toBe(true)
    expect(anonymous.referenceIsADecryptionKey).toBe(false)
    expect(anonymous.referenceShownOnce).toBe(true)
  })
})

describe('unreadableResponse', () => {
  it('lists the entry with a reason from the fixed set', () => {
    const unreadable = unreadableResponse({ reason: 'keyNotOnThisDevice' })
    expect(unreadable.listedWithTimeAndSizeBand).toBe(true)
    expect(unreadable.reasons).toEqual([
      'keyNotOnThisDevice',
      'keyDestroyed',
      'keyChangedSincePublication',
    ])
    expect(unreadable.permanentlyUnreadable).toBe(false)
  })

  it('marks a destroyed key as permanent and warns before a rotation', () => {
    expect(unreadableResponse({ reason: 'keyDestroyed' }).permanentlyUnreadable).toBe(true)
    expect(
      unreadableResponse({ reason: 'keyDestroyed' }).warnsBeforeRotatingAPublishedFormsKey,
    ).toBe(true)
  })
})

describe('formReviewer', () => {
  it('wraps only the selected responses and reads on the reviewers device', () => {
    const reviewer = formReviewer({ responsesSelected: 2 })
    expect(reviewer.eachResponseHasItsOwnContentKey).toBe(true)
    expect(reviewer.wrapsOnlyTheSelectedResponses).toBe(true)
    expect(reviewer.readsOnTheReviewersDevice).toBe(true)
    expect(reviewer.plaintextReturnsToTheService).toBe(false)
  })

  it('never unwraps what a removed reviewer read and keeps the owner able to open everything', () => {
    const reviewer = formReviewer({ responsesSelected: 0 })
    expect(reviewer.wrapsOnlyTheSelectedResponses).toBe(false)
    expect(reviewer.removingAReviewerUnwrapsWhatTheyRead).toBe(false)
    expect(reviewer.wrappingListShownPerResponse).toBe(true)
    expect(reviewer.ownerCanAlwaysOpenEveryResponse).toBe(true)
  })
})

describe('formExport', () => {
  it('assembles on the owners device in batches of fifty', () => {
    const exported = formExport({ unreadableResponses: 0 })
    expect(FORM_EXPORT_BATCH_SIZE).toBe(50)
    expect(exported.batchSize).toBe(50)
    expect(exported.assembledOnTheOwnersDevice).toBe(true)
    expect(exported.plaintextReachesTheService).toBe(false)
    expect(exported.passphraseReset).toBe(false)
  })

  it('lists unreadable responses and records the count', () => {
    expect(formExport({ unreadableResponses: 3 }).listsUnreadableResponsesInTheManifest).toBe(true)
    expect(formExport({ unreadableResponses: 0 }).listsUnreadableResponsesInTheManifest).toBe(false)
    expect(formExport({ unreadableResponses: 3 }).recordedWithCountAndActor).toBe(true)
  })
})

describe('responseAttachment', () => {
  it('shares the response key and is scanned on the device', () => {
    const safe = responseAttachment({ deviceScanFlagsIt: false })
    expect(safe.keyDerivesFromTheResponseKey).toBe(true)
    expect(safe.sameWrappingSet).toBe(true)
    expect(safe.scannedOnTheOwnersDevice).toBe(true)
    expect(safe.opened).toBe(true)
    expect(safe.serviceCanScanIt).toBe(false)
  })

  it('refuses a flagged file and deletes the attachment with the response', () => {
    const flagged = responseAttachment({ deviceScanFlagsIt: true })
    expect(flagged.opened).toBe(false)
    expect(flagged.exactSizeInTheRecord).toBe(false)
    expect(flagged.deletedWithTheResponse).toBe(true)
  })
})

describe('formRetention', () => {
  it('deletes ciphertext and wrappings together after ninety days', () => {
    const retention = formRetention({ legalHoldActive: false })
    expect(SENSITIVE_FORM_RETENTION_DAYS).toBe(90)
    expect(retention.retentionDays).toBe(90)
    expect(retention.deletesCiphertextAndWrappingsInOneAction).toBe(true)
    expect(retention.noResponseKeySurvives).toBe(true)
    expect(retention.exportedCopyAffected).toBe(false)
  })

  it('suspends on a legal hold', () => {
    const held = formRetention({ legalHoldActive: true })
    expect(held.legalHoldSuspendsIt).toBe(true)
    expect(held.noResponseKeySurvives).toBe(false)
    expect(held.recordKeepsTimeSizeBandAndReason).toBe(true)
  })
})

describe('formOwnerLeft', () => {
  it('closes the form and leaves responses unreadable to an admin', () => {
    const left = formOwnerLeft({ republishedUnderANewOwner: false })
    expect(left.closesTheForm).toBe(true)
    expect(left.responsesBecomeUnreadable).toBe(true)
    expect(left.adminCanOpenThem).toBe(false)
    expect(left.adminSeesTheUnreadableCount).toBe(true)
  })

  it('never makes old responses readable by republishing', () => {
    const republished = formOwnerLeft({ republishedUnderANewOwner: true })
    expect(republished.republished).toBe(true)
    expect(republished.republishingMakesOldResponsesReadable).toBe(false)
  })
})

describe('formRecord', () => {
  it('records submissions and wrapping changes and never an answer', () => {
    const record = formRecord()
    expect(record.fields).toEqual(['submittedAt', 'sizeBand', 'keyReference', 'wrappingChanges'])
    expect(record.holdsAnswersOrFieldNames).toBe(false)
    expect(record.recordsEveryReviewerRead).toBe(false)
    expect(record.followsTheAccountAuditRetention).toBe(true)
  })
})
