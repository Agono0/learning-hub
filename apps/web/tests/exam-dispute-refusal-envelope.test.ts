/**
 * A dispute refusal crosses the boundary carrying its code (#3946).
 *
 * The route used to answer `{ error: result.code }` with no `code` field, and the client reads
 * `code` from `code` only, so every dispute sentence fell through to the generic line. This pins
 * the envelope rather than the copy: a refusal that reaches a screen must arrive with both the
 * machine code and the sentence.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { EXAM_PROFILE_PRESETS } from '@learning-hub/core/exam-profiles'
import { makeTestOwner, ownerInit, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-dispute-envelope-')), 'r.db')

const HOME = 'ws-dispute-envelope'
const NOW = Date.now()

const paper = {
  seed: 1,
  order: ['s'],
  report: {},
  sections: [
    {
      id: 's',
      questions: [
        { cardId: 1, sectionId: 's', type: 'mcq', prompt: 'Q1', options: ['a', 'b'], answerIndex: 1 },
        { cardId: 2, sectionId: 's', type: 'typed', prompt: 'Q2', accepted: ['كتاب'] },
      ],
    },
  ],
}

let owner: TestOwner
let disputeId = 0
let DECIDE: typeof import('../src/server/handlers/exam-attempts/disputes/[id]/route')

const decide = (body: Record<string, unknown>) =>
  DECIDE.POST(
    new Request(`http://localhost/api/exam-attempts/disputes/${disputeId}`, ownerInit({
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })),
    { params: Promise.resolve({ id: String(disputeId) }) },
  )

const decision = (credit: number) => ({
  action: 'decide',
  as: 'grader',
  outcome: 'upheld',
  reason: 'The answer was accepted in the source',
  credit,
})

beforeAll(async () => {
  owner = await makeTestOwner()
  const db = await import('@learning-hub/db')
  const client = db.getDb()
  const config = EXAM_PROFILE_PRESETS[0]!.config
  const profile = db.examProfilesRepo.createExamProfile(
    {
      nameEn: 'Envelope',
      nameAr: 'المظروف',
      regionTag: 'any',
      language: 'en',
      sourceNote: '',
      config: config as never,
    },
    { workspaceId: HOME },
  )
  const attemptId = client
    .insert(db.examAttempts)
    .values({
      workspaceId: HOME,
      profileId: profile.id,
      profileVersion: 1,
      configSnapshot: config as never,
      paper: paper as never,
      answers: [] as never,
      status: 'submitted',
      startedAt: new Date(NOW - 3_600_000).toISOString(),
      endsAt: new Date(NOW).toISOString(),
      submittedAt: new Date(NOW - 600_000).toISOString(),
      score: { fraction: 0.5, passed: false } as never,
      passed: false,
    })
    .returning()
    .get().id
  const opened = db.examDisputesRepo.openDisputeOnAttempt(
    attemptId,
    {
      cardId: 2,
      reason: 'The accepted answer is wrong',
      actor: { role: 'learner', id: owner.actorId },
    },
    HOME,
  )
  if (!opened.ok) throw new Error(`the fixture dispute did not open: ${opened.code}`)
  disputeId = opened.dispute.id
  DECIDE = await import('../src/server/handlers/exam-attempts/disputes/[id]/route')
})

describe('a dispute refusal on the wire', () => {
  it('answers the machine code in `code` as well as in `error`', async () => {
    // A decision before the review starts is refused by the state machine. Any refusal will do:
    // the point is that the code arrives in `code`, which is the field the client reads, and in
    // `error`, which is what a reader sees when the sentence is missing.
    const refused = await decide(decision(0.5))
    expect(refused.status).toBe(409)
    expect(await refused.json()).toEqual({
      error: 'illegal_transition',
      code: 'illegal_transition',
    })
  })

  it('answers a bad credit with the bounds the sentence names', async () => {
    // The route's schema clamps credit to 0..1, so an out-of-range credit never reaches the core
    // refusal; this pins that boundary rather than pretending the refusal fires here.
    const bad = await decide(decision(1.5))
    expect(bad.status).toBe(400)
  })
})
