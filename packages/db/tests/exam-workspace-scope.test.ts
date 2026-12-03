/**
 * Exam rows carry the workspace that wrote them: a profile, its sittings and its
 * offline packs are read and written inside one workspace, and a caller in
 * another workspace reaches none of them.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { ExamPaper, ExamProfileDraft } from '@learning-hub/core/exam-profiles'

const HOME = 'ws-home'
const OTHER = 'ws-other'

const draft = (): ExamProfileDraft => ({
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
})

const paper: ExamPaper = {
  seed: 7,
  order: ['mcq'],
  sections: [
    {
      id: 'mcq',
      questions: [
        {
          cardId: 1,
          sectionId: 'mcq',
          type: 'mcq',
          prompt: 'Q?',
          options: ['a', 'b'],
          answerIndex: 0,
        },
      ],
    },
  ],
  report: { seed: 7, sections: [], clean: true, summary: 'fixture' },
}

async function setup() {
  const { initDb } = await import('../src/index')
  return initDb({ path: join(mkdtempSync(join(tmpdir(), 'examws-')), 'db.sqlite') })
}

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

describe('exam profiles by workspace', () => {
  it('reads a profile only from the workspace that wrote it', async () => {
    const db = await setup()
    const repo = await import('../src/repos/exam-profiles')
    const created = repo.createExamProfile(draft(), { db, workspaceId: HOME })

    expect(repo.getExamProfile(created.id, { db, workspaceId: HOME })?.id).toBe(created.id)
    expect(repo.getExamProfile(created.id, { db, workspaceId: OTHER })).toBeNull()
    expect(repo.listExamProfiles({ db, workspaceId: OTHER })).toEqual([])
    expect(repo.listExamProfiles({ db, workspaceId: HOME })).toHaveLength(1)
  })

  it('keeps the profile versions and the edits in the same workspace', async () => {
    const db = await setup()
    const repo = await import('../src/repos/exam-profiles')
    const created = repo.createExamProfile(draft(), { db, workspaceId: HOME })

    expect(repo.listExamProfileVersions(created.id, { db, workspaceId: OTHER })).toEqual([])
    expect(repo.getExamProfileVersion(created.id, 1, { db, workspaceId: OTHER })).toBeNull()
    expect(repo.listExamProfileVersions(created.id, { db, workspaceId: HOME })).toHaveLength(1)

    expect(repo.updateExamProfile(created.id, draft(), { db, workspaceId: OTHER })).toBeNull()
    expect(repo.archiveExamProfile(created.id, { db, workspaceId: OTHER })).toBe(false)
    expect(repo.restoreExamProfile(created.id, { db, workspaceId: OTHER })).toBe(false)
    expect(repo.getExamProfile(created.id, { db, workspaceId: HOME })?.archivedAt).toBeNull()
  })

  it('opens a sitting only against a profile in the same workspace', async () => {
    const db = await setup()
    const repo = await import('../src/repos/exam-profiles')
    const created = repo.createExamProfile(draft(), { db, workspaceId: HOME })
    const deckId = await seedDeck(db, 3)

    expect(() =>
      repo.startExamAttempt(
        { profileId: created.id, deckIds: [deckId], seed: 1, endsAtMs: Date.now() + 60_000 },
        { db, workspaceId: OTHER },
      ),
    ).toThrow(/Exam profile not found/)
    expect(repo.listExamAttempts({ db, workspaceId: OTHER })).toEqual([])
  })
})

describe('exam sittings by workspace', () => {
  it('reads a sitting only from its own workspace', async () => {
    const db = await setup()
    const repo = await import('../src/repos/exam-profiles')
    const created = repo.createExamProfile(draft(), { db, workspaceId: HOME })
    const deckId = await seedDeck(db, 2)
    const { attempt } = repo.startExamAttempt(
      { profileId: created.id, deckIds: [deckId], seed: 1, endsAtMs: Date.now() + 60_000 },
      { db, workspaceId: HOME },
    )

    expect(repo.getExamAttempt(attempt.id, { db, workspaceId: HOME })?.id).toBe(attempt.id)
    expect(repo.getExamAttempt(attempt.id, { db, workspaceId: OTHER })).toBeNull()
    expect(repo.listExamAttempts({ db, workspaceId: OTHER })).toEqual([])
    expect(repo.listRunningExamAttempts({ db, workspaceId: OTHER })).toEqual([])
    expect(repo.listRunningExamAttempts({ db, workspaceId: HOME })).toHaveLength(1)
  })

  it('saves, submits and discards a sitting only from its own workspace', async () => {
    const db = await setup()
    const repo = await import('../src/repos/exam-profiles')
    const created = repo.createExamProfile(draft(), { db, workspaceId: HOME })
    const deckId = await seedDeck(db, 2)
    const { attempt } = repo.startExamAttempt(
      { profileId: created.id, deckIds: [deckId], seed: 1, endsAtMs: Date.now() + 60_000 },
      { db, workspaceId: HOME },
    )
    const score = {
      perSection: [],
      points: 0,
      maxPoints: 0,
      fraction: 0,
      band: null,
      passed: null,
    }

    expect(repo.saveExamAnswers(attempt.id, [], { db, workspaceId: OTHER })).toBe(false)
    expect(
      repo.submitExamAttempt(
        attempt.id,
        { answers: [], score, status: 'submitted' },
        { db, workspaceId: OTHER },
      ),
    ).toBe(false)
    expect(repo.discardRunningExamAttempt(attempt.id, { db, workspaceId: OTHER })).toBe(false)
    expect(repo.getExamAttempt(attempt.id, { db, workspaceId: HOME })?.status).toBe('running')

    expect(repo.saveExamAnswers(attempt.id, [], { db, workspaceId: HOME })).toBe(true)
    expect(
      repo.submitExamAttempt(
        attempt.id,
        { answers: [], score, status: 'submitted' },
        { db, workspaceId: HOME },
      ),
    ).toBe(true)
    expect(repo.getExamAttempt(attempt.id, { db, workspaceId: HOME })?.status).toBe('submitted')
  })
})

describe('offline exam packs by workspace', () => {
  it('reads and removes a pack only from its own workspace', async () => {
    const db = await setup()
    const profiles = await import('../src/repos/exam-profiles')
    const packs = await import('../src/repos/exam-packs')
    const created = profiles.createExamProfile(draft(), { db, workspaceId: HOME })
    const pack = packs.createExamPack(
      {
        profileId: created.id,
        profileVersion: created.version,
        seed: 7,
        paper,
        configSnapshot: created.config,
        expiresAtMs: Date.now() + 3_600_000,
      },
      { db, workspaceId: HOME },
    )

    expect(packs.getExamPack(pack.id, { db, workspaceId: HOME })?.id).toBe(pack.id)
    expect(packs.getExamPack(pack.id, { db, workspaceId: OTHER })).toBeNull()
    expect(packs.listExamPacks({ db, workspaceId: OTHER })).toEqual([])
    expect(packs.deleteExamPack(pack.id, { db, workspaceId: OTHER })).toBe(false)
    expect(packs.getExamPack(pack.id, { db, workspaceId: HOME })).not.toBeNull()

    const swept = packs.sweepExpiredExamPacks({
      db,
      workspaceId: OTHER,
      now: new Date(Date.now() + 86_400_000),
    })
    expect(swept).toEqual([])
    expect(packs.getExamPack(pack.id, { db, workspaceId: HOME })).not.toBeNull()
  })
})

describe('migration 543', () => {
  it('adds the workspace column once and gives old rows the install workspace', async () => {
    const Database = (await import('better-sqlite3')).default
    const { MIGRATIONS, assertMigrationOrder } = await import('../src/migrations')
    const { examWorkspaceScopeMigration } =
      await import('../src/migrations/543-exam-workspace-scope')
    const { createMigrationContext } = await import('../src/migrations/runner')
    assertMigrationOrder(MIGRATIONS)
    expect(MIGRATIONS.some((m) => m.id === 543)).toBe(true)

    const raw = new Database(':memory:')
    raw.exec('CREATE TABLE exam_profiles (id INTEGER PRIMARY KEY, archived_at TEXT)')
    raw.exec('CREATE TABLE exam_attempts (id INTEGER PRIMARY KEY, profile_id INTEGER, status TEXT)')
    raw.exec('CREATE TABLE exam_packs (id INTEGER PRIMARY KEY, profile_id INTEGER, state TEXT)')
    raw.exec('INSERT INTO exam_profiles (id) VALUES (1)')
    const ctx = createMigrationContext(raw as never)
    examWorkspaceScopeMigration.up(ctx)
    examWorkspaceScopeMigration.up(ctx)
    for (const table of ['exam_profiles', 'exam_attempts', 'exam_packs']) {
      expect(ctx.hasColumn(table, 'workspace_id'), table).toBe(true)
    }
    const row = raw.prepare('SELECT workspace_id AS ws FROM exam_profiles WHERE id = 1').get() as {
      ws: string
    }
    expect(row.ws).toBe('local')
  })
})
