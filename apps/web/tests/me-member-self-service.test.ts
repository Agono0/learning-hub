/**
 * PATCH /api/me writes the caller's own principal row. The row is named by its member id, the
 * session carries the ACCOUNT id, and the product keeps those two apart: a workspace's first row
 * is inserted with `id: newId()` and `actorId: creatorId` (workspace-admin.ts), and an invite is
 * accepted with `id: <the invite's id>` and `actorId: <the account>` (workspace-admin.ts). A
 * member session is issued with the actor that row names, "never from the caller"
 * (member-sessions.ts). So a fixture that inserts `id: <actorId>` proves nothing about either.
 *
 * These cases build the ids the product builds: a member row whose id and actor id differ.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import { hashSessionToken } from '@learning-hub/core/auth/index'
import { getDb, userSessions, workspaceMembers } from '@learning-hub/db'
import { seatWorkspace } from './helpers/workspace-fixture'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-me-row-')), 'db.sqlite')

const A = 'ws-me-row'
const ACCOUNT = 'acct-vera'
const ROW = 'mem-vera'
const OTHER_ROW = 'mem-tom'
const TOKEN = `lhs_${'v'.repeat(43)}`

let route: typeof import('@/server/handlers/me/route')
let availability: typeof import('@/server/handlers/me/handle-available/route')

const session = { cookie: `lh_session=${TOKEN}`, host: 'localhost', origin: 'http://localhost' }

function patch(body: unknown) {
  return new Request('http://localhost/api/me', {
    method: 'PATCH',
    headers: { ...session, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}

const rowNow = () =>
  getDb().select().from(workspaceMembers).where(eq(workspaceMembers.id, ROW)).get()

beforeAll(async () => {
  route = await import('@/server/handlers/me/route')
  availability = await import('@/server/handlers/me/handle-available/route')
  seatWorkspace(A)
  const now = new Date().toISOString()
  getDb()
    .insert(workspaceMembers)
    .values([
      {
        id: ROW,
        workspaceId: A,
        actorId: ACCOUNT,
        email: 'vera@studio.test',
        displayName: 'Vera',
        role: 'editor',
        state: 'active',
        handle: 'vera_old',
        joinedAt: now,
      },
      {
        id: OTHER_ROW,
        workspaceId: A,
        actorId: 'acct-tom',
        email: 'tom@studio.test',
        displayName: 'Tom',
        role: 'viewer',
        state: 'active',
        handle: 'tom',
        joinedAt: now,
      },
    ])
    .run()
  getDb()
    .insert(userSessions)
    .values({
      id: 'sess-vera',
      actorId: ACCOUNT,
      kind: 'browser',
      deviceLabel: 'test',
      createdAt: now,
      lastSeenAt: now,
      absoluteExpiresAt: new Date(Date.now() + 86_400_000).toISOString(),
      workspaceId: A,
      tokenHash: hashSessionToken(TOKEN),
    })
    .run()
})

describe('a member session whose account id differs from its member row id', () => {
  it('writes the caller own row when the body names no member', async () => {
    const res = await route.PATCH(patch({ workspaceId: A, handle: 'vera_new' }))
    expect(res.status).toBe(200)
    expect(((await res.json()) as { memberId?: string }).memberId).toBe(ROW)
    expect(rowNow()?.handle).toBe('vera_new')
  })

  it('accepts its own row id and refuses another member row', async () => {
    const own = await route.PATCH(patch({ workspaceId: A, memberId: ROW, handle: 'vera_again' }))
    expect(own.status).toBe(200)
    expect(rowNow()?.handle).toBe('vera_again')

    const other = await route.PATCH(
      patch({ workspaceId: A, memberId: OTHER_ROW, handle: 'stolen' }),
    )
    expect(other.status).toBe(403)
    expect(((await other.json()) as { code?: string }).code).toBe('not_your_principal')
  })

  it('answers the caller own row for the screen it edits', async () => {
    const res = await route.GET(
      new Request(`http://localhost/api/me?workspaceId=${A}`, { headers: session }),
    )
    expect(res.status).toBe(200)
    expect(((await res.json()) as { principal?: { handle?: string } }).principal?.handle).toBe(
      'vera_again',
    )
  })

  it('answers that the caller own handle is free to them, and taken by nobody else', async () => {
    const own = await availability.GET(
      new Request(`http://localhost/api/me/handle-available?workspaceId=${A}&handle=vera_again`, {
        headers: session,
      }),
    )
    expect(own.status).toBe(200)
    expect(await own.json()).toMatchObject({ available: true })

    const someone = await availability.GET(
      new Request(`http://localhost/api/me/handle-available?workspaceId=${A}&handle=tom`, {
        headers: session,
      }),
    )
    expect(someone.status).toBe(200)
    expect(await someone.json()).toMatchObject({ available: false })
  })
})
