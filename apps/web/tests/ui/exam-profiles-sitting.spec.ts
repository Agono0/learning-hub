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
 * The exam papers screens, rendered: the paper list and editor
 * (/exam-sim/profiles) and one sitting plus its result (/exam-sim/sitting), in
 * English and in Arabic RTL.
 *
 * The API is mocked in the browser, so these screenshots show the real client
 * UI over fixture data, not a live database. The domain rules behind the same
 * screens (validation, assembly, scoring, expiry) are covered by the core and
 * repo tests; what is checked here is that the screens render, read in both
 * directions, and fit the viewport.
 */

const sourceNote =
  'Editable starting point, not an official exam format. Check the exam board’s current published rules before relying on these numbers.'

const presets = [
  {
    id: 'proposal-arabic-mcq',
    nameEn: 'Arabic multiple-choice paper',
    nameAr: 'ورقة اختيار من متعدد بالعربية',
    regionTag: 'any',
    language: 'ar',
    sourceNote,
    config: {
      timing: { totalMinutes: 30, allowPause: false, randomSectionOrder: false },
      scoring: {
        pointsPerQuestion: 1,
        negativeFraction: 0,
        partialCredit: 'none',
        sectionWeights: null,
        passFraction: null,
        bands: [],
      },
      sections: [
        {
          id: 'mcq',
          nameEn: 'Multiple choice',
          nameAr: 'اختيار من متعدد',
          count: 20,
          minutes: null,
          mix: [{ type: 'mcq', weight: 1 }],
          lockOnLeave: false,
        },
      ],
    },
  },
  {
    id: 'proposal-timed-sections',
    nameEn: 'Two timed sections',
    nameAr: 'قسمان بتوقيت مستقل',
    regionTag: 'any',
    language: 'en',
    sourceNote,
    config: {
      timing: { totalMinutes: 60, allowPause: false, randomSectionOrder: false },
      scoring: {
        pointsPerQuestion: 2,
        negativeFraction: 0.25,
        partialCredit: 'none',
        sectionWeights: { choice: 0.5, written: 0.5 },
        passFraction: 0.6,
        bands: [
          { nameEn: 'Below', nameAr: 'أقل من المستوى', from: 0, to: 0.6 },
          { nameEn: 'Pass', nameAr: 'ناجح', from: 0.6, to: 1 },
        ],
      },
      sections: [
        {
          id: 'choice',
          nameEn: 'Choice',
          nameAr: 'اختيار',
          count: 15,
          minutes: 25,
          mix: [{ type: 'mcq', weight: 1 }],
          lockOnLeave: false,
        },
        {
          id: 'written',
          nameEn: 'Written',
          nameAr: 'كتابي',
          count: 5,
          minutes: 35,
          mix: [{ type: 'typein', weight: 1 }],
          lockOnLeave: true,
        },
      ],
    },
  },
]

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
  config: presets[1]!.config,
  // The handler maps every profile through the reference counts before returning it
  // (src/server/handlers/exam-profiles/route.ts), so a fixture without them is not a profile.
  references: { attempts: 0, packs: 0, examDates: 0, questions: 0, passages: 0 },
  deletable: true,
}

const sections = [
  { id: 'choice', nameEn: 'Choice', nameAr: 'اختيار', lockOnLeave: false },
  { id: 'written', nameEn: 'Written', nameAr: 'كتابي', lockOnLeave: true },
]

const paper = {
  seed: 4242,
  order: ['choice', 'written'],
  sections: [
    {
      id: 'choice',
      questions: [
        {
          cardId: 101,
          sectionId: 'choice',
          type: 'mcq',
          prompt: 'أي الكلمات التالية اسم فاعل؟',
          options: ['كاتب', 'مكتوب', 'كتابة', 'يكتب'],
        },
        {
          cardId: 102,
          sectionId: 'choice',
          type: 'mcq',
          prompt: 'ما إعراب كلمة «الطالبُ» في الجملة: نجح الطالبُ؟',
          options: ['فاعل مرفوع', 'مفعول به', 'خبر مقدم', 'مبتدأ'],
        },
        {
          cardId: 103,
          sectionId: 'choice',
          type: 'mcq',
          prompt: 'What is the plural of «كتاب»?',
          options: ['كتب', 'كاتبون', 'مكتبات', 'كتابات'],
        },
      ],
    },
    {
      id: 'written',
      questions: [
        {
          cardId: 201,
          sectionId: 'written',
          type: 'typein',
          prompt: 'اكتب مرادف كلمة «سريع».',
        },
        { cardId: 202, sectionId: 'written', type: 'typein', prompt: 'اكتب مضاد كلمة «كبير».' },
      ],
    },
  ],
  report: {},
}

const runningAttempt = {
  id: 1,
  profileId: 12,
  profileVersion: 3,
  status: 'running',
  startedAt: new Date(Date.now() - 12 * 60_000).toISOString(),
  endsAt: new Date(Date.now() + 18 * 60_000).toISOString(),
  submittedAt: null,
  score: null,
  passed: null,
  bandNameEn: null,
  bandNameAr: null,
  answers: [],
}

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
  ...runningAttempt,
  id: 2,
  status: 'submitted',
  submittedAt: new Date().toISOString(),
  score,
  passed: true,
  bandNameEn: 'Pass',
  bandNameAr: 'ناجح',
  answers: [{ cardId: 101, value: 0, savedAtMs: Date.now() - 600_000 }],
}

async function mock(page: Page, opts: { emptyProfiles?: boolean } = {}) {
  await page.route('**/api/exam-profiles**', (route) => {
    const { pathname } = new URL(route.request().url())
    if (pathname.endsWith('/attempts')) return route.fulfill({ json: { attempt: { id: 1 } } })
    if (pathname !== '/api/exam-profiles') return route.fulfill({ json: {} })
    return route.fulfill({
      json: {
        profiles: opts.emptyProfiles ? [] : [profile],
        presets,
        disclaimerKey: 'exam.profile.presetDisclaimer',
      },
    })
  })
  await page.route('**/api/decks', (route) =>
    route.fulfill({
      json: {
        decks: [
          { id: 1, name: 'Arabic vocabulary' },
          { id: 2, name: 'Reading comprehension' },
        ],
      },
    }),
  )
  await page.route('**/api/exam-attempts**', (route) => {
    const url = new URL(route.request().url())
    const method = route.request().method()
    // The resume banner asks ?running=1 and reads sittings.length; answering it with the attempt
    // shape left that array undefined and put the page on the error boundary.
    if (method === 'GET' && url.searchParams.get('running') === '1')
      return route.fulfill({ json: { sittings: [] } })
    // The sitting and result screens read their own sub-resources. Answering those with the attempt
    // shape is what threw "reading includes of undefined" and "reading length of undefined": the
    // oral list and the history rows were the attempt object, so the arrays they expect were missing.
    if (method === 'GET' && url.pathname.endsWith('/oral'))
      return route.fulfill({
        json: {
          oralSectionIds: [],
          defaultRubric: { criteria: [], maxPoints: 0 },
          answers: [],
          summary: { answers: 0, marked: 0, awaitingMark: 0, averageFraction: null },
        },
      })
    if (method === 'GET' && url.pathname.endsWith('/integrity'))
      return route.fulfill({
        json: {
          mode: 'warn',
          asksConsent: true,
          disclosureVersion: '1',
          collected: [],
          neverCollected: [],
          statement: { required: false, text: '' },
          consent: null,
          summary: { leaves: 0, totalAwayMs: 0, longestAwayMs: 0 },
        },
      })
    if (method === 'GET' && url.pathname.endsWith('/certificates'))
      return route.fulfill({ json: { certificates: [] } })
    if (method === 'GET' && url.searchParams.get('tzOffset') !== null)
      return route.fulfill({
        json: {
          timeline: [],
          heatmap: {
            cells: [],
            examDays: [],
            max: 0,
            levels: [0, 0, 0, 0],
            table: [],
            total: 0,
          },
          count: 0,
        },
      })
    if (method === 'PATCH') return route.fulfill({ json: { saved: 1 } })
    if (method === 'POST')
      return route.fulfill({
        json: {
          attempt: {
            id: 1,
            status: 'submitted',
            score,
            passed: true,
            bandNameEn: 'Pass',
            bandNameAr: 'ناجح',
          },
          lines: paper.sections.flatMap((s) =>
            s.questions.map((q) => ({
              cardId: q.cardId,
              sectionId: s.id,
              answered: true,
              correct: q.cardId % 2 === 1,
            })),
          ),
          excludedCardIds: [],
        },
      })
    const id = Number(url.searchParams.get('id') ?? '1')
    const attempt = id === 2 ? closedAttempt : runningAttempt
    return route.fulfill({
      json: {
        attempt,
        profile: { nameEn: profile.nameEn, nameAr: profile.nameAr, language: profile.language },
        sections,
        paper,
      },
    })
  })
}

// Light theme in both directions at 1280: the point of these shots is the copy and the layout in
// English and Arabic, not the palette (the studios spec covers themes).
const SHOT_LOOKS = LOOKS.filter((look) => look.theme === 'light')

/** The paper list and its editor (/exam-sim/profiles). */
async function papers(page: Page, look: Look) {
  await prepare(page, look)
  await mock(page)
  await page.goto('/exam-sim/profiles')
  await applyLook(page, look)
  if (look.rtl) await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')

  const studio = page.getByTestId('exam-profiles-studio')
  await expect(studio).toBeVisible({ timeout: 60_000 })
  // The paper row, the disclaimer and the preset cards are all real copy, not keys.
  await expect(studio).not.toContainText('exam.')
  // Each row shows the name that matches the interface language.
  await expect(studio).toContainText(look.rtl ? 'ورقة القراءة العربية' : 'Arabic reading paper')
  expect(await fitsViewport(page)).toBe(true)
  await page.screenshot({ path: shotPath('exam-papers', 'list', look), fullPage: true })
}

/** One running sitting (/exam-sim/sitting?attempt=1) with a saved answer. */
async function sitting(page: Page, look: Look) {
  await prepare(page, look)
  await mock(page)
  await page.goto('/exam-sim/sitting?attempt=1')
  await applyLook(page, look)
  if (look.rtl) await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')

  const sitting = page.getByTestId('exam-sitting')
  await expect(sitting).toBeVisible({ timeout: 60_000 })
  // The countdown runs off the server's end instant.
  await expect(page.getByRole('timer')).toHaveText(/\d{2}:\d{2}/)
  await expect(sitting).not.toContainText('exam.')
  // Answering the first question saves it through PATCH and says so.
  await sitting.getByRole('radio').first().check()
  await expect(sitting).toContainText(look.rtl ? 'محفوظة' : 'Saved')
  expect(await fitsViewport(page)).toBe(true)
  await page.screenshot({ path: shotPath('exam-sitting', 'running', look), fullPage: true })
}

/** The result of a closed sitting (/exam-sim/sitting?attempt=2). */
async function result(page: Page, look: Look) {
  await prepare(page, look)
  await mock(page)
  await page.goto('/exam-sim/sitting?attempt=2')
  await applyLook(page, look)

  const result = page.getByTestId('exam-result')
  await expect(result).toBeVisible({ timeout: 60_000 })
  await expect(result).toContainText('67%')
  await expect(result).toContainText(look.rtl ? 'ناجح' : 'Pass')
  await expect(result).not.toContainText('exam.')
  expect(await fitsViewport(page)).toBe(true)
  await page.screenshot({ path: shotPath('exam-sitting', 'result', look), fullPage: true })
}

// Bisect probe: the papers page was throwing on an array read I could not name. With no profile
// rows the studio still renders its header, presets and empty state, so a pass here means the
// missing array is in the row, and a failure means it is above it.
test('exam papers page with an empty list (probe)', async ({ page }) => {
  const look = SHOT_LOOKS[0]!
  await applyViewport(page, look)
  await prepare(page, look)
  await mock(page, { emptyProfiles: true })
  await page.goto('/exam-sim/profiles')
  await applyLook(page, look)
  await expect(page.getByTestId('exam-profiles-studio')).toBeVisible({ timeout: 60_000 })
})

for (const look of SHOT_LOOKS) {
  const label = look.rtl ? 'ar' : 'en'

  test(`exam papers list and editor (${label})`, async ({ page }) => {
    await applyViewport(page, look)
    await papers(page, look)
  })

  test(`exam sitting (${label})`, async ({ page }) => {
    await applyViewport(page, look)
    await sitting(page, look)
  })

  test(`exam result (${label})`, async ({ page }) => {
    await applyViewport(page, look)
    await result(page, look)
  })
}

// The phone pass: the same three screens at 360 in all four looks. A paper list, a sitting with its
// section map and a result are this section's screens and none of them had been looked at on a
// phone. A page that fits while being unreadable still passes fitsViewport, so the shots are opened
// and read, not just asserted.
for (const look of PHONE_LOOKS) {
  const label = `${look.rtl ? 'ar' : 'en'}, ${look.theme}, ${look.width}px`

  test(`exam papers list and editor at phone width (${label})`, async ({ page }) => {
    await applyViewport(page, look)
    await papers(page, look)
  })

  test(`exam sitting at phone width (${label})`, async ({ page }) => {
    await applyViewport(page, look)
    await sitting(page, look)
  })

  test(`exam result at phone width (${label})`, async ({ page }) => {
    await applyViewport(page, look)
    await result(page, look)
  })
}
