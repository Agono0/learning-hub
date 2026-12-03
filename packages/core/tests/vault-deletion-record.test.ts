import { describe, expect, it } from 'vitest'
import {
  DELETION_RECORD_LIMITS,
  REASON_CLASSES,
  WORKSPACE_DELETION_SMALLEST_BAND,
  deletionAfterRecord,
  deletionAndHold,
  deletionRecordLimits,
  deletionRecordRetention,
  fieldDeletionRecord,
  hashAfterDeletion,
  personAsksWhatWasDeleted,
  versionDeletionRecord,
  workspaceDeletionRecord,
} from '../src/private-vault'
import { SIZE_BANDS, deletionRecord } from '../src/private-vault/deletion-record'

describe('deletion record limits', () => {
  it('states the six things a deletion record cannot promise', () => {
    expect(deletionRecordLimits()).toEqual(DELETION_RECORD_LIMITS)
    expect(DELETION_RECORD_LIMITS.length).toBe(6)
    expect(DELETION_RECORD_LIMITS).toContain('cannotProveWhatWasDeleted')
  })

  it('returns the same list on every call', () => {
    expect(deletionRecordLimits()).toBe(DELETION_RECORD_LIMITS)
  })
})

describe('deletionRecord', () => {
  it('holds an id, a time, an actor, a band and a reason and no content', () => {
    const record = deletionRecord({ reason: 'person' })
    expect(record.fields).toEqual(['itemId', 'deletedAt', 'actor', 'sizeBand', 'reasonClass'])
    expect(record.holdsATitle).toBe(false)
    expect(record.holdsAnExcerpt).toBe(false)
    expect(record.holdsAContentHash).toBe(false)
    expect(record.holdsACiphertextHash).toBe(false)
  })

  it('offers five size bands and five reason classes', () => {
    expect(SIZE_BANDS.length).toBe(5)
    expect(REASON_CLASSES.length).toBe(5)
    expect(deletionRecord({ reason: 'retention' }).reason).toBe('retention')
    expect(deletionRecord({ reason: 'moderation' }).reasonClasses).toEqual([
      'person',
      'retention',
      'workspaceDeletion',
      'keyDestruction',
      'moderation',
    ])
  })

  it('is written in the same transaction as the removal', () => {
    expect(deletionRecord({ reason: 'person' }).writtenInTheSameTransactionAsTheRemoval).toBe(true)
    expect(deletionRecord({ reason: 'person' }).readableByThePersonAndAdmins).toBe(true)
  })
})

describe('hashAfterDeletion', () => {
  it('keeps no hash of any kind and says why', () => {
    const hash = hashAfterDeletion()
    expect(hash.keepsAContentHash).toBe(false)
    expect(hash.keepsACiphertextHash).toBe(false)
    expect(hash.aHashWouldConfirmACandidate).toBe(true)
    expect(hash.helpSaysAHashCannotBeProvided).toBe(true)
  })

  it('meets the audit need with the id and the time', () => {
    expect(hashAfterDeletion().auditProofIsTheIdAndTime).toBe(true)
    expect(hashAfterDeletion().integrityHashesLiveOnlyWhileTheItemLives).toBe(true)
  })
})

describe('versionDeletionRecord', () => {
  it('records the version and leaves the item record alone', () => {
    const record = versionDeletionRecord({ deletedByRetention: false, itemStillReadable: true })
    expect(record.fields).toEqual(['itemId', 'version', 'deletedAt', 'actor'])
    expect(record.deletesTheItemsRecord).toBe(false)
    expect(record.itemHistoryShowsItAsRemoved).toBe(true)
    expect(record.keptAsLongAsTheItemsRecord).toBe(true)
  })

  it('names the retention rule when a rule deleted it', () => {
    expect(
      versionDeletionRecord({ deletedByRetention: true, itemStillReadable: true })
        .namesTheRuleInsteadOfAPerson,
    ).toBe(true)
    expect(
      versionDeletionRecord({ deletedByRetention: false, itemStillReadable: true })
        .namesTheRuleInsteadOfAPerson,
    ).toBe(false)
  })
})

describe('workspaceDeletionRecord', () => {
  it('keeps counts and no per item rows', () => {
    const record = workspaceDeletionRecord({ smallestBandIsUnderTen: true })
    expect(record.keepsPerItemRows).toBe(false)
    expect(record.countsAreCoarse).toBe(true)
    expect(record.smallestBand).toBe(WORKSPACE_DELETION_SMALLEST_BAND)
    expect(WORKSPACE_DELETION_SMALLEST_BAND).toBe('underTen')
  })

  it('survives in the account audit export', () => {
    expect(
      workspaceDeletionRecord({ smallestBandIsUnderTen: true }).survivesInTheAccountAuditExport,
    ).toBe(true)
    expect(workspaceDeletionRecord({ smallestBandIsUnderTen: false }).countsAreCoarse).toBe(false)
  })
})

describe('deletionRecordRetention', () => {
  it('follows the audit retention and states it before confirmation', () => {
    const retention = deletionRecordRetention({ retentionDays: 365, legalHoldActive: false })
    expect(retention.retentionDays).toBe(365)
    expect(retention.statedBeforeTheConfirmation).toBe(true)
    expect(retention.trimmedByTheAuditJob).toBe(true)
    expect(retention.deletedEarlyOnAccountDeletion).toBe(false)
  })

  it('is extended by a legal hold', () => {
    expect(
      deletionRecordRetention({ retentionDays: 365, legalHoldActive: true }).extendedByALegalHold,
    ).toBe(true)
    expect(
      deletionRecordRetention({ retentionDays: 365, legalHoldActive: false }).extendedByALegalHold,
    ).toBe(false)
  })
})

describe('deletionAfterRecord', () => {
  it('lets a repair job remove the bytes and never restores the item', () => {
    const failed = deletionAfterRecord({ ciphertextRemovalFailed: true })
    expect(failed.repairJobRemovesTheBytes).toBe(true)
    expect(failed.restoresTheItem).toBe(false)
    expect(failed.repairRowLinkedByTheItemId).toBe(true)
    expect(failed.alertsTheOperatorsAfterHours).toBe(24)
  })

  it('says nothing to the person and keeps the item unreadable in between', () => {
    const failed = deletionAfterRecord({ ciphertextRemovalFailed: true })
    expect(failed.tellsThePerson).toBe(false)
    expect(failed.unreadableInBetween).toBe(true)
    expect(
      deletionAfterRecord({ ciphertextRemovalFailed: false }).alertsTheOperatorsAfterHours,
    ).toBe(0)
  })
})

describe('deletionAndHold', () => {
  it('refuses the deletion under a hold and writes no record', () => {
    const held = deletionAndHold({ legalHoldActive: true })
    expect(held.refused).toBe(true)
    expect(held.writesADeletionRecord).toBe(false)
    expect(held.recordsTheAttempt).toBe(true)
    expect(held.itemStaysReadable).toBe(true)
  })

  it('names the hold by reference and shows attempts as a count', () => {
    const held = deletionAndHold({ legalHoldActive: true })
    expect(held.namesTheHoldByReference).toBe(true)
    expect(held.visibleAsACountToAnAdmin).toBe(true)
    const free = deletionAndHold({ legalHoldActive: false })
    expect(free.refused).toBe(false)
    expect(free.writesADeletionRecord).toBe(true)
  })
})

describe('personAsksWhatWasDeleted', () => {
  it('answers with ids, times and reasons and no titles or bands', () => {
    const answer = personAsksWhatWasDeleted()
    expect(answer.returnsIdsTimesAndReasonClasses).toBe(true)
    expect(answer.returnsTitles).toBe(false)
    expect(answer.returnsSizeBands).toBe(false)
    expect(answer.anIdAloneMayIdentifyTheItem).toBe(true)
  })

  it('delivers a file and never emails it in the clear', () => {
    const answer = personAsksWhatWasDeleted()
    expect(answer.deliveredAsAFileWithinDays).toBe(30)
    expect(answer.emailedInTheClear).toBe(false)
    expect(answer.recordedAsADataRequest).toBe(true)
  })
})

describe('fieldDeletionRecord', () => {
  it('records the label, destroys the key and fails a later reveal', () => {
    const record = fieldDeletionRecord()
    expect(record.fields).toEqual(['itemId', 'fieldLabel', 'deletedAt', 'actor'])
    expect(record.destroysTheFieldKey).toBe(true)
    expect(record.revealAfterDeletionFails).toBe(true)
    expect(record.keepsTheLabel).toBe(true)
    expect(record.deletesThePeopleList).toBe(true)
  })
})
