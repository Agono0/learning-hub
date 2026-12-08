/**
 * /api/me, /api/me/access and /api/workspace/principals* against an isolated
 * temp database (spec 11 PRM-101, PRM-102, PRM-106, PRM-108). CI only.
 *
 * Every route here starts with `requirePrincipal`, so each one answers 401
 * without credentials before it reads a body.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import { createVerifiedSession, getDb, workspaceMembers, workspaces } from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-principals-api-')), 'api.db')

let owner: TestOwner
let PATCH_ME: (req: Request) => Promise<Response>
let GET_ACCESS: (req: Request) => Promise<Response>
let GET_PRINCIPALS: (req: Request) => Promise<Response>
let POST_SUSPEND: (req: Request) => Promise<Response>
let POST_RESTORE: (req: Request) => Promise<Response>
let GET_HANDLE_AVAILABLE: (req: Request) => Promise<Response>
let POST_MERGE: (req: Request) => Promise<Response>
let GET_MY_WORKSPACES: (req: Request) => Promise<Response>

const WS = 'w-principals'

beforeAll(async () => {
  owner = await makeTestOwner()
  PATCH_ME = (await import('@/server/handlers/me/route')).PATCH
  GET_ACCESS = (await import('@/server/handlers/me/access/route')).GET
  GET_PRINCIPALS = (await import('@/server/handlers/workspace/principals/route')).GET
  POST_SUSPEND = (await import('@/server/handlers/workspace/principals/suspend/route')).POST
  POST_RESTORE = (await import('@/server/handlers/workspace/principals/restore/route')).POST
  GET_HANDLE_AVAILABLE = (await import('@/server/handlers/me/handle-available/route')).GET
  POST_MERGE = (await import('@/server/handlers/workspace/principals/merge/route')).POST
  GET_MY_WORKSPACES = (await import('@/server/handlers/me/workspaces/route')).GET
  const db = getDb()
  const now = new Date().toISOString()
  db.insert(workspaces)
    .values({
      id: WS,
      name: 'Studio',
      slug: 'studio-principals',
      planId: 'free',
      createdBy: owner.actorId,
      createdWith: {},
      createdAt: now,
    })
    .run()
  db.insert(workspaceMembers)
    .values([
      {
        // The row id is not the account id. A workspace's first row is inserted `id: newId(),
        // actorId: creatorId` and an invite is accepted with the invite's id and the account that
        // accepts it, so the two are different strings in every row the product builds. This
        // fixture used to insert `id: owner.actorId` with no actorId at all, which is a row shape
        // the product never writes - and it made the account route look covered while every real
        // member got a 400.
        id: 'm-owner',
        actorId: owner.actorId,
        workspaceId: WS,
        email: 'owner@studio.test',
        displayName: 'Owner',
        handle: 'owner_one',
        role: 'owner',
        state: 'active',
        joinedAt: now,
      },
      {
        id: 'm-viewer',
        workspaceId: WS,
        email: 'viewer@studio.test',
        displayName: 'Vera',
        handle: 'vera',
        role: 'viewer',
        state: 'active',
        joinedAt: now,
      },
    ])
    .run()
})

function json(method: string, url: string, body: unknown) {
  return new Request(url, {
    method,
    headers: { 'content-type': 'application/json', origin: 'http://localhost' },
    body: JSON.stringify(body),
  })
}

describe('the new routes require a principal first', () => {
  it('answers 401 without credentials on every one of them', async () => {
    const url = `http://localhost/api/workspace/principals?workspaceId=${WS}`
    expect(
      (await PATCH_ME(json('PATCH', 'http://localhost/api/me', { workspaceId: WS, handle: 'x' })))
        .status,
    ).toBe(401)
    expect(
      (await GET_ACCESS(new Request(`http://localhost/api/me/access?workspaceId=${WS}`))).status,
    ).toBe(401)
    expect((await GET_PRINCIPALS(new Request(url))).status).toBe(401)
    expect(
      (
        await POST_SUSPEND(
          json('POST', 'http://localhost/api/workspace/principals/suspend', {
            workspaceId: WS,
            memberId: 'm-viewer',
          }),
        )
      ).status,
    ).toBe(401)
    expect(
      (
        await POST_RESTORE(
          json('POST', 'http://localhost/api/workspace/principals/restore', {
            workspaceId: WS,
            memberId: 'm-viewer',
          }),
        )
      ).status,
    ).toBe(401)
    expect(
      (
        await POST_MERGE(
          json('POST', 'http://localhost/api/workspace/principals/merge', {
            workspaceId: WS,
            fromId: 'a',
            intoId: 'b',
            listedGrantCount: 0,
          }),
        )
      ).status,
    ).toBe(401)
  })
})

describe('PATCH /api/me', () => {
  it('sets the caller handle and refuses a taken one with 409', async () => {
    const first = await PATCH_ME(
      owner.request('/api/me', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json', origin: 'http://localhost' },
        body: JSON.stringify({ workspaceId: WS, handle: 'Owner_One' }),
      }),
    )
    expect(first.status).toBe(200)
    expect(((await first.json()) as { handle: string }).handle).toBe('owner_one')

    // The handle is unique per workspace (PRM-101 rule 2), so a handle another member holds is
    // refused. The collision is raised against the caller's own row: this route writes nobody
    // else's, and the case-insensitivity is the point of sending the same value in caps.
    const taken = await PATCH_ME(
      owner.request('/api/me', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json', origin: 'http://localhost' },
        body: JSON.stringify({ workspaceId: WS, handle: 'VERA' }),
      }),
    )
    expect(taken.status).toBe(409)
    expect(((await taken.json()) as { code: string }).code).toBe('handle_taken')
  })

  it("refuses another member's row, for the handle and for the address", async () => {
    // `/api/me` is the caller's own row for every caller, the install owner included. The members
    // routes merge, suspend and restore; none of them edits a handle or an address, so a memberId
    // that is not the caller's is refused by name rather than honoured or ignored.
    for (const body of [
      { workspaceId: WS, memberId: 'm-viewer', handle: 'vera_two' },
      { workspaceId: WS, memberId: 'm-viewer', email: 'vera@new.test' },
    ]) {
      const res = await PATCH_ME(
        owner.request('/api/me', {
          method: 'PATCH',
          headers: { 'content-type': 'application/json', origin: 'http://localhost' },
          body: JSON.stringify(body),
        }),
      )
      expect(res.status).toBe(403)
      expect(((await res.json()) as { code: string }).code).toBe('not_your_principal')
    }
  })

  it('changes the address in place and marks it unverified', async () => {
    const res = await PATCH_ME(
      owner.request('/api/me', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json', origin: 'http://localhost' },
        body: JSON.stringify({ workspaceId: WS, email: 'owner@new.test' }),
      }),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { memberId: string; email: string; emailVerified: boolean }
    expect(body).toMatchObject({
      memberId: 'm-owner',
      email: 'owner@new.test',
      emailVerified: false,
    })
  })
})

describe('GET /api/me/access', () => {
  it('answers the role, the revision and whether the caller may write', async () => {
    const res = await GET_ACCESS(owner.request(`/api/me/access?workspaceId=${WS}`))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { role: string; canWrite: boolean; revision: number }
    expect(body.role).toBe('owner')
    expect(body.canWrite).toBe(true)
    expect(typeof body.revision).toBe('number')
  })

  it('names a downgrade when the client says which role it last saw', async () => {
    const res = await GET_ACCESS(owner.request(`/api/me/access?workspaceId=${WS}&since=viewer`))
    const body = (await res.json()) as { downgradedFrom?: string }
    expect(body.downgradedFrom).toBe('viewer')
  })
})

describe('GET /api/workspace/principals', () => {
  it('lists the members with their state and hides removed rows by default', async () => {
    const res = await GET_PRINCIPALS(owner.request(`/api/workspace/principals?workspaceId=${WS}`))
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      principals: { id: string; state: string; selectable: boolean }[]
    }
    expect(body.principals.map((p) => p.id).sort()).toEqual(['m-owner', 'm-viewer'].sort())
    expect(body.principals.every((p) => p.state === 'active')).toBe(true)
  })
})

describe('suspend and restore', () => {
  it('suspends a principal, denies its read, then restores it', async () => {
    const suspended = await POST_SUSPEND(
      owner.request('/api/workspace/principals/suspend', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'http://localhost' },
        body: JSON.stringify({ workspaceId: WS, memberId: 'm-viewer' }),
      }),
    )
    expect(suspended.status).toBe(200)
    const listed = await GET_PRINCIPALS(
      owner.request(`/api/workspace/principals?workspaceId=${WS}`),
    )
    const body = (await listed.json()) as {
      principals: { id: string; state: string; canRead: boolean }[]
    }
    expect(body.principals.find((p) => p.id === 'm-viewer')).toMatchObject({
      state: 'suspended',
      canRead: false,
    })
    const restored = await POST_RESTORE(
      owner.request('/api/workspace/principals/restore', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'http://localhost' },
        body: JSON.stringify({ workspaceId: WS, memberId: 'm-viewer' }),
      }),
    )
    expect(restored.status).toBe(200)
  })
})

describe('POST /api/workspace/principals/merge', () => {
  it('refuses a stale grant list with 409', async () => {
    const res = await POST_MERGE(
      owner.request('/api/workspace/principals/merge', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'http://localhost' },
        body: JSON.stringify({
          workspaceId: WS,
          fromId: 'm-viewer',
          intoId: 'm-owner',
          listedGrantCount: 3,
        }),
      }),
    )
    const body = (await res.json()) as { code?: string; error?: string }
    expect({ status: res.status, body }).toMatchObject({
      status: 409,
      body: { code: 'stale_grant_list' },
    })
  })
})

/**
 * The account screen is the person's own: a member holding a session edits their own handle and
 * address there. The route used to stop at `requirePrincipal`, which refuses anyone but the owner,
 * so the one screen built to let a person set their own handle was closed to everyone but the
 * install owner. Opening it is only safe with the seat check and with the row resolved from the
 * session: the body may name a member row, and it must not be able to name someone else's.
 */
const MEMBER_ACTOR = 'actor-account-self'
const ELSEWHERE = 'w-elsewhere'

/** A session for a member: the account id, which is not the member row id. */
function asMember(method: string, url: string, body?: unknown) {
  const session = createVerifiedSession({
    actorId: MEMBER_ACTOR,
    kind: 'browser',
    deviceLabel: `spec-${MEMBER_ACTOR}`,
    workspaceId: WS,
  })
  return new Request(url, {
    method,
    headers: {
      cookie: `lh_session=${encodeURIComponent(session.token)}`,
      host: 'localhost',
      origin: 'http://localhost',
      'sec-fetch-site': 'same-origin',
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

describe('a member in their own account settings', () => {
  // The suite already holds a member row for this workspace; binding it to the account that is
  // about to sign in is what a member's seat is. The row id stays `m-viewer`, so every write below
  // has to resolve the row from the seat rather than assume the account id is the row id.
  const row = (id: string) =>
    getDb()
      .select()
      .from(workspaceMembers)
      .all()
      .find((m) => m.workspaceId === WS && m.id === id)!

  it('sets their own handle and address, and cannot aim either write at another row', async () => {
    getDb()
      .update(workspaceMembers)
      .set({ actorId: MEMBER_ACTOR })
      .where(eq(workspaceMembers.id, 'm-viewer'))
      .run()

    const own = await PATCH_ME(
      asMember('PATCH', 'http://localhost/api/me', { workspaceId: WS, handle: 'Ada_Member' }),
    )
    expect(own.status).toBe(200)
    expect(await own.json()).toMatchObject({ memberId: 'm-viewer', handle: 'ada_member' })
    expect(row('m-viewer').handle).toBe('ada_member')

    const address = await PATCH_ME(
      asMember('PATCH', 'http://localhost/api/me', { workspaceId: WS, email: 'ada@studio.test' }),
    )
    expect(address.status).toBe(200)
    expect(await address.json()).toMatchObject({
      memberId: 'm-viewer',
      email: 'ada@studio.test',
      emailVerified: false,
    })

    // The same route, aimed at the row next door: the session's seat decides the row, and this role
    // holds no capability to write another member's.
    const aimed = await PATCH_ME(
      asMember('PATCH', 'http://localhost/api/me', {
        workspaceId: WS,
        memberId: 'm-owner',
        handle: 'taken_over',
      }),
    )
    expect(aimed.status).not.toBe(200)
    expect(row('m-owner').handle).toBe('owner_one')

    // The availability check runs from the same screen, so it answers a member too, and only for a
    // workspace they hold a seat in.
    const check = await GET_HANDLE_AVAILABLE(
      asMember('GET', `http://localhost/api/me/handle-available?workspaceId=${WS}&handle=ada`),
    )
    expect(check.status).toBe(200)
    expect(await check.json()).toMatchObject({ available: true })
    const elsewhere = await GET_HANDLE_AVAILABLE(
      asMember(
        'GET',
        `http://localhost/api/me/handle-available?workspaceId=${ELSEWHERE}&handle=ada`,
      ),
    )
    expect(elsewhere.status).toBe(403)
    expect(await elsewhere.json()).toMatchObject({ code: 'wrong_workspace' })
  })
})

/** A session for an account that holds no seat anywhere: the state a screen has before a workspace. */
function asUnseatedMember(method: string, url: string) {
  const session = createVerifiedSession({
    actorId: 'actor-no-seat',
    kind: 'browser',
    deviceLabel: 'spec-unseated',
  })
  return new Request(url, {
    method,
    headers: { cookie: `lh_session=${encodeURIComponent(session.token)}`, host: 'localhost' },
  })
}

describe('GET /api/me/workspaces', () => {
  // The account screen edits a handle and an address, and both are unique inside a workspace, so it
  // has to name one before it can offer either. This route is what names it for a member.
  it("names only the caller's own seats, refuses an unseated member, and refuses an anonymous caller", async () => {
    getDb()
      .update(workspaceMembers)
      .set({ actorId: MEMBER_ACTOR })
      .where(eq(workspaceMembers.id, 'm-viewer'))
      .run()

    const mine = await GET_MY_WORKSPACES(asMember('GET', 'http://localhost/api/me/workspaces'))
    expect(mine.status).toBe(200)
    const body = (await mine.json()) as {
      memberships: { workspaceId: string; name: string; role: string }[]
    }
    const workspaceName = getDb()
      .select()
      .from(workspaces)
      .all()
      .find((w) => w.id === WS)!.name
    expect(body.memberships).toEqual([
      { workspaceId: WS, name: workspaceName, role: expect.any(String) },
    ])
    expect(JSON.stringify(body)).not.toContain(ELSEWHERE)

    // A caller with no seat is told so rather than handed an empty list that reads as success.
    const unseated = await GET_MY_WORKSPACES(
      asUnseatedMember('GET', 'http://localhost/api/me/workspaces'),
    )
    expect(unseated.status).toBe(403)
    expect(await unseated.json()).toMatchObject({ code: 'no_seat' })

    // And the route refuses an anonymous caller before it answers anything.
    expect(
      (await GET_MY_WORKSPACES(new Request('http://localhost/api/me/workspaces'))).status,
    ).toBe(401)
  })
})
