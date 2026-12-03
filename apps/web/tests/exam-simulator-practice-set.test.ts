/**
 * POST /api/curriculum/exam/simulator, action `grade` — the misses a mock exam
 * hands back as a practice set.
 *
 * The result screen could already turn a miss into a new card or open one
 * question in the voice tutor. It could not put the missed cards back in front
 * of the learner in the ordinary review queue, which is what "review what I got
 * wrong" means after a timed set. The grade response now carries `practice`,
 * resolved against the live cards because the review queue rejects a whole
 * `cardIds` request when any id is suspended, buried or unknown:
 *
 *  - the missed, reviewable card is offered;
 *  - the suspended and the buried card are named as unavailable, never offered;
 *  - the right answer is not in the set at all;
 *  - an empty sitting answers with an empty set, not a missing field.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-sim-practice-')), 'c.db')

let route: typeof import('../app/api/curriculum/exam/simulator/route')
let owner: TestOwner
let ids: { wrong: number; right: number; suspended: number; buried: number }

beforeAll(async () => {
  owner = await makeTestOwner()
  route = await import('../app/api/curriculum/exam/simulator/route')
  const db = await import('@learning-hub/db')
  const deckId = db.db
    .insert(db.decks)
    .values({ name: 'Sim practice' })
    .returning()
    .all()[0]!.id
  const addCard = (
    front: string,
    back: string,
    over: { suspended?: boolean; buryUntil?: string } = {},
  ): number =>
    db.db
      .insert(db.cards)
      .values({
        deckId,
        type: 'basic',
        due: '2020-01-01T00:00:00.000Z',
        content: { basic: { front, back } },
        ...over,
      })
      .returning()
      .all()[0]!.id
  ids = {
    wrong: addCard('Capital of Spain?', 'Madrid'),
    right: addCard('Capital of France?', 'Paris'),
    suspended: addCard('Capital of Italy?', 'Rome', { suspended: true }),
    buried: addCard('Capital of Egypt?', 'Cairo', { buryUntil: '2999-01-01T00:00:00.000Z' }),
  }
})

const grade = (submissions: Array<{ cardId: number; answer: string }>) =>
  route.POST(
    owner.request('/api/curriculum/exam/simulator', {
      method: 'POST',
      json: { action: 'grade', examId: 'exam-1', submissions },
    }),
  )

describe('mock exam practice set', () => {
  it('offers the missed cards the queue can take and names the rest', async () => {
    const res = await grade([
      { cardId: ids.wrong, answer: 'nowhere' },
      { cardId: ids.right, answer: 'Paris' },
      { cardId: ids.suspended, answer: 'nowhere' },
      { cardId: ids.buried, answer: 'nowhere' },
    ])
    expect(res.status).toBe(200)
    const out = (await res.json()) as {
      practice: {
        cardIds: number[]
        total: number
        capped: boolean
        unavailable: Array<{ cardId: number; reason: string }>
      }
    }
    expect(out.practice.cardIds).toEqual([ids.wrong])
    expect(out.practice.total).toBe(3)
    expect(out.practice.capped).toBe(false)
    expect(out.practice.unavailable).toEqual([
      { cardId: ids.suspended, reason: 'suspended' },
      { cardId: ids.buried, reason: 'buried' },
    ])
  })

  it('answers an empty sitting with an empty practice set', async () => {
    const out = (await (await grade([])).json()) as {
      practice: { cardIds: number[]; total: number; capped: boolean; unavailable: unknown[] }
    }
    expect(out.practice).toEqual({ cardIds: [], total: 0, capped: false, unavailable: [] })
  })
})
