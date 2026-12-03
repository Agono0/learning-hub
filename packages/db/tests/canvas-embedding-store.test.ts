/**
 * Canvas content reaches the related-content index (spec 22.9 REL-1001).
 *
 * The kind-to-store derivation named a store that does not exist for the canvas kind, so the
 * pending-embedding query threw and the status query caught it and reported the kind as 0 of 0. These
 * tests run the real queries against a real database, because that is the only place the failure
 * showed: it was a silent zero, not an error anyone saw.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

async function setup() {
  const { initDb } = await import('../src/index')
  const { canvases } = await import('../src/schema')
  const { getPendingEmbeddingTexts, getEmbeddingStatus } = await import('../src/repos/power-tools')
  const db = await initDb({
    path: join(mkdtempSync(join(tmpdir(), 'canvas-embed-')), 'db.sqlite'),
  })
  db.insert(canvases)
    .values({ title: 'Cell biology map', items: [{ id: 'n1', text: 'mitosis' }] })
    .run()
  return { db, getPendingEmbeddingTexts, getEmbeddingStatus }
}

describe('canvas embeddings', () => {
  it('the canvas pending-embedding query returns the row instead of throwing', async () => {
    const { db, getPendingEmbeddingTexts } = await setup()
    // Pass the handle explicitly: the repo functions fall back to getDb(), whose active
    // instance is shared through globalThis and can be re-registered by another test file
    // running in the same worker, which made this test flaky under load.
    const pending = getPendingEmbeddingTexts(['canvas'], 10, db)
    expect(pending).toHaveLength(1)
    expect(pending[0]).toMatchObject({ kind: 'canvas' })
    expect(pending[0]!.text).toContain('Cell biology map')
  })

  it('the canvas embedding status counts the row instead of reporting zero of zero', async () => {
    const { db, getEmbeddingStatus } = await setup()
    const canvas = getEmbeddingStatus(db).kinds.find((kind) => kind.kind === 'canvas')
    expect(canvas).toMatchObject({ kind: 'canvas', total: 1, indexed: 0 })
  })
})
