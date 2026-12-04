import { expect, test, type Page } from '@playwright/test'
import {
  LOOKS,
  PHONE_LOOKS,
  applyLook,
  applyViewport,
  fitsViewport,
  prepare,
  shotPath,
  type Look,
} from './studios-shots-helpers'

/**
 * The four exam surfaces that no other shots spec covers: a closed sitting as a
 * page of its own (/exam-sim/result), the grader's queue (/exam-sim/disputes),
 * the per-topic statistics (/exam-sim/statistics) and the public certificate
 * check (/verify/exam-certificate).
 *
 * The API is mocked in the browser, so these screenshots show the real client
 * UI over fixture data, not a live database. The widths are the ones that were
 * asked for: every surface at 360, the public certificate and the statistics
 * also at 1280, in the themes named at the bottom of this file.
 */

const sourceNote =
  'Editable starting point, not an official exam format. Check the exam board’s current published rules before relying on these numbers.'

const profile = {
  id: 12,
  version: 3,
  origin: 'preset',
  presetId: 'proposal-timed-sections',
  archivedAt: null,
  createdAt: '2026-11-28T09:00:00.000Z',
  updatedAt: '2026-11-30T18:20:00.000Z',
  nameEn: 'Arabic reading paper',
  nameAr: 'ورقة القراءة العربية',
  regionTag: 'eg',
  language: 'ar',
  sourceNote,
}

const profileNames = {
  nameEn: profile.nameEn,
  nameAr: profile.nameAr,
  language: profile.language,
}

const sections = [
  { id: 'choice', nameEn: 'Choice', nameAr: 'اختيار', lockOnLeave: false },
  { id: 'written', nameEn: 'Written', nameAr: 'كتابي', lockOnLeave: true },
]

const score = {
  perSection: [
    { id: 'choice', score: 6, max: 8, fraction: 0.75, gross: 6, deductions: 0 },
    { id: 'written', score: 2, max: 4, fraction: 0.5, gross: 2, deductions: 0 },
  ],
  points: 8,
  maxPoints: 12,
  fraction: 0.667,
  band: { nameEn: 'Pass', nameAr: 'ناجح', from: 0.6, to: 1 },
  passed: true,
}

const closedAttempt = {
  id: 2,
  profileId: 12,
  profileVersion: 3,
  status: 'submitted',
  startedAt: '2026-12-02T17:40:00.000Z',
  endsAt: '2026-12-02T18:10:00.000Z',
  submittedAt: '2026-12-02T18:04:00.000Z',
  score,
  passed: true,
  bandNameEn: 'Pass',
  bandNameAr: 'ناجح',
  answers: [],
}

const review = {
  sections: [
    {
      id: 'choice',
      total: 8,
      answered: 8,
      correct: 6,
      lines: [
        {
          cardId: 101,
          sectionId: 'choice',
          type: 'mcq',
          prompt: 'أي الكلمات التالية اسم فاعل؟',
          options: ['كاتب', 'مكتوب', 'كتابة', 'يكتب'],
          given: 0,
          answered: true,
          correct: true,
          correctIndex: 0,
          accepted: [],
          excluded: false,
          policyApplied: null,
        },
        {
          cardId: 102,
          sectionId: 'choice',
          type: 'mcq',
          prompt: 'ما إعراب كلمة «الطالبُ» في الجملة: نجح الطالبُ؟',
          options: ['فاعل مرفوع', 'مفعول به', 'خبر مقدم', 'مبتدأ'],
          given: 1,
          answered: true,
          correct: false,
          correctIndex: 0,
          accepted: [],
          excluded: false,
          policyApplied: null,
        },
        {
          cardId: 103,
          sectionId: 'choice',
          type: 'mcq',
          prompt: 'What is the plural of «كتاب»?',
          options: ['كتب', 'كاتبون', 'مكتبات', 'كتابات'],
          given: 0,
          answered: true,
          correct: true,
          correctIndex: 0,
          accepted: [],
          excluded: false,
          policyApplied: null,
        },
      ],
    },
    {
      id: 'written',
      total: 4,
      answered: 3,
      correct: 2,
      lines: [
        {
          cardId: 201,
          sectionId: 'written',
          type: 'typein',
          prompt: 'اكتب مرادف كلمة «سريع».',
          options: null,
          given: 'عجول',
          answered: true,
          correct: true,
          correctIndex: null,
          accepted: ['عجول', 'سريع الحركة'],
          excluded: false,
          policyApplied: null,
        },
      ],
    },
  ],
  total: 12,
  answered: 11,
  correct: 8,
  excluded: 0,
}

/** The learner's own view of the attempt: one flag and one dispute waiting. */
const attemptDisputes = {
  flags: [
    {
      cardId: 102,
      kind: 'suspected_key',
      note: 'The key accepts فاعل only, but the sentence allows the second reading.',
      at: Date.parse('2026-12-02T18:02:00.000Z'),
      by: 'learner:41',
    },
  ],
  disputes: [
    {
      id: 7,
      attemptId: 2,
      cardId: 102,
      state: 'open',
      reason: 'The answer key marks فاعل as the only reading; the sentence is ambiguous.',
      evidence: ['review:2:102'],
      openedBy: 'learner:41',
      openedAt: Date.parse('2026-12-02T18:06:00.000Z'),
      creditBefore: 0,
      decisions: [],
      appealOf: null,
      updatedAt: Date.parse('2026-12-02T18:06:00.000Z'),
    },
  ],
  summary: {
    total: 1,
    open: 1,
    inReview: 0,
    decided: 0,
    withdrawn: 0,
    escalated: 0,
    regraded: 0,
  },
  appeal: { state: 'open', closesAtMs: Date.parse('2026-12-16T18:06:00.000Z'), daysLeft: 12 },
}

/** The grader's queue: one untouched claim and one already under review. */
const disputeQueue = {
  queue: [
    {
      attemptId: 2,
      cardId: 102,
      dispute: {
        id: 7,
        attemptId: 2,
        cardId: 102,
        state: 'open',
        reason: 'The answer key marks فاعل as the only reading; the sentence is ambiguous.',
        evidence: ['review:2:102'],
        openedBy: 'learner:41',
        openedAt: Date.parse('2026-12-02T18:06:00.000Z'),
        creditBefore: 0,
        decisions: [],
        appealOf: null,
        updatedAt: Date.parse('2026-12-02T18:06:00.000Z'),
      },
    },
    {
      attemptId: 5,
      cardId: 203,
      dispute: {
        id: 9,
        attemptId: 5,
        cardId: 203,
        state: 'in_review',
        reason:
          'The typed answer «عجول» was marked wrong, but the deck lists it as an accepted synonym.',
        evidence: ['review:5:203', 'capture:5:203'],
        openedBy: 'learner:58',
        openedAt: Date.parse('2026-12-01T09:15:00.000Z'),
        creditBefore: 0.5,
        decisions: [],
        appealOf: null,
        updatedAt: Date.parse('2026-12-03T08:20:00.000Z'),
      },
    },
  ],
}

const statistics = {
  sittings: [
    { attemptId: 1, startedAt: '2026-11-29T10:00:00.000Z', fraction: 0.5, passed: false },
    { attemptId: 2, startedAt: '2026-12-02T17:40:00.000Z', fraction: 0.667, passed: true },
  ],
  closedSittings: 2,
  runningSittings: 1,
  state: 'ready',
  topics: [
    {
      id: 'grammar',
      nameEn: 'Grammar',
      nameAr: 'النحو',
      questions: 8,
      answered: 8,
      correct: 4,
      accuracy: 0.5,
      lowConfidence: false,
      sittings: 2,
      latestFraction: 0.5,
      bySitting: [
        { attemptId: 1, questions: 4, correct: 2 },
        { attemptId: 2, questions: 4, correct: 2 },
      ],
    },
    {
      id: 'vocabulary',
      nameEn: 'Vocabulary',
      nameAr: 'المفردات',
      questions: 6,
      answered: 6,
      correct: 5,
      accuracy: 0.833,
      lowConfidence: false,
      sittings: 2,
      latestFraction: 0.833,
      bySitting: [
        { attemptId: 1, questions: 3, correct: 2 },
        { attemptId: 2, questions: 3, correct: 3 },
      ],
    },
    {
      id: 'rhetoric',
      nameEn: 'Rhetoric',
      nameAr: 'البلاغة',
      questions: 2,
      answered: 2,
      correct: 1,
      accuracy: 0.5,
      lowConfidence: true,
      sittings: 1,
      latestFraction: 0.5,
      bySitting: [{ attemptId: 2, questions: 2, correct: 1 }],
    },
  ],
  repeated: {
    items: [
      {
        cardId: 102,
        sectionId: 'choice',
        prompt: 'ما إعراب كلمة «الطالبُ» في الجملة: نجح الطالبُ؟',
        missedIn: [1, 2],
        askedIn: 2,
      },
    ],
    total: 1,
    capped: false,
  },
  trend: {
    points: [
      {
        attemptId: 1,
        startedAt: '2026-11-29T10:00:00.000Z',
        fraction: 0.5,
        passed: false,
        sections: { choice: 0.5, written: 0.5 },
        medianMs: 31000,
        changedAnswers: 2,
        drill: false,
      },
      {
        attemptId: 2,
        startedAt: '2026-12-02T17:40:00.000Z',
        fraction: 0.667,
        passed: true,
        sections: { choice: 0.75, written: 0.5 },
        medianMs: 27500,
        changedAnswers: 1,
        drill: false,
      },
    ],
    sections: [
      {
        id: 'choice',
        nameEn: 'Choice',
        nameAr: 'اختيار',
        points: [
          { attemptId: 1, fraction: 0.5 },
          { attemptId: 2, fraction: 0.75 },
        ],
        latest: 0.75,
        delta: 0.25,
        weakest: false,
      },
      {
        id: 'written',
        nameEn: 'Written',
        nameAr: 'كتابي',
        points: [
          { attemptId: 1, fraction: 0.5 },
          { attemptId: 2, fraction: 0.5 },
        ],
        latest: 0.5,
        delta: 0,
        weakest: true,
      },
    ],
    overallDelta: 0.167,
    comparable: true,
    drillsExcluded: 0,
    timedPoints: 2,
  },
  weakestTopicId: 'grammar',
  confidenceMin: 3,
  repeatedCap: 5,
}

const certificateAnswer = {
  state: 'valid',
  limits: 'issuer_record_only',
  attestation: {
    examNameEn: 'Arabic reading paper',
    examNameAr: 'ورقة القراءة العربية',
    issuerName: 'Cairo Language Studio',
    points: 8,
    maxPoints: 12,
    fraction: 0.667,
    rule: 'single_sitting',
    issuedAtMs: Date.parse('2026-12-02T18:07:00.000Z'),
  },
}

interface ReviewLineFacts {
  cardId: number
  answered: boolean
  correct: boolean
}

const missedLines: ReviewLineFacts[] = (review.sections as Array<{ lines: ReviewLineFacts[] }>)
  .flatMap((section) => section.lines)
  .filter((line) => !line.answered || !line.correct)

/**
 * What GET /api/exam-attempts?id=&review=1 answers (ExamReviewPanel reads review, practice, timeUse,
 * changes, trend and drill; the page throws on any that is missing). The trend is the statistics
 * fixture's, the same AttemptTrend shape.
 */
const reviewResponse = {
  review,
  practice: {
    cardIds: missedLines.map((line) => line.cardId),
    total: missedLines.length,
    capped: false,
    counts: {
      wrong: missedLines.filter((line) => line.answered).length,
      blank: missedLines.filter((line) => !line.answered).length,
      late: 0,
    },
    unavailable: [],
  },
  timeUse: {
    recorded: true,
    timedQuestions: 12,
    totalQuestions: 12,
    recordedMs: 330000,
    elapsedMs: 360000,
    accountedShare: 0.92,
    sections: [
      {
        id: 'choice',
        nameEn: 'Choice',
        nameAr: 'اختيار',
        questions: 8,
        timed: 8,
        answered: 8,
        correct: 6,
        recordedMs: 200000,
        wrongMs: 60000,
        rightMs: 140000,
        clockMs: 300000,
        overrun: false,
        averageMs: 25000,
      },
      {
        id: 'written',
        nameEn: 'Written',
        nameAr: 'كتابي',
        questions: 4,
        timed: 4,
        answered: 3,
        correct: 2,
        recordedMs: 130000,
        wrongMs: 50000,
        rightMs: 80000,
        clockMs: null,
        overrun: false,
        averageMs: 32500,
      },
    ],
    slowest: [
      {
        cardId: 102,
        sectionId: 'choice',
        prompt: 'ما إعراب كلمة «الطالبُ» في الجملة: نجح الطالبُ؟',
        ms: 61000,
        changes: 1,
        answered: true,
        correct: false,
        excluded: false,
      },
    ],
  },
  changes: {
    recorded: true,
    changedAnswers: 1,
    endedRight: 1,
    endedWrong: 0,
    endedBlank: 0,
    endedExcluded: 0,
    untouched: 11,
  },
  trend: statistics.trend,
  drill: { poolDeckIds: null },
}

const CERTIFICATE_CODE = 'K7QM-3XPD-9RTV'

async function mockResult(page: Page) {
  // The broad handler goes on first: Playwright checks the handlers added last first, so the
  // certificates and disputes routes below win over it.
  await page.route('**/api/exam-attempts**', (route) => {
    const url = new URL(route.request().url())
    if (url.searchParams.get('review') === '1') return route.fulfill({ json: reviewResponse })
    return route.fulfill({ json: { attempt: closedAttempt, profile: profileNames, sections } })
  })
  await page.route('**/api/exam-attempts/certificates**', (route) =>
    route.fulfill({ json: { certificates: [] } }),
  )
  await page.route('**/api/exam-attempts/disputes**', (route) =>
    route.fulfill({ json: attemptDisputes }),
  )
}

async function mockDisputeQueue(page: Page) {
  await page.route('**/api/exam-attempts/disputes**', (route) =>
    route.fulfill({ json: disputeQueue }),
  )
}

async function mockStatistics(page: Page) {
  await page.route('**/api/exam-attempts/statistics**', (route) =>
    route.fulfill({
      json: {
        profile: { id: 12, nameEn: profile.nameEn, nameAr: profile.nameAr, language: 'ar' },
        statistics,
      },
    }),
  )
  await page.route('**/api/exam-profiles**', (route) =>
    route.fulfill({
      json: { profiles: [profile], presets: [], disclaimerKey: 'exam.profile.presetDisclaimer' },
    }),
  )
}

async function mockCertificate(page: Page) {
  await page.route('**/api/verify/exam-certificate**', (route) =>
    route.fulfill({ json: certificateAnswer }),
  )
}

/** A closed sitting as a page of its own (/exam-sim/result?id=2). */
async function resultPage(page: Page, look: Look) {
  await prepare(page, look)
  await mockResult(page)
  await page.goto('/exam-sim/result?id=2')
  await applyLook(page, look)

  const result = page.getByTestId('exam-result')
  await expect(result).toBeVisible({ timeout: 60_000 })
  await expect(page.getByTestId('exam-result-percent')).toContainText('67%')
  await expect(page.getByTestId('exam-result-sections')).toBeVisible()
  await expect(page.getByTestId('exam-dispute-section')).toHaveCount(1)
  await expect(page.getByTestId('exam-result-percent')).not.toContainText('Pass · Passed')
  await expect(result).not.toContainText('exam.')
  expect(await fitsViewport(page)).toBe(true)
  await page.screenshot({ path: shotPath('exam-result-page', 'closed', look), fullPage: true })
}

/** The grader's queue (/exam-sim/disputes). */
async function disputesPage(page: Page, look: Look) {
  await prepare(page, look)
  await mockDisputeQueue(page)
  await page.goto('/exam-sim/disputes')
  await applyLook(page, look)

  const queue = page.getByTestId('exam-dispute-queue')
  await expect(queue).toBeVisible({ timeout: 60_000 })
  await expect(page.getByTestId('exam-dispute-queue-row')).toHaveCount(2)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(queue).not.toContainText('learner:')
  await expect(queue).not.toContainText('exam.')
  expect(await fitsViewport(page)).toBe(true)
  await page.screenshot({ path: shotPath('exam-disputes', 'queue', look), fullPage: true })
}

/** Per-topic statistics (/exam-sim/statistics). */
async function statisticsPage(page: Page, look: Look) {
  await prepare(page, look)
  await mockStatistics(page)
  await page.goto('/exam-sim/statistics')
  await applyLook(page, look)

  const studio = page.getByTestId('exam-statistics')
  await expect(studio).toBeVisible({ timeout: 60_000 })
  await expect(page.getByTestId('exam-statistics-topics')).toBeVisible()
  await expect(page.getByTestId('exam-statistics-topic-grammar')).toContainText('50%')
  await expect(studio).not.toContainText('exam.')
  expect(await fitsViewport(page)).toBe(true)
  await page.screenshot({ path: shotPath('exam-statistics', 'topics', look), fullPage: true })
}

/** The public certificate check (/verify/exam-certificate?code=...). */
async function certificatePage(page: Page, look: Look) {
  await prepare(page, look)
  await mockCertificate(page)
  await page.goto(`/verify/exam-certificate?code=${CERTIFICATE_CODE}`)
  await applyLook(page, look)

  const answer = page.getByTestId('exam-verify-valid')
  await expect(answer).toBeVisible({ timeout: 60_000 })
  await expect(answer).toContainText('Cairo Language Studio')
  await expect(answer).not.toContainText('exam.')
  expect(await fitsViewport(page)).toBe(true)
  await page.screenshot({ path: shotPath('exam-verify', 'certificate', look), fullPage: true })
}

const EN_PHONE_LIGHT = PHONE_LOOKS.find((look) => look.theme === 'light' && !look.rtl)!
const EN_PHONE_DARK = PHONE_LOOKS.find((look) => look.theme === 'dark' && !look.rtl)!
const EN_DESK_LIGHT = LOOKS.find((look) => look.theme === 'light' && !look.rtl)!

test('exam result page at phone width, light', async ({ page }) => {
  await applyViewport(page, EN_PHONE_LIGHT)
  await resultPage(page, EN_PHONE_LIGHT)
})

test('exam result page at phone width, dark', async ({ page }) => {
  await applyViewport(page, EN_PHONE_DARK)
  await resultPage(page, EN_PHONE_DARK)
})

test('exam disputes queue at phone width, light', async ({ page }) => {
  await applyViewport(page, EN_PHONE_LIGHT)
  await disputesPage(page, EN_PHONE_LIGHT)
})

test('exam disputes queue at phone width, dark', async ({ page }) => {
  await applyViewport(page, EN_PHONE_DARK)
  await disputesPage(page, EN_PHONE_DARK)
})

test('exam statistics at phone width, dark', async ({ page }) => {
  await applyViewport(page, EN_PHONE_DARK)
  await statisticsPage(page, EN_PHONE_DARK)
})

test('exam statistics at desktop width, light', async ({ page }) => {
  await applyViewport(page, EN_DESK_LIGHT)
  await statisticsPage(page, EN_DESK_LIGHT)
})

test('exam certificate check at phone width, light', async ({ page }) => {
  await applyViewport(page, EN_PHONE_LIGHT)
  await certificatePage(page, EN_PHONE_LIGHT)
})

test('exam certificate check at desktop width, light', async ({ page }) => {
  await applyViewport(page, EN_DESK_LIGHT)
  await certificatePage(page, EN_DESK_LIGHT)
})
