import { describe, expect, it } from 'vitest'

import {
  ARCHIVE_FIELDS,
  EXPORT_BATCH_SIZE,
  EXPORT_CONFLICT_RULE,
  EXPORT_CONTENT,
  EXPORT_DEADLINE_DAYS,
  EXPORT_LIMITS,
  LINK_LIFETIME_DAYS,
  LINK_USES,
  PART_RETENTION_HOURS,
  acceptPartial,
  adminExportForAnotherPerson,
  archiveCarriesKeyMaterial,
  archiveOffered,
  cancelExport,
  closeOnDeadline,
  deliveryLink,
  downloadRecord,
  emailAttachmentAllowed,
  expiredLink,
  exportRecord,
  exportScope,
  includeSecretFields,
  legalRequestProduces,
  manifestEntry,
  omission,
  partialOption,
  readReportIncluded,
  recordRetentionDays,
  remainingLine,
  requestNotice,
  resumeFrom,
  serverDecrypts,
  startExport,
  workspaceExportIncludesPersonalItems,
  type Part,
} from '../src/private-vault/data-export'

const at = 1_700_000_000_000
const day = 86_400_000

describe('export: starting on a device', () => {
  it('packs on a device in batches of fifty', () => {
    expect(EXPORT_BATCH_SIZE).toBe(50)
    const started = startExport({
      id: 'e1',
      requester: 'ana',
      at,
      itemIds: ['i1', 'i2'],
      deviceAvailable: true,
    })
    expect(started.ok).toBe(true)
    if (!started.ok) return
    expect(started.request.status).toBe('packing')
    expect(started.request.closesAt).toBe(at + EXPORT_DEADLINE_DAYS * day)
  })

  it('waits with no device, offers recovery, and closes after thirty days', () => {
    const waiting = startExport({
      id: 'e2',
      requester: 'ana',
      at,
      itemIds: ['i1'],
      deviceAvailable: false,
    })
    expect(waiting.ok).toBe(false)
    if (waiting.ok) return
    expect(waiting.reason).toBe('no_device')
    expect(waiting.recoveryOffered).toBe(true)
    expect(waiting.request.status).toBe('waiting_device')
    expect(serverDecrypts()).toBe(false)
    expect(closeOnDeadline(waiting.request, at + day).status).toBe('waiting_device')
    expect(closeOnDeadline(waiting.request, at + EXPORT_DEADLINE_DAYS * day).status).toBe('closed')
  })
})

describe('export: what it contains', () => {
  it('holds content, versions and metadata and no key material', () => {
    expect(EXPORT_CONTENT.itemContent).toBe(true)
    expect(EXPORT_CONTENT.versionHistory).toBe(true)
    expect(EXPORT_CONTENT.itemMetadata).toBe(true)
    expect(EXPORT_CONTENT.keyMaterial).toBe(false)
    expect(EXPORT_CONTENT.wrappedKey).toBe(false)
    expect(EXPORT_CONTENT.deviceRecord).toBe(false)
    expect(EXPORT_CONTENT.secretFieldsByDefault).toBe(false)
    expect(archiveCarriesKeyMaterial()).toBe(false)
    expect(ARCHIVE_FIELDS).not.toContain('keys')
    expect(includeSecretFields(false)).toEqual({ include: false })
    expect(includeSecretFields(true)).toEqual({ include: true })
  })

  it('lists an item it cannot decrypt by id and epoch', () => {
    expect(omission('i9', 3, false)).toEqual({ itemId: 'i9', epoch: 3, reason: 'key_unavailable' })
    expect(omission('i9', 3, true).reason).toBe('key_destroyed')
    expect(manifestEntry('part-1', 'abc')).toEqual({ file: 'part-1', hash: 'abc' })
  })
})

describe('export: an interrupted export', () => {
  const parts: Part[] = [
    { index: 0, itemIds: ['a', 'b'], manifestWritten: true },
    { index: 1, itemIds: ['c'], manifestWritten: false },
    { index: 2, itemIds: ['d', 'e'], manifestWritten: false },
  ]

  it('resumes from the last complete part and re-packs the incomplete one', () => {
    const state = resumeFrom(parts)
    expect(state.lastCompleteIndex).toBe(0)
    expect(state.repack?.index).toBe(1)
    expect(state.remaining).toBe(3)
    expect(remainingLine(3).params.remaining).toBe(3)
  })

  it('never offers an archive without a complete manifest', () => {
    expect(archiveOffered(parts)).toBe(false)
    expect(archiveOffered(parts.map((part) => ({ ...part, manifestWritten: true })))).toBe(true)
    expect(archiveOffered([])).toBe(false)
    expect(cancelExport()).toEqual({
      partsDeletedAfterHours: PART_RETENTION_HOURS,
      status: 'cancelled',
    })
  })
})

describe('export: a partial export', () => {
  it('appears only with omissions, marks the archive and records the acceptance', () => {
    expect(partialOption(0)).toEqual({ shown: false, count: 0 })
    expect(partialOption(2)).toEqual({ shown: true, count: 2 })
    const accepted = acceptPartial({
      omissions: [omission('i9', 1, false)],
      undecryptableIds: ['i9'],
      at,
    })
    expect(accepted.ok).toBe(true)
    if (!accepted.ok) return
    expect(accepted.archive.nameMarker).toBe('partial')
    expect(accepted.recorded.count).toBe(1)
  })

  it('refuses an omission of something the person can decrypt', () => {
    expect(
      acceptPartial({ omissions: [omission('i1', 1, false)], undecryptableIds: [], at }),
    ).toEqual({ ok: false, reason: 'omits_decryptable' })
    expect(acceptPartial({ omissions: [], undecryptableIds: [], at })).toEqual({
      ok: false,
      reason: 'nothing_omitted',
    })
  })
})

describe('export: a workspace the person left', () => {
  it('excludes those items unless the workspace keeps their own items', () => {
    const items = [
      { id: 'mine', workspaceId: 'ws-1' },
      { id: 'left', workspaceId: 'ws-old' },
    ]
    const excluded = exportScope(items, ['ws-old'], false)
    expect(excluded.included).toEqual(['mine'])
    expect(excluded.excluded).toEqual(['left'])
    expect(excluded.line.params.count).toBe(1)
    const kept = exportScope(items, ['ws-old'], true)
    expect(kept.included).toEqual(['mine', 'left'])
    expect(readReportIncluded()).toBe(false)
  })
})

describe('export: delivery', () => {
  it('gives a seven day, three use link that needs a session and a step up', () => {
    const link = deliveryLink(at)
    expect(link.availableUntil).toBe(at + LINK_LIFETIME_DAYS * day)
    expect(link.uses).toBe(LINK_USES)
    expect(link.requiresSession).toBe(true)
    expect(link.requiresStepUp).toBe(true)
    expect(emailAttachmentAllowed()).toBe(false)
    expect(downloadRecord(at, 'dev-1')).toEqual({ at, deviceId: 'dev-1', content: null })
    expect(expiredLink().regeneratesArchive).toBe(true)
  })
})

describe('export: someone else asking', () => {
  it('refuses an admin export and produces metadata only for a legal request', () => {
    expect(adminExportForAnotherPerson()).toEqual({ allowed: false, reason: 'no_admin_export' })
    expect(legalRequestProduces()).toBe('metadata_only')
    expect(requestNotice()).toEqual({ told: true, recorded: true })
    expect(workspaceExportIncludesPersonalItems()).toBe(false)
  })
})

describe('export: the record', () => {
  it('holds counts and times and no passphrase or title', () => {
    const record = exportRecord({
      requestAt: at,
      itemCount: 12,
      partCount: 2,
      deliveredAt: at + day,
      expiresAt: at + 8 * day,
      reasonClass: null,
    })
    expect(record.passphrase).toBeNull()
    expect(record.titles).toBeNull()
    expect(Object.keys(record)).not.toContain('passphraseHint')
    expect(record.itemCount).toBe(12)
    expect(recordRetentionDays(365)).toBe(365)
    expect(
      exportRecord({ requestAt: at, itemCount: 0, partCount: 0, reasonClass: 'cancelled' })
        .reasonClass,
    ).toBe('cancelled')
  })
})

describe('export: the limits', () => {
  it('states seven limits and resolves a conflict for security', () => {
    expect(EXPORT_LIMITS).toHaveLength(7)
    expect(new Set(EXPORT_LIMITS).size).toBe(7)
    expect(EXPORT_CONFLICT_RULE.resolvesFor).toBe('security')
  })
})
