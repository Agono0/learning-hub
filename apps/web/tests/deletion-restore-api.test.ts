/**
 * /api/deletion-restore (#3811): who may ask, and what the answer says.
 *
 * The policy is the owner's to apply, so a member session is refused even though a member may read
 * the workspace: a restore re-attaches rows to a workspace, and that is not a seat decision. The
 * owner's answer has to carry the sentence about decks, cards and notes, because a person whose
 * decks are gone must not read "0 not restored" as "you deleted nothing else".
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import {
  changeStoredPageTree,
  createPageWorkspace,
  createStoredPage,
  createVerifiedSession,
  getDb,
} from '@learning-hub/db'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'deletion-restore-')), 'db.sqlite')

type Route = typeof import('@/server/handlers/deletion-restore/route')
let route: Route

const req = (method: string, body?: unknown, headers: Record<string, string> = {}) =>
  new Request('http://localhost/api/deletion-restore', {
    method,
    headers: {
      ...(method === 'GET' ? {} : ownerHeaders()),
      ...headers,
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

function memberHeaders(actorId: string): Record<string, string> {
  const session = createVerifiedSession({ actorId, kind: 'browser', deviceLabel: 'test' })
  return { cookie: `lh_session=${encodeURIComponent(session.token)}` }
}

beforeAll(async () => {
  route = await import('@/server/handlers/deletion-restore/route')
})

function workspaceWithTrashedPage(title: string) {
  const workspace = createPageWorkspace(`Restore ${title}`, getDb())
  const page = createStoredPage({ workspaceId: workspace.id, title }, getDb())
  changeStoredPageTree(page.id, workspace.id, { kind: 'trash' }, getDb())
  return { workspaceId: workspace.id, pageId: page.id }
}

it('refuses a member session, and says it is the owner who may ask', async () => {
  const { workspaceId } = workspaceWithTrashedPage('Member refusal')
  const res = await route.POST(
    req('POST', { workspaceId }, memberHeaders('actor-member-restore')),
  )
  expect(res.status).toBe(403)
  // `requirePrincipal` refuses a non-owner session before the route's own check, so the code is the
  // auth helper's (`actor_not_owner`); what this pins is the outcome: refused, and nothing restored.
  const body = await res.json()
  expect(body.ok).toBeUndefined()
  expect(String(body.code ?? '')).toMatch(/owner/)
  const plan = await route.GET(
    new Request(`http://localhost/api/deletion-restore?workspaceId=${workspaceId}`, {
      headers: ownerHeaders(),
    }),
  )
  expect((await plan.json()).restore).toHaveLength(1)
})

it('restores the page for the owner and names what it cannot restore', async () => {
  const { workspaceId, pageId } = workspaceWithTrashedPage('Owner restore')
  const res = await route.POST(req('POST', { workspaceId }))
  expect(res.status).toBe(200)
  const body = await res.json()
  expect(body.ok).toBe(true)
  expect(body.restored.map((row: { id: string }) => row.id)).toEqual([pageId])
  expect(body.notRestored).toEqual([])
  expect(body.statement.toLowerCase()).toContain('decks, cards and notes')
  expect(body.notCovered.map((entry: { kind: string }) => entry.kind)).toEqual([
    'decks',
    'cards',
    'notes',
  ])
})

it('answers a GET with the plan and the same sentence, and writes nothing', async () => {
  const { workspaceId, pageId } = workspaceWithTrashedPage('Plan only')
  const res = await route.GET(
    new Request(`http://localhost/api/deletion-restore?workspaceId=${workspaceId}`, {
      headers: ownerHeaders(),
    }),
  )
  expect(res.status).toBe(200)
  const body = await res.json()
  expect(body.restore.map((row: { id: string }) => row.id)).toEqual([pageId])
  expect(body.windowDays).toBe(30)
  expect(body.statement.toLowerCase()).toContain('decks, cards and notes')
  // The GET is a plan: the page is still in the trash afterwards.
  const again = await route.GET(
    new Request(`http://localhost/api/deletion-restore?workspaceId=${workspaceId}`, {
      headers: ownerHeaders(),
    }),
  )
  expect((await again.json()).restore).toHaveLength(1)
})
