/**
 * Routes that take the page id from the body or the query check the caller's role on that page
 * (issue #5722).
 *
 * `pageScope` judges the page only when its id is in the URL path. These four routes read the id from
 * the query or the body, so until now they proved a seat in the workspace and nothing more: a member a
 * deny row hides a page from could still read its op log and presence, write ops, edit it through a
 * synthesis, or copy its text into a template. Every test here uses a real member session, a deny row
 * on one page and the seat on another, so a refusal is the page check and not a missing seat.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { addPageWorkspaceMember, createVerifiedSession, setPageGrant } from '@learning-hub/db'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-body-routes-')), 'db.sqlite')

const EDITOR = 'actor-editor-1'
const owner = () => ownerHeaders()

let H: {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  pages: typeof import('@/server/handlers/pages/route')
  detail: typeof import('@/server/handlers/pages/[id]/route')
  ops: typeof import('@/server/handlers/collab/ops/route')
  presence: typeof import('@/server/handlers/collab/presence/route')
  syntheses: typeof import('@/server/handlers/pages/graph/syntheses/route')
  templates: typeof import('@/server/handlers/templates/route')
}

beforeAll(async () => {
  H = {
    workspaces: await import('@/server/handlers/workspaces/route'),
    pages: await import('@/server/handlers/pages/route'),
    detail: await import('@/server/handlers/pages/[id]/route'),
    ops: await import('@/server/handlers/collab/ops/route'),
    presence: await import('@/server/handlers/collab/presence/route'),
    syntheses: await import('@/server/handlers/pages/graph/syntheses/route'),
    templates: await import('@/server/handlers/templates/route'),
  }
})

const ctx = (id: string) => ({ params: Promise.resolve({ id }) })
const asEditor = (workspaceId: string): Record<string, string> => {
  const session = createVerifiedSession({
    actorId: EDITOR,
    kind: 'browser',
    deviceLabel: 'test',
    workspaceId,
  })
  return { cookie: `lh_session=${encodeURIComponent(session.token)}` }
}
const req = (path: string, method: string, headers: Record<string, string>, body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...owner(),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

/** A workspace with an editor member, a page they can reach and one a deny row hides from them. */
async function room(name: string) {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', owner(), { action: 'create', name }))
  ).json()
  const scope = `workspaceId=${workspace.id}`
  const make = async (title: string, markdown = 'Fixture body text', parentId?: string) =>
    (
      await (
        await H.pages.POST(req(`pages?${scope}`, 'POST', owner(), { title, markdown, parentId }))
      ).json()
    ).page as { id: string }
  addPageWorkspaceMember({ workspaceId: workspace.id, principalId: EDITOR, role: 'editor' })
  const open = await make('Open page')
  const hidden = await make('Hidden page', 'Secret text of the hidden page')
  setPageGrant({ pageId: hidden.id, principalId: EDITOR, level: 'view', effect: 'deny' })
  return { workspaceId: workspace.id as string, scope, open, hidden, make }
}

const op = async (replica: string) => {
  const { PageDoc } = await import('@learning-hub/core/collab-merge')
  const doc = new PageDoc(replica)
  doc.insertBlock(0, 'p')
  doc.insertText('p', 0, 'hello')
  return doc.log
}
const opsUrl = (qs: string) => `collab/ops?${qs}`
const readOps = async (r: { scope: string }, pageId: string, as: Record<string, string>) =>
  H.ops.GET(req(opsUrl(`${r.scope}&pageId=${pageId}`), 'GET', as))
const appendOps = async (r: { scope: string }, pageId: string, as: Record<string, string>) =>
  H.ops.POST(req(opsUrl(r.scope), 'POST', as, { pageId, replica: 'E', ops: await op('E') }))

it('collab/ops: a member reads and appends on a page their access reaches', async () => {
  const r = await room('Ops open')
  expect((await readOps(r, r.open.id, asEditor(r.workspaceId))).status).toBe(200)
  expect((await appendOps(r, r.open.id, asEditor(r.workspaceId))).status).toBe(201)
})

it('collab/ops: a page a deny row hides answers 404 to the read, and nothing leaks (5722)', async () => {
  const r = await room('Ops read')
  // Ops exist on the hidden page, written by the owner.
  const seeded = await H.ops.POST(
    req(opsUrl(r.scope), 'POST', owner(), {
      pageId: r.hidden.id,
      replica: 'O',
      ops: await op('O'),
    }),
  )
  expect(seeded.status).toBe(201)
  const res = await readOps(r, r.hidden.id, asEditor(r.workspaceId))
  expect(res.status).toBe(404)
  expect(JSON.stringify(await res.json())).not.toContain('"ops"')
})

it('collab/ops: a page a deny row hides answers 404 to an append, and stores nothing (5722)', async () => {
  const r = await room('Ops write')
  const res = await appendOps(r, r.hidden.id, asEditor(r.workspaceId))
  expect(res.status).toBe(404)
  const log = await (await readOps(r, r.hidden.id, owner())).json()
  expect(log.ops).toHaveLength(0)
})

it('collab/ops: a page the member can read and not edit answers 403, not 404 (5722)', async () => {
  const r = await room('Ops read only')
  setPageGrant({ pageId: r.open.id, principalId: EDITOR, level: 'view' })
  expect((await readOps(r, r.open.id, asEditor(r.workspaceId))).status).toBe(200)
  const res = await appendOps(r, r.open.id, asEditor(r.workspaceId))
  expect(res.status).toBe(403)
  expect((await res.json()).code).toBe('page_read_only')
})

it('collab/presence: a hidden page answers 404 to heartbeat, read and close, and records nothing (5722)', async () => {
  const r = await room('Presence')
  const beat = (pageId: string, as: Record<string, string>) =>
    H.presence.POST(
      req(`collab/presence?${r.scope}`, 'POST', as, {
        pageId,
        deviceId: 'd1',
        tabId: 't1',
        state: 'viewing',
      }),
    )
  expect((await beat(r.open.id, asEditor(r.workspaceId))).status).toBe(200)
  expect((await beat(r.hidden.id, asEditor(r.workspaceId))).status).toBe(404)
  expect(
    (
      await H.presence.GET(
        req(`collab/presence?${r.scope}&pageId=${r.hidden.id}`, 'GET', asEditor(r.workspaceId)),
      )
    ).status,
  ).toBe(404)
  expect(
    (
      await H.presence.DELETE(
        req(
          `collab/presence?${r.scope}&pageId=${r.hidden.id}&deviceId=d1&tabId=t1`,
          'DELETE',
          asEditor(r.workspaceId),
        ),
      )
    ).status,
  ).toBe(404)
  // The owner's own view of the hidden page shows nobody on it: the refused beat wrote no row.
  const seen = await (
    await H.presence.GET(req(`collab/presence?${r.scope}&pageId=${r.hidden.id}`, 'GET', owner()))
  ).json()
  expect(seen.participants).toEqual([])
})

/** Two pages in different clusters that both link to one middle page, as in graph-syntheses-api. */
async function pair(name: string) {
  const r = await room(name)
  const folder = await r.make('Folder A')
  const other = await r.make('Folder B')
  const a = await r.make('Alpha', 'Fixture body text', folder.id)
  const a2 = await r.make('Alpha two', 'Fixture body text', folder.id)
  const b = await r.make('Bravo', 'Fixture body text', other.id)
  const b2 = await r.make('Bravo two', 'Fixture body text', other.id)
  const middle = await r.make('Middle')
  const write = (id: string, markdown: string) =>
    H.detail.PATCH(req(`pages/${id}?${r.scope}`, 'PATCH', owner(), { markdown }), ctx(id))
  await write(a.id, `See [[${a2.id}]] and [[${middle.id}]]`)
  await write(a2.id, `See [[${a.id}]] and [[${middle.id}]]`)
  await write(b.id, `See [[${b2.id}]] and [[${middle.id}]]`)
  await write(b2.id, `See [[${b.id}]] and [[${middle.id}]]`)
  await write(middle.id, `See [[${a.id}]] and [[${b.id}]]`)
  return { ...r, a, b, middle }
}
type Pair = Awaited<ReturnType<typeof pair>>
const rowsOf = async (r: Pair, as: Record<string, string>) =>
  (await (await H.syntheses.GET(req(`pages/graph/syntheses?${r.scope}`, 'GET', as))).json()) as {
    rows: Array<{ from: { id: string; title: string }; to: { id: string }; shared: unknown[] }>
  }
const offers = (rows: Awaited<ReturnType<typeof rowsOf>>['rows'], x: string, y: string) =>
  rows.some(
    (row) => (row.from.id === x && row.to.id === y) || (row.from.id === y && row.to.id === x),
  )

it('syntheses: the list leaves out a pair with a page a deny row hides, titles included (5722)', async () => {
  const r = await pair('Syn list')
  expect(offers((await rowsOf(r, owner())).rows, r.a.id, r.b.id)).toBe(true)
  // Deny the member Alpha: the pair (Alpha, Beta) is not theirs to see.
  setPageGrant({ pageId: r.a.id, principalId: EDITOR, level: 'view', effect: 'deny' })
  const body = await rowsOf(r, asEditor(r.workspaceId))
  expect(offers(body.rows, r.a.id, r.b.id)).toBe(false)
  expect(JSON.stringify(body)).not.toContain(r.a.id)
})

it('syntheses: accept and dismiss answer 404 for a page the member cannot reach, and change nothing (5722)', async () => {
  const r = await pair('Syn write')
  setPageGrant({ pageId: r.a.id, principalId: EDITOR, level: 'view', effect: 'deny' })
  const post = (body: Record<string, unknown>) =>
    H.syntheses.POST(req(`pages/graph/syntheses?${r.scope}`, 'POST', asEditor(r.workspaceId), body))
  const text = async (id: string) =>
    (await (await H.detail.GET(req(`pages/${id}?${r.scope}`, 'GET', owner()), ctx(id))).json())
      .markdown as string
  const before = await text(r.a.id)
  // The hidden page as the page written into, and as the page linked to.
  expect((await post({ action: 'accept', from: r.a.id, to: r.b.id })).status).toBe(404)
  expect((await post({ action: 'accept', from: r.b.id, to: r.a.id })).status).toBe(404)
  expect((await post({ action: 'dismiss', from: r.a.id, to: r.b.id })).status).toBe(404)
  expect(await text(r.a.id)).toBe(before)
  // The dismissal was not stored, so the owner still sees the pair.
  expect(offers((await rowsOf(r, owner())).rows, r.a.id, r.b.id)).toBe(true)
})

it('templates: save-from-page answers 404 for a hidden page, saves nothing, and works on a reachable one (5722)', async () => {
  const r = await room('Save from page')
  const save = (pageId: string) =>
    H.templates.POST(
      req(`templates?${r.scope}`, 'POST', asEditor(r.workspaceId), {
        action: 'save-from-page',
        pageId,
        title: `From ${pageId}`,
        category: 'general',
      }),
    )
  const refused = await save(r.hidden.id)
  expect(refused.status).toBe(404)
  expect(JSON.stringify(await refused.json())).not.toContain('Secret text')
  const listed = async () =>
    JSON.stringify(
      await (await H.templates.GET(req(`templates?${r.scope}`, 'GET', owner()))).json(),
    )
  expect(await listed()).not.toContain('Secret text')
  expect((await save(r.open.id)).status).toBe(201)
})
