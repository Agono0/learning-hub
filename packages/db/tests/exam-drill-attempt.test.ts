/**
 * A drill on one section of a closed sitting (spec 24/31 ARE-316, ARE-230).
 * Runs on a real SQLite file so the attempt row, its config snapshot and the
 * assembled paper are exercised together, the same way a sitting is.
 *
 * The behaviour that matters: a drill is a real attempt of one section, marked
 * so the retake rule and the trend can tell it from a sitting of the paper, and
 * every refusal happens before a row is written.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { drillMark, type ExamProfileDraft, type PaperScore } from '@learning-hub/core/exam-profiles'

const draft = (): ExamProfileDraft => ({
  nameEn: 'Mock paper',
  nameAr: 'ورقة تجريبية',
  regionTag: 'any',
  language: 'en',
  sourceNote: '',
  config: {
    timing: { totalMinutes: 40, allowPause: false, randomSectionOrder: false },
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
        count: 4,
        minutes: 10,
        mix: [{ type: 'mcq', weight: 1 }],
        lockOnLeave: false,
      },
      {
        id: 'reading',
        nameEn: 'Reading',
        nameAr: 'القراءة',
        count: 2,
        minutes: null,
        mix: [{ type: 'mcq', weight: 1 }],
        lockOnLeave: false,
      },
    ],
  },
})

async function setup() {
  const { initDb } = await import('../src/index')
  return initDb({ path: join(mkdtempSync(join(tmpdir(), 'examdrill-')), 'db.sqlite') })
}

type Db = Awaited<ReturnType<typeof setup>>

async function seedDeck(db: Db, count: number, name = 'Deck'): Promise<number> {
  const { decks, cards } = await import('../src/schema')
  const now = new Date().toISOString()
  const deck = db
    .insert(decks)
    .values({ name, createdAt: now, updatedAt: now } as never)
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

const score = (): PaperScore => ({
  perSection: [],
  points: 0,
  maxPoints: 0,
  fraction: 0,
  band: null,
  passed: null,
})

/** A closed sitting of the draft's paper, ready to drill. */
async function closedSitting(db: Db) {
  const repo = await import('../src/repos/exam-profiles')
  const deckId = await seedDeck(db, 8)
  const profile = repo.createExamProfile(draft(), { db, workspaceId: 'local' })
  const { attempt } = repo.startExamAttempt(
    { profileId: profile.id, deckIds: [deckId], seed: 11, endsAtMs: Date.now() + 2_400_000 },
    { db, workspaceId: 'local' },
  )
  repo.submitExamAttempt(
    attempt.id,
    { answers: [], score: score(), status: 'submitted' },
    { db, workspaceId: 'local' },
  )
  return {
    repo,
    deckId,
    profile,
    source: repo.getExamAttempt(attempt.id, { db, workspaceId: 'local' })!,
  }
}

describe('a drill on one section', () => {
  it('stores the decks the sitting drew on, so a drill can reuse them', async () => {
    const db = await setup()
    const { source, deckId } = await closedSitting(db)
    expect(source.paper.sourceDeckIds).toEqual([deckId])
  })

  it('opens a running attempt of one section, marked as a drill', async () => {
    const db = await setup()
    const { repo, source, deckId } = await closedSitting(db)
    const now = new Date()
    const result = repo.startDrillAttempt(
      { fromAttemptId: source.id, sectionId: 'grammar', deckIds: [deckId], seed: 3 },
      { db, now, workspaceId: 'local' },
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.attempt.status).toBe('running')
    expect(result.attempt.profileId).toBe(source.profileId)
    expect(result.plan.questionCount).toBe(4)
    expect(result.plan.minutes).toBe(10)
    // The stored config is the drill's own: one section, no pass rule, no bands.
    const stored = repo.getExamAttempt(result.attempt.id, { db, workspaceId: 'local' })!
    expect(drillMark(stored.configSnapshot)).toEqual({
      sectionId: 'grammar',
      fromAttemptId: source.id,
    })
    expect(stored.configSnapshot.sections).toHaveLength(1)
    expect(stored.configSnapshot.sections[0]!.id).toBe('grammar')
    expect(stored.configSnapshot.scoring.bands).toEqual([])
    expect(stored.configSnapshot.scoring.passFraction).toBeNull()
    // The clock is the plan's, from the server's own instant.
    const endsAt = Date.parse(stored.endsAt) - Date.parse(stored.startedAt)
    expect(Math.round(endsAt / 60_000)).toBe(10)
    expect(stored.paper.sections).toHaveLength(1)
    expect(stored.paper.sections[0]!.questions).toHaveLength(4)
    expect(stored.paper.sourceDeckIds).toEqual([deckId])
  })

  it('is one of the paper’s attempts but is never counted as a sitting of it', async () => {
    const db = await setup()
    const { repo, source, deckId, profile } = await closedSitting(db)
    repo.startDrillAttempt(
      { fromAttemptId: source.id, sectionId: 'reading', deckIds: [deckId], seed: 4 },
      { db, workspaceId: 'local' },
    )
    const attempts = repo.listExamAttempts({ db, workspaceId: 'local' }, profile.id)
    expect(attempts).toHaveLength(2)
    const sittings = attempts.filter((a) => drillMark(a.configSnapshot) === null)
    expect(sittings).toHaveLength(1)
    expect(sittings[0]!.id).toBe(source.id)
  })

  it('refuses an unknown sitting, a running one, no decks and an unknown section', async () => {
    const db = await setup()
    const { repo, source, deckId, profile } = await closedSitting(db)
    const missing = repo.startDrillAttempt(
      { fromAttemptId: 99_999, sectionId: 'grammar', deckIds: [deckId], seed: 1 },
      { db, workspaceId: 'local' },
    )
    expect(missing.ok).toBe(false)
    if (!missing.ok) expect(missing.code).toBe('source_not_found')

    const running = repo.startExamAttempt(
      { profileId: profile.id, deckIds: [deckId], seed: 12, endsAtMs: Date.now() + 600_000 },
      { db, workspaceId: 'local' },
    )
    const fromRunning = repo.startDrillAttempt(
      { fromAttemptId: running.attempt.id, sectionId: 'grammar', deckIds: [deckId], seed: 1 },
      { db, workspaceId: 'local' },
    )
    expect(fromRunning.ok).toBe(false)
    if (!fromRunning.ok) expect(fromRunning.code).toBe('source_running')

    const noDecks = repo.startDrillAttempt(
      { fromAttemptId: source.id, sectionId: 'grammar', deckIds: [], seed: 1 },
      { db, workspaceId: 'local' },
    )
    expect(noDecks.ok).toBe(false)
    if (!noDecks.ok) expect(noDecks.code).toBe('decks_required')

    const unknown = repo.startDrillAttempt(
      { fromAttemptId: source.id, sectionId: 'nope', deckIds: [deckId], seed: 1 },
      { db, workspaceId: 'local' },
    )
    expect(unknown.ok).toBe(false)
    if (!unknown.ok) expect(unknown.code).toBe('section_unknown')

    // Nothing was written by any of the refusals.
    const attempts = repo.listExamAttempts({ db, workspaceId: 'local' }, profile.id)
    expect(attempts.filter((a) => drillMark(a.configSnapshot) !== null)).toHaveLength(0)
  })

  it('refuses a pool with nothing the paper can grade', async () => {
    const db = await setup()
    const { repo, source } = await closedSitting(db)
    const { decks, cards } = await import('../src/schema')
    const now = new Date().toISOString()
    const empty = db
      .insert(decks)
      .values({ name: 'Empty', createdAt: now, updatedAt: now } as never)
      .returning()
      .get()
    // A card type the paper cannot grade: it is in the deck but never in a pool.
    db.insert(cards)
      .values({
        deckId: empty.id,
        type: 'sketch',
        content: { sketch: { prompt: 'draw' } },
        due: now,
        createdAt: now,
        updatedAt: now,
      } as never)
      .run()
    const result = repo.startDrillAttempt(
      { fromAttemptId: source.id, sectionId: 'grammar', deckIds: [empty.id], seed: 2 },
      { db, workspaceId: 'local' },
    )
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.code).toBe('pool_empty')
  })

  it('lets the learner set the clock, clamped to the drill bounds', async () => {
    const db = await setup()
    const { repo, source, deckId } = await closedSitting(db)
    const result = repo.startDrillAttempt(
      { fromAttemptId: source.id, sectionId: 'grammar', deckIds: [deckId], seed: 5, minutes: 1 },
      { db, workspaceId: 'local' },
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.plan.minutes).toBe(3)
    expect(result.plan.minutesChosen).toBe(true)
    const stored = repo.getExamAttempt(result.attempt.id, { db, workspaceId: 'local' })!
    expect(stored.configSnapshot.timing.totalMinutes).toBe(3)
  })
})
