/**
 * A focus block id from the address answers only the actor who started it (#7089).
 *
 * `/api/focus/[id]` takes its id from the path and asks for `study.state`. That capability says what
 * the caller may do in their workspace; it says nothing about whose block this is, and a focus block
 * belongs to the person who started it. Before this change the row was selected by id alone, so any
 * caller holding `study.state` could end, relabel or complete somebody else's block - and completing
 * one pays XP and counts toward the streak.
 *
 * The two rows here are written directly, with different `actor_id`s, so the cases are about the
 * route rather than about how a session is started.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { beforeAll, describe, expect, it } from 'vitest'
import { getDb } from '@learning-hub/db/client'
import { focusSessions } from '@learning-hub/db/schema/08-addiction-helper'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-focus-row-scope-')), 'test.db')

type Handler = (req: Request, ctx: { params: Promise<{ id: string }> }) => Promise<Response>

let owner: TestOwner
let PATCH: Handler
let ownId: number
let otherId: number

const ctx = (id: number) => ({ params: Promise.resolve({ id: String(id) }) })

beforeAll(async () => {
  owner = await makeTestOwner()
  const route = (await import('@/server/handlers/focus/[id]/route')) as unknown as {
    PATCH: Handler
  }
  PATCH = route.PATCH
  const db = getDb()
  const insert = (actorId: string) =>
    db
      .insert(focusSessions)
      .values({ startedAt: new Date().toISOString(), plannedMinutes: 25, actorId })
      .returning({ id: focusSessions.id })
      .get().id
  ownId = insert(owner.actorId)
  otherId = insert('someone-else')
})

const row = (id: number) =>
  getDb().select().from(focusSessions).where(eq(focusSessions.id, id)).get()

describe('ending a focus block by an id from the address', () => {
  it("does not end somebody else's block", async () => {
    const res = await PATCH(
      owner.request(`/api/focus/${otherId}`, {
        method: 'PATCH',
        json: { completed: true, actualMinutes: 25 },
      }),
      ctx(otherId),
    )
    expect(res.status).toBe(404)
    // Untouched: a refusal that still wrote would be the hole with a status code on it.
    const after = row(otherId)
    expect(after?.completed).toBe(false)
    expect(after?.endedAt).toBeNull()
  })

  it('ends the caller’s own block', async () => {
    const res = await PATCH(
      owner.request(`/api/focus/${ownId}`, {
        method: 'PATCH',
        json: { completed: true, actualMinutes: 25 },
      }),
      ctx(ownId),
    )
    expect(res.status).toBe(200)
    expect(row(ownId)?.completed).toBe(true)
    expect(row(ownId)?.actualMinutes).toBe(25)
  })
})
