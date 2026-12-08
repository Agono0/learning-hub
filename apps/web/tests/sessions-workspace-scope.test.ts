/**
 * A focus-session record belongs to the workspace that recorded it (#5493).
 *
 * #5493's comment 7499747409 recorded the reach as it stood: `GET /api/sessions` took no caller and
 * no workspace argument, and the delete and patch routes shared that shape, so a caller holding
 * `session.manage` in one workspace could read and mutate another workspace's study log by id. This
 * suite is what the fix owes in proof, at the route layer and through the real `requirePrincipal`.
 *
 * ## Which principal proves it
 *
 * The session routes admit the install owner and an API key, and refuse a member session
 * (`requirePrincipal` without `allowMember`). No API key can hold `session.manage` either:
 * `SCOPE_CAPABILITIES` translates no scope to it. So the only caller that both reaches these routes
 * and carries a workspace is an owner session pinned to one, and that is the principal used here.
 * Before the fix its `workspaceId` was ignored and it read every row in the table; after, it reads
 * its own workspace's rows and another workspace's record id is a `404`.
 *
 * The last case asserts a member session is still refused, so this suite pins the gate as well as
 * the scope: the change narrowed reach and did not widen it.
 *
 * Set `LEARNING_HUB_DB` before importing handlers, as the sibling route suites do.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestMember } from './helpers/member-session'
import { makeTestOwner, sessionOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-sessions-scope-')), 's.db')

let db: typeof import('@learning-hub/db')
let sessions: typeof import('../src/server/handlers/sessions/route')
let one: typeof import('../src/server/handlers/sessions/[id]/route')

/** The install owner's session, pinned to workspace A: the caller this fix is about. */
let pinnedA: TestOwner
let wsA: string
let wsB: string

const DAY = '2026-12-01'
const DAY2 = '2026-12-03'
const DAY3 = '2026-12-04'
const DAY4 = '2026-12-05'

/** One kept record of thirty focused minutes, in the workspace named (null = the install's own). */
function seed(workspaceId: string | null, id: string, localDate = DAY): string {
  const made = db.insertSessionRecord({
    id,
    workspaceId,
    segments: [{ startedAt: `${localDate}T09:00:00.000Z`, endedAt: `${localDate}T09:30:00.000Z` }],
    plannedMinutes: 30,
    breaks: 0,
    localDate,
  })
  if (!made) throw new Error(`the fixture session ${id} was discarded by the 60-second rule`)
  return made.id
}

const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

const listIds = async (who: TestOwner, path = '/api/sessions'): Promise<string[]> => {
  const res = await sessions.GET(who.request(path))
  expect(res.status).toBe(200)
  return ((await res.json()) as { sessions: Array<{ id: string }> }).sessions.map((s) => s.id)
}

beforeAll(async () => {
  db = await import('@learning-hub/db')
  sessions = await import('../src/server/handlers/sessions/route')
  one = await import('../src/server/handlers/sessions/[id]/route')

  const owner = await makeTestOwner()
  // Both workspaces are created by other actors, so the install owner holds no seat in either and
  // the only workspace their principals carry is the one a session is pinned to.
  wsA = db.createWorkspace({
    name: 'Sessions A',
    slug: `sessions-scope-a-${process.pid}`,
    creatorId: 'actor-sessions-a',
    creatorEmail: 'a@example.test',
    creatorLanguage: 'en',
  }).workspaceId
  wsB = db.createWorkspace({
    name: 'Sessions B',
    slug: `sessions-scope-b-${process.pid}`,
    creatorId: 'actor-sessions-b',
    creatorEmail: 'b@example.test',
    creatorLanguage: 'en',
  }).workspaceId
  const pinned = db.createVerifiedSession({
    actorId: owner.actorId,
    kind: 'browser',
    deviceLabel: 'pinned to A',
    workspaceId: wsA,
  })
  pinnedA = sessionOwner(owner.actorId, pinned.token)
})

describe('GET /api/sessions', () => {
  it("returns only the caller's workspace's records", async () => {
    seed(wsA, 'read-mine')
    seed(wsB, 'read-theirs')

    const ids = await listIds(pinnedA)
    expect(ids).toContain('read-mine')
    expect(ids).not.toContain('read-theirs')
  })

  it('keeps another workspace out of a date-bounded read too', async () => {
    seed(wsA, 'window-mine', DAY2)
    seed(wsB, 'window-theirs', DAY2)

    const ids = await listIds(pinnedA, `/api/sessions?from=${DAY2}&to=${DAY2}`)
    expect(ids).toEqual(['window-mine'])
  })
})

describe('PATCH /api/sessions/:id', () => {
  it("answers another workspace's id with the same 404 as a missing one, and changes nothing", async () => {
    seed(wsB, 'patch-theirs')
    const body = { rating: 5 }

    const theirs = await one.PATCH(
      pinnedA.request('/api/sessions/patch-theirs', { method: 'PATCH', json: body }),
      ctx('patch-theirs'),
    )
    const missing = await one.PATCH(
      pinnedA.request('/api/sessions/no-such-record', { method: 'PATCH', json: body }),
      ctx('no-such-record'),
    )

    expect(theirs.status).toBe(404)
    expect(await theirs.json()).toEqual(await missing.json())
    // The row is the other workspace's, read back through its own scope.
    expect(db.getSessionRecord('patch-theirs', wsB)?.rating).toBeNull()
  })

  it('still edits a record in the caller own workspace', async () => {
    seed(wsA, 'patch-mine')
    const res = await one.PATCH(
      pinnedA.request('/api/sessions/patch-mine', { method: 'PATCH', json: { rating: 4 } }),
      ctx('patch-mine'),
    )
    expect(res.status).toBe(200)
    expect(db.getSessionRecord('patch-mine', wsA)?.rating).toBe(4)
  })
})

describe('DELETE /api/sessions/:id', () => {
  it("does not tombstone another workspace's record", async () => {
    seed(wsB, 'delete-theirs')
    const res = await one.DELETE(
      pinnedA.request('/api/sessions/delete-theirs', { method: 'DELETE' }),
      ctx('delete-theirs'),
    )
    expect(res.status).toBe(404)
    expect(db.getSessionRecord('delete-theirs', wsB)).toBeDefined()
  })

  it('still tombstones a record in the caller own workspace', async () => {
    seed(wsA, 'delete-mine')
    const res = await one.DELETE(
      pinnedA.request('/api/sessions/delete-mine', { method: 'DELETE' }),
      ctx('delete-mine'),
    )
    expect(res.status).toBe(204)
    expect(db.getSessionRecord('delete-mine', wsA)).toBeUndefined()
  })
})

describe('DELETE /api/sessions range', () => {
  it('counts and deletes only the caller own records in the range', async () => {
    seed(wsA, 'range-mine', DAY4)
    seed(wsB, 'range-theirs', DAY4)

    const counted = await sessions.DELETE(
      pinnedA.request(`/api/sessions?from=${DAY4}&to=${DAY4}`, { method: 'DELETE' }),
    )
    expect(counted.status).toBe(200)
    expect(await counted.json()).toEqual({ count: 1 })

    const deleted = await sessions.DELETE(
      pinnedA.request(`/api/sessions?from=${DAY4}&to=${DAY4}&count=1`, { method: 'DELETE' }),
    )
    expect(deleted.status).toBe(200)
    expect(await deleted.json()).toEqual({ deleted: 1 })

    expect(db.getSessionRecord('range-mine', wsA)).toBeUndefined()
    expect(db.getSessionRecord('range-theirs', wsB)).toBeDefined()
  })
})

describe('a caller with no workspace reads the install own records', () => {
  it('sees neither workspace record, and still sees the install one', async () => {
    seed(wsA, 'install-a-theirs', DAY3)
    seed(wsB, 'install-b-theirs', DAY3)
    seed(null, 'install-mine', DAY3)

    const owner = await makeTestOwner()
    const ids = await listIds(owner, `/api/sessions?from=${DAY3}&to=${DAY3}`)
    expect(ids).toContain('install-mine')
    expect(ids).not.toContain('install-a-theirs')
    expect(ids).not.toContain('install-b-theirs')
  })
})

describe('the gate is unchanged', () => {
  it('still refuses a member session holding session.manage in its own workspace', async () => {
    const admin = await makeTestMember({ workspaceId: wsA, role: 'admin' })
    const res = await sessions.GET(admin.request('/api/sessions'))
    expect(res.status).toBe(403)
  })
})
