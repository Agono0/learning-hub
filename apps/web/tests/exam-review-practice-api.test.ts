/**
 * GET /api/exam-attempts?id=N&review=1 — the practice set that follows a review.
 *
 * What a learner does after a timed sitting used to stop at reading the review:
 * the page named every missed question and offered no way to work through them.
 * The review now carries `practice`, resolved on the server against the live
 * cards, because the review queue rejects a whole `cardIds` request when any id
 * is unknown, suspended or buried. This file proves the split with real rows:
 *
 *  - the missed, reviewable card is offered;
 *  - the suspended card, the buried card and the card deleted after the paper
 *    was drawn are named as unavailable with their reason, never offered;
 *  - the right answer is not in the set at all;
 *  - the breakdown says how many were wrong and how many were never answered;
 *  - a sitting whose misses are all reviewable offers all of them;
 *  - the review itself is unchanged, so an existing reader of it still works;
 *  - an open sitting still answers 409: the key, and so the misses, stay hidden
 *    until the sitting closes.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-exam-practice-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/exam-attempts/route')
/** Card ids in the order the mixed paper asks them; `deleted` has no row. */
let ids: { reviewable: number; suspended: number; buried: number; right: number; deleted: number }
let closedId = 0
let runningId = 0
let cleanId = 0

const get = (qs: string) => new Request(`http://x/api/exam-attempts?${qs}`)

const config = {
  timing: { totalMinutes: 30, allowPause: false, randomSectionOrder: false },
  scoring: {
    pointsPerQuestion: 1,
    negativeFraction: 0,
    partialCredit: 'none',
    sectionWeights: null,
    passFraction: 0.5,
    bands: [],
  },
  sections: [
    {
      id: 's',
      nameEn: 'Section',
      nameAr: 'قسم',
      count: 5,
      minutes: null,
      mix: [{ type: 'mcq', weight: 1 }],
      lockOnLeave: false,
    },
  ],
}

const question = (cardId: number) => ({
  cardId,
  sectionId: 's',
  type: 'mcq',
  prompt: `Q${cardId}`,
  options: ['right', 'wrong'],
  answerIndex: 0,
})

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  const client = db.getDb()
  const deckId = client.insert(db.decks).values({ name: 'Practice probe' }).returning().all()[0]!.id
  const addCard = (front: string, over: { suspended?: boolean; buryUntil?: string } = {}): number =>
    client
      .insert(db.cards)
      .values({
        deckId,
        type: 'basic',
        due: '2020-01-01T00:00:00.000Z',
        content: { basic: { front, back: 'back' } },
        ...over,
      })
      .returning()
      .all()[0]!.id

  ids = {
    reviewable: addCard('Q1 reviewable'),
    suspended: addCard('Q2 suspended', { suspended: true }),
    buried: addCard('Q3 buried', { buryUntil: '2999-01-01T00:00:00.000Z' }),
    right: addCard('Q4 right'),
    // Deliberately never created: a card deleted after the paper was drawn.
    deleted: 999_999,
  }

  const profile = db.examProfilesRepo.createExamProfile(
    {
      nameEn: 'Practice',
      nameAr: 'التدريب',
      regionTag: 'any',
      language: 'en',
      sourceNote: '',
      config: config as never,
    },
    { workspaceId: 'local' },
  )
  const paperOf = (cardIds: number[]) => ({
    seed: 1,
    order: ['s'],
    report: {},
    sections: [{ id: 's', questions: cardIds.map(question) }],
  })
  const startedAt = new Date(Date.now() - 3_600_000).toISOString()
  const endsAt = new Date(Date.parse(startedAt) + 1_800_000).toISOString()
  // Option 1 is the wrong option; option 0 is the key.
  const wrong = (cardId: number) => ({
    cardId,
    value: 1,
    savedAtMs: Date.parse(startedAt) + 1000,
  })
  const add = (
    status: 'running' | 'submitted',
    cardIds: number[],
    answers: Array<{ cardId: number; value: number; savedAtMs: number }>,
  ) =>
    client
      .insert(db.examAttempts)
      .values({
        profileId: profile.id,
        profileVersion: 1,
        configSnapshot: config as never,
        paper: paperOf(cardIds) as never,
        answers: answers as never,
        status,
        startedAt,
        endsAt,
        submittedAt:
          status === 'running' ? null : new Date(Date.parse(startedAt) + 600_000).toISOString(),
        score: status === 'running' ? null : ({ fraction: 0.25, passed: false } as never),
        passed: status === 'running' ? null : false,
      })
      .returning()
      .all()[0]!.id

  const mixed = [ids.reviewable, ids.suspended, ids.buried, ids.right, ids.deleted]
  const mixedAnswers = [
    wrong(ids.reviewable),
    wrong(ids.suspended),
    wrong(ids.buried),
    { cardId: ids.right, value: 0, savedAtMs: Date.parse(startedAt) + 1000 },
    // The deleted card's question was left blank.
  ]
  closedId = add('submitted', mixed, mixedAnswers)
  runningId = add('running', mixed, mixedAnswers)
  cleanId = add(
    'submitted',
    [ids.reviewable, ids.right],
    [
      wrong(ids.reviewable),
      { cardId: ids.right, value: 0, savedAtMs: Date.parse(startedAt) + 1000 },
    ],
  )

  R = await import('../src/server/handlers/exam-attempts/route')
})

interface PracticePayload {
  cardIds: number[]
  total: number
  capped: boolean
  counts: { wrong: number; blank: number; late: number }
  unavailable: Array<{ cardId: number; reason: string }>
  cards: Array<{ cardId: number; sectionId: string; reason: string }>
}

describe('review practice set', () => {
  it('offers the reviewable misses and names why the rest cannot be practised', async () => {
    const res = await R.GET(get(`id=${closedId}&review=1`))
    expect(res.status).toBe(200)
    const { practice } = (await res.json()) as { practice: PracticePayload }

    // Only the first card is both missed and still reviewable.
    expect(practice.cardIds).toEqual([ids.reviewable])
    expect(practice.cards).toEqual([
      { cardId: ids.reviewable, sectionId: 's', reason: 'wrong' },
      { cardId: ids.suspended, sectionId: 's', reason: 'wrong' },
      { cardId: ids.buried, sectionId: 's', reason: 'wrong' },
      { cardId: ids.deleted, sectionId: 's', reason: 'blank' },
    ])
    expect(practice.unavailable).toEqual([
      { cardId: ids.suspended, reason: 'suspended' },
      { cardId: ids.buried, reason: 'buried' },
      { cardId: ids.deleted, reason: 'missing' },
    ])
    expect(practice.total).toBe(4)
    expect(practice.counts).toEqual({ wrong: 3, blank: 1, late: 0 })
    expect(practice.capped).toBe(false)
  })

  it('leaves the review itself as it was', async () => {
    const res = await R.GET(get(`id=${closedId}&review=1`))
    const { review } = (await res.json()) as {
      review: { total: number; answered: number; correct: number; sections: unknown[] }
    }
    expect([review.total, review.answered, review.correct]).toEqual([5, 4, 1])
    expect(review.sections).toHaveLength(1)
  })

  it('offers every missed card when nothing is suspended, buried or missing', async () => {
    const res = await R.GET(get(`id=${cleanId}&review=1`))
    const { practice } = (await res.json()) as { practice: PracticePayload }
    expect(practice.cardIds).toEqual([ids.reviewable])
    expect(practice.unavailable).toEqual([])
    expect(practice.total).toBe(1)
    expect(practice.counts).toEqual({ wrong: 1, blank: 0, late: 0 })
  })

  it('keeps the key and the misses hidden while the sitting is open', async () => {
    expect((await R.GET(get(`id=${runningId}&review=1`))).status).toBe(409)
  })
})
