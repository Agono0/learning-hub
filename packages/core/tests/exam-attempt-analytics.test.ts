/**
 * What a sitting's own record says about it: question times, the answers that
 * were changed, the paper's trend, and the drill planned from one section.
 *
 * The behaviour these pin, in the order it matters:
 *  - a question with no recorded first-seen instant is "not recorded", never a
 *    zero, so an old sitting can never read as a fast one;
 *  - a section only claims an overrun when every question in it was timed,
 *    because a partial recording says nothing about the clock;
 *  - a change is reported as what it ended on, never as a fix: the value it was
 *    changed from is not stored;
 *  - a drill is counted and kept out of the paper's trend, and it carries no
 *    pass rule, because "failed" is a lie about a practice run;
 *  - the drill clock follows the paper's own pace for that section unless the
 *    learner overrides it, and the override is clamped rather than refused.
 */
import { describe, expect, it } from 'vitest'
import {
  answerTimings,
  buildAnswerChangeSummary,
  buildAttemptTimeUse,
  buildAttemptTrend,
  deriveDrillPlan,
  drillMark,
  MAX_DRILL_MINUTES,
  MAX_DRILL_QUESTIONS,
  MIN_DRILL_MINUTES,
  RUSHED_SHARE,
  STALLED_SHARE,
  type AttemptReview,
  type ExamAnswerRecord,
  type ExamPaper,
  type ExamProfileConfig,
  type ReviewLine,
  type TrendAttemptInput,
} from '../src/exam-profiles'

const config = (over: Partial<ExamProfileConfig> = {}): ExamProfileConfig => ({
  timing: { totalMinutes: 60, allowPause: false, randomSectionOrder: false },
  scoring: {
    pointsPerQuestion: 1,
    negativeFraction: 0,
    partialCredit: 'none',
    sectionWeights: null,
    passFraction: 0.5,
    bands: [{ nameEn: 'Pass', nameAr: 'ناجح', from: 0.5, to: 1 }],
  },
  sections: [
    {
      id: 'a',
      nameEn: 'Grammar',
      nameAr: 'القواعد',
      count: 4,
      minutes: 10,
      mix: [{ type: 'mcq', weight: 1 }],
      lockOnLeave: false,
    },
    {
      id: 'b',
      nameEn: 'Reading',
      nameAr: 'القراءة',
      count: 2,
      minutes: null,
      mix: [{ type: 'mcq', weight: 1 }],
      lockOnLeave: false,
    },
  ],
  ...over,
})

const question = (cardId: number, sectionId: string) => ({
  cardId,
  sectionId,
  type: 'mcq',
  prompt: `Q${cardId}`,
  options: ['x', 'y'],
  answerIndex: 0,
})

const paper = (): ExamPaper => ({
  seed: 7,
  order: ['a', 'b'],
  sections: [
    { id: 'a', questions: [1, 2, 3, 4].map((id) => question(id, 'a')) },
    { id: 'b', questions: [5, 6].map((id) => question(id, 'b')) },
  ],
  report: { sections: [], totalQuestions: 6 } as unknown as ExamPaper['report'],
})

const line = (cardId: number, sectionId: string, over: Partial<ReviewLine> = {}): ReviewLine => ({
  cardId,
  sectionId,
  type: 'mcq',
  prompt: `Q${cardId}`,
  options: ['x', 'y'],
  given: 0,
  answered: true,
  correct: false,
  correctIndex: 0,
  accepted: [],
  excluded: false,
  policyApplied: null,
  ...over,
})

const review = (lines: ReviewLine[]): AttemptReview => {
  const bySection = new Map<string, ReviewLine[]>()
  for (const l of lines) bySection.set(l.sectionId, [...(bySection.get(l.sectionId) ?? []), l])
  const sections = [...bySection.entries()].map(([id, group]) => ({
    id,
    total: group.length,
    answered: group.filter((l) => l.answered).length,
    correct: group.filter((l) => l.correct).length,
    lines: group,
  }))
  return {
    sections,
    total: lines.length,
    answered: lines.filter((l) => l.answered).length,
    correct: lines.filter((l) => l.correct).length,
    excluded: lines.filter((l) => l.excluded).length,
  }
}

const answer = (cardId: number, over: Partial<ExamAnswerRecord> = {}): ExamAnswerRecord => ({
  cardId,
  value: 0,
  savedAtMs: 1_000,
  ...over,
})

describe('answerTimings', () => {
  it('keeps only answers that recorded when the question appeared', () => {
    const timings = answerTimings([
      answer(1, { firstSeenAtMs: 500, savedAtMs: 4_500, changes: 2 }),
      // Saved before the field existed: no time, not a zero.
      answer(2),
      // A clock that moved backwards is not a time either.
      answer(3, { firstSeenAtMs: 9_000, savedAtMs: 1_000 }),
    ])
    expect([...timings.keys()]).toEqual([1])
    expect(timings.get(1)).toEqual({ cardId: 1, ms: 4_000, changes: 2 })
  })

  it('treats a missing or negative change count as none', () => {
    const timings = answerTimings([answer(1, { firstSeenAtMs: 0, savedAtMs: 1_000, changes: -3 })])
    expect(timings.get(1)?.changes).toBe(0)
  })
})

describe('buildAttemptTimeUse', () => {
  const graded = review([
    line(1, 'a', { correct: true }),
    line(2, 'a'),
    line(3, 'a', { answered: false, given: null }),
    line(4, 'a'),
    line(5, 'b', { correct: true }),
    line(6, 'b', { excluded: true }),
  ])

  it('sums the recorded time per section and separates right from wrong', () => {
    const use = buildAttemptTimeUse({
      review: graded,
      config: config(),
      paper: paper(),
      answers: [
        answer(1, { firstSeenAtMs: 0, savedAtMs: 30_000 }),
        answer(2, { firstSeenAtMs: 0, savedAtMs: 60_000 }),
        answer(5, { firstSeenAtMs: 0, savedAtMs: 20_000 }),
      ],
      startedAtMs: 0,
      closedAtMs: 300_000,
    })
    const a = use.sections.find((s) => s.id === 'a')!
    expect(a.recordedMs).toBe(90_000)
    expect(a.rightMs).toBe(30_000)
    expect(a.wrongMs).toBe(60_000)
    expect(a.timed).toBe(2)
    expect(a.questions).toBe(4)
    expect(a.averageMs).toBe(45_000)
    expect(use.recordedMs).toBe(110_000)
    expect(use.timedQuestions).toBe(3)
    expect(use.totalQuestions).toBe(6)
    expect(use.elapsedMs).toBe(300_000)
    expect(use.accountedShare).toBeCloseTo(110_000 / 300_000, 5)
    expect(use.recorded).toBe(true)
  })

  it('never claims an overrun from a partial recording', () => {
    const partial = buildAttemptTimeUse({
      review: graded,
      config: config(),
      paper: paper(),
      answers: [answer(1, { firstSeenAtMs: 0, savedAtMs: 900_000 })],
      startedAtMs: 0,
      closedAtMs: 1_000_000,
    })
    expect(partial.sections.find((s) => s.id === 'a')!.overrun).toBe(false)

    const full = buildAttemptTimeUse({
      review: review([line(1, 'a', { correct: true }), line(2, 'a', { correct: true })]),
      config: config(),
      paper: paper(),
      answers: [
        answer(1, { firstSeenAtMs: 0, savedAtMs: 400_000 }),
        answer(2, { firstSeenAtMs: 0, savedAtMs: 700_000 }),
      ],
      startedAtMs: 0,
      closedAtMs: 800_000,
    })
    expect(full.sections.find((s) => s.id === 'a')!.overrun).toBe(true)
  })

  it('reports a sitting with no recorded times as unrecorded, not as zero time', () => {
    const use = buildAttemptTimeUse({
      review: graded,
      config: config(),
      paper: paper(),
      answers: [answer(1), answer(2)],
      startedAtMs: 0,
      closedAtMs: 600_000,
    })
    expect(use.recorded).toBe(false)
    expect(use.recordedMs).toBe(0)
    expect(use.timedQuestions).toBe(0)
    expect(use.slowest).toEqual([])
    // The elapsed time is still known: it comes from the server's own instants.
    expect(use.elapsedMs).toBe(600_000)
  })

  it('lists the slowest timed questions, slowest first, and skips untimed ones', () => {
    const use = buildAttemptTimeUse({
      review: graded,
      config: config(),
      paper: paper(),
      answers: [
        answer(1, { firstSeenAtMs: 0, savedAtMs: 10_000 }),
        answer(2, { firstSeenAtMs: 0, savedAtMs: 50_000 }),
        answer(5, { firstSeenAtMs: 0, savedAtMs: 30_000 }),
        answer(6),
      ],
      startedAtMs: 0,
      closedAtMs: 100_000,
    })
    expect(use.slowest.map((l) => l.cardId)).toEqual([2, 5, 1])
  })
})

describe('the section pace flag', () => {
  // Section `a` in the shared config has a ten-minute clock and four questions,
  // so these answers put the section at 13, 133 and 200 percent of its clock.
  const allTimed = (perQuestionMs: number) =>
    buildAttemptTimeUse({
      review: review([
        line(1, 'a', { correct: true }),
        line(2, 'a'),
        line(3, 'a'),
        line(4, 'a'),
      ]),
      config: config(),
      paper: paper(),
      answers: [1, 2, 3, 4].map((id, i) =>
        answer(id, { firstSeenAtMs: i * perQuestionMs, savedAtMs: (i + 1) * perQuestionMs }),
      ),
      startedAtMs: 0,
      closedAtMs: 600_000,
    })

  it('reads the two lines the rule names', () => {
    expect(RUSHED_SHARE).toBe(0.2)
    expect(STALLED_SHARE).toBe(1.8)
  })

  it('reads a section under a fifth of its clock as rushed', () => {
    const a = allTimed(20_000).sections.find((s) => s.id === 'a')!
    expect(a.clockMs).toBe(600_000)
    expect(a.recordedMs).toBe(80_000)
    expect(a.pace).toBe('rushed')
  })

  it('reads a section past 1.8 times its clock as stalled', () => {
    const a = allTimed(300_000).sections.find((s) => s.id === 'a')!
    expect(a.recordedMs).toBe(1_200_000)
    expect(a.pace).toBe('stalled')
  })

  it('leaves the middle unflagged rather than calling it either line', () => {
    const a = allTimed(200_000).sections.find((s) => s.id === 'a')!
    expect(a.pace).toBe('steady')
    // Past the clock but nowhere near the stalled line: the two are different.
    expect(a.overrun).toBe(true)
  })

  it('never reads a pace from a partial recording or a section with no clock', () => {
    const partial = buildAttemptTimeUse({
      review: review([
        line(1, 'a', { correct: true }),
        line(2, 'a'),
        line(3, 'a'),
        line(4, 'a'),
      ]),
      config: config(),
      paper: paper(),
      answers: [answer(1, { firstSeenAtMs: 0, savedAtMs: 10_000 })],
      startedAtMs: 0,
      closedAtMs: 600_000,
    })
    expect(partial.sections.find((s) => s.id === 'a')!.pace).toBeNull()

    const shared = buildAttemptTimeUse({
      review: review([line(5, 'b', { correct: true }), line(6, 'b')]),
      config: config(),
      paper: paper(),
      answers: [
        answer(5, { firstSeenAtMs: 0, savedAtMs: 30_000 }),
        answer(6, { firstSeenAtMs: 0, savedAtMs: 60_000 }),
      ],
      startedAtMs: 0,
      closedAtMs: 600_000,
    })
    const b = shared.sections.find((s) => s.id === 'b')!
    expect(b.clockMs).toBeNull()
    expect(b.pace).toBeNull()
  })
})

describe('buildAnswerChangeSummary', () => {
  const graded = review([
    line(1, 'a', { correct: true }),
    line(2, 'a'),
    line(3, 'a', { answered: false, given: null }),
    line(4, 'a', { excluded: true }),
    line(5, 'a', { correct: true }),
  ])

  it('says what each changed answer ended on, never that a change helped', () => {
    const summary = buildAnswerChangeSummary(
      [
        answer(1, { firstSeenAtMs: 0, savedAtMs: 10, changes: 1 }),
        answer(2, { firstSeenAtMs: 0, savedAtMs: 10, changes: 3 }),
        answer(3, { firstSeenAtMs: 0, savedAtMs: 10, changes: 1 }),
        answer(4, { firstSeenAtMs: 0, savedAtMs: 10, changes: 2 }),
        answer(5, { firstSeenAtMs: 0, savedAtMs: 10, changes: 0 }),
      ],
      graded,
    )
    expect(summary).toEqual({
      recorded: true,
      changedAnswers: 4,
      endedRight: 1,
      endedWrong: 1,
      endedBlank: 1,
      endedExcluded: 1,
      untouched: 1,
    })
  })

  it('reports nothing recorded for a sitting saved before changes existed', () => {
    const summary = buildAnswerChangeSummary([answer(1), answer(2)], graded)
    expect(summary.recorded).toBe(false)
    expect(summary.changedAnswers).toBe(0)
  })
})

describe('buildAttemptTrend', () => {
  const attempt = (over: Partial<TrendAttemptInput> = {}): TrendAttemptInput => ({
    id: 1,
    startedAt: '2026-01-01T09:00:00.000Z',
    status: 'submitted',
    config: config(),
    fraction: 0.5,
    passed: true,
    perSection: [
      { id: 'a', fraction: 0.5 },
      { id: 'b', fraction: 0.5 },
    ],
    answers: [],
    ...over,
  })

  it('orders sittings oldest first and reports the change since the one before', () => {
    const trend = buildAttemptTrend([
      attempt({
        id: 2,
        startedAt: '2026-02-01T09:00:00.000Z',
        fraction: 0.7,
        perSection: [
          { id: 'a', fraction: 0.8 },
          { id: 'b', fraction: 0.5 },
        ],
      }),
      attempt({ id: 1, startedAt: '2026-01-01T09:00:00.000Z', fraction: 0.5 }),
    ])
    expect(trend.points.map((p) => p.attemptId)).toEqual([1, 2])
    expect(trend.overallDelta).toBeCloseTo(0.2, 5)
    expect(trend.comparable).toBe(true)
    const grammar = trend.sections.find((s) => s.id === 'a')!
    expect(grammar.latest).toBeCloseTo(0.8, 5)
    expect(grammar.delta).toBeCloseTo(0.3, 5)
    expect(grammar.nameEn).toBe('Grammar')
    // Reading is the lowest now, so it is the one a drill should offer.
    expect(trend.sections.find((s) => s.id === 'b')!.weakest).toBe(true)
    expect(grammar.weakest).toBe(false)
  })

  it('counts drills and leaves them out of the series', () => {
    const drillConfig = config({ drill: { sectionId: 'a', fromAttemptId: 1 } })
    const trend = buildAttemptTrend([
      attempt({ id: 1, fraction: 0.5 }),
      attempt({
        id: 2,
        startedAt: '2026-01-02T09:00:00.000Z',
        fraction: 1,
        config: drillConfig,
        perSection: [{ id: 'a', fraction: 1 }],
      }),
    ])
    expect(trend.points.map((p) => p.attemptId)).toEqual([1])
    expect(trend.drillsExcluded).toBe(1)
    expect(trend.comparable).toBe(false)
    expect(trend.overallDelta).toBeNull()
  })

  it('leaves open sittings out and reports no comparison with one closed sitting', () => {
    const trend = buildAttemptTrend([
      attempt({ id: 1, fraction: 0.5 }),
      attempt({ id: 2, startedAt: '2026-01-03T09:00:00.000Z', status: 'running', fraction: null }),
    ])
    expect(trend.points.map((p) => p.attemptId)).toEqual([1])
    expect(trend.comparable).toBe(false)
    expect(trend.timedPoints).toBe(0)
  })

  it('reports the median question time of a sitting that recorded one', () => {
    const trend = buildAttemptTrend([
      attempt({
        answers: [
          answer(1, { firstSeenAtMs: 0, savedAtMs: 10_000 }),
          answer(2, { firstSeenAtMs: 0, savedAtMs: 30_000 }),
          answer(3, { firstSeenAtMs: 0, savedAtMs: 20_000 }),
        ],
      }),
    ])
    expect(trend.points[0]!.medianMs).toBe(20_000)
    expect(trend.timedPoints).toBe(1)
  })
})

describe('deriveDrillPlan', () => {
  it('takes the section as it was asked, capped, with the pace of its own clock', () => {
    const result = deriveDrillPlan({ config: config(), paper: paper(), sectionId: 'a' })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    const { plan } = result
    expect(plan.questionCount).toBe(4)
    expect(plan.sectionQuestions).toBe(4)
    // 10 minutes over 4 questions is 150 seconds a question, so 4 questions get
    // 10 minutes of clock.
    expect(plan.paceSecondsPerQuestion).toBe(150)
    expect(plan.minutes).toBe(10)
    expect(plan.minutesChosen).toBe(false)
    expect(plan.config.sections).toHaveLength(1)
    expect(plan.config.sections[0]!.id).toBe('a')
    expect(plan.config.sections[0]!.minutes).toBeNull()
    expect(plan.config.timing.totalMinutes).toBe(10)
    // A drill has no pass rule and no bands: "failed" is not a verdict on practice.
    expect(plan.config.scoring.passFraction).toBeNull()
    expect(plan.config.scoring.bands).toEqual([])
    expect(plan.config.scoring.sectionWeights).toBeNull()
    expect(drillMark(plan.config)).toEqual({ sectionId: 'a', fromAttemptId: null })
  })

  it('caps a long section and uses the paper pace when the section has no clock', () => {
    const many = paper()
    many.sections[0]!.questions = Array.from({ length: 40 }, (_, i) => question(100 + i, 'a'))
    const result = deriveDrillPlan({ config: config(), paper: many, sectionId: 'a' })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.plan.questionCount).toBe(MAX_DRILL_QUESTIONS)
    expect(result.plan.sectionQuestions).toBe(40)

    const shared = deriveDrillPlan({ config: config(), paper: paper(), sectionId: 'b' })
    expect(shared.ok).toBe(true)
    if (!shared.ok) return
    // 60 minutes over 6 questions is 10 minutes a question, so 2 questions get
    // 20 minutes; the cap does not apply.
    expect(shared.plan.paceSecondsPerQuestion).toBe(600)
    expect(shared.plan.minutes).toBe(20)
  })

  it('clamps a learner clock to the drill bounds instead of refusing it', () => {
    const short = deriveDrillPlan({ config: config(), paper: paper(), sectionId: 'a', minutes: 1 })
    expect(short.ok).toBe(true)
    if (!short.ok) return
    expect(short.plan.minutes).toBe(MIN_DRILL_MINUTES)
    expect(short.plan.minutesChosen).toBe(true)

    const long = deriveDrillPlan({ config: config(), paper: paper(), sectionId: 'a', minutes: 500 })
    expect(long.ok).toBe(true)
    if (!long.ok) return
    expect(long.plan.minutes).toBe(MAX_DRILL_MINUTES)
  })

  it('refuses a section the paper does not have, and one that had no questions', () => {
    const unknown = deriveDrillPlan({ config: config(), paper: paper(), sectionId: 'zzz' })
    expect(unknown.ok).toBe(false)
    if (unknown.ok) return
    expect(unknown.refusal.code).toBe('section_unknown')

    const emptyPaper = paper()
    emptyPaper.sections[1]!.questions = []
    const empty = deriveDrillPlan({ config: config(), paper: emptyPaper, sectionId: 'b' })
    expect(empty.ok).toBe(false)
    if (empty.ok) return
    expect(empty.refusal.code).toBe('section_empty')
  })

  it('reads no drill mark from a paper config', () => {
    expect(drillMark(config())).toBeNull()
  })
})
