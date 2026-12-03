/**
 * Exam profiles: migration 199 and the profile/attempt repo (spec 24/01
 * ARE-001 to ARE-006). Runs on a real SQLite file so the schema, the version
 * snapshots and the attempt rows are exercised together.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { ExamProfileDraft } from '@learning-hub/core/exam-profiles'

const draft = (over: Partial<ExamProfileDraft> = {}): ExamProfileDraft => ({
  nameEn: 'Mock paper',
  nameAr: 'ورقة تجريبية',
  regionTag: 'any',
  language: 'ar',
  sourceNote: '',
  config: {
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
        id: 'mcq',
        nameEn: 'Multiple choice',
        nameAr: 'اختيار من متعدد',
        count: 2,
        minutes: null,
        mix: [{ type: 'mcq', weight: 1 }],
        lockOnLeave: false,
      },
    ],
  },
  ...over,
})

async function setup() {
  const { initDb } = await import('../src/index')
  return initDb({ path: join(mkdtempSync(join(tmpdir(), 'examprofiles-')), 'db.sqlite') })
}

describe('migration 199', () => {
  it('creates the three tables and is idempotent', async () => {
    const { createMigrationContext } = await import('../src/migrations/runner')
    const { examProfilesMigration } = await import('../src/migrations/199-exam-profiles')
    const db = await setup()
    const ctx = createMigrationContext(db.$client)
    examProfilesMigration.up(ctx)
    examProfilesMigration.up(ctx)
    for (const table of ['exam_profiles', 'exam_profile_versions', 'exam_attempts']) {
      expect(ctx.hasTable(table), table).toBe(true)
    }
  })
})

describe('exam profile repo', () => {
  it('creates a profile with its first snapshot and lists it', async () => {
    const db = await setup()
    const repo = await import('../src/repos/exam-profiles')
    const created = repo.createExamProfile(draft(), { db, workspaceId: 'local' })
    expect(created.version).toBe(1)
    expect(created.origin).toBe('user')
    expect(repo.listExamProfiles({ db, workspaceId: 'local' }).map((p) => p.id)).toEqual([
      created.id,
    ])
    expect(repo.listExamProfileVersions(created.id, { db, workspaceId: 'local' })).toHaveLength(1)
    expect(
      repo.getExamProfileVersion(created.id, 1, { db, workspaceId: 'local' })?.timing.totalMinutes,
    ).toBe(30)
  })

  it('bumps the version only when the paper changed', async () => {
    const db = await setup()
    const repo = await import('../src/repos/exam-profiles')
    const created = repo.createExamProfile(draft(), { db, workspaceId: 'local' })
    const renamed = repo.updateExamProfile(created.id, draft({ nameEn: 'Renamed' }), {
      db,
      workspaceId: 'local',
    })
    expect(renamed?.version).toBe(1)
    expect(repo.listExamProfileVersions(created.id, { db, workspaceId: 'local' })).toHaveLength(1)

    const changed = draft()
    changed.config.timing.totalMinutes = 40
    const bumped = repo.updateExamProfile(created.id, changed, { db, workspaceId: 'local' })
    expect(bumped?.version).toBe(2)
    expect(
      repo.listExamProfileVersions(created.id, { db, workspaceId: 'local' }).map((v) => v.version),
    ).toEqual([1, 2])
    // The old version still reads back as it was sat.
    expect(
      repo.getExamProfileVersion(created.id, 1, { db, workspaceId: 'local' })?.timing.totalMinutes,
    ).toBe(30)
  })

  it('archives instead of deleting, and restores', async () => {
    const db = await setup()
    const repo = await import('../src/repos/exam-profiles')
    const created = repo.createExamProfile(draft(), { db, workspaceId: 'local' })
    expect(repo.archiveExamProfile(created.id, { db, workspaceId: 'local' })).toBe(true)
    expect(repo.listExamProfiles({ db, workspaceId: 'local' })).toEqual([])
    expect(repo.listExamProfiles({ db, workspaceId: 'local', includeArchived: true })).toHaveLength(
      1,
    )
    expect(repo.restoreExamProfile(created.id, { db, workspaceId: 'local' })).toBe(true)
    expect(repo.listExamProfiles({ db, workspaceId: 'local' })).toHaveLength(1)
  })

  it('refuses an invalid draft before it reaches the database', async () => {
    const db = await setup()
    const repo = await import('../src/repos/exam-profiles')
    expect(() =>
      repo.createExamProfile(draft({ nameAr: '' }), { db, workspaceId: 'local' }),
    ).toThrow(/Invalid exam profile/)
    expect(repo.listExamProfiles({ db, workspaceId: 'local' })).toEqual([])
  })
})

async function seedDeck(db: Awaited<ReturnType<typeof setup>>, count: number): Promise<number> {
  const { decks, cards } = await import('../src/schema')
  const now = new Date().toISOString()
  const deck = db
    .insert(decks)
    .values({ name: 'Deck', createdAt: now, updatedAt: now } as never)
    .returning()
    .get()
  for (let i = 1; i <= count; i++) {
    db.insert(cards)
      .values({
        deckId: deck.id,
        type: 'mcq',
        content: { mcq: { question: `Q${i}`, options: ['A', 'B'], correctIndex: 1 } },
        due: now,
        createdAt: now,
        updatedAt: now,
      } as never)
      .run()
  }
  return deck.id
}

describe('exam attempt repo', () => {
  it('assembles a paper from a deck and stores it on the attempt', async () => {
    const db = await setup()
    const repo = await import('../src/repos/exam-profiles')
    const deckId = await seedDeck(db, 3)
    const profile = repo.createExamProfile(draft(), { db, workspaceId: 'local' })
    const { attempt, paper } = repo.startExamAttempt(
      { profileId: profile.id, deckIds: [deckId], seed: 5, endsAtMs: Date.now() + 60_000 },
      { db, workspaceId: 'local' },
    )
    expect(attempt.status).toBe('running')
    expect(attempt.profileVersion).toBe(1)
    expect(paper.sections[0].questions).toHaveLength(2)
    expect(
      repo.getExamAttempt(attempt.id, { db, workspaceId: 'local' })?.paper.sections[0].questions,
    ).toHaveLength(2)
  })

  it('saves answers, then closes the sitting with the score', async () => {
    const db = await setup()
    const repo = await import('../src/repos/exam-profiles')
    const deckId = await seedDeck(db, 2)
    const profile = repo.createExamProfile(draft(), { db, workspaceId: 'local' })
    const { attempt } = repo.startExamAttempt(
      { profileId: profile.id, deckIds: [deckId], seed: 1, endsAtMs: Date.now() + 60_000 },
      { db, workspaceId: 'local' },
    )
    expect(repo.saveExamAnswers(attempt.id, [], { db, workspaceId: 'local' })).toBe(true)
    const score = {
      perSection: [],
      points: 0,
      maxPoints: 0,
      fraction: 0,
      band: null,
      passed: null,
    }
    expect(
      repo.submitExamAttempt(
        attempt.id,
        { answers: [], score, status: 'submitted' },
        { db, workspaceId: 'local' },
      ),
    ).toBe(true)
    const closed = repo.getExamAttempt(attempt.id, { db, workspaceId: 'local' })
    expect(closed?.status).toBe('submitted')
    expect(closed?.submittedAt).not.toBeNull()
    // A closed sitting never takes another answer.
    expect(repo.saveExamAnswers(attempt.id, [], { db, workspaceId: 'local' })).toBe(false)
    expect(repo.listExamAttempts({ db, workspaceId: 'local' }, profile.id)).toHaveLength(1)
  })
})
