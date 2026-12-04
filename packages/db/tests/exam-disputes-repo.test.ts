/**
 * Disputes, flags and certificates over a real SQLite file (spec 24/14 ARE-166..172, 24.38 ARE-330,
 * 24.63 ARE-486..491).
 *
 * The cases that matter here are the ones storage can get wrong: a decision that moves a question's
 * credit must write a NEW result version and leave the old one readable, a rejection must write no
 * version at all, a decided dispute must not be re-decidable, and a regrade must revoke the
 * certificate that was issued from the old score.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { ExamPaper, ExamProfileDraft } from '@learning-hub/core/exam-profiles'

const config: ExamProfileDraft['config'] = {
  timing: { totalMinutes: 60, allowPause: false, randomSectionOrder: false },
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
      count: 2,
      minutes: null,
      mix: [{ type: 'choice', weight: 1 }],
      lockOnLeave: false,
    },
  ],
}

const paper: ExamPaper = {
  seed: 1,
  order: ['s'],
  report: { totalQuestions: 2, perSection: {}, notes: [] } as never,
  sections: [
    {
      id: 's',
      questions: [
        {
          cardId: 1,
          sectionId: 's',
          type: 'mcq',
          prompt: 'Q1',
          options: ['a', 'b'],
          answerIndex: 1,
        },
        { cardId: 2, sectionId: 's', type: 'typed', prompt: 'Q2', accepted: ['كتاب'] },
      ],
    },
  ],
}

const learner = { role: 'learner' as const, id: 'learner-1' }
const grader = { role: 'grader' as const, id: 'grader-1' }

async function setup(status: 'running' | 'submitted' = 'submitted') {
  const { initDb } = await import('../src/index')
  const db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'examdispute-')), 'db.sqlite') })
  const profiles = await import('../src/repos/exam-profiles')
  const profile = profiles.createExamProfile(
    {
      nameEn: 'Dispute paper',
      nameAr: 'ورقة اعتراض',
      regionTag: 'any',
      language: 'en',
      sourceNote: '',
      config,
    },
    { db, workspaceId: 'local' },
  )
  const { examAttempts } = await import('../src/schema')
  const attempt = db
    .insert(examAttempts)
    .values({
      workspaceId: 'local',
      profileId: profile.id,
      profileVersion: profile.version,
      configSnapshot: config as never,
      paper,
      // Question 1 is right, question 2 is wrong: the dispute is about question 2.
      answers: [
        { cardId: 1, value: 1, savedAtMs: 1 },
        { cardId: 2, value: 'كتاتب', savedAtMs: 2 },
      ] as never,
      status,
      startedAt: '2026-12-01T08:00:00.000Z',
      endsAt: '2026-12-01T09:00:00.000Z',
      ...(status === 'submitted' ? { submittedAt: '2026-12-01T08:55:00.000Z' } : {}),
      score: { perSection: [], points: 1, maxPoints: 2, fraction: 0.5, band: null, passed: true },
      passed: true,
    })
    .returning()
    .get()
  const disputes = await import('../src/repos/exam-disputes')
  const certificates = await import('../src/repos/exam-certificates')
  return { db, attempt, disputes, certificates }
}

describe('ARE-166 flags', () => {
  it('writes a flag on a running sitting and changes nothing else', async () => {
    const { attempt, disputes, db } = await setup('running')
    const result = disputes.recordQuestionFlag(
      attempt.id,
      { cardId: 1, kind: 'suspected_key', note: 'the key looks wrong', actor: learner },
      'local',
    )
    expect(result.ok).toBe(true)
    const flags = disputes.listQuestionFlags(attempt.id)
    expect(flags).toHaveLength(1)
    expect(flags[0]).toMatchObject({ cardId: 1, kind: 'suspected_key', by: 'learner-1' })
    const { examAttempts } = await import('../src/schema')
    const { eq } = await import('drizzle-orm')
    const after = db.select().from(examAttempts).where(eq(examAttempts.id, attempt.id)).get()
    expect(after?.score?.points).toBe(1)
    expect(after?.status).toBe('running')
  })

  it('refuses a flag on a question the paper did not ask', async () => {
    const { attempt, disputes } = await setup('running')
    const result = disputes.recordQuestionFlag(
      attempt.id,
      { cardId: 99, kind: 'unclear', actor: learner },
      'local',
    )
    expect(result).toEqual({ ok: false, code: 'unknown_question' })
  })

  it('refuses a flag from another workspace', async () => {
    const { attempt, disputes } = await setup('running')
    const result = disputes.recordQuestionFlag(
      attempt.id,
      { cardId: 1, kind: 'unclear', actor: learner },
      'other',
    )
    expect(result.ok).toBe(false)
    expect(disputes.listQuestionFlags(attempt.id)).toHaveLength(0)
  })
})

describe('ARE-167 and ARE-330 opening', () => {
  it('opens on a closed sitting and freezes the credit the question earned', async () => {
    const { attempt, disputes } = await setup()
    const result = disputes.openDisputeOnAttempt(
      attempt.id,
      { cardId: 2, reason: 'the accepted spelling is wrong', actor: learner },
      'local',
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.dispute.state).toBe('open')
    expect(result.dispute.creditBefore).toBe(0)
    expect(disputes.listAttemptDisputes(attempt.id)).toHaveLength(1)
  })

  it('refuses a running sitting, an empty reason and a second open dispute', async () => {
    const running = await setup('running')
    expect(
      running.disputes.openDisputeOnAttempt(
        running.attempt.id,
        { cardId: 2, reason: 'x', actor: learner },
        'local',
      ),
    ).toEqual({ ok: false, code: 'sitting_open' })

    const closed = await setup()
    expect(
      closed.disputes.openDisputeOnAttempt(
        closed.attempt.id,
        { cardId: 2, reason: '   ', actor: learner },
        'local',
      ),
    ).toEqual({ ok: false, code: 'reason_required' })
    expect(
      closed.disputes.openDisputeOnAttempt(
        closed.attempt.id,
        { cardId: 2, reason: 'one', actor: learner },
        'local',
      ).ok,
    ).toBe(true)
    expect(
      closed.disputes.openDisputeOnAttempt(
        closed.attempt.id,
        { cardId: 2, reason: 'two', actor: learner },
        'local',
      ),
    ).toEqual({ ok: false, code: 'duplicate_open' })
  })
})

describe('ARE-619 a decision that moves credit', () => {
  it('writes the next result version, moves the stored score and keeps the old version', async () => {
    const { attempt, disputes, db } = await setup()
    const opened = disputes.openDisputeOnAttempt(
      attempt.id,
      { cardId: 2, reason: 'the accepted spelling is wrong', actor: learner },
      'local',
    )
    if (!opened.ok) throw new Error(opened.code)
    const decided = disputes.actOnDispute(
      opened.dispute.id,
      'decide',
      { actor: grader, outcome: 'upheld', reason: 'accepted spelling was too narrow', credit: 1 },
      'local',
    )
    expect(decided.ok).toBe(true)
    if (!decided.ok) return
    expect(decided.dispute.state).toBe('decided')
    expect(decided.resultVersion).toBe(1)
    expect(decided.decision).toMatchObject({
      outcome: 'upheld',
      credit: 1,
      creditBefore: 0,
      decidedBy: 'grader-1',
      resultVersionAfter: 1,
    })

    const { examAttempts, examResultVersions } = await import('../src/schema')
    const { eq } = await import('drizzle-orm')
    const after = db.select().from(examAttempts).where(eq(examAttempts.id, attempt.id)).get()
    expect(after?.score?.points).toBe(2)
    expect(after?.score?.fraction).toBe(1)
    const versions = db
      .select()
      .from(examResultVersions)
      .where(eq(examResultVersions.attemptId, attempt.id))
      .all()
    expect(versions).toHaveLength(1)
    expect(versions[0]?.reason).toBe('dispute_decision')
    expect(versions[0]?.note).toContain('spelling')
  })

  it('writes no version for a rejection', async () => {
    const { attempt, disputes, db } = await setup()
    const opened = disputes.openDisputeOnAttempt(
      attempt.id,
      { cardId: 2, reason: 'wrong key', actor: learner },
      'local',
    )
    if (!opened.ok) throw new Error(opened.code)
    const decided = disputes.actOnDispute(
      opened.dispute.id,
      'decide',
      { actor: grader, outcome: 'rejected', reason: 'the key is right', credit: 0 },
      'local',
    )
    expect(decided.ok).toBe(true)
    if (!decided.ok) return
    expect(decided.resultVersion).toBeNull()
    const { examResultVersions } = await import('../src/schema')
    const { eq } = await import('drizzle-orm')
    expect(
      db
        .select()
        .from(examResultVersions)
        .where(eq(examResultVersions.attemptId, attempt.id))
        .all(),
    ).toHaveLength(0)
  })

  it('refuses a second decision on a decided dispute', async () => {
    const { attempt, disputes } = await setup()
    const opened = disputes.openDisputeOnAttempt(
      attempt.id,
      { cardId: 2, reason: 'wrong key', actor: learner },
      'local',
    )
    if (!opened.ok) throw new Error(opened.code)
    disputes.actOnDispute(
      opened.dispute.id,
      'decide',
      { actor: grader, outcome: 'rejected', reason: 'no', credit: 0 },
      'local',
    )
    const again = disputes.actOnDispute(
      opened.dispute.id,
      'decide',
      { actor: grader, outcome: 'upheld', reason: 'changed my mind', credit: 1 },
      'local',
    )
    expect(again).toEqual({ ok: false, code: 'already_decided' })
  })

  it('lets the learner withdraw an undecided dispute, and refuses a decision after that', async () => {
    const { attempt, disputes } = await setup()
    const opened = disputes.openDisputeOnAttempt(
      attempt.id,
      { cardId: 2, reason: 'wrong key', actor: learner },
      'local',
    )
    if (!opened.ok) throw new Error(opened.code)
    const withdrawn = disputes.actOnDispute(
      opened.dispute.id,
      'withdraw',
      { actor: learner, outcome: 'rejected', reason: '', credit: 0 },
      'local',
    )
    expect(withdrawn.ok).toBe(true)
    if (!withdrawn.ok) return
    expect(withdrawn.dispute.state).toBe('withdrawn')
    expect(withdrawn.dispute.decisions).toHaveLength(0)
    expect(
      disputes.actOnDispute(
        opened.dispute.id,
        'decide',
        { actor: grader, outcome: 'upheld', reason: 'x', credit: 1 },
        'local',
      ),
    ).toEqual({ ok: false, code: 'illegal_transition' })
  })
})

describe('ARE-486 certificates', () => {
  it('issues from the stored score, refuses a second live one, and verifies by code', async () => {
    const { attempt, certificates } = await setup()
    const { randomCodeBytes } = await import('@learning-hub/core/exam-profiles')
    const first = certificates.issueCertificateForAttempt(attempt.id, {
      workspaceId: 'local',
      rule: 'single_sitting',
      requirePassed: true,
      random: randomCodeBytes(16),
      issuedBy: 'owner-1',
    })
    expect(first.ok).toBe(true)
    if (!first.ok) return
    expect(first.certificate.code).toHaveLength(20)
    expect(first.certificate.attestation).toMatchObject({ points: 1, maxPoints: 2, fraction: 0.5 })
    expect(
      certificates.issueCertificateForAttempt(attempt.id, {
        workspaceId: 'local',
        rule: 'single_sitting',
        requirePassed: true,
        random: randomCodeBytes(16),
        issuedBy: 'owner-1',
      }),
    ).toEqual({ ok: false, code: 'already_issued' })

    // The check takes the code alone, from any workspace, and finds exactly that certificate.
    const found = certificates.getCertificateByCode(first.certificate.code.toLowerCase())
    expect(found?.code).toBe(first.certificate.code)
    expect(certificates.getCertificateByCode('nope')).toBeNull()
  })

  it('revokes on a regrade, and a revoked certificate no longer answers valid', async () => {
    const { attempt, disputes, certificates } = await setup()
    const { randomCodeBytes, verificationAnswer } = await import('@learning-hub/core/exam-profiles')
    const issued = certificates.issueCertificateForAttempt(attempt.id, {
      workspaceId: 'local',
      rule: 'single_sitting',
      requirePassed: true,
      random: randomCodeBytes(16),
      issuedBy: 'owner-1',
    })
    if (!issued.ok) throw new Error(issued.code)
    const opened = disputes.openDisputeOnAttempt(
      attempt.id,
      { cardId: 2, reason: 'wrong key', actor: learner },
      'local',
    )
    if (!opened.ok) throw new Error(opened.code)
    const decided = disputes.actOnDispute(
      opened.dispute.id,
      'decide',
      { actor: grader, outcome: 'upheld', reason: 'key was too narrow', credit: 1 },
      'local',
    )
    expect(decided.ok).toBe(true)
    if (!decided.ok) return
    expect(decided.resultVersion).not.toBeNull()
    expect(certificates.revokeCertificatesForAttempt(attempt.id, 'score_changed')).toBe(1)
    const after = certificates.getCertificateByCode(issued.certificate.code)
    expect(verificationAnswer(after).state).toBe('revoked')
    // A revoked certificate does not block a re-issue from the corrected score.
    expect(
      certificates.issueCertificateForAttempt(attempt.id, {
        workspaceId: 'local',
        rule: 'single_sitting',
        requirePassed: true,
        random: randomCodeBytes(16),
        issuedBy: 'owner-1',
      }).ok,
    ).toBe(true)
  })
})
