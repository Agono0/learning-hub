/**
 * Migration 611 and the capture intake repository (spec 17.8 CRL-001, CRL-003, CRL-004).
 *
 * Three rules live here rather than in the route: the idempotency record a repeated input id reads,
 * the recent captures at one URL that the merge decision needs, and the merge log that makes an
 * automatic merge reversible for 24 hours.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { createMigrationContext } from '../src/migrations'
import { captureInputsAndMergeLogMigration } from '../src/migrations/614-capture-inputs-and-merge-log'
import * as captureIntakeRepo from '../src/repos/capture-intake'
import { createQuickCapture, getRawDb, initDb, setDb } from '../src/index'
import { recordExpiry } from '@learning-hub/core/capture/idempotency'

const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE

beforeEach(async () => {
  const db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'cintake-')), 'db.sqlite') })
  setDb(db)
  // Idempotent: applying twice must not throw or create a second table.
  captureInputsAndMergeLogMigration.up(createMigrationContext(getRawDb()))
  captureInputsAndMergeLogMigration.up(createMigrationContext(getRawDb()))
})

describe('611 capture-inputs-and-merge-log', () => {
  it('creates both tables and their indexes', () => {
    const raw = getRawDb()
    const tables = (
      raw.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as { name: string }[]
    ).map((t) => t.name)
    expect(tables).toContain('capture_inputs')
    expect(tables).toContain('capture_merge_log')
    const indexes = (
      raw.prepare("SELECT name FROM sqlite_master WHERE type = 'index'").all() as { name: string }[]
    ).map((i) => i.name)
    expect(indexes).toContain('capture_inputs_expiry_idx')
    expect(indexes).toContain('capture_merge_log_kept_idx')
  })
})

describe('idempotency records', () => {
  it('round trips an input id with the item it produced', () => {
    const capture = createQuickCapture({ text: 'a page' })
    const now = Date.parse('2026-12-04T10:00:00.000Z')
    captureIntakeRepo.recordInput(
      {
        inputId: '01JGZ3Q9W0K7Y8M2N4P6R8T0V2',
        itemId: capture.id,
        contentHash: 'txt-abc123',
        clientVersion: '0.1.0',
        expiresAt: recordExpiry(now),
      },
      { now },
    )
    const record = captureIntakeRepo.findInputRecord('01JGZ3Q9W0K7Y8M2N4P6R8T0V2')
    expect(record).toMatchObject({
      inputId: '01JGZ3Q9W0K7Y8M2N4P6R8T0V2',
      itemId: String(capture.id),
      contentHash: 'txt-abc123',
      createdAt: now,
    })
  })

  it('drops a record once its 30 days are up, on the next write', () => {
    const capture = createQuickCapture({ text: 'a page' })
    const now = Date.parse('2026-12-04T10:00:00.000Z')
    captureIntakeRepo.recordInput(
      {
        inputId: 'expired-one',
        itemId: capture.id,
        contentHash: 'txt-old',
        expiresAt: recordExpiry(now),
      },
      { now },
    )
    // A later write prunes it, so the table does not grow one row per capture forever.
    captureIntakeRepo.recordInput(
      {
        inputId: 'fresh-one',
        itemId: capture.id,
        contentHash: 'txt-new',
        expiresAt: recordExpiry(now + 40 * 24 * 60 * MINUTE),
      },
      { now: now + 40 * 24 * 60 * MINUTE },
    )
    expect(captureIntakeRepo.findInputRecord('expired-one')).toBeNull()
    expect(captureIntakeRepo.findInputRecord('fresh-one')).not.toBeNull()
  })

  it('answers null for an id that was never used', () => {
    expect(captureIntakeRepo.findInputRecord('01JGZ3Q9W0K7Y8M2N4P6R8T0V3')).toBeNull()
  })
})

describe('recent captures at a URL', () => {
  it('returns the captures inside the window, newest first', () => {
    const older = createQuickCapture({ text: 'first', sourceUrl: 'https://x.test/a' })
    const newer = createQuickCapture({ text: 'second', sourceUrl: 'https://x.test/a' })
    createQuickCapture({ text: 'other', sourceUrl: 'https://x.test/b' })
    const now = Date.now()
    const found = captureIntakeRepo.recentCapturesByUrl({
      url: 'https://x.test/a',
      since: now - 10 * MINUTE,
    })
    expect(found.map((item) => item.id)).toEqual([newer.id, older.id])
  })

  it('leaves out a capture older than the window', () => {
    createQuickCapture({ text: 'old', sourceUrl: 'https://x.test/c' })
    const found = captureIntakeRepo.recentCapturesByUrl({
      url: 'https://x.test/c',
      since: Date.now() + MINUTE,
    })
    expect(found).toHaveLength(0)
  })
})

describe('the automatic merge log', () => {
  const original = {
    itemId: 'second-device',
    url: 'https://x.test/a',
    body: 'the second body',
    tags: ['from-phone'],
    note: null,
    capturedAt: Date.parse('2026-12-04T10:04:00.000Z'),
    source: 'share',
  }

  it('restores the second capture as its own item and marks the entry undone', () => {
    const kept = createQuickCapture({ text: 'the first body', sourceUrl: 'https://x.test/a' })
    const mergedAt = Date.parse('2026-12-04T10:05:00.000Z')
    const mergeId = captureIntakeRepo.recordAutoMerge(
      { keptItemId: kept.id, mergedInputId: original.itemId, original },
      { now: mergedAt },
    )
    const result = captureIntakeRepo.undoAutoMerge({ itemId: kept.id }, { now: mergedAt + HOUR })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.mergeId).toBe(mergeId)
    const restored = captureIntakeRepo.findCapture(result.restoredItemId)
    expect(restored).toMatchObject({
      text: 'the second body',
      sourceUrl: 'https://x.test/a',
      tags: ['from-phone'],
    })
    // A second undo finds nothing left to undo on that item.
    expect(
      captureIntakeRepo.undoAutoMerge({ itemId: kept.id }, { now: mergedAt + 2 * HOUR }),
    ).toMatchObject({ ok: false, status: 404 })
  })

  it('refuses once the 24 hour window has passed', () => {
    const kept = createQuickCapture({ text: 'the first body', sourceUrl: 'https://x.test/d' })
    const mergedAt = Date.parse('2026-12-04T10:05:00.000Z')
    captureIntakeRepo.recordAutoMerge(
      { keptItemId: kept.id, mergedInputId: 'second-device', original },
      { now: mergedAt },
    )
    expect(
      captureIntakeRepo.undoAutoMerge({ itemId: kept.id }, { now: mergedAt + 25 * HOUR }),
    ).toMatchObject({ ok: false, status: 410 })
  })

  it('answers 404 for an item nothing was merged into', () => {
    const plain = createQuickCapture({ text: 'nothing merged here' })
    expect(captureIntakeRepo.undoAutoMerge({ itemId: plain.id })).toMatchObject({
      ok: false,
      status: 404,
    })
  })
})
