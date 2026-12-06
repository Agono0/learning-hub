/**
 * An oral answer cannot be saved into a sitting that has run out of time (ARE-003 rule 4).
 *
 * The handler used to load `id`, `status`, `configSnapshot` and `paper` and nothing else, so the
 * deadline was not checked and not even in scope: an attempt left `running` past its `endsAt`
 * accepted answers indefinitely. A refusal alone would leave it answerable, so the refusal closes
 * the sitting, and it answers with its own code so a client can tell "you ran out of time" from
 * "this sitting is over". Nothing is submitted or graded here: an expired sitting is closed, not
 * handed in on the learner's behalf.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { examAttempts, examOralAnswers, examProfiles, getDb } from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-oral-deadline-')), 'oral.db')

let route: typeof import('@/server/handlers/exam-attempts/[id]/oral/route')
let owner: TestOwner

beforeAll(async () => {
  route = await import('@/server/handlers/exam-attempts/[id]/oral/route')
  owner = await makeTestOwner()
})

/** A running sitting whose deadline is `endsInMs` from now (negative means already past). */
function seedSitting(endsInMs: number): number {
  const db = getDb()
  const profileId = db
    .insert(examProfiles)
    .values({ nameEn: 'P', nameAr: 'P', config: {} as never })
    .returning()
    .all()[0]!.id
  const now = Date.now()
  return db
    .insert(examAttempts)
    .values({
      profileId,
      profileVersion: 1,
      configSnapshot: {} as never,
      paper: {
        seed: 1,
        order: ['oral'],
        sections: [
          {
            id: 'oral',
            questions: [{ cardId: 7, sectionId: 'oral', type: 'oral', prompt: 'Say it' }],
          },
        ],
        report: {},
      } as never,
      status: 'running',
      startedAt: new Date(now - 7_200_000).toISOString(),
      endsAt: new Date(now + endsInMs).toISOString(),
    })
    .returning()
    .all()[0]!.id
}

const answer = (id: number, transcript = 'hello') =>
  route.POST(
    owner.request(`/api/exam-attempts/${id}/oral`, {
      method: 'POST',
      json: { action: 'answer', cardId: 7, sectionId: 'oral', kind: 'typed', transcript },
    }),
    { params: Promise.resolve({ id: String(id) }) },
  )

const rows = () => getDb().select().from(examOralAnswers).all()
const statusOf = (id: number) =>
  getDb()
    .select()
    .from(examAttempts)
    .all()
    .find((a) => a.id === id)!.status

describe('oral answer deadline', () => {
  it('refuses an answer past the deadline, writes no answer, and closes the sitting', async () => {
    const id = seedSitting(-3_600_000)
    const res = await answer(id)
    expect(res.status).toBe(409)
    expect(((await res.json()) as { code?: string }).code).toBe('sitting_expired')
    expect(rows().filter((r) => r.attemptId === id)).toHaveLength(0)
    expect(statusOf(id)).toBe('expired')
  })

  it('accepts an answer inside the window', async () => {
    const id = seedSitting(600_000)
    const res = await answer(id)
    expect(res.status).toBe(200)
    expect(rows().filter((r) => r.attemptId === id)).toHaveLength(1)
    expect(statusOf(id)).toBe('running')
  })

  it('answers a second attempt after the refusal as closed, not as too late again', async () => {
    const id = seedSitting(-60_000)
    expect((await answer(id)).status).toBe(409)
    const second = await answer(id, 'again')
    expect(second.status).toBe(409)
    expect(((await second.json()) as { code?: string }).code).toBe('sitting_closed')
    expect(rows().filter((r) => r.attemptId === id)).toHaveLength(0)
  })
})
