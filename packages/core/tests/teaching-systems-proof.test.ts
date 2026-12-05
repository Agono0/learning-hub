import { describe, expect, it } from 'vitest'
import { buildSession, type SessionRow } from '../src/review'
import {
  resolveTeachingConfig,
  shapeTeachingSession,
  teachingConfigValues,
  teachingSystemById,
} from '../src/teaching-systems'

/**
 * The proof row: two courses, the same card set, two teaching systems — and a difference in what a
 * learner actually gets, stated in numbers. This is the test that fails if a later refactor quietly
 * makes two courses behave the same, which is the failure the whole layer exists to prevent.
 *
 * It runs the real functions the review route runs (`resolveTeachingConfig` for the course's
 * record, `buildSession` for the queue, `shapeTeachingSession` for what the session becomes), with
 * the same inputs the route has: the course row, the learner's adaptation row, the card rows.
 */

const DAY = 86_400_000
const NOW = new Date('2026-12-05T09:00:00.000Z')
const iso = (days: number) => new Date(NOW.getTime() + days * DAY).toISOString()

interface ProofCard extends SessionRow {
  format: 'basic' | 'mcq'
  lesson: string
}

/** 14 cards over 3 decks and 2 lessons: 8 never seen, 6 due, a quarter of them multiple choice. */
function cardSet(): ProofCard[] {
  const cards: ProofCard[] = []
  for (let i = 1; i <= 14; i++) {
    const isNew = i <= 8
    cards.push({
      id: i,
      deckId: (i % 3) + 1,
      due: isNew ? iso(0) : iso(-(i % 5) - 1),
      state: isNew ? 0 : 2,
      reps: isNew ? 0 : 3,
      stability: isNew ? 0 : 4 + (i % 4),
      suspended: false,
      buryUntil: null,
      recentRevlog: null,
      format: i % 4 === 0 ? 'mcq' : 'basic',
      lesson: i % 2 === 0 ? 'lesson-a' : 'lesson-b',
    })
  }
  return cards
}

const lessonKey = (row: SessionRow) => (row as ProofCard).lesson
const lessonInterleave = (rows: SessionRow[]) => {
  // The route's lesson round-robin: alternate lessons, keeping each lesson's own priority order.
  const a = rows.filter((row) => lessonKey(row) === 'lesson-a')
  const b = rows.filter((row) => lessonKey(row) === 'lesson-b')
  const out: SessionRow[] = []
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (a[i]) out.push(a[i]!)
    if (b[i]) out.push(b[i]!)
  }
  return out
}

describe('two courses, two teaching systems, the same cards', () => {
  const cards = cardSet()

  it('course A (blocked, 12 cards, 4 new) and course B (recall-only, adaptive dose) differ in numbers', () => {
    // ── Course A: blocked practice, a stated 12-card session, at most 4 new cards. ──
    const resolutionA = resolveTeachingConfig({
      systemId: 'blocked',
      system: teachingSystemById('blocked'),
      course: { title: 'Kanji basics', patch: { sessionLimit: 12, newItemsPerSession: 4 } },
    })
    const configA = teachingConfigValues(resolutionA)
    const queueA = buildSession({ rows: cards, limit: configA.sessionLimit, asOf: NOW })
    const sessionA = shapeTeachingSession({
      rows: queueA,
      resolution: resolutionA,
      courseSession: true,
      material: 'words',
      interleavers: { lessons: lessonInterleave, lessonKey },
    })

    // ── Course B: recall formats only (multiple choice excluded), adaptive new-card dose,
    //    and the learner's own adaptation shortening the session to 8. ──
    const resolutionB = resolveTeachingConfig({
      systemId: 'recall-formats',
      system: teachingSystemById('recall-formats'),
      course: { title: 'Algebra', patch: { newItemPolicy: 'target-accuracy' } },
      profile: { label: 'Attention & initiation', patch: { sessionLimit: 8 } },
    })
    const configB = teachingConfigValues(resolutionB)
    // The route applies the recognition rule as a query filter, so the cards never reach the queue.
    const servedRowsB = configB.recognitionAllowed
      ? cards
      : cards.filter((card) => card.format !== 'mcq')
    const queueB = buildSession({ rows: servedRowsB, limit: configB.sessionLimit, asOf: NOW })
    const sessionB = shapeTeachingSession({
      rows: queueB,
      resolution: resolutionB,
      courseSession: true,
      material: 'problems',
      recentAccuracy: 0.5,
      interleavers: { lessons: lessonInterleave, lessonKey },
    })

    // What each course's session actually is.
    const summary = {
      courseA: {
        system: resolutionA.systemLabel,
        order: sessionA.shape.order,
        served: sessionA.shape.served,
        new: sessionA.shape.newCards,
        review: sessionA.shape.reviewCards,
        recognitionAllowed: sessionA.shape.recognitionAllowed,
      },
      courseB: {
        system: resolutionB.systemLabel,
        order: sessionB.shape.order,
        served: sessionB.shape.served,
        new: sessionB.shape.newCards,
        review: sessionB.shape.reviewCards,
        recognitionAllowed: sessionB.shape.recognitionAllowed,
      },
    }
    // Printed so the numbers are in the record, not only in an assertion.
    console.log(JSON.stringify(summary, null, 2))

    // Order: blocked keeps one lesson's cards together; interleaved alternates them.
    const lessonsA = sessionA.rows.map(lessonKey)
    // Blocked: the first six cards belong to one lesson (which one is the queue's priority order).
    expect(new Set(lessonsA.slice(0, 6)).size).toBe(1)
    const lessonsB = sessionB.rows.map(lessonKey)
    expect(new Set(lessonsB.slice(0, 6)).size).toBe(2)

    // Size and dose: A is a 12-card session with 4 new; B is an 8-card session whose dose follows
    // accuracy, and B never sees a multiple-choice card.
    // A: the queue served 12 (6 due reviews first, then new cards), the dose kept 4 of them new and
    // held 2 back, so the session is 10 cards — the cap is honest about what it did.
    expect(sessionA.shape.served).toBe(10)
    expect(sessionA.shape.newCards).toBe(4)
    expect(sessionA.shape.reviewCards).toBe(6)
    expect(sessionA.shape.newHeldBack).toBe(2)
    // B: an 8-card session, and the adaptive dose never lets more new cards in than it allows.
    expect(sessionB.shape.served).toBe(8)
    expect(sessionB.shape.recognitionAllowed).toBe(false)
    expect(sessionB.shape.newItemDose).toBeLessThan(8)
    expect(sessionB.shape.newCards).toBeLessThanOrEqual(sessionB.shape.newItemDose)
    expect(sessionB.rows.every((row) => (row as ProofCard).format !== 'mcq')).toBe(true)

    // Provenance says who set each of those numbers.
    expect(resolutionA.config.sessionLimit.layer).toBe('course')
    expect(resolutionB.config.sessionLimit.layer).toBe('profile')
    expect(resolutionB.config.recognitionAllowed.layer).toBe('system')
  })

  it('the same course with no system is the app default, and nothing about it is attributed to a layer', () => {
    const resolution = resolveTeachingConfig({})
    const config = teachingConfigValues(resolution)
    const queue = buildSession({ rows: cards, limit: config.sessionLimit, asOf: NOW })
    const session = shapeTeachingSession({ rows: queue, resolution, courseSession: false })
    expect(session.shape.order).toBe('interleaved')
    expect(session.shape.sessionLimit).toBe(20)
    for (const field of ['order', 'sessionLimit', 'recognitionAllowed'] as const) {
      expect(resolution.config[field].layer).toBe('default')
    }
  })
})
