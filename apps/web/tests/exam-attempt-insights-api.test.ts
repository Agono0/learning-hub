/**
 * GET /api/exam-attempts?id=N&review=1 — what a sitting's own record says about
 * it — and POST /api/exam-attempts/drill — the timed drill built from it
 * (spec 24/31 ARE-145, ARE-407, ARE-409, ARE-146, ARE-316).
 *
 * With real rows this file proves:
 *  - question times come from the stored answers, per section, and a sitting
 *    saved without them reports no times rather than zeros;
 *  - the changed answers are counted by what they ended on;
 *  - the trend is this paper's sittings, oldest first, with drills left out and
 *    counted;
 *  - a drill reuses the decks the sitting recorded, and a sitting that recorded
 *    none is refused with the deck list so the screen can ask;
 *  - the drill is stored as a marked attempt of one section, with no pass rule;
 *  - an open sitting has no review and cannot be drilled.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-exam-insights-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let reviewRoute: typeof import('../src/server/handlers/exam-attempts/route')
let drillRoute: typeof import('../src/server/handlers/exam-attempts/drill/route')

const config = {
  timing: { totalMinutes: 5, allowPause: false, randomSectionOrder: false },
  scoring: {
    pointsPerQuestion: 1,
    negativeFraction: 0,
    partialCredit: 'none',
    sectionWeights: null,
    passFraction: 0.5,
    bands: [
      { nameEn: 'Fail', nameAr: 'راسب', from: 0, to: 0.5 },
      { nameEn: 'Pass', nameAr: 'ناجح', from: 0.5, to: 1 },
    ],
  },
  sections: [
    {
      id: 'grammar',
      nameEn: 'Grammar',
      nameAr: 'القواعد',
      count: 2,
      minutes: 5,
      mix: [{ type: 'mcq', weight: 1 }],
      lockOnLeave: false,
    },
  ],
}

const question = (cardId: number) => ({
  cardId,
  sectionId: 'grammar',
  type: 'mcq',
  prompt: `Q${cardId}`,
  options: ['right', 'wrong'],
  answerIndex: 0,
})

let deckId = 0
let cardIds: number[] = []
let firstId = 0
let secondId = 0
let runningId = 0
let legacyId = 0

const get = (qs: string) => new Request(`http://x/api/exam-attempts?${qs}`)
const post = (body: unknown) =>
  new Request('http://x/api/exam-attempts/drill', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  const client = db.getDb()
  deckId = client.insert(db.decks).values({ name: 'Insights probe' }).returning().all()[0]!.id
  const addCard = (front: string): number =>
    client
      .insert(db.cards)
      .values({
        deckId,
        type: 'mcq',
        due: '2020-01-01T00:00:00.000Z',
        content: { mcq: { question: front, options: ['right', 'wrong'], correctIndex: 0 } },
      })
      .returning()
      .all()[0]!.id
  cardIds = [addCard('Q1'), addCard('Q2')]

  const profile = db.examProfilesRepo.createExamProfile(
    {
      nameEn: 'Insights',
      nameAr: 'التحليلات',
      regionTag: 'any',
      language: 'en',
      sourceNote: '',
      config: config as never,
    },
    { workspaceId: 'local' },
  )

  const paperOf = () => ({
    seed: 3,
    order: ['grammar'],
    report: {},
    sections: [{ id: 'grammar', questions: cardIds.map(question) }],
    sourceDeckIds: [deckId],
  })
  const startedAt = new Date(Date.now() - 7_200_000).toISOString()
  const endsAt = new Date(Date.parse(startedAt) + 1_800_000).toISOString()
  const add = (input: {
    status: 'running' | 'submitted'
    answers: unknown[]
    fraction: number | null
    paper?: unknown
    startedAt?: string
  }) => {
    const start = input.startedAt ?? startedAt
    return client
      .insert(db.examAttempts)
      .values({
        profileId: profile.id,
        profileVersion: 1,
        configSnapshot: config as never,
        paper: (input.paper ?? paperOf()) as never,
        answers: input.answers as never,
        status: input.status,
        startedAt: start,
        endsAt: new Date(Date.parse(start) + 1_800_000).toISOString(),
        submittedAt:
          input.status === 'running' ? null : new Date(Date.parse(start) + 900_000).toISOString(),
        score:
          input.fraction === null
            ? null
            : ({
                perSection: [{ id: 'grammar', fraction: input.fraction }],
                fraction: input.fraction,
              } as never),
        passed: input.status === 'running' ? null : (input.fraction ?? 0) >= 0.5,
      })
      .returning()
      .all()[0]!.id
  }

  // First closed sitting: one right, one wrong, both timed, the second changed.
  const base = Date.parse(startedAt)
  firstId = add({
    status: 'submitted',
    fraction: 0.5,
    startedAt: new Date(base - 86_400_000).toISOString(),
    answers: [
      {
        cardId: cardIds[0]!,
        value: 0,
        savedAtMs: base - 86_400_000 + 30_000,
        firstSeenAtMs: base - 86_400_000,
        changes: 0,
      },
      {
        cardId: cardIds[1]!,
        value: 1,
        savedAtMs: base - 86_400_000 + 120_000,
        firstSeenAtMs: base - 86_400_000 + 40_000,
        changes: 1,
      },
    ],
  })
  // Second closed sitting: both right, one timed.
  secondId = add({
    status: 'submitted',
    fraction: 1,
    answers: [
      { cardId: cardIds[0]!, value: 0, savedAtMs: base + 20_000, firstSeenAtMs: base, changes: 0 },
      { cardId: cardIds[1]!, value: 0, savedAtMs: base + 60_000 },
    ],
  })
  runningId = add({ status: 'running', fraction: null, answers: [] })
  // A sitting stored before question times existed: no timing fields at all.
  legacyId = add({
    status: 'submitted',
    fraction: 0.25,
    startedAt: new Date(base - 172_800_000).toISOString(),
    answers: [{ cardId: cardIds[0]!, value: 1, savedAtMs: base - 172_800_000 + 5_000 }],
  })

  reviewRoute = await import('../src/server/handlers/exam-attempts/route')
  drillRoute = await import('../src/server/handlers/exam-attempts/drill/route')
})

describe('the review carries what the sitting recorded', () => {
  it('reports question times per section and how much of the sitting they cover', async () => {
    const res = await reviewRoute.GET(get(`id=${secondId}&review=1`))
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      timeUse: {
        recorded: boolean
        timedQuestions: number
        totalQuestions: number
        recordedMs: number
        elapsedMs: number | null
        sections: Array<{ id: string; recordedMs: number; timed: number; questions: number }>
        slowest: Array<{ cardId: number; ms: number }>
      }
      changes: { recorded: boolean; changedAnswers: number }
      trend: { comparable: boolean; points: Array<{ attemptId: number }>; sections: unknown[] }
      drill: { poolDeckIds: number[] | null }
    }
    expect(body.timeUse.recorded).toBe(true)
    expect(body.timeUse.timedQuestions).toBe(1)
    expect(body.timeUse.totalQuestions).toBe(2)
    expect(body.timeUse.recordedMs).toBe(20_000)
    expect(body.timeUse.elapsedMs).toBe(900_000)
    expect(body.timeUse.sections[0]!.recordedMs).toBe(20_000)
    expect(body.timeUse.slowest.map((l) => l.cardId)).toEqual([cardIds[0]])
    expect(body.drill.poolDeckIds).toEqual([deckId])
  })

  it('reports a sitting saved before times existed as unrecorded, not as zero', async () => {
    const res = await reviewRoute.GET(get(`id=${legacyId}&review=1`))
    const body = (await res.json()) as {
      timeUse: { recorded: boolean; timedQuestions: number; recordedMs: number; slowest: unknown[] }
      changes: { recorded: boolean }
    }
    expect(body.timeUse.recorded).toBe(false)
    expect(body.timeUse.timedQuestions).toBe(0)
    expect(body.timeUse.recordedMs).toBe(0)
    expect(body.timeUse.slowest).toEqual([])
    expect(body.changes.recorded).toBe(false)
  })

  it('counts the changed answers by what they ended on', async () => {
    const res = await reviewRoute.GET(get(`id=${firstId}&review=1`))
    const body = (await res.json()) as {
      changes: {
        recorded: boolean
        changedAnswers: number
        endedRight: number
        endedWrong: number
        untouched: number
      }
    }
    expect(body.changes.recorded).toBe(true)
    expect(body.changes.changedAnswers).toBe(1)
    expect(body.changes.endedWrong).toBe(1)
    expect(body.changes.endedRight).toBe(0)
    expect(body.changes.untouched).toBe(1)
  })

  it('reports this paper’s sittings as a trend, oldest first', async () => {
    const res = await reviewRoute.GET(get(`id=${secondId}&review=1`))
    const body = (await res.json()) as {
      trend: {
        comparable: boolean
        drillsExcluded: number
        overallDelta: number | null
        points: Array<{ attemptId: number; fraction: number | null }>
        sections: Array<{ id: string; latest: number | null; delta: number | null }>
      }
    }
    expect(body.trend.comparable).toBe(true)
    expect(body.trend.drillsExcluded).toBe(0)
    expect(body.trend.points.map((p) => p.attemptId)).toEqual([legacyId, firstId, secondId])
    expect(body.trend.overallDelta).toBeCloseTo(0.5, 5)
    expect(body.trend.sections[0]!.latest).toBeCloseTo(1, 5)
    expect(body.trend.sections[0]!.delta).toBeCloseTo(0.5, 5)
  })

  it('still refuses a review of an open sitting', async () => {
    const res = await reviewRoute.GET(get(`id=${runningId}&review=1`))
    expect(res.status).toBe(409)
  })
})

describe('the drill built from a closed sitting', () => {
  it('opens a marked one-section attempt from the decks the sitting recorded', async () => {
    const res = await drillRoute.POST(post({ fromAttemptId: secondId, sectionId: 'grammar' }))
    expect(res.status).toBe(201)
    const body = (await res.json()) as {
      attempt: { id: number; endsAt: string }
      plan: { sectionId: string; questionCount: number; minutes: number }
    }
    expect(body.plan.sectionId).toBe('grammar')
    expect(body.plan.questionCount).toBe(2)
    expect(body.plan.minutes).toBe(5)

    const db = await import('@learning-hub/db')
    const stored = db.examProfilesRepo.getExamAttempt(body.attempt.id, { workspaceId: 'local' })!
    expect(stored.status).toBe('running')
    expect(stored.configSnapshot.drill).toEqual({
      sectionId: 'grammar',
      fromAttemptId: secondId,
    })
    expect(stored.configSnapshot.sections).toHaveLength(1)
    expect(stored.configSnapshot.scoring.bands).toEqual([])
    expect(stored.configSnapshot.scoring.passFraction).toBeNull()
    expect(stored.paper.sections[0]!.questions).toHaveLength(2)

    // The drill never enters the paper's trend. While it is open it is not a
    // closed sitting at all, so it is not counted as a drill left out either.
    const running = await reviewRoute.GET(get(`id=${secondId}&review=1`))
    const before = (await running.json()) as {
      trend: { points: Array<{ attemptId: number }>; drillsExcluded: number }
    }
    expect(before.trend.points.map((p) => p.attemptId)).not.toContain(body.attempt.id)
    expect(before.trend.drillsExcluded).toBe(0)

    // Close it: now it is a drill that the paper's trend leaves out, and says so.
    const hub = await import('@learning-hub/db')
    hub.examProfilesRepo.submitExamAttempt(
      body.attempt.id,
      {
        answers: [],
        score: { perSection: [{ id: 'grammar', fraction: 1 }], fraction: 1 } as never,
        status: 'submitted',
      },
      { workspaceId: 'local' },
    )
    const after = await reviewRoute.GET(get(`id=${secondId}&review=1`))
    const trend = (await after.json()) as {
      trend: { points: Array<{ attemptId: number }>; drillsExcluded: number }
    }
    expect(trend.trend.points.map((p) => p.attemptId)).not.toContain(body.attempt.id)
    expect(trend.trend.drillsExcluded).toBe(1)
  })

  it('asks for the decks when the sitting recorded none, and lists them', async () => {
    const db = await import('@learning-hub/db')
    const client = db.getDb()
    const profileId = db.examProfilesRepo.getExamAttempt(secondId, {
      workspaceId: 'local',
    })!.profileId
    const paper = {
      seed: 1,
      order: ['grammar'],
      report: {},
      sections: [{ id: 'grammar', questions: cardIds.map(question) }],
    }
    const noDecks = client
      .insert(db.examAttempts)
      .values({
        profileId,
        profileVersion: 1,
        configSnapshot: config as never,
        paper: paper as never,
        answers: [],
        status: 'submitted',
        startedAt: new Date(Date.now() - 3_600_000).toISOString(),
        endsAt: new Date(Date.now() - 1_800_000).toISOString(),
        submittedAt: new Date(Date.now() - 2_700_000).toISOString(),
        score: { perSection: [], fraction: 0 } as never,
        passed: false,
      })
      .returning()
      .all()[0]!.id

    const res = await drillRoute.POST(post({ fromAttemptId: noDecks, sectionId: 'grammar' }))
    expect(res.status).toBe(400)
    const body = (await res.json()) as {
      error: string
      code: string
      detail: { decks: Array<{ id: number; name: string }> }
    }
    expect(body.code).toBe('decks_required')
    expect(body.detail.decks.some((d) => d.id === deckId)).toBe(true)
  })

  it('refuses a deck that holds nothing this paper can grade, and starts nothing', async () => {
    const db = await import('@learning-hub/db')
    const before = db.examProfilesRepo.listExamAttempts({ workspaceId: 'local' }).length
    const res = await drillRoute.POST(
      post({ fromAttemptId: secondId, sectionId: 'grammar', deckIds: [999_999] }),
    )
    expect(res.status).toBe(400)
    const body = (await res.json()) as { code: string }
    expect(body.code).toBe('pool_empty')
    expect(db.examProfilesRepo.listExamAttempts({ workspaceId: 'local' }).length).toBe(before)
  })

  it('refuses a running sitting and an unknown section', async () => {
    const running = await drillRoute.POST(post({ fromAttemptId: runningId, sectionId: 'grammar' }))
    expect(running.status).toBe(409)
    const unknown = await drillRoute.POST(
      post({ fromAttemptId: secondId, sectionId: 'nope', deckIds: [deckId] }),
    )
    expect(unknown.status).toBe(400)
    const body = (await unknown.json()) as { code: string }
    expect(body.code).toBe('section_unknown')
  })
})
