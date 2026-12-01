/** Migration 333 and the tutor_practice_sessions repository (spec 46.05 MTC-504). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { initDb, setDb, tutorPracticeSessionsRepo as repo, type LearningHubDB } from '../src/index'

let db: LearningHubDB

beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'tutor-practice-')), 'db.sqlite') })
  setDb(db)
})

const turn = (over: Partial<Parameters<typeof repo.appendTutorPracticeTurn>[0]['turn']> = {}) => ({
  rung: 1,
  revealedAnswer: false,
  attemptCount: 0,
  isHintRequest: false,
  ...over,
})

describe('333 tutor practice sessions', () => {
  it('is registered once, in order, and does not replace lane L9 bookings', () => {
    expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
    expect(MIGRATIONS.filter((m) => m.id === 333)).toHaveLength(1)
    expect(MIGRATIONS.filter((m) => m.name === 'tutor-practice-sessions')).toHaveLength(1)
    // 143 is lane L9's human tutoring booking table; both must exist side by side.
    expect(MIGRATIONS.filter((m) => m.id === 143)).toHaveLength(1)
  })

  it('opens a session, folds turns in and reads it back for its owner only', () => {
    const started = repo.startTutorPracticeSession(
      { ownerId: 'owner-a', cardId: 7, topic: '  Photosynthesis  light reactions ' },
      { db, now: new Date('2026-12-01T10:00:00Z'), id: 'session-1' },
    )
    expect(started.topic).toBe('Photosynthesis  light reactions')
    expect(started.topicKey).toBe('photosynthesis light reactions')
    expect(started.cardId).toBe(7)
    expect(started.turnCount).toBe(0)

    const after = repo.appendTutorPracticeTurn(
      { ownerId: 'owner-a', sessionId: 'session-1', turn: turn({ rung: 2, attemptCount: 1 }) },
      { db, now: new Date('2026-12-01T10:01:00Z') },
    )
    expect(after?.finalRung).toBe(2)
    expect(after?.turnCount).toBe(1)
    expect(after?.lastTurnAt).toBe('2026-12-01T10:01:00.000Z')

    expect(repo.getTutorPracticeSession('owner-a', 'session-1', { db })?.finalRung).toBe(2)
    expect(repo.getTutorPracticeSession('owner-b', 'session-1', { db })).toBeUndefined()
    expect(repo.listTutorPracticeSessions('owner-b', { db })).toEqual([])
  })

  it('refuses to fold a turn into another owner session', () => {
    repo.startTutorPracticeSession({ ownerId: 'owner-a', topic: 'Raft' }, { db, id: 'session-2' })
    const foreign = repo.appendTutorPracticeTurn(
      { ownerId: 'owner-b', sessionId: 'session-2', turn: turn() },
      { db },
    )
    expect(foreign).toBeUndefined()
    expect(repo.getTutorPracticeSession('owner-a', 'session-2', { db })?.turnCount).toBe(0)
  })

  it('records the reveal and exposes it to the card read', () => {
    repo.startTutorPracticeSession(
      { ownerId: 'owner-a', cardId: 9, topic: 'Paxos' },
      { db, id: 'session-3' },
    )
    repo.appendTutorPracticeTurn(
      { ownerId: 'owner-a', sessionId: 'session-3', turn: turn({ rung: 3, attemptCount: 2 }) },
      { db },
    )
    expect(repo.latestRevealedTutorPracticeSession('owner-a', 9, { db })).toBeUndefined()
    repo.appendTutorPracticeTurn(
      {
        ownerId: 'owner-a',
        sessionId: 'session-3',
        turn: turn({ rung: 4, revealedAnswer: true, attemptCount: 3 }),
      },
      { db },
    )
    const revealed = repo.latestRevealedTutorPracticeSession('owner-a', 9, { db })
    expect(revealed?.id).toBe('session-3')
    expect(revealed?.finalRung).toBe(4)
    expect(revealed?.completedAt).not.toBeNull()
    expect(repo.listTutorPracticeSessions('owner-a', { db, cardId: 9 })).toHaveLength(1)
    expect(repo.listTutorPracticeSessions('owner-a', { db, cardId: 10 })).toEqual([])
  })

  it('keeps a session whose card is gone, because the table has no foreign key', () => {
    repo.startTutorPracticeSession(
      { ownerId: 'owner-a', cardId: 424242, topic: 'Orphaned card' },
      { db, id: 'session-4' },
    )
    expect(repo.getTutorPracticeSession('owner-a', 'session-4', { db })?.cardId).toBe(424242)
  })

  it('groups cardless sessions by the normalized topic key', () => {
    repo.startTutorPracticeSession(
      { ownerId: 'owner-a', topic: 'Linear Algebra' },
      { db, id: 's-5' },
    )
    repo.startTutorPracticeSession(
      { ownerId: 'owner-a', topic: 'linear   algebra' },
      { db, id: 's-6' },
    )
    const rows = repo.listTutorPracticeSessions('owner-a', { db })
    expect(rows.map((r) => r.topicKey)).toEqual(['linear algebra', 'linear algebra'])
  })
})
