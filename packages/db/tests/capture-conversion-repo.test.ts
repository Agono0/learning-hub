/**
 * Migration 619 and the conversion a capture keeps (spec 17.09 CNV-001, CNV-007).
 *
 * A capture that came from a page carries the converter's state, its per-kind losses and the two
 * character counts; a capture typed by hand carries nothing and the inbox reports nothing. The
 * migration is applied twice, the same stand-in the capture rules tests use, to prove idempotence.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import { createMigrationContext } from '../src/migrations'
import { captureConversionMigration } from '../src/migrations/620-capture-conversion'
import {
  createQuickCapture,
  createQuickCaptureOnce,
  getRawDb,
  initDb,
  listInbox,
  setDb,
  type LearningHubDB,
} from '../src/index'
import { quickCaptures } from '../src/schema'

let db: LearningHubDB

beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'ccnv-')), 'db.sqlite') })
  setDb(db)
  captureConversionMigration.up(createMigrationContext(getRawDb()))
  captureConversionMigration.up(createMigrationContext(getRawDb()))
})

const CONVERSION = {
  state: 'lossy',
  losses: { link: 2, table: 1 },
  sourceChars: 900,
  textChars: 640,
}

describe('capture conversion columns', () => {
  it('stores the loss list, the state and the counts on the row', () => {
    const row = createQuickCapture({
      text: 'A guide',
      sourceUrl: 'https://example.com/a',
      conversion: CONVERSION,
    })
    const stored = db.select().from(quickCaptures).where(eq(quickCaptures.id, row.id)).get()!
    expect(stored.conversionState).toBe('lossy')
    expect(stored.conversionLoss).toEqual({ link: 2, table: 1 })
    expect(stored.sourceChars).toBe(900)
    expect(stored.textChars).toBe(640)
  })

  it('reads back through the inbox item, and null for a capture typed by hand', () => {
    createQuickCapture({ text: 'typed by hand' })
    createQuickCapture({ text: 'a page', conversion: CONVERSION })
    const items = listInbox({ today: '2026-12-04' })
    const typed = items.find((i) => i.text === 'typed by hand')!
    const converted = items.find((i) => i.text === 'a page')!
    expect(typed.conversion).toBeNull()
    expect(converted.conversion).toEqual(CONVERSION)
  })

  it('keeps the conversion through the idempotent write path', () => {
    const { capture } = createQuickCaptureOnce({
      text: 'a page',
      clientId: 'client-1',
      conversion: { ...CONVERSION, state: 'degraded', losses: { table: 1 } },
    })
    const stored = db.select().from(quickCaptures).where(eq(quickCaptures.id, capture.id)).get()!
    expect(stored.conversionState).toBe('degraded')
    expect(stored.conversionLoss).toEqual({ table: 1 })
  })
})
