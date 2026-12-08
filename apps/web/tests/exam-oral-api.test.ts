/**
 * The oral answers of one sitting (spec 24/15 ARE-174, ARE-177, ARE-178, ARE-181).
 *
 * What these hold against the real handlers and a real database: an answer is
 * saved as a reference and replaced on a re-record rather than duplicated, a
 * question the sitting never asked is refused, a rubric mark is computed on the
 * server and stored with its rubric, deleting the recording keeps the answer and
 * the mark, a practice sitting's answer stays out of the average, and another
 * workspace cannot reach the sitting.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, sessionOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-exam-oral-')), 'r.db')

const NOW = Date.now()
const iso = (ms: number) => new Date(ms).toISOString()

const paper = {
  seed: 1,
  order: ['speaking'],
  report: {},
  sections: [
    {
      id: 'speaking',
      questions: [
        {
          cardId: 1,
          sectionId: 'speaking',
          type: 'typed',
          prompt: 'Say the verse',
          accepted: ['x'],
        },
      ],
    },
  ],
}

const config = (extra: Record<string, unknown> = {}) => ({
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
      id: 'speaking',
      nameEn: 'Speaking',
      nameAr: 'التحدث',
      count: 1,
      minutes: null,
      mix: [{ type: 'typed', weight: 1 }],
      lockOnLeave: false,
      answerMode: 'oral',
    },
  ],
  ...extra,
})

let owner: TestOwner
/** The owner at the keyboard in HOME: the caller the write route admits. */
let learner: TestOwner
let homeKey: string
let otherKey: string
/** A key minted with the sitting scope: it still may not write, because the route is a session's. */
let writeKey: string
let running = 0
let closed = 0
let practice = 0

const ctx = (id: number) => ({ params: Promise.resolve({ id: String(id) }) })
const get = (key: string, id: number) =>
  new Request(`http://localhost:3000/api/exam-attempts/${id}/oral`, { headers: owner.bearer(key) })
/** A write as the owner at the keyboard: the oral route is a session's, never a key's. */
const postAsSession = (id: number, body: unknown) =>
  learner.request(`/api/exam-attempts/${id}/oral`, { method: 'POST', json: body })

/** A write carrying a key, which the route refuses whatever the key holds. */
const postAsKey = (key: string, id: number, body: unknown) =>
  new Request(`http://localhost:3000/api/exam-attempts/${id}/oral`, {
    method: 'POST',
    headers: { ...owner.bearer(key), 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

let R: typeof import('../src/server/handlers/exam-attempts/[id]/oral/route')

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  owner = await makeTestOwner()
  const client = db.getDb()
  const tenant = (name: string) =>
    db.createWorkspace({
      name,
      creatorId: owner.actorId,
      creatorEmail: 'owner@example.test',
      creatorLanguage: 'en',
    }).workspaceId
  const HOME = tenant('Home')
  const OTHER = tenant('Other')
  homeKey = db.apiKeysRepo.createApiKey({
    workspaceId: HOME,
    principalId: owner.actorId,
    label: 'home',
    scopes: ['exam:read'],
  }).value
  otherKey = db.apiKeysRepo.createApiKey({
    workspaceId: OTHER,
    principalId: owner.actorId,
    label: 'other',
    scopes: ['exam:read'],
  }).value

  writeKey = db.apiKeysRepo.createApiKey({
    workspaceId: HOME,
    principalId: owner.actorId,
    label: 'home-write',
    scopes: ['exam:write'],
  }).value

  // The owner's session, pinned to HOME, for the writes a key may not make.
  const { createVerifiedSession } = await import('@learning-hub/db/repos/owner-auth')
  learner = sessionOwner(
    owner.actorId,
    createVerifiedSession({
      actorId: owner.actorId,
      kind: 'browser',
      deviceLabel: 'oral suite',
      workspaceId: HOME,
    }).token,
  )

  const profile = db.examProfilesRepo.createExamProfile(
    {
      nameEn: 'Oral',
      nameAr: 'شفهي',
      regionTag: 'any',
      language: 'en',
      sourceNote: '',
      config: config() as never,
    },
    { workspaceId: HOME },
  )
  const add = (status: 'running' | 'submitted', snapshot: Record<string, unknown>) =>
    client
      .insert(db.examAttempts)
      .values({
        workspaceId: HOME,
        profileId: profile.id,
        profileVersion: 1,
        configSnapshot: snapshot as never,
        paper: paper as never,
        answers: [],
        status,
        startedAt: iso(NOW - 60_000),
        endsAt: iso(NOW + 3_600_000),
        submittedAt: status === 'running' ? null : iso(NOW - 1_000),
      })
      .returning()
      .get().id
  running = add('running', config())
  closed = add('submitted', config())
  practice = add('running', config({ drill: { sectionId: 'speaking', fromAttemptId: 99 } }))

  R = await import('../src/server/handlers/exam-attempts/[id]/oral/route')
})

describe('reading a sitting’s oral half', () => {
  it('names the oral sections and offers the default rubric', async () => {
    const res = await R.GET(get(homeKey, running), ctx(running))
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      oralSectionIds: string[]
      defaultRubric: { criteria: unknown[] }
      answers: unknown[]
      summary: { answers: number }
    }
    expect(body.oralSectionIds).toEqual(['speaking'])
    expect(body.defaultRubric.criteria.length).toBeGreaterThanOrEqual(3)
    expect(body.answers).toEqual([])
    expect(body.summary.answers).toBe(0)
  })
})

describe('saving an answer (ARE-174, ARE-178)', () => {
  it('stores a recording as a reference with its transcript and retention', async () => {
    const res = await R.POST(
      postAsSession(running, {
        action: 'answer',
        cardId: 1,
        sectionId: 'speaking',
        kind: 'recording',
        transcript: 'the verse',
        mediaRef: 'oral/1/1',
        durationMs: 42_000,
        retention: { kind: 'after_grading' },
      }),
      ctx(running),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { saved: { cardId: number }; summary: { answers: number } }
    expect(body.saved.cardId).toBe(1)
    expect(body.summary.answers).toBe(1)

    const read = (await (await R.GET(get(homeKey, running), ctx(running))).json()) as {
      answers: Array<{ kind: string; mediaRef: string | null; retention: { kind: string } }>
    }
    expect(read.answers).toHaveLength(1)
    expect(read.answers[0]).toMatchObject({
      kind: 'recording',
      mediaRef: 'oral/1/1',
      retention: { kind: 'after_grading' },
    })
  })

  it('replaces the answer on a re-record instead of adding a second one', async () => {
    await R.POST(
      postAsSession(running, {
        action: 'answer',
        cardId: 1,
        sectionId: 'speaking',
        kind: 'transcript',
        transcript: 'the verse, again',
      }),
      ctx(running),
    )
    const read = (await (await R.GET(get(homeKey, running), ctx(running))).json()) as {
      answers: Array<{ transcript: string; kind: string }>
      summary: { answers: number }
    }
    expect(read.answers).toHaveLength(1)
    expect(read.answers[0]).toMatchObject({ kind: 'transcript', transcript: 'the verse, again' })
    expect(read.summary.answers).toBe(1)
  })

  it('refuses an empty answer and a question the sitting never asked', async () => {
    const empty = await R.POST(
      postAsSession(running, { action: 'answer', cardId: 1, sectionId: 'speaking', kind: 'typed' }),
      ctx(running),
    )
    expect(empty.status).toBe(400)
    expect(((await empty.json()) as { code: string }).code).toBe('empty')

    const notAsked = await R.POST(
      postAsSession(running, {
        action: 'answer',
        cardId: 77,
        sectionId: 'speaking',
        kind: 'typed',
        transcript: 'hello',
      }),
      ctx(running),
    )
    expect(notAsked.status).toBe(400)
    expect(((await notAsked.json()) as { code: string }).code).toBe('question_not_asked')
  })

  it('refuses a new answer once the sitting is closed', async () => {
    const res = await R.POST(
      postAsSession(closed, {
        action: 'answer',
        cardId: 1,
        sectionId: 'speaking',
        kind: 'typed',
        transcript: 'late',
      }),
      ctx(closed),
    )
    expect(res.status).toBe(409)
  })
})

describe('marking an answer (ARE-177)', () => {
  it('computes the mark on the server and stores the rubric it was made against', async () => {
    const res = await R.POST(
      postAsSession(running, {
        action: 'grade',
        cardId: 1,
        picks: [
          { criterionId: 'accuracy', levelId: 'mostly' },
          { criterionId: 'completeness', levelId: 'strong' },
          { criterionId: 'clarity', levelId: 'strong' },
          { criterionId: 'fluency', levelId: 'mostly' },
        ],
        comment: 'clear, one slip',
      }),
      ctx(running),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      mark: { total: number; maximum: number; fraction: number; missing: string[] }
      complete: boolean
      summary: { marked: number; awaitingMark: number }
    }
    expect(body.complete).toBe(true)
    expect(body.mark.maximum).toBeCloseTo(1, 6)
    expect(body.mark.fraction).toBeGreaterThan(0.7)
    expect(body.mark.missing).toEqual([])
    expect(body.summary.marked).toBe(1)
    expect(body.summary.awaitingMark).toBe(0)

    const read = (await (await R.GET(get(homeKey, running), ctx(running))).json()) as {
      answers: Array<{
        mark: { fraction: number } | null
        rubric: { criteria: Array<{ id: string }> } | null
        graderId: string | null
        comment: string
      }>
    }
    expect(read.answers[0]?.mark?.fraction).toBeGreaterThan(0.7)
    expect(read.answers[0]?.rubric?.criteria.map((criterion) => criterion.id)).toEqual([
      'accuracy',
      'completeness',
      'clarity',
      'fluency',
    ])
    expect(read.answers[0]?.graderId).toBe(owner.actorId)
    expect(read.answers[0]?.comment).toBe('clear, one slip')
  })

  it('saves a partial mark as incomplete rather than scoring the unmarked criteria zero', async () => {
    const res = await R.POST(
      postAsSession(running, {
        action: 'grade',
        cardId: 1,
        picks: [{ criterionId: 'accuracy', levelId: 'strong' }],
      }),
      ctx(running),
    )
    const body = (await res.json()) as { complete: boolean; mark: { missing: string[] } }
    expect(body.complete).toBe(false)
    expect(body.mark.missing).toContain('completeness')
  })

  it('refuses a level that is not in the rubric', async () => {
    const res = await R.POST(
      postAsSession(running, {
        action: 'grade',
        cardId: 1,
        picks: [{ criterionId: 'accuracy', levelId: 'invented' }],
      }),
      ctx(running),
    )
    expect(res.status).toBe(400)
    expect(((await res.json()) as { code: string }).code).toBe('unknown_level')
  })
})

describe('deleting a recording keeps the answer (ARE-178 rule 4)', () => {
  it('removes the reference and the date it went, and leaves the mark', async () => {
    const res = await R.POST(
      postAsSession(running, { action: 'deleteMedia', cardId: 1 }),
      ctx(running),
    )
    expect(res.status).toBe(200)
    const read = (await (await R.GET(get(homeKey, running), ctx(running))).json()) as {
      answers: Array<{ mediaRef: string | null; mediaDeletedAt: string | null; mark: unknown }>
    }
    expect(read.answers[0]?.mediaRef).toBeNull()
    expect(read.answers[0]?.mediaDeletedAt).toBeTruthy()
    expect(read.answers[0]?.mark).not.toBeNull()
  })

  it('takes a retention change on its own', async () => {
    const res = await R.POST(
      postAsSession(running, {
        action: 'retention',
        cardId: 1,
        retention: { kind: 'days', days: 30 },
      }),
      ctx(running),
    )
    expect(res.status).toBe(200)
    const read = (await (await R.GET(get(homeKey, running), ctx(running))).json()) as {
      answers: Array<{ retention: { kind: string; days?: number } }>
    }
    expect(read.answers[0]?.retention).toEqual({ kind: 'days', days: 30 })
  })
})

describe('practice stays out of a teacher’s numbers (ARE-177 rule 3)', () => {
  it('marks a drill’s answer as practice and keeps it out of the average', async () => {
    await R.POST(
      postAsSession(practice, {
        action: 'answer',
        cardId: 1,
        sectionId: 'speaking',
        kind: 'typed',
        transcript: 'practising',
      }),
      ctx(practice),
    )
    await R.POST(
      postAsSession(practice, {
        action: 'grade',
        cardId: 1,
        picks: [
          { criterionId: 'accuracy', levelId: 'strong' },
          { criterionId: 'completeness', levelId: 'strong' },
          { criterionId: 'clarity', levelId: 'strong' },
          { criterionId: 'fluency', levelId: 'strong' },
        ],
      }),
      ctx(practice),
    )
    const read = (await (await R.GET(get(homeKey, practice), ctx(practice))).json()) as {
      answers: Array<{ practice: boolean }>
      summary: { practice: number; marked: number; averageFraction: number | null }
    }
    expect(read.answers[0]?.practice).toBe(true)
    expect(read.summary.practice).toBe(1)
    expect(read.summary.marked).toBe(1)
    // A practice answer is marked, and it is not in the average.
    expect(read.summary.averageFraction).toBeNull()
  })
})

describe('the boundaries of the route', () => {
  it('is not reachable from another workspace, and a key may not write it at all', async () => {
    expect((await R.GET(get(otherKey, running), ctx(running))).status).toBe(404)
    const answer = {
      action: 'answer',
      cardId: 1,
      sectionId: 'speaking',
      kind: 'typed',
      transcript: 'not mine',
    }
    // A key that holds the sitting scope is still refused: this route is a session's.
    const write = await R.POST(postAsKey(writeKey, running, answer), ctx(running))
    expect(write.status).toBe(403)
    expect(await write.json()).toMatchObject({ detail: { code: 'session_required' } })
    // A key from another workspace is refused one step earlier, for the capability it lacks.
    const stranger = await R.POST(postAsKey(otherKey, running, answer), ctx(running))
    expect(stranger.status).toBe(403)
    expect(await stranger.json()).toMatchObject({ code: 'capability_missing' })
  })

  it('refuses an id that is not one', async () => {
    const res = await R.GET(
      new Request('http://localhost:3000/api/exam-attempts/x/oral', {
        headers: owner.bearer(homeKey),
      }),
      ctx(0),
    )
    expect(res.status).toBe(400)
  })
})
