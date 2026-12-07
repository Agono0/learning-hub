/**
 * Accepting a capture into a note.
 *
 * `capture-inbox-api.test.ts` accepts as a card and only ever names `destination: 'note'` on the
 * 400 and 404 paths, so the note branch shipped with no test behind it. The owner's own session
 * answering `POST /api/capture/items/:id/accept` with `{destination: 'note'}` was a 500
 * SQLITE_CONSTRAINT_NOTNULL until `createNote` was given its scope (#6765); nothing would have
 * caught the next regression either, because no test ever reaches the success path. This drives
 * the branch end to end and reads the note row back.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { OwnerRequest as Request } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-capture-note-')), 'test.db')

let db: typeof import('@learning-hub/db')
let accept: typeof import('../src/server/handlers/capture/items/[id]/accept/route')

beforeAll(async () => {
  db = await import('@learning-hub/db')
  accept = await import('../src/server/handlers/capture/items/[id]/accept/route')
})

const post = (id: number, body: unknown) =>
  accept.POST(
    new Request('http://localhost/x', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({ id: String(id) }) },
  )

describe('accepting a capture as a note', () => {
  it('answers 200 and writes a note that belongs to a workspace', async () => {
    const c = db.createQuickCapture({ text: 'a thought worth keeping' })
    const res = await post(c.id, { destination: 'note' })
    expect(res.status, 'accept as note').toBe(200)
    const item = (await res.json()).item as { state?: string; acceptedRef?: string }
    expect(item.state).toBe('accepted')
    expect(item.acceptedRef ?? '').toMatch(/^note:\d+$/)

    const noteId = Number((item.acceptedRef as string).split(':')[1])
    const { eq } = await import('drizzle-orm')
    const row = db
      .getDb()
      .select({ workspaceId: db.notes.workspaceId, content: db.notes.content })
      .from(db.notes)
      .where(eq(db.notes.id, noteId))
      .all()[0]
    expect(row, 'the note row exists').toBeTruthy()
    // The capture inbox is the install's own, so the note it creates belongs to the install too:
    // no workspace, which is what `requireInstallRowSessionOnly` says about install rows.
    expect(row!.workspaceId, 'an install capture makes an install note').toBeNull()
    expect(row!.content).toContain('a thought worth keeping')
  })
})
