/**
 * A credit out of range is refused with a code, not with silence (#3946).
 *
 * The route's schema used to clamp `credit` to 0..1, so an out-of-range credit answered 400 with no
 * code at all and the screen fell to the generic line. The status is still 400 - bad input, not a
 * refusal by the domain - but the answer now carries the code and the bounds the sentence names.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { EXAM_PROFILE_PRESETS } from '@learning-hub/core/exam-profiles'
import { makeTestOwner, ownerInit, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-credit-code-')), 'r.db')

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
let HOME = ''
let disputeId = 0
let DECIDE: typeof import('../src/server/handlers/exam-attempts/disputes/[id]/route')

const decide = (credit: number) =>
  DECIDE.POST(
    new Request(`http://localhost/api/exam-attempts/disputes/${disputeId}`, ownerInit({
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        action: 'decide',
        as: 'grader',
        outcome: 'upheld',
        reason: 'The answer was accepted in the source',
        credit,
      }),
    })),
    { params: Promise.resolve({ id: String(disputeId) }) },
  )

beforeAll(async () => {
  owner = await makeTestOwner()
  const db = await import('@learning-hub/db')
  HOME = db.examProfilesRepo.EXAM_WORKSPACE_DEFAULT
  const client = db.getDb()
  const config = EXAM_PROFILE_PRESETS[0]!.config
  const profile = db.examProfilesRepo.createExamProfile(
    {
      nameEn: 'Credit',
      nameAr: 'الدرجة',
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

describe('a credit out of range', () => {
  it('answers 400 with the code and the bounds its sentence names', async () => {
    const refused = await decide(1.5)
    expect(refused.status).toBe(400)
    expect(await refused.json()).toEqual({
      error: 'bad_credit',
      code: 'bad_credit',
      detail: { params: { min: 0, max: 1 } },
    })
  })

  it('still refuses a credit below the floor the same way', async () => {
    expect((await decide(-0.5)).status).toBe(400)
  })
})
