/**
 * A certificate refusal crosses the boundary carrying its code (#6096).
 *
 * The route answered `{ error: result.code }` with no `code` field, and the client reads `code` from
 * `code` only, so every `exam.certificate.code.*` sentence fell through to the generic line. This
 * pins the envelope rather than the copy.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { EXAM_PROFILE_PRESETS } from '@learning-hub/core/exam-profiles'
import { makeTestOwner, ownerInit, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-cert-envelope-')), 'r.db')

let HOME = ''
const NOW = Date.now()

const paper = {
  seed: 1,
  order: ['s'],
  report: {},
  sections: [
    {
      id: 's',
      questions: [{ cardId: 1, sectionId: 's', type: 'mcq', prompt: 'Q1', options: ['a', 'b'], answerIndex: 1 }],
    },
  ],
}

let owner: TestOwner
let attemptId = 0
let CERTIFICATES: typeof import('../src/server/handlers/exam-attempts/certificates/route')

const issue = () =>
  CERTIFICATES.POST(
    new Request('http://localhost/api/exam-attempts/certificates', ownerInit({
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ attemptId, rule: 'single_sitting', requirePassed: true }),
    })),
  )

beforeAll(async () => {
  owner = await makeTestOwner()
  const db = await import('@learning-hub/db')
  // The owner acts in the exam workspace by default, so the sitting has to live there.
  HOME = db.examProfilesRepo.EXAM_WORKSPACE_DEFAULT
  const client = db.getDb()
  const config = EXAM_PROFILE_PRESETS[0]!.config
  const profile = db.examProfilesRepo.createExamProfile(
    {
      nameEn: 'Certificate',
      nameAr: 'الشهادة',
      regionTag: 'any',
      language: 'en',
      sourceNote: '',
      config: config as never,
    },
    { workspaceId: HOME },
  )
  attemptId = client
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
      score: { fraction: 0.4, passed: false } as never,
      passed: false,
    })
    .returning()
    .get().id
  CERTIFICATES = await import('../src/server/handlers/exam-attempts/certificates/route')
})

describe('a certificate refusal on the wire', () => {
  it('answers the machine code in `code` as well as in `error`', async () => {
    const refused = await issue()
    expect(refused.status).toBe(409)
    expect(await refused.json()).toEqual({ error: 'not_passed', code: 'not_passed' })
  })
})
