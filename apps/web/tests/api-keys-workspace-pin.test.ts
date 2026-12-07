/**
 * The six key-management call sites are held to the caller's workspace pin (#3458).
 *
 * These routes refuse an API key (`requireSessionPrincipal`, PAPI-002 rule 8), so the key seam in
 * `readQuery`/`readJson` never runs for them. Each one still takes the workspace id from the query
 * or the body, and none of them compared it to the caller: a member session issued for workspace A
 * could list, mint, narrow, rotate or revoke a key in workspace B by naming B in the request.
 *
 * So this file drives all five call sites that take a workspace id with a real member session
 * pinned to A, naming B, against the real handlers and a real database: every one must answer 403
 * `wrong_workspace`, and none may act on B. The second case for each names A and must not be
 * refused as `wrong_workspace`, because a pin that refuses everything is not a pin.
 *
 * `GET /api/api-keys/scopes` takes no workspace id at all, so there is nothing to pin there.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-apikeys-pin-')), 'k.db')

const ORIGIN = 'http://localhost:3000'

let owner: TestOwner
let wsA: string
let wsB: string
let sessionA: string
let keyInA: string
let keyIdInA: string

type Handler = {
  GET?: (req: Request) => Promise<Response>
  POST?: (req: Request, ctx: { params: Promise<{ id: string }> }) => Promise<Response>
  PATCH?: (req: Request, ctx: { params: Promise<{ id: string }> }) => Promise<Response>
  DELETE?: (req: Request, ctx: { params: Promise<{ id: string }> }) => Promise<Response>
}

let KEYS: Handler
let KEY: Handler

/** The member session pinned to A, on a same-origin request. */
const asSession = (path: string, init: RequestInit = {}): Request =>
  new Request(`${ORIGIN}${path}`, {
    ...init,
    headers: {
      cookie: `lh_session=${encodeURIComponent(sessionA)}`,
      host: new URL(ORIGIN).host,
      'sec-fetch-site': 'same-origin',
      ...(init.headers as Record<string, string>),
    },
  })

const send = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})

const ctx = () => ({ params: Promise.resolve({ id: keyIdInA }) })

const codeOf = async (res: Response) => ((await res.json()) as { code?: string }).code

/** One call site: the route, and the request it makes with the workspace id substituted in. */
interface Case {
  route: string
  call: (ws: string) => Promise<Response>
}

const CASES: Case[] = [
  {
    route: 'GET /api/api-keys (query.workspaceId)',
    call: (ws) => KEYS.GET!(asSession(`/api/api-keys?workspaceId=${ws}`)),
  },
  {
    route: 'POST /api/api-keys (body.workspaceId)',
    call: (ws) =>
      KEYS.POST!(
        asSession(
          '/api/api-keys',
          send('POST', { workspaceId: ws, label: 'pin', scopes: ['page:read'] }),
        ),
        ctx(),
      ),
  },
  {
    route: 'PATCH /api/api-keys/:id (body.workspaceId)',
    call: (ws) =>
      KEY.PATCH!(
        asSession(
          `/api/api-keys/${keyIdInA}`,
          send('PATCH', { workspaceId: ws, scopes: ['page:read'] }),
        ),
        ctx(),
      ),
  },
  {
    route: 'POST /api/api-keys/:id?rotate=1 (body.workspaceId)',
    call: (ws) =>
      KEY.POST!(
        asSession(`/api/api-keys/${keyIdInA}?rotate=1`, send('POST', { workspaceId: ws })),
        ctx(),
      ),
  },
  {
    route: 'DELETE /api/api-keys/:id (query.workspaceId)',
    call: (ws) =>
      KEY.DELETE!(
        asSession(`/api/api-keys/${keyIdInA}?workspaceId=${ws}`, { method: 'DELETE' }),
        ctx(),
      ),
  },
]

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  const sessions = await import('@learning-hub/db/repos/member-sessions')
  KEYS = await import('../src/server/handlers/api-keys/route')
  KEY = await import('../src/server/handlers/api-keys/[id]/route')
  owner = await makeTestOwner()
  const make = (name: string) =>
    db.createWorkspace({
      name,
      creatorId: owner.actorId,
      creatorEmail: 'owner@example.test',
      creatorLanguage: 'en',
    }).workspaceId
  wsA = make('Keys A')
  wsB = make('Keys B')
  const memberA = db.memberIdForActor(wsA, owner.actorId) as string
  sessionA = sessions.issueMemberSession({ workspaceId: wsA, memberId: memberA }).token
  const created = db.apiKeysRepo.createApiKey({
    workspaceId: wsA,
    principalId: owner.actorId,
    label: 'lives in A',
    scopes: ['page:read'],
  })
  keyInA = created.value
  keyIdInA = created.id ?? db.apiKeysRepo.listApiKeys(wsA)[0]!.id
})

describe('a member session pinned to A, on each key-management call site', () => {
  it('has a session and a key in A to act on, so a refusal cannot be a missing row', () => {
    expect(sessionA).toBeTruthy()
    expect(keyInA).toBeTruthy()
    expect(keyIdInA).toBeTruthy()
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

  it('still refuses an API key outright, whatever workspace it names', async () => {
    // Its own key, because the DELETE case above revokes the one the pin cases act on.
    const db = await import('@learning-hub/db')
    const bearer = db.apiKeysRepo.createApiKey({
      workspaceId: wsA,
      principalId: owner.actorId,
      label: 'bearer probe',
      scopes: ['page:read'],
    }).value
    const res = await KEYS.GET!(
      new Request(`${ORIGIN}/api/api-keys?workspaceId=${wsA}`, {
        headers: { authorization: `Bearer ${bearer}`, host: new URL(ORIGIN).host },
      }),
    )
    expect(res.status).toBe(403)
    expect(await codeOf(res)).toBe('session_required')
  })
})
