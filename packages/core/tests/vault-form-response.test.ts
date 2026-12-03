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

import {
  EXPORT_ARCHIVE,
  EXPORT_BATCH_SIZE,
  FORM_AUDIT_KINDS,
  FORM_AUDIT_READERS,
  FORM_CONFLICT_RULE,
  FORM_IDENTITY_CHECK,
  FORM_LIMITS,
  PER_MESSAGE_RETENTION_SUPPORTED,
  SENSITIVE_FORM_RETENTION_DAYS,
  SERVER_SCAN_AVAILABLE,
  SUBMISSION_RECORD_FIELDS,
  addReviewer,
  adminCanOpenResponses,
  attachmentKeyId,
  canDecryptAttachment,
  deletionRecord,
  deviceScan,
  exportRecord,
  formAuditRow,
  isPermanentlyUnreadable,
  ownerCanOpenEveryResponse,
  ownerLeft,
  planExport,
  planRetention,
  publishForm,
  referenceIsDecryptionKey,
  removeAtResponderRequest,
  removeReviewer,
  republish,
  requestReadReport,
  responseView,
  reviewerCanRead,
  rotationWarning,
  submitResponse,
  wrappingList,
  type FormState,
} from '../src/private-vault/form-response'

const at = 1_700_000_000_000
const owner = 'owner-1'
const ownerKey = 'pubkey-owner-1'

function form(): FormState {
  return publishForm('form-1', owner, ownerKey, at)
}

const device = { keyIds: [ownerKey], destroyedKeyIds: [] as string[] }

function submitted(state = form()): FormState {
  return submitResponse(state, { id: 'r1', sizeBand: 'under_100kb', at, anonymous: false }).state
}

describe('form: a response is encrypted to the owner', () => {
  it('publishes the owner key and records no answers', () => {
    const state = form()
    expect(state.publishedKeyId).toBe(ownerKey)
    const result = submitResponse(state, {
      id: 'r1',
      sizeBand: 'under_100kb',
      at,
      anonymous: false,
    })
    expect(Object.keys(result.record).sort()).toEqual([...SUBMISSION_RECORD_FIELDS].sort())
    expect(Object.keys(result.record)).not.toContain('answers')
    expect(Object.keys(result.record)).not.toContain('fieldNames')
    expect(result.confirmation).toEqual({ key: 'vault.form.confirmationNoCopy' })
    expect(result.deviceCopy).toBe(false)
  })

  it('is unreadable without the owner key and readable with it', () => {
    const state = submitted()
    const response = state.responses[0]
    expect(
      responseView(state, response, { keyIds: ['other-key'], destroyedKeyIds: [] }).state,
    ).toBe('unreadable')
    expect(responseView(state, response, device).state).toBe('readable')
  })

  it('keeps a copy only when the responder saves one', () => {
    const kept = submitResponse(form(), {
      id: 'r9',
      sizeBand: 'under_100kb',
      at,
      anonymous: false,
      keepCopy: true,
    })
    expect(kept.deviceCopy).toBe(true)
  })
})

describe('form: an anonymous responder', () => {
  it('drops the one time key so the device cannot open its own response', () => {
    const result = submitResponse(form(), {
      id: 'r2',
      sizeBand: '100kb_1mb',
      at,
      anonymous: true,
    })
    expect(result.oneTimeKey).toBeNull()
    const response = result.state.responses[0]
    expect(responseView(result.state, response, { keyIds: [], destroyedKeyIds: [] }).state).toBe(
      'unreadable',
    )
  })

  it('shows a removal reference once, and the reference is not a key', () => {
    const result = submitResponse(form(), {
      id: 'r3',
      sizeBand: 'under_100kb',
      at,
      anonymous: true,
    })
    expect(result.reference?.shownOnce).toBe(true)
    expect(referenceIsDecryptionKey(result.reference?.value ?? '')).toBe(false)
    const named = submitResponse(form(), {
      id: 'r4',
      sizeBand: 'under_100kb',
      at,
      anonymous: false,
    })
    expect(named.reference).toBeNull()
  })
})

describe('form: a response the owner cannot open', () => {
  it('gives the three reasons and lists time and band', () => {
    const state = submitted()
    const response = state.responses[0]
    const republished = republish(state, 'owner-2', 'pubkey-owner-2', at + 1000)
    const changed = responseView(republished, response, {
      keyIds: ['pubkey-owner-2'],
      destroyedKeyIds: [],
    })
    expect(changed).toMatchObject({ state: 'unreadable', reason: 'key_changed' })
    const destroyed = responseView(state, response, {
      keyIds: [],
      destroyedKeyIds: [response.ownerKeyId],
    })
    expect(destroyed).toMatchObject({ state: 'unreadable', reason: 'key_destroyed' })
    const absent = responseView(state, response, { keyIds: [], destroyedKeyIds: [] })
    expect(absent).toMatchObject({ state: 'unreadable', reason: 'key_not_on_device' })
    expect(isPermanentlyUnreadable(response, [response.ownerKeyId])).toBe(true)
    expect(response.submittedAt).toBe(at)
    expect(response.sizeBand).toBe('under_100kb')
  })

  it('warns before rotating a key a published form still uses', () => {
    const state = form()
    expect(rotationWarning(state, ownerKey)).toBeNull()
    expect(rotationWarning(state, 'pubkey-2')).toEqual({
      key: 'vault.form.rotationWarning',
      params: { form: 'form-1' },
    })
    expect(rotationWarning({ ...state, closed: true }, 'pubkey-2')).toBeNull()
  })
})

describe('form: reviewers', () => {
  it('wraps per response so one reviewer cannot read another', () => {
    let state = submitted()
    const first = state.responses[0]
    const second = submitResponse(state, {
      id: 'r5',
      sizeBand: 'under_100kb',
      at,
      anonymous: false,
    })
    state = second.state
    const added = addReviewer(state, first, 'reviewer-1')
    expect(added.ok).toBe(true)
    if (!added.ok) return
    expect(reviewerCanRead(added.response, 'reviewer-1')).toBe(true)
    expect(reviewerCanRead(state.responses[1], 'reviewer-1')).toBe(false)
    expect(wrappingList(added.response)).toEqual([owner, 'reviewer-1'])
  })

  it('refuses the owner, an empty reviewer, and a second wrap', () => {
    const state = submitted()
    const response = state.responses[0]
    expect(addReviewer(state, response, owner)).toEqual({ ok: false, error: 'owner' })
    expect(addReviewer(state, response, ' ')).toEqual({ ok: false, error: 'unknown_reviewer' })
    const added = addReviewer(state, response, 'reviewer-1')
    if (!added.ok) throw new Error('expected wrap')
    expect(addReviewer(state, added.response, 'reviewer-1')).toEqual({
      ok: false,
      error: 'already_wrapped',
    })
  })

  it('cannot unwrap what a removed reviewer already read', () => {
    const state = submitted()
    const added = addReviewer(state, state.responses[0], 'reviewer-1')
    if (!added.ok) throw new Error('expected wrap')
    const removed = removeReviewer(added.response, 'reviewer-1')
    expect(removed.note).toEqual({ key: 'vault.form.reviewerRemovalKeepsWhatTheyRead' })
    expect(reviewerCanRead(removed.response, 'reviewer-1')).toBe(false)
    expect(removeReviewer(removed.response, 'reviewer-1').note).toBeNull()
    expect(ownerCanOpenEveryResponse()).toBe(true)
  })
})

describe('form: export', () => {
  it('batches on the device and lists unreadable responses in the manifest', () => {
    let state = form()
    for (let index = 0; index < 60; index += 1) {
      state = submitResponse(state, {
        id: `r${index}`,
        sizeBand: 'under_100kb',
        at,
        anonymous: false,
      }).state
    }
    const plan = planExport(state, {
      keyIds: [ownerKey],
      destroyedKeyIds: [],
    })
    expect(plan.batches).toHaveLength(2)
    expect(plan.batches[0]).toHaveLength(EXPORT_BATCH_SIZE)
    expect(plan.batches[1]).toHaveLength(10)
    expect(plan.plaintextLeavesDevice).toBe(false)
    const partial = planExport(state, { keyIds: [], destroyedKeyIds: [ownerKey] })
    expect(partial.manifest.readable).toEqual([])
    expect(partial.manifest.unreadable).toHaveLength(60)
    expect(EXPORT_ARCHIVE.passphraseReset).toBe(false)
  })

  it('records the count and the actor and no answers', () => {
    const record = exportRecord(60, 'owner-1', at)
    expect(record).toEqual({ count: 60, actor: 'owner-1', at })
    expect(Object.keys(record)).not.toContain('answers')
  })
})

describe('form: an attachment', () => {
  it('shares the response key and is scanned on the device', () => {
    const key = attachmentKeyId('respkey-1', 'att-1')
    expect(canDecryptAttachment(key, 'respkey-1', 'att-1')).toBe(true)
    expect(canDecryptAttachment(key, 'respkey-2', 'att-1')).toBe(false)
    expect(SERVER_SCAN_AVAILABLE).toBe(false)
    expect(deviceScan('dangerous')).toEqual({
      open: false,
      line: { key: 'vault.form.attachmentRefused' },
    })
    expect(deviceScan('clean').open).toBe(true)
  })
})

describe('form: retention', () => {
  it('deletes the ciphertext and the keys together', () => {
    const state = submitResponse(form(), {
      id: 'old',
      sizeBand: 'under_100kb',
      at: at - 91 * 86_400_000,
      anonymous: false,
    }).state
    const plan = planRetention(state, at)
    expect(plan.deleteIds).toEqual(['old'])
    expect(plan.destroyedKeyIds).toEqual([state.responses[0].keyId])
    expect(SENSITIVE_FORM_RETENTION_DAYS).toBe(90)
    expect(PER_MESSAGE_RETENTION_SUPPORTED).toBe(false)
  })

  it('keeps a held response and its key', () => {
    const state = submitResponse(form(), {
      id: 'held',
      sizeBand: 'under_100kb',
      at: at - 200 * 86_400_000,
      anonymous: false,
    }).state
    const held: FormState = {
      ...state,
      responses: [{ ...state.responses[0], heldUntil: at + 86_400_000 }],
    }
    const plan = planRetention(held, at)
    expect(plan.heldIds).toEqual(['held'])
    expect(plan.destroyedKeyIds).toEqual([])
  })

  it('records the time, the band and the reason class, and uses one path for a responder request', () => {
    const state = submitted()
    const record = deletionRecord(state.responses[0], 'retention')
    expect(record).toEqual({
      responseId: 'r1',
      submittedAt: at,
      sizeBand: 'under_100kb',
      reasonClass: 'retention',
    })
    const removed = removeAtResponderRequest(state, 'r1', at)
    expect(removed.state.responses).toHaveLength(0)
    expect(removed.record?.reasonClass).toBe('responder_request')
    expect(removeAtResponderRequest(state, 'missing', at).record).toBeNull()
  })
})

describe('form: a form whose owner leaves', () => {
  it('closes the form, counts the unreadable responses and refuses admins', () => {
    const state = submitted()
    const departure = ownerLeft(state)
    expect(departure.state.closed).toBe(true)
    expect(departure.unreadableCount).toBe(1)
    expect(departure.line.params.count).toBe(1)
    expect(adminCanOpenResponses()).toBe(false)
  })

  it('republishes for future responses only', () => {
    const state = submitted()
    const next = republish(state, 'owner-2', 'pubkey-owner-2', at + 1000)
    expect(next.ownerId).toBe('owner-2')
    expect(next.publishedKeyId).toBe('pubkey-owner-2')
    expect(next.responses[0].keyId).toBe(state.responses[0].keyId)
    const view = responseView(next, next.responses[0], {
      keyIds: ['pubkey-owner-2'],
      destroyedKeyIds: [],
    })
    expect(view).toMatchObject({ state: 'unreadable', reason: 'key_changed' })
  })
})

describe('form: the record', () => {
  it('has no place for an answer or a field name', () => {
    for (const kind of FORM_AUDIT_KINDS) {
      const row = formAuditRow({ formId: 'form-1', kind, at, actor: owner })
      expect(Object.keys(row).sort()).toEqual(
        ['actor', 'at', 'formId', 'keyId', 'kind', 'sizeBand'].sort(),
      )
    }
    expect(FORM_AUDIT_READERS).toEqual(['form_owner', 'workspace_admin'])
  })

  it('sends a reviewer read through a read report with a reason', () => {
    expect(requestReadReport('reviewer-1', 7, '')).toEqual({ ok: false, error: 'reason_required' })
    expect(requestReadReport('reviewer-1', 31, 'audit')).toEqual({
      ok: false,
      error: 'window_too_long',
    })
    const ok = requestReadReport('reviewer-1', 7, 'audit')
    expect(ok.ok).toBe(true)
  })
})

describe('form: the limits', () => {
  it('states seven limits, the identity check and the conflict rule', () => {
    expect(FORM_LIMITS).toHaveLength(7)
    expect(new Set(FORM_LIMITS).size).toBe(7)
    expect(FORM_IDENTITY_CHECK).toBe('address_check_only')
    expect(FORM_CONFLICT_RULE.resolvesFor).toBe('security')
  })
})
