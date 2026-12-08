/** /api/collab/ops over a temp database (spec 09 COL-001, ADR 0005). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { PageDoc, type Op } from '@learning-hub/core/collab-merge'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-ops-')), 'api.db')

type Route = typeof import('@/server/handlers/collab/ops/route')
let H: Route
let scope = ''
let pageId = ''

const req = (qs: string, method = 'GET', body?: unknown, headers: Record<string, string> = {}) =>
  new Request(`http://localhost/api/collab/ops${qs}`, {
    method,
    headers: { ...headers, ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const append = (ops: unknown[], extra: Record<string, unknown> = {}, qs = `?${scope}`) =>
  H.POST(req(qs, 'POST', { pageId, replica: 'A', ops, ...extra }, ownerHeaders()))
const read = async (after = 0, limit?: number) =>
  (await (
    await H.GET(
      req(
        `?${scope}&pageId=${pageId}&after=${after}${limit ? `&limit=${limit}` : ''}`,
        'GET',
        undefined,
        ownerHeaders(),
      ),
    )
  ).json()) as {
    ops: { seq: number; replica: string; actor: string | null; op: Op }[]
    lastSeq: number
    nextAfter: number
    hasMore: boolean
  }

beforeAll(async () => {
  H = await import('@/server/handlers/collab/ops/route')
  const workspaces = await import('@/server/handlers/workspaces/route')
  const pages = await import('@/server/handlers/pages/route')
  const post = (path: string, body: unknown) =>
    new Request(`http://localhost/api/${path}`, {
      method: 'POST',
      headers: { ...ownerHeaders(), 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
  const w = await (
    await workspaces.POST(post('workspaces', { action: 'create', name: 'O' }))
  ).json()
  scope = `workspaceId=${w.workspace.id}`
  const doc = await (
    await pages.POST(post(`pages?${scope}`, { title: 'Doc', markdown: '# Doc\n' }))
  ).json()
  pageId = doc.page.id
})

describe('/api/collab/ops', () => {
  it('answers 401 with no credential and 403 for a session that is not the owner', async () => {
    expect((await H.GET(req(`?${scope}&pageId=${pageId}`))).status).toBe(401)
    expect((await H.POST(req(`?${scope}`, 'POST', { pageId, replica: 'A', ops: [] }))).status).toBe(
      401,
    )
    const db = await import('@learning-hub/db')
    ownerHeaders()
    const foreign = db.createVerifiedSession({
      actorId: 'someone-else',
      kind: 'browser',
      deviceLabel: 'f',
    })
    const headers = {
      cookie: `lh_session=${encodeURIComponent(foreign.token)}`,
      host: 'localhost',
      'sec-fetch-site': 'same-origin',
    }
    expect((await H.GET(req(`?${scope}&pageId=${pageId}`, 'GET', undefined, headers))).status).toBe(
      403,
    )
    expect(
      (await H.POST(req(`?${scope}`, 'POST', { pageId, replica: 'A', ops: [] }, headers))).status,
    ).toBe(403)
    expect((await read()).ops).toEqual([])
  })

  it('stores a batch, ignores a repeat and replays into a PageDoc that matches the author', async () => {
    const author = new PageDoc('A')
    author.insertBlock(0, 'p')
    author.insertText('p', 0, 'مرحبا hi')
    const res = await append(author.log)
    expect(res.status).toBe(201)
    expect(await res.json()).toMatchObject({ ok: true, added: author.log.length })
    const again = await append(author.log)
    expect(await again.json()).toMatchObject({ added: 0 })
    const got = await read()
    expect(got.ops).toHaveLength(author.log.length)
    const reader = new PageDoc('R')
    reader.merge(got.ops.map((o) => o.op))
    expect(reader.toJSON()).toBe(author.toJSON())
  })

  it('pages by sequence number', async () => {
    const first = await read(0, 3)
    expect(first.ops).toHaveLength(3)
    expect(first.hasMore).toBe(true)
    const rest = await read(first.nextAfter, 500)
    expect(rest.hasMore).toBe(false)
    expect(rest.ops[0]!.seq).toBeGreaterThan(first.nextAfter)
    expect((await read(rest.lastSeq)).ops).toEqual([])
  })

  it('refuses malformed ops, unknown keys, an oversized batch and another replica id', async () => {
    const ok = { k: 'bi', id: { c: 1, r: 'A' }, after: null, block: 'x' }
    expect((await append([{ ...ok, extra: 1 }])).status).toBe(400)
    expect((await append([{ ...ok, k: 'zz' }])).status).toBe(400)
    expect(
      (await append([{ k: 'ti', block: 'x', id: { c: 2, r: 'A' }, after: null, ch: 'ab' }])).status,
    ).toBe(400)
    expect((await append([])).status).toBe(400)
    expect(
      (await append(Array.from({ length: 501 }, (_, i) => ({ ...ok, id: { c: i + 1, r: 'A' } }))))
        .status,
    ).toBe(400)
    expect((await append([{ ...ok, id: { c: 9, r: 'B' } }])).status).toBe(400)
    expect((await append([ok], { userId: 'someone' })).status).toBe(400)
  })

  it('accepts a delete that names another replica id, since deletes name older ops', async () => {
    const res = await append([{ k: 'bd', id: { c: 1, r: 'B' } }])
    expect(res.status).toBe(201)
  })

  it('answers 404 for a page in another workspace and 400 without a workspace', async () => {
    const other = await import('@/server/handlers/workspaces/route')
    const w2 = await (
      await other.POST(
        new Request('http://localhost/api/workspaces', {
          method: 'POST',
          headers: { ...ownerHeaders(), 'content-type': 'application/json' },
          body: JSON.stringify({ action: 'create', name: 'Other' }),
        }),
      )
    ).json()
    const ok = { k: 'bi', id: { c: 1, r: 'A' }, after: null, block: 'x' }
    expect((await append([ok], {}, `?workspaceId=${w2.workspace.id}`)).status).toBe(404)
    expect((await append([ok], {}, '')).status).toBe(400)
  })

  it('answers 403, not 404, when the caller may read the page and not write it (COL-010 rule 3)', async () => {
    const db = await import('@learning-hub/db')
    const workspaceId = new URLSearchParams(scope).get('workspaceId')!
    const viewer = db.createVerifiedSession({
      actorId: 'a-viewer',
      kind: 'browser',
      deviceLabel: 'v',
      workspaceId,
    })
    db.addPageWorkspaceMember({ workspaceId, principalId: 'a-viewer', role: 'viewer' })
    const headers = {
      cookie: `lh_session=${encodeURIComponent(viewer.token)}`,
      host: 'localhost',
      'sec-fetch-site': 'same-origin',
    }
    const ok = { k: 'bi', id: { c: 950, r: 'A' }, after: null, block: 'refused' }
    const res = await H.POST(req(`?${scope}`, 'POST', { pageId, replica: 'A', ops: [ok] }, headers))
    expect(res.status).toBe(403)
    expect((await res.json()).code).toBe('read_only')
    expect((await read()).ops.some((o) => o.op.k === 'bi' && o.op.id.c === 950)).toBe(false)
  })

  it('credits the posting caller as the author of the batch in the page audit', async () => {
    const db = await import('@learning-hub/db')
    const ok = { k: 'bi', id: { c: 900, r: 'A' }, after: null, block: 'audited' }
    const res = await append([ok, { ...ok, id: { c: 901, r: 'A' } }])
    expect(res.status).toBe(201)
    const edit = db.listPageAudit(pageId).find((row) => row.detail === 'ops: 2 ops')
    expect(edit?.action).toBe('edit')
    expect(edit?.actorId).toBe(db.getOwnerActorId())
  })

  it('names the settled principal on every op it returns, not the replica (COL-010 rule 5)', async () => {
    const db = await import('@learning-hub/db')
    const start = (await read()).lastSeq
    const mine = { k: 'bi', id: { c: 700, r: 'A' }, after: null, block: 'attributed' }
    expect((await append([mine])).status).toBe(201)
    const first = await read(start)
    expect(first.ops).toHaveLength(1)
    expect(first.ops[0]!.actor).toBe(db.getOwnerActorId())

    // A member's op carries the member, not the workspace owner, and not the replica: the replica id
    // names a browser, and every client of a shared page posts with replica 'A'.
    const workspaceId = new URLSearchParams(scope).get('workspaceId')!
    const writer = db.createVerifiedSession({
      actorId: 'a-writer',
      kind: 'browser',
      deviceLabel: 'w',
      workspaceId,
    })
    db.addPageWorkspaceMember({ workspaceId, principalId: 'a-writer', role: 'editor' })
    const headers = {
      cookie: `lh_session=${encodeURIComponent(writer.token)}`,
      host: 'localhost',
      'sec-fetch-site': 'same-origin',
    }
    const theirs = { k: 'bi', id: { c: 701, r: 'A' }, after: null, block: 'member' }
    const res = await H.POST(
      req(`?${scope}`, 'POST', { pageId, replica: 'A', ops: [theirs] }, headers),
    )
    expect(res.status).toBe(201)
    const all = await read(start)
    expect(all.ops.find((o) => o.op.k === 'bi' && o.op.id.c === 701)?.actor).toBe('a-writer')
    expect(all.ops.every((o) => o.actor !== 'A')).toBe(true)
  })
})
