/**
 * /api/saved-searches against an isolated temp database (spec 17.22, QRY-001; migration 229).
 *
 * Migration 229 is registered by the integrator when this lands, so the test applies it directly,
 * like the repository test does. Covers the route contract the pure and repo tests cannot see:
 * zod parsing, the 201/400/404 statuses with the stable `code` tag, URL-encoded names (Arabic and
 * spaces), and the PATCH/DELETE-by-name flow. CI only.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'
import { OwnerRequest as Request } from './helpers/principal'
const authed = (url: string, init?: RequestInit) =>
  new Request(url, { ...init, headers: { ...ownerHeaders(), ...(init?.headers ?? {}) } })

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-saved-searches-')), 'api.db')

let Collection: {
  GET: typeof import('@/server/handlers/saved-searches/route').GET
  POST: typeof import('@/server/handlers/saved-searches/route').POST
}
let Item: {
  PATCH: typeof import('@/server/handlers/saved-searches/[name]/route').PATCH
  DELETE: typeof import('@/server/handlers/saved-searches/[name]/route').DELETE
}

const ctx = (name: string) => ({ params: Promise.resolve({ name: encodeURIComponent(name) }) })
const req = (url: string, method: string, body?: unknown) =>
  authed(`http://localhost${url}`, {
    method,
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

beforeAll(async () => {
  const dbm = await import('@learning-hub/db')
  // Stand-in for the integrator's registration of migration 229 (idempotent, matches schema.ts).
  dbm.getRawDb().exec(`CREATE TABLE IF NOT EXISTS "saved_searches" (
    "id" INTEGER PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "name_key" TEXT NOT NULL,
    "query" TEXT NOT NULL,
    "created_at" TEXT NOT NULL,
    "updated_at" TEXT NOT NULL,
    "deleted_at" TEXT
  );`)
  // Like migration 229: ensureSchema may already have created a FULL index of this name (its DDL
  // generator drops WHERE clauses), so drop it before creating the partial one.
  dbm.getRawDb().exec(`DROP INDEX IF EXISTS "saved_searches_name_key_uq";`)
  dbm
    .getRawDb()
    .exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "saved_searches_name_key_uq" ON "saved_searches" ("name_key") WHERE "deleted_at" IS NULL;`,
    )
  Collection = await import('@/server/handlers/saved-searches/route')
  Item = await import('@/server/handlers/saved-searches/[name]/route')
})

describe('/api/saved-searches', () => {
  it('creates, lists oldest first, and refuses a duplicate with the stable code', async () => {
    const created = await Collection.POST(
      req('/api/saved-searches', 'POST', {
        name: 'Biology',
        query: 'tag:biology',
      }),
    )
    expect(created.status).toBe(201)
    const createdJson = await created.json()
    expect(createdJson.search).toMatchObject({ name: 'Biology', query: 'tag:biology' })

    await Collection.POST(req('/api/saved-searches', 'POST', { name: 'Reading', query: 'neural' }))
    const list = await (await Collection.GET(req('/api/saved-searches', 'GET'))).json()
    expect(list.searches.map((s: { name: string }) => s.name)).toEqual(['Biology', 'Reading'])

    const dup = await Collection.POST(
      req('/api/saved-searches', 'POST', {
        name: 'biology',
        query: 'other',
      }),
    )
    expect(dup.status).toBe(400)
    expect(await dup.json()).toMatchObject({ code: 'duplicate-name' })

    const empty = await Collection.POST(
      req('/api/saved-searches', 'POST', { name: ' ', query: 'x' }),
    )
    expect(empty.status).toBe(400)
    expect(await empty.json()).toMatchObject({ code: 'empty-name' })
  })

  it('renames and re-queries by name, including an Arabic name with spaces', async () => {
    await Collection.POST(
      req('/api/saved-searches', 'POST', {
        name: 'ملاحظات الفيزياء',
        query: 'tag:physics',
      }),
    )
    const renamed = await Item.PATCH(
      req('/api/saved-searches/x', 'PATCH', { name: 'فيزياء ١٠١', query: 'tag:physics kind:note' }),
      ctx('ملاحظات الفيزياء'),
    )
    expect(renamed.status).toBe(200)
    expect(await renamed.json()).toMatchObject({
      ok: true,
      search: { name: 'فيزياء ١٠١', query: 'tag:physics kind:note' },
    })
    // The old name is gone; the new one resolves case-insensitively.
    const missing = await Item.PATCH(
      req('/api/saved-searches/x', 'PATCH', { name: 'x' }),
      ctx('ملاحظات الفيزياء'),
    )
    expect(missing.status).toBe(404)
    expect(await missing.json()).toMatchObject({ code: 'not-found' })
  })

  it('rejects a patch with nothing to update and an over-long body', async () => {
    const nothing = await Item.PATCH(req('/api/saved-searches/x', 'PATCH', {}), ctx('Biology'))
    expect(nothing.status).toBe(400)
    const longName = await Collection.POST(
      req('/api/saved-searches', 'POST', { name: 'a'.repeat(201), query: 'x' }),
    )
    expect(longName.status).toBe(400)
  })

  it('deletes as a tombstone and the name can be saved again', async () => {
    // The ruling for the synced table: a delete leaves a tombstone row (deleted_at set) so sync
    // carries it, and the partial unique index frees the name for a fresh save.
    await Collection.POST(
      req('/api/saved-searches', 'POST', { name: 'Temporary', query: 'tag:tmp' }),
    )
    const gone = await Item.DELETE(req('/api/saved-searches/Temporary', 'DELETE'), ctx('Temporary'))
    expect(gone.status).toBe(200)
    const dbm = await import('@learning-hub/db')
    const tombstones = dbm
      .getRawDb()
      .prepare(
        "SELECT COUNT(*) AS n FROM saved_searches WHERE name_key = 'temporary' AND deleted_at IS NOT NULL",
      )
      .get() as { n: number }
    expect(tombstones.n).toBe(1)
    const again = await Collection.POST(
      req('/api/saved-searches', 'POST', { name: 'Temporary', query: 'tag:new' }),
    )
    expect(again.status).toBe(201)
  })

  it('deletes by name and stays idempotent', async () => {
    const gone = await Item.DELETE(req('/api/saved-searches/Reading', 'DELETE'), ctx('Reading'))
    expect(gone.status).toBe(200)
    const again = await Item.DELETE(req('/api/saved-searches/Reading', 'DELETE'), ctx('Reading'))
    expect(again.status).toBe(200)
    const list = await (await Collection.GET(req('/api/saved-searches', 'GET'))).json()
    expect(list.searches.map((s: { name: string }) => s.name)).not.toContain('Reading')
  })
})
