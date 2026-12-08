/**
 * POST /api/capture/organize/archive (spec 17.53, RNW-003 rule 4).
 *
 * What this proves: the restore writes. The route answers `{ ok, restored }`, and the row it
 * names has `archivedAt` null afterwards - read back from `quickCaptures`, not inferred from the
 * count the route returned. The count and the row are checked separately so a route that reports
 * a restore it did not perform fails here.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { OwnerRequest as Request } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-organize-archive-')), 'test.db')

let db: typeof import('@learning-hub/db')
let archive: typeof import('../src/server/handlers/capture/organize/archive/route')

beforeAll(async () => {
  db = await import('@learning-hub/db')
  archive = await import('../src/server/handlers/capture/organize/archive/route')
})

const post = (body: unknown) =>
  archive.POST(
    new Request('http://localhost/api/capture/organize/archive', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )

const rowOf = (id: number) =>
  db
    .getDb()
    .select()
    .from(db.quickCaptures)
    .where(eq(db.quickCaptures.id, id))
    .get()

describe('capture organize archive API', () => {
  it('restores an archived capture, and the row says so', async () => {
    const capture = db.createQuickCapture({ text: 'archive then restore' })
    const archivedAt = new Date().toISOString()
    db.getDb()
      .update(db.quickCaptures)
      .set({ archivedAt })
      .where(eq(db.quickCaptures.id, capture.id))
      .run()
    // The setup is asserted, so a restore that never had anything to restore cannot pass this test.
    expect(rowOf(capture.id)?.archivedAt).toBe(archivedAt)

    const res = await post({ ids: [capture.id] })
    expect(res.status).toBe(200)
    const body = (await res.json()) as { ok: boolean; restored: number }
    expect(body).toEqual({ ok: true, restored: 1 })

    expect(rowOf(capture.id)?.archivedAt ?? null).toBeNull()
  })

  it('refuses an id that is not there, and writes nothing', async () => {
    const capture = db.createQuickCapture({ text: 'untouched by a refused restore' })
    const archivedAt = new Date().toISOString()
    db.getDb()
      .update(db.quickCaptures)
      .set({ archivedAt })
      .where(eq(db.quickCaptures.id, capture.id))
      .run()

    const res = await post({ ids: [capture.id, 999_999_999] })
    expect(res.status).toBe(404)

    expect(rowOf(capture.id)?.archivedAt).toBe(archivedAt)
  })
})
