/**
 * Two routes that take the page id from the query or the body, and checked only a workspace seat
 * (issue #5722): `/api/collab/seed` and `/api/search/result-link`.
 *
 * Both now admit a member session and check the caller's role on the page the request names. Each
 * test uses a real member session, a page their seat reaches and a page a deny row hides, so a
 * refusal is the page check and not a missing seat. The result-link tests assert what the member
 * sees (state, messageKey, openPath): that is what the page renders, and a denied member told
 * `open-page` would be redirected to a page that is not theirs.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { addPageWorkspaceMember, createVerifiedSession, setPageGrant } from '@learning-hub/db'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-seed-link-')), 'db.sqlite')

const EDITOR = 'actor-editor-1'
const HIDDEN_TEXT = 'Secret text of the hidden page'

let H: {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  pages: typeof import('@/server/handlers/pages/route')
  seed: typeof import('@/server/handlers/collab/seed/route')
  link: typeof import('@/server/handlers/search/result-link/route')
}

beforeAll(async () => {
  H = {
    workspaces: await import('@/server/handlers/workspaces/route'),
    pages: await import('@/server/handlers/pages/route'),
    seed: await import('@/server/handlers/collab/seed/route'),
    link: await import('@/server/handlers/search/result-link/route'),
  }
})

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
      ...ownerHeaders(),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

/** A workspace with an editor member, a page they can reach and one a deny row hides from them. */
async function room(name: string) {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', ownerHeaders(), { action: 'create', name }))
  ).json()
  const scope = `workspaceId=${workspace.id}`
  const make = async (title: string, markdown: string) =>
    (
      await (
        await H.pages.POST(req(`pages?${scope}`, 'POST', ownerHeaders(), { title, markdown }))
      ).json()
    ).page as { id: string }
  addPageWorkspaceMember({ workspaceId: workspace.id, principalId: EDITOR, role: 'editor' })
  const open = await make('Open page', 'Fixture body text')
  const hidden = await make('Hidden page', HIDDEN_TEXT)
  setPageGrant({ pageId: hidden.id, principalId: EDITOR, level: 'view', effect: 'deny' })
  const db = await import('@learning-hub/db')
  db.collabFlagRepo.setLive(workspace.id, true)
  return { workspaceId: workspace.id as string, scope, open, hidden }
}

const seedGet = (r: { scope: string }, pageId: string, as: Record<string, string>) =>
  H.seed.GET(req(`collab/seed?${r.scope}&pageId=${pageId}`, 'GET', as))
const seedPost = (r: { scope: string }, pageId: string, as: Record<string, string>) =>
  H.seed.POST(req(`collab/seed?${r.scope}`, 'POST', as, { pageId }))
const linkGet = (r: { scope: string }, kind: string, id: string, as: Record<string, string>) =>
  H.link.GET(
    req(
      `search/result-link?${r.scope}&q=fixture&kind=${kind}&id=${encodeURIComponent(id)}`,
      'GET',
      as,
    ),
  )

it('collab/seed: a member seeds a page their seat reaches (5722)', async () => {
  const r = await room('Seed open')
  // The member holds `content.edit` on the page, not `collab.edit`: seeding asks for the same need
  // an op append does, so an editor can start the session they are allowed to have.
  const res = await seedPost(r, r.open.id, asEditor(r.workspaceId))
  expect(res.status).toBe(201)
  expect((await res.json()).seeded).toBe(true)
  expect((await seedGet(r, r.open.id, asEditor(r.workspaceId))).status).toBe(200)
})

it('collab/seed: a page a deny row hides answers 404, and nothing is seeded (5722)', async () => {
  const r = await room('Seed hidden')
  expect((await seedGet(r, r.hidden.id, asEditor(r.workspaceId))).status).toBe(404)
  expect((await seedPost(r, r.hidden.id, asEditor(r.workspaceId))).status).toBe(404)
  // The owner still sees the page unseeded: the refused call wrote no op.
  const asOwner = await (await seedGet(r, r.hidden.id, ownerHeaders())).json()
  expect(asOwner.seeded).toBe(false)
  expect(asOwner.lastSeq).toBe(0)
})

it('collab/seed: a page the member may read and not edit answers 403, not 404 (5722)', async () => {
  const r = await room('Seed read only')
  setPageGrant({ pageId: r.open.id, principalId: EDITOR, level: 'view' })
  expect((await seedGet(r, r.open.id, asEditor(r.workspaceId))).status).toBe(200)
  const res = await seedPost(r, r.open.id, asEditor(r.workspaceId))
  expect(res.status).toBe(403)
  expect((await res.json()).code).toBe('page_read_only')
})

it('search/result-link: a member opens a page result their seat reaches (5722)', async () => {
  const r = await room('Link open')
  const res = await linkGet(r, 'page', r.open.id, asEditor(r.workspaceId))
  expect(res.status).toBe(200)
  const body = await res.json()
  expect(body.state).toBe('open-page')
  expect(body.openPath).toBe(`/pages/${r.open.id}`)
})

it('search/result-link: a page a deny row hides is gone to the member, with no title (5722)', async () => {
  const r = await room('Link hidden')
  const res = await linkGet(r, 'page', r.hidden.id, asEditor(r.workspaceId))
  expect(res.status).toBe(200)
  const text = await res.text()
  const body = JSON.parse(text)
  // The same answer a page that does not exist gives: a link cannot be used to probe for a page,
  // and a denied member is never redirected to one.
  expect(body.state).toBe('gone')
  expect(body.openPath).toBeNull()
  expect(body.showTitle).toBe(false)
  expect(text).not.toContain('Hidden page')
  expect(text).not.toContain(HIDDEN_TEXT)
})

it('search/result-link: a block on a denied page is gone too, not an open-block (5722)', async () => {
  const r = await room('Link hidden block')
  const res = await linkGet(r, 'block', `${r.hidden.id}#bl-1`, asEditor(r.workspaceId))
  const body = await res.json()
  expect(body.state).toBe('gone')
  expect(body.openPath).toBeNull()
})
