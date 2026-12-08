/**
 * A session note belongs to the workspace that wrote it (#5493).
 *
 * The comment that recorded the session-route hole named the scope half of the ruling and left it
 * open; this is the same class one table over, and it was still live when the session routes were
 * fixed. `GET /api/session-notes` listed every note in the install, `PATCH`/`DELETE
 * /api/session-notes/:id` acted on any id at all, and `POST` upserted onto any id a caller named -
 * so a caller pinned to one workspace could read another workspace's private note text, rewrite it
 * by id, and write a note onto another workspace's session.
 *
 * ## Which principal proves it
 *
 * These routes admit the install owner and an API key, and refuse a member session
 * (`requirePrincipal` without `allowMember`). An owner session pinned to one workspace is the
 * principal used here: before the fix its `workspaceId` was ignored and it read and rewrote every
 * note in the table; after, it sees its own workspace's notes and another workspace's id answers the
 * same 404 a missing one does. A second session for the same owner is pinned to workspace B, so the
 * suite can read B's side afterwards and show the row is intact rather than trusting a status code.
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

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-notes-scope-')), 's.db')

let db: typeof import('@learning-hub/db')
let notes: typeof import('../src/server/handlers/session-notes/route')
let one: typeof import('../src/server/handlers/session-notes/[id]/route')
let sessions: typeof import('../src/server/handlers/sessions/route')

/** The install owner's session, pinned to workspace A: the caller this fix is about. */
let pinnedA: TestOwner
/** The same owner, pinned to workspace B: the other side of the wall. */
let pinnedB: TestOwner
let wsA: string
let wsB: string

const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

/** One note written in the workspace named (null = the install's own), optionally on a session. */
function seed(workspaceId: string | null, id: string, text: string, sessionId?: string): string {
  const made = db.createSessionNote(
    { id, text, kind: 'note', offsetSeconds: 0, sessionId },
    workspaceId,
  )
  if (made.kind !== 'created') throw new Error(`the fixture note ${id} was refused: ${made.kind}`)
  return made.note.id
}

/** One kept record of thirty focused minutes in the workspace named. */
function seedSession(workspaceId: string | null, id: string): string {
  const made = db.insertSessionRecord({
    id,
    workspaceId,
    segments: [{ startedAt: '2026-12-02T09:00:00.000Z', endedAt: '2026-12-02T09:30:00.000Z' }],
    plannedMinutes: 30,
    breaks: 0,
    localDate: '2026-12-02',
  })
  if (!made) throw new Error(`the fixture session ${id} was discarded by the 60-second rule`)
  return made.id
}

/** The notes a workspace holds, by id, as its own reader sees them. */
const idsIn = (workspaceId: string | null): string[] =>
  db.listSessionNotes({}, workspaceId).map((n) => n.id)

/** The text as the owning workspace holds it. */
const textIn = (workspaceId: string | null, id: string): string | undefined =>
  db.listSessionNotes({}, workspaceId).find((n) => n.id === id)?.body

/** The ids a route answered with, from a `{ notes }` body. */
const listed = async (res: Response): Promise<string[]> => {
  expect(res.status).toBe(200)
  return ((await res.json()) as { notes: Array<{ id: string }> }).notes.map((n) => n.id)
}

beforeAll(async () => {
  db = await import('@learning-hub/db')
  notes = await import('../src/server/handlers/session-notes/route')
  one = await import('../src/server/handlers/session-notes/[id]/route')
  sessions = await import('../src/server/handlers/sessions/route')

  const owner = await makeTestOwner()
  // Both workspaces are created by other actors, so the install owner holds no seat in either and
  // the only workspace a principal of theirs carries is the one its session is pinned to.
  wsA = db.createWorkspace({
    name: 'Notes A',
    slug: `notes-scope-a-${process.pid}`,
    creatorId: 'actor-notes-a',
    creatorEmail: 'a@example.test',
    creatorLanguage: 'en',
  }).workspaceId
  wsB = db.createWorkspace({
    name: 'Notes B',
    slug: `notes-scope-b-${process.pid}`,
    creatorId: 'actor-notes-b',
    creatorEmail: 'b@example.test',
    creatorLanguage: 'en',
  }).workspaceId
  pinnedA = sessionOwner(
    owner.actorId,
    db.createVerifiedSession({
      actorId: owner.actorId,
      kind: 'browser',
      deviceLabel: 'pinned to A',
      workspaceId: wsA,
    }).token,
  )
  pinnedB = sessionOwner(
    owner.actorId,
    db.createVerifiedSession({
      actorId: owner.actorId,
      kind: 'browser',
      deviceLabel: 'pinned to B',
      workspaceId: wsB,
    }).token,
  )
})

describe('GET /api/session-notes', () => {
  it("returns only the caller's workspace's notes", async () => {
    seed(wsA, 'note-a-001', 'A note')
    seed(wsB, 'note-b-001', 'B note')
    expect(await listed(await notes.GET(pinnedA.request('/api/session-notes')))).toEqual([
      'note-a-001',
    ])
  })

  it("does not reach another workspace's session by its id", async () => {
    const sessionA = seedSession(wsA, 'sess-a-001')
    const sessionB = seedSession(wsB, 'sess-b-001')
    seed(wsA, 'note-a-002', 'on A', sessionA)
    seed(wsB, 'note-b-002', 'on B', sessionB)

    const path = '/api/session-notes?session='
    expect(await listed(await notes.GET(pinnedA.request(`${path}sess-a-001`)))).toEqual([
      'note-a-002',
    ])
    expect(await listed(await notes.GET(pinnedA.request(`${path}sess-b-001`)))).toEqual([])
  })
})

describe('PATCH /api/session-notes/:id', () => {
  it("answers another workspace's id with a 404, and changes nothing", async () => {
    seed(wsB, 'note-b-003', 'theirs')
    const res = await one.PATCH(
      pinnedA.request('/api/session-notes/note-b-003', {
        method: 'PATCH',
        json: { text: 'mine now' },
      }),
      ctx('note-b-003'),
    )
    expect(res.status).toBe(404)
    expect(textIn(wsB, 'note-b-003')).toBe('theirs')
  })
})

describe('DELETE /api/session-notes/:id', () => {
  it("does not tombstone another workspace's note", async () => {
    seed(wsB, 'note-b-004', 'theirs')
    const res = await one.DELETE(
      pinnedA.request('/api/session-notes/note-b-004', { method: 'DELETE' }),
      ctx('note-b-004'),
    )
    expect(res.status).toBe(204)
    expect(idsIn(wsA)).not.toContain('note-b-004')
    expect(idsIn(wsB)).toContain('note-b-004')
    expect(textIn(wsB, 'note-b-004')).toBe('theirs')
  })
})

describe('POST /api/session-notes', () => {
  it("refuses an id another workspace holds instead of overwriting it", async () => {
    seed(wsB, 'note-b-005', 'theirs')
    const res = await notes.POST(
      pinnedA.request('/api/session-notes', {
        method: 'POST',
        json: { id: 'note-b-005', text: 'mine now', kind: 'note', offsetSeconds: 0 },
      }),
    )
    expect(res.status).toBe(409)
    expect(textIn(wsB, 'note-b-005')).toBe('theirs')
    expect(idsIn(wsA)).not.toContain('note-b-005')
  })

  it("refuses a session that is not the caller's, and writes nothing", async () => {
    const sessionB = seedSession(wsB, 'sess-b-002')
    const res = await notes.POST(
      pinnedA.request('/api/session-notes', {
        method: 'POST',
        json: {
          id: 'note-a-006',
          text: 'onto B',
          kind: 'note',
          offsetSeconds: 0,
          sessionId: sessionB,
        },
      }),
    )
    expect(res.status).toBe(404)
    expect(textIn(wsA, 'note-a-006')).toBeUndefined()
    expect(idsIn(wsB)).not.toContain('note-a-006')
  })

  it("stamps the caller's workspace on a note written during its own session", async () => {
    const sessionA = seedSession(wsA, 'sess-a-002')
    const res = await notes.POST(
      pinnedA.request('/api/session-notes', {
        method: 'POST',
        json: {
          id: 'note-a-007',
          text: 'during A',
          kind: 'note',
          offsetSeconds: 0,
          sessionId: sessionA,
        },
      }),
    )
    expect(res.status).toBe(201)
    const saved = (await res.json()) as { note: { workspaceId: string | null; sessionId: string } }
    expect(saved.note.workspaceId).toBe(wsA)
    expect(saved.note.sessionId).toBe(sessionA)
    expect(textIn(wsB, 'note-a-007')).toBeUndefined()
  })
})

describe('POST /api/sessions', () => {
  it("attaches only the caller's own notes", async () => {
    const mine = seed(wsA, 'note-a-008', 'mine')
    const theirs = seed(wsB, 'note-b-008', 'theirs')
    const res = await sessions.POST(
      pinnedA.request('/api/sessions', {
        method: 'POST',
        json: {
          segments: [
            { startedAt: '2026-12-02T14:00:00.000Z', endedAt: '2026-12-02T14:30:00.000Z' },
          ],
          plannedMinutes: 30,
          sessionNoteIds: [mine, theirs],
        },
      }),
    )
    expect(res.status).toBe(201)
    const saved = (await res.json()) as { session: { id: string } }
    const attached = db
      .listSessionNotes({ sessionId: saved.session.id }, wsA)
      .map((n) => n.id)
    expect(attached).toEqual([mine])
    expect(textIn(wsB, theirs)).toBe('theirs')
    expect(db.listSessionNotes({}, wsB).find((n) => n.id === theirs)?.sessionId).toBeNull()
  })
})

describe('the gate is unchanged', () => {
  it('still refuses a member session holding content.read in its own workspace', async () => {
    const member = await makeTestMember({ workspaceId: wsA, role: 'admin' })
    const res = await notes.GET(member.request('/api/session-notes'))
    expect(res.status).toBe(403)
  })
})
