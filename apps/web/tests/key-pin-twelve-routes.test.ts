/**
 * Twelve handlers that take a bare `requirePrincipal` are still held to the key's pin (#3458).
 *
 * The claim these routes were listed under is that a key made for workspace A can act on
 * workspace B through them, because the route never passes a workspace to `requirePrincipal`.
 * What actually holds them is the seam one level down: `readQuery` and `readJson` refuse a key
 * whose request names a workspace other than its pin (`holdKeyToItsWorkspace`, lib/api.ts). That
 * makes the listing a claim about the call sites and not about the routes, and the only way to
 * settle it is to drive each one.
 *
 * So this file drives all fourteen call sites on the twelve routes with a real minted key pinned to
 * A, naming B, against real handlers and a real database: every one must answer 403
 * `wrong_workspace`, and none may act on B. The second case for each names A and must not be
 * refused as `wrong_workspace`, because a seam that refuses everything is not a pin either.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-keypin12-')), 'k.db')

let owner: TestOwner
let wsA: string
let wsB: string
let keyA: string
let memberA: string
let memberB: string

type Handler = {
  GET?: (req: Request) => Promise<Response>
  POST?: (req: Request) => Promise<Response>
  DELETE?: (req: Request) => Promise<Response>
}

let INVITES: Handler
let AUDIT: Handler
let PRINCIPALS: Handler
let ME_READS: Handler
let ME_AUDIT: Handler
let LINKS: Handler
let DELETE_EMPTY: Handler
let JOIN_SWITCH: Handler
let REVOKE: Handler
let RESEND: Handler
let SLUG: Handler

const asKey = (key: string, path: string, init: RequestInit = {}): Request =>
  new Request(`http://localhost:3000${path}`, {
    ...init,
    headers: { ...owner.bearer(key), ...(init.headers as Record<string, string>) },
  })

const post = (body: unknown): RequestInit => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})

const codeOf = async (res: Response) => ((await res.json()) as { code?: string }).code

/** One call site: the route, and the request it makes with the workspace id substituted in. */
interface Case {
  route: string
  call: (ws: string) => Promise<Response>
}

const CASES: Case[] = [
  {
    route: 'POST /api/workspaces/invites (body.workspaceId)',
    call: (ws) =>
      INVITES.POST!(
        asKey(
          keyA,
          '/api/workspaces/invites',
          post({
            workspaceId: ws,
            actorId: owner.actorId,
            email: 'new@example.test',
            role: 'member',
          }),
        ),
      ),
  },
  {
    route: 'GET /api/workspaces/invites (query.workspaceId)',
    call: (ws) =>
      INVITES.GET!(
        asKey(
          keyA,
          `/api/workspaces/invites?workspaceId=${ws}&viewerId=${ws === wsA ? memberA : memberB}`,
        ),
      ),
  },
  {
    route: 'GET /api/admin/audit (query.workspaceId)',
    call: (ws) => AUDIT.GET!(asKey(keyA, `/api/admin/audit?workspaceId=${ws}`)),
  },
  {
    route: 'GET /api/workspace/principals (query.workspaceId)',
    call: (ws) => PRINCIPALS.GET!(asKey(keyA, `/api/workspace/principals?workspaceId=${ws}`)),
  },
  {
    route: 'GET /api/me/reads (query.workspaceId)',
    call: (ws) => ME_READS.GET!(asKey(keyA, `/api/me/reads?workspaceId=${ws}`)),
  },
  {
    route: 'GET /api/me/audit (query.workspaceId)',
    call: (ws) => ME_AUDIT.GET!(asKey(keyA, `/api/me/audit?workspaceId=${ws}`)),
  },
  {
    route: 'GET /api/access/links (query.workspaceId)',
    call: (ws) => LINKS.GET!(asKey(keyA, `/api/access/links?workspaceId=${ws}&pageId=page-1`)),
  },
  {
    route: 'POST /api/access/links (body.workspaceId)',
    call: (ws) =>
      LINKS.POST!(asKey(keyA, '/api/access/links', post({ workspaceId: ws, pageId: 'page-1' }))),
  },
  {
    route: 'DELETE /api/access/links (query.workspaceId)',
    call: (ws) =>
      LINKS.DELETE!(
        asKey(keyA, `/api/access/links?workspaceId=${ws}&linkId=link-1`, { method: 'DELETE' }),
      ),
  },
  {
    route: 'POST /api/workspaces/delete-empty (body.workspaceId)',
    call: (ws) =>
      DELETE_EMPTY.POST!(
        asKey(
          keyA,
          '/api/workspaces/delete-empty',
          post({ workspaceId: ws, actorId: owner.actorId, typedName: 'Pin B' }),
        ),
      ),
  },
  {
    route: 'POST /api/workspaces/domains/join-switch (body.workspaceId)',
    call: (ws) =>
      JOIN_SWITCH.POST!(
        asKey(
          keyA,
          '/api/workspaces/domains/join-switch',
          post({ workspaceId: ws, actorId: owner.actorId, domainId: 'domain-1', enable: false }),
        ),
      ),
  },
  {
    route: 'POST /api/workspaces/invites/revoke (body.workspaceId)',
    call: (ws) =>
      REVOKE.POST!(
        asKey(
          keyA,
          '/api/workspaces/invites/revoke',
          post({ workspaceId: ws, actorId: owner.actorId, inviteId: 'invite-1' }),
        ),
      ),
  },
  {
    route: 'POST /api/workspaces/invites/resend (body.workspaceId)',
    call: (ws) =>
      RESEND.POST!(
        asKey(
          keyA,
          '/api/workspaces/invites/resend',
          post({ workspaceId: ws, actorId: owner.actorId, inviteId: 'invite-1' }),
        ),
      ),
  },
  {
    route: 'POST /api/workspaces/slug (body.workspaceId)',
    call: (ws) =>
      SLUG.POST!(
        asKey(
          keyA,
          '/api/workspaces/slug',
          post({ workspaceId: ws, actorId: owner.actorId, newSlug: 'pin-b-two' }),
        ),
      ),
  },
]

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  INVITES = await import('../src/server/handlers/workspaces/invites/route')
  AUDIT = await import('../src/server/handlers/admin/audit/route')
  PRINCIPALS = await import('../src/server/handlers/workspace/principals/route')
  ME_READS = await import('../src/server/handlers/me/reads/route')
  ME_AUDIT = await import('../src/server/handlers/me/audit/route')
  LINKS = await import('../src/server/handlers/access/links/route')
  DELETE_EMPTY = await import('../src/server/handlers/workspaces/delete-empty/route')
  JOIN_SWITCH = await import('../src/server/handlers/workspaces/domains/join-switch/route')
  REVOKE = await import('../src/server/handlers/workspaces/invites/revoke/route')
  RESEND = await import('../src/server/handlers/workspaces/invites/resend/route')
  SLUG = await import('../src/server/handlers/workspaces/slug/route')
  owner = await makeTestOwner()
  const make = (name: string) =>
    db.createWorkspace({
      name,
      creatorId: owner.actorId,
      creatorEmail: 'owner@example.test',
      creatorLanguage: 'en',
    }).workspaceId
  wsA = make('Pin A')
  wsB = make('Pin B')
  memberA = db.memberIdForActor(wsA, owner.actorId) as string
  memberB = db.memberIdForActor(wsB, owner.actorId) as string
  keyA = db.apiKeysRepo.createApiKey({
    workspaceId: wsA,
    principalId: owner.actorId,
    label: 'pinned to A',
    scopes: ['page:read', 'page:write'],
  }).value
})

describe('a key pinned to A, on each of the twelve routes', () => {
  it('has a seat for the owner in both workspaces, so a refusal cannot be an empty roster', () => {
    expect(memberA).toBeTruthy()
    expect(memberB).toBeTruthy()
  })

  for (const c of CASES) {
    it(`refuses ${c.route} when the request names B`, async () => {
      const res = await c.call(wsB)
      expect(res.status).toBe(403)
      expect(await codeOf(res)).toBe('wrong_workspace')
    })

    it(`does not refuse ${c.route} as wrong_workspace when it names A`, async () => {
      const res = await c.call(wsA)
      expect(await codeOf(res)).not.toBe('wrong_workspace')
    })
  }
})
