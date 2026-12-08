/** GET/POST /api/platform/intake against an isolated temp database. CI only. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { createManifest, updateFile } from '@learning-hub/core/platform-intake'
import { makeTestOwner, ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-intake-')), 'api.db')

let H: {
  get: typeof import('@/server/handlers/platform/intake/route').GET
  post: typeof import('@/server/handlers/platform/intake/route').POST
}

beforeAll(async () => {
  const route = await import('@/server/handlers/platform/intake/route')
  H = { get: route.GET, post: route.POST }
})

const URL_ = 'http://localhost/api/platform/intake'
const post = (body: unknown) =>
  H.post(
    new Request(URL_, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...ownerHeaders() },
      body: JSON.stringify(body),
    }),
  )
const read = async () => {
  const res = await H.get(new Request(URL_, { headers: ownerHeaders() }))
  return (await res.json()) as {
    events: { reason: string; count: number }[]
    totals: { reason: string; total: number }[]
    unfinishedImport: { batchId: string; total: number; pending: number } | null
  }
}

describe('/api/platform/intake', () => {
  it('starts empty', async () => {
    const body = await read()
    expect(body.events).toEqual([])
    expect(body.unfinishedImport).toBeNull()
  })

  it('logs a reason code and totals a dropped flood', async () => {
    expect(
      (
        await post({
          action: 'log',
          kind: 'deep_link',
          outcome: 'rejected',
          reason: 'unknown_action',
        })
      ).status,
    ).toBe(201)
    await post({
      action: 'log',
      kind: 'deep_link',
      outcome: 'dropped',
      reason: 'rate_limited',
      count: 30,
      platform: 'android',
    })
    const body = await read()
    expect(body.events.map((e) => e.reason)).toEqual(['rate_limited', 'unknown_action'])
    expect(body.totals[0]).toMatchObject({ reason: 'rate_limited', total: 30 })
  })

  it('refuses a link, a file name or free text as a reason', async () => {
    for (const reason of [
      'learninghub://notes?id=1',
      'My Notes.md',
      'Has Spaces',
      'x'.repeat(100),
      'a',
    ]) {
      const res = await post({ action: 'log', kind: 'import', outcome: 'failed', reason })
      expect(res.status).toBeGreaterThanOrEqual(400)
    }
    expect((await read()).events).toHaveLength(2)
  })

  it('stores a manifest, reports the unfinished batch, then finishes it', async () => {
    let manifest = createManifest('batch-api-1', '2026-12-01T10:00:00Z', [
      { name: 'a.md', sizeBytes: 5 },
      { name: 'b.md', sizeBytes: 6 },
    ])
    expect((await post({ action: 'manifest', manifest })).status).toBe(200)
    expect((await read()).unfinishedImport).toMatchObject({
      batchId: 'batch-api-1',
      total: 2,
      pending: 2,
    })
    manifest = updateFile(updateFile(manifest, 'f0', { status: 'imported' }), 'f1', {
      status: 'failed',
      failure: 'malformed',
    })
    await post({ action: 'manifest', manifest })
    expect((await read()).unfinishedImport).toBeNull()
  })

  it('rejects a malformed manifest and discards a batch', async () => {
    expect((await post({ action: 'manifest', manifest: { nope: true } })).status).toBe(400)
    const m = createManifest('batch-api-2', '2026-12-01T11:00:00Z', [
      { name: 'c.md', sizeBytes: 1 },
    ])
    await post({ action: 'manifest', manifest: m })
    expect((await post({ action: 'discard', batchId: 'batch-api-2' })).status).toBe(200)
    expect((await post({ action: 'discard', batchId: 'batch-api-2' })).status).toBe(404)
  })

  it('clears the log', async () => {
    const res = await post({ action: 'clear-log' })
    expect(res.status).toBe(200)
    expect((await read()).events).toEqual([])
  })
})

describe('who may use the intake route', () => {
  it('answers 401 with no credential, for a read and a write, and changes nothing', async () => {
    await post({ action: 'log', kind: 'share', outcome: 'rejected', reason: 'too_large' })
    const before = (await read()).events.length
    const getRes = await H.get(new Request(URL_))
    const postRes = await H.post(
      new Request(URL_, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'clear-log' }),
      }),
    )
    expect(getRes.status).toBe(401)
    expect(postRes.status).toBe(401)
    expect((await read()).events.length).toBe(before)
  })

  it('answers 403 for a valid session that is not the owner', async () => {
    const db = await import('@learning-hub/db')
    ownerHeaders()
    const foreign = db.createVerifiedSession({
      actorId: 'someone-else',
      kind: 'browser',
      deviceLabel: 'foreign',
    })
    const headers = {
      cookie: `lh_session=${encodeURIComponent(foreign.token)}`,
      host: 'localhost',
      'sec-fetch-site': 'same-origin',
      'content-type': 'application/json',
    }
    expect((await H.get(new Request(URL_, { headers }))).status).toBe(403)
    const w = await H.post(
      new Request(URL_, { method: 'POST', headers, body: JSON.stringify({ action: 'clear-log' }) }),
    )
    expect(w.status).toBe(403)
  })
})

describe("a key cannot reach another principal's intake rows", () => {
  it('refuses a real key at the capability door, and the batch and the log survive', async () => {
    const db = await import('@learning-hub/db')
    const owner = await makeTestOwner()
    const workspaceId = db.createWorkspace({
      name: 'Intake',
      creatorId: owner.actorId,
      creatorEmail: 'owner@example.test',
      creatorLanguage: 'en',
    }).workspaceId
    const key = db.apiKeysRepo.createApiKey({
      workspaceId,
      principalId: owner.actorId,
      label: 'intake',
      scopes: ['page:read'],
    }).value

    // The owner this test just paired, not the module-level helper: `makeTestOwner()` opens the
    // database this file named, while `post`/`read` carry owner headers cached against the one the
    // harness opened before the file ran. Using them here asked as an owner from the other database
    // and read 401 as a route refusal. Same requests, same owner, one database.
    const asOwner = (body: unknown) =>
      H.post(owner.request(URL_, { method: 'POST', json: body }))
    const readAsOwner = async () => (await H.get(owner.request(URL_))).json()

    const batch = createManifest('batch-key-1', '2026-12-02T10:00:00Z', [
      { name: 'k.md', sizeBytes: 2 },
    ])
    expect((await asOwner({ action: 'manifest', manifest: batch })).status).toBe(200)
    await asOwner({ action: 'log', kind: 'share', outcome: 'rejected', reason: 'too_large' })
    const before = (await readAsOwner()).events.length

    const asKey = (body: unknown) =>
      H.post(
        new Request(URL_, {
          method: 'POST',
          headers: { ...owner.bearer(key), 'content-type': 'application/json' },
          body: JSON.stringify(body),
        }),
      )

    expect((await asKey({ action: 'discard', batchId: 'batch-key-1' })).status).toBe(403)
    expect((await asKey({ action: 'clear-log' })).status).toBe(403)
    const after = await readAsOwner()
    expect(after.unfinishedImport?.batchId).toBe('batch-key-1')
    expect(after.events.length).toBe(before)
  })
})
