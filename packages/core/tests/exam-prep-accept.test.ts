/**
 * PLN-321 — accepting a review plan is the only action that turns it into work, and it creates
 * study blocks with the exam named on them, never a second acceptance.
 */
import { describe, expect, it } from 'vitest'
import {
  DAY_END_MINUTE,
  DEFAULT_DAY_START_MINUTE,
  minutesForReviews,
  placeAcceptedBlocks,
  previewAccept,
  SECONDS_PER_REVIEW,
} from '../src/exam-prep/accept'
import type { PrepPlan } from '../src/exam-prep/model'

const review = (cardId: number) => ({
  cardId,
  deckId: 1,
  recallBefore: 0.6,
  examRecallAfter: 0.7,
  gain: 0.1,
  nth: 1,
})

const plan = (days: { date: string; rest?: boolean; reviews: number }[]): PrepPlan =>
  ({
    exam: '2026-12-20',
    from: days[0]?.date ?? '2026-12-01',
    targetRecall: 0.85,
    days: days.map((d) => ({
      date: d.date,
      rest: Boolean(d.rest),
      reviews: Array.from({ length: d.reviews }, (_, i) => review(i + 1)),
      meanExamRecallAfter: 0.8,
    })),
    summary: {
      studyDays: days.length,
      restDays: 0,
      plannedReviews: 0,
      distinctCards: 0,
      baseline: 0.6,
      planned: 0.8,
      belowTarget: 0,
      seenCards: 0,
      unseenCards: 0,
      capacityBound: false,
      truncated: false,
      consideredCards: 0,
    },
    confidence: 'medium',
    options: { perDay: 30, minGain: 0.01, maxReviewsPerCard: 3, maxCards: 4000, restWeekdays: [] },
    expired: false,
    assumptions: [],
  }) as unknown as PrepPlan

describe('minutesForReviews', () => {
  it('sizes a day from the seconds a review is assumed to take', () => {
    // 30 reviews x 20 s = 10 minutes.
    expect(SECONDS_PER_REVIEW).toBe(20)
    expect(minutesForReviews(30)).toBe(10)
  })

  it('rounds up to five minutes and never below the minimum', () => {
    expect(minutesForReviews(1)).toBe(10)
    expect(minutesForReviews(31)).toBe(15)
  })

  it('gives a rest or empty day no minutes', () => {
    expect(minutesForReviews(0)).toBe(0)
  })
})

describe('previewAccept', () => {
  it('creates one block per study day, with the exam named on it', () => {
    const decision = previewAccept(
      plan([
        { date: '2026-12-01', reviews: 30 },
        { date: '2026-12-02', reviews: 60 },
      ]),
      { examTitle: 'Statistics final' },
    )
    expect(decision.ok).toBe(true)
    if (!decision.ok) return
    expect(decision.preview.blocks).toHaveLength(2)
    expect(decision.preview.blocks[0]).toEqual({
      date: '2026-12-01',
      minutes: 10,
      label: 'Statistics final — reviews',
    })
    expect(decision.preview.totalMinutes).toBe(30)
    expect(decision.preview.plannedReviews).toBe(90)
    expect(decision.preview.studyDays).toBe(2)
  })

  it('creates no block on a rest day', () => {
    const decision = previewAccept(
      plan([
        { date: '2026-12-01', reviews: 30 },
        { date: '2026-12-02', reviews: 0, rest: true },
      ]),
      { examTitle: 'Final' },
    )
    expect(decision.ok).toBe(true)
    if (!decision.ok) return
    expect(decision.preview.blocks.map((b) => b.date)).toEqual(['2026-12-01'])
    expect(decision.preview.restDays).toBe(1)
  })

  it('splits a very long day into two sittings', () => {
    const decision = previewAccept(plan([{ date: '2026-12-01', reviews: 480 }]), {
      examTitle: 'Final',
    })
    expect(decision.ok).toBe(true)
    if (!decision.ok) return
    expect(decision.preview.blocks).toHaveLength(2)
    expect(decision.preview.blocks.reduce((n, b) => n + b.minutes, 0)).toBe(
      decision.preview.totalMinutes,
    )
  })

  it('refuses a second accept and names the date of the first', () => {
    const decision = previewAccept(plan([{ date: '2026-12-01', reviews: 30 }]), {
      examTitle: 'Final',
      alreadyAcceptedAt: '2026-12-01T09:00:00.000Z',
    })
    expect(decision.ok).toBe(false)
    if (decision.ok) return
    expect(decision.reason).toBe('already-accepted')
    expect(decision.detail).toContain('2026-12-01T09:00:00.000Z')
  })

  it('refuses a plan for an exam that has passed', () => {
    const expired = plan([{ date: '2026-12-01', reviews: 30 }])
    ;(expired as { expired: boolean }).expired = true
    const decision = previewAccept(expired, { examTitle: 'Final' })
    expect(decision.ok).toBe(false)
    if (decision.ok) return
    expect(decision.reason).toBe('expired')
  })

  it('refuses a plan with nothing to schedule', () => {
    const decision = previewAccept(plan([{ date: '2026-12-01', reviews: 0, rest: true }]), {
      examTitle: 'Final',
    })
    expect(decision.ok).toBe(false)
    if (decision.ok) return
    expect(decision.reason).toBe('empty')
  })
})

describe('placeAcceptedBlocks', () => {
  it('starts the first block of an empty day at the study start', () => {
    const { placed, unplaced } = placeAcceptedBlocks([
      { date: '2026-12-02', minutes: 30, label: 'Final — reviews' },
    ])
    expect(unplaced).toEqual([])
    expect(placed).toHaveLength(1)
    expect(placed[0]).toMatchObject({
      date: '2026-12-02',
      startMinute: DEFAULT_DAY_START_MINUTE,
      endMinute: DEFAULT_DAY_START_MINUTE + 30,
      minutes: 30,
      label: 'Final — reviews',
    })
  })

  it('takes the first gap that holds the block instead of landing on another one', () => {
    const { placed } = placeAcceptedBlocks(
      [{ date: '2026-12-02', minutes: 30, label: 'Final — reviews' }],
      { '2026-12-02': [{ startMinute: DEFAULT_DAY_START_MINUTE, endMinute: 10 * 60 }] },
    )
    expect(placed[0]!.startMinute).toBe(10 * 60)
    expect(placed[0]!.endMinute).toBe(10 * 60 + 30)
  })

  it('never overlaps the blocks it places on the same day', () => {
    const { placed } = placeAcceptedBlocks([
      { date: '2026-12-02', minutes: 60, label: 'Final — reviews' },
      { date: '2026-12-02', minutes: 60, label: 'Final — reviews' },
    ])
    expect(placed).toHaveLength(2)
    expect(placed[0]!.endMinute).toBeLessThanOrEqual(placed[1]!.startMinute)
  })

  it('reports a block that cannot fit before midnight rather than shortening it', () => {
    const { placed, unplaced } = placeAcceptedBlocks(
      [{ date: '2026-12-02', minutes: 60, label: 'Final — reviews' }],
      { '2026-12-02': [{ startMinute: DEFAULT_DAY_START_MINUTE, endMinute: DAY_END_MINUTE }] },
    )
    expect(placed).toEqual([])
    expect(unplaced).toEqual([{ date: '2026-12-02', minutes: 60 }])
  })
})
