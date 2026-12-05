/**
 * Migration 379 and createQuickCaptureOnce (spec 17.65 SWK-002): a retry with the same client id
 * stores the capture once; no client id always stores a new row.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { createMigrationContext } from '../src/migrations'
import { captureClientIdMigration } from '../src/migrations/379-capture-client-id'
import { createQuickCaptureOnce, getRawDb, initDb, listQuickCaptures, setDb } from '../src/index'

beforeEach(async () => {
  const db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'cclient-')), 'db.sqlite') })
  setDb(db)
  // Idempotent: applying twice must not throw or add a second column.
  captureClientIdMigration.up(createMigrationContext(getRawDb()))
  captureClientIdMigration.up(createMigrationContext(getRawDb()))
})

describe('379 capture-client-id', () => {
  it('has a client_id column and a non-unique index', () => {
    const raw = getRawDb()
    const cols = (raw.pragma('table_info("quick_captures")') as { name: string }[]).map(
      (c) => c.name,
    )
    expect(cols).toContain('client_id')
    const idx = (
      raw.pragma('index_list("quick_captures")') as { name: string; unique: number }[]
    ).find((i) => i.name === 'quick_captures_client_idx')
    expect(idx?.unique).toBe(0)
  })

  it('stores a capture once per client id', () => {
    const a = createQuickCaptureOnce({ text: 'one', clientId: 'c-1' })
    const b = createQuickCaptureOnce({ text: 'one again', clientId: 'c-1' })
    expect(a.duplicate).toBe(false)
    expect(b.duplicate).toBe(true)
    expect(b.capture.id).toBe(a.capture.id)
    expect(listQuickCaptures(10, true)).toHaveLength(1)
  })

  it('always stores a new row without a client id', () => {
    createQuickCaptureOnce({ text: 'x' })
    createQuickCaptureOnce({ text: 'x' })
    expect(listQuickCaptures(10, true)).toHaveLength(2)
  })
})
