import { describe, expect, it } from 'vitest'

import {
  CONTENT_FIELDS,
  DELETION_CONFLICT_RULE,
  DELETION_LIMITS,
  REASON_CLASSES,
  RECORD_FIELDS,
  SIZE_BANDS,
  attemptDeletionOnHeldItem,
  byteRemovalRestoresItem,
  carriesContent,
  coarseCount,
  deleteInTransaction,
  deletionHistoryForPerson,
  deletionRecord,
  deletedWithAuditTrim,
  detectsSecretInLabel,
  hashLivesWithItem,
  itemRecordSurvivesVersionDeletion,
  leavesPerItemRows,
  recordAfterRefusedAttempt,
  recordLifetime,
  refusalCountedInAudit,
  repairAlert,
  repairByteRemoval,
  requestHashAfterDeletion,
  revealAfterFieldDeletion,
  rowsLinkedBy,
  secretFieldDeletion,
  tellsPersonAboutByteRemoval,
  versionActor,
  versionDeletionRecord,
  workspaceDeletionRecord,
} from '../src/private-vault/deletion-record'

const at = 1_700_000_000_000

const base = {
  itemId: 'item-1',
  at,
  actor: 'ana',
  sizeBand: 'under_10kb',
  reasonClass: 'person',
} as const

describe('deletion record: the row', () => {
  it('holds five fields and no content field', () => {
    const record = deletionRecord(base)
    expect(Object.keys(record).sort()).toEqual([...RECORD_FIELDS].sort())
    expect(carriesContent(record)).toBe(false)
    for (const field of CONTENT_FIELDS) {
      expect(Object.keys(record)).not.toContain(field)
    }
    expect(SIZE_BANDS).toHaveLength(5)
    expect(REASON_CLASSES).toEqual([
      'person',
      'retention',
      'workspace_deletion',
      'key_destruction',
      'moderation',
    ])
  })

  it('refuses a hash after deletion and keeps one only while the item lives', () => {
    expect(requestHashAfterDeletion()).toEqual({
      ok: false,
      reason: 'hash_confirms_content',
      line: { key: 'vault.deletion.noHashAfter' },
    })
    expect(hashLivesWithItem()).toBe(true)
  })
})

describe('deletion record: a version', () => {
  it('records the version beside the item and leaves the item row alone', () => {
    const record = versionDeletionRecord({
      itemId: 'item-1',
      versionNumber: 3,
      at,
      actor: 'ana',
      reasonClass: 'person',
    })
    expect(record.versionNumber).toBe(3)
    expect(record.itemId).toBe('item-1')
    expect(itemRecordSurvivesVersionDeletion(null)).toBe(true)
    expect(versionActor('retention', 'ana')).toBe('retention_rule')
    expect(versionActor('person', 'ana')).toBe('ana')
  })
})

describe('deletion record: a workspace', () => {
  it('keeps coarse counts and no per item rows', () => {
    expect(coarseCount(9)).toBe('under_10')
    expect(coarseCount(10)).toBe('10_100')
    expect(coarseCount(999)).toBe('100_1000')
    expect(coarseCount(1000)).toBe('over_1000')
    const record = workspaceDeletionRecord({
      workspaceId: 'ws-1',
      at,
      actor: 'ana',
      itemsByType: { note: 4, file: 250 },
      reasonClass: 'workspace_deletion',
    })
    expect(record.counts).toEqual({ note: 'under_10', file: '100_1000' })
    expect(leavesPerItemRows()).toBe(false)
  })
})

describe('deletion record: lifetime', () => {
  it('follows the audit retention, extends for a hold and shows the period first', () => {
    const plain = recordLifetime(365, false)
    expect(plain.days).toBe(365)
    expect(plain.extendedByHold).toBe(false)
    expect(plain.shownBeforeConfirm).toBe(true)
    const held = recordLifetime(365, true)
    expect(held.days).toBe(730)
    expect(held.extendedByHold).toBe(true)
    expect(deletedWithAuditTrim()).toBe(true)
  })
})

describe('deletion record: a failed deletion', () => {
  it('writes neither the row nor the removal when the transaction fails', () => {
    const failed = deleteInTransaction(deletionRecord(base), false)
    expect(failed).toEqual({ record: null, itemStillReadable: true })
    const ok = deleteInTransaction(deletionRecord(base), true)
    expect(ok.itemStillReadable).toBe(false)
    expect(ok.record?.itemId).toBe('item-1')
  })

  it('repairs the bytes with its own row and never restores the item', () => {
    const repair = repairByteRemoval('item-1', 4096, at)
    expect(repair.kind).toBe('byte_removal')
    expect(rowsLinkedBy()).toBe('itemId')
    expect(byteRemovalRestoresItem()).toBe(false)
    expect(tellsPersonAboutByteRemoval()).toBe(false)
    expect(repairAlert(23)).toEqual({ alert: null })
    expect(repairAlert(24)).toEqual({ alert: 'operators' })
  })
})

describe('deletion record: a legal hold', () => {
  it('refuses the deletion, records the attempt and writes no row', () => {
    const refused = attemptDeletionOnHeldItem('hold-42')
    expect(refused.reason).toBe('legal_hold')
    expect(refused.holdReference).toBe('hold-42')
    expect(refused.attemptRecorded).toBe(true)
    expect(refused.line.params.hold).toBe('hold-42')
    expect(recordAfterRefusedAttempt()).toBeNull()
    expect(refusalCountedInAudit()).toBe(true)
  })
})

describe('deletion record: a person asks', () => {
  it('returns ids, times and reason classes with no titles and no bands', () => {
    const history = deletionHistoryForPerson([deletionRecord(base)])
    expect(history.file).toBe(true)
    expect(history.withinDays).toBe(30)
    expect(history.titles).toBe(false)
    expect(history.sizeBands).toBe(false)
    expect(history.rows[0]).toEqual({ itemId: 'item-1', at, reasonClass: 'person' })
  })
})

describe('deletion record: a secret field', () => {
  it('keeps the label, destroys the key and the people list, and refuses a reveal', () => {
    const deletion = secretFieldDeletion({
      itemId: 'item-1',
      fieldLabel: 'api key',
      at,
      actor: 'ana',
    })
    expect(deletion.record).toEqual({
      itemId: 'item-1',
      fieldLabel: 'api key',
      at,
      actor: 'ana',
    })
    expect(deletion.keyDestroyed).toBe(true)
    expect(deletion.peopleListDeleted).toBe(true)
    expect(deletion.wrappingsRemoved).toBe(true)
    expect(Object.keys(deletion.record)).not.toContain('value')
    expect(revealAfterFieldDeletion()).toEqual({ ok: false, reason: 'key_destroyed' })
    expect(detectsSecretInLabel()).toBe(false)
  })
})

describe('deletion record: the limits', () => {
  it('states seven limits and resolves a conflict for security', () => {
    expect(DELETION_LIMITS).toHaveLength(7)
    expect(new Set(DELETION_LIMITS).size).toBe(7)
    expect(DELETION_CONFLICT_RULE.resolvesFor).toBe('security')
  })
})
