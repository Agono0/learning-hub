import { expect, test, type Page } from '@playwright/test'

/** Real UI, mocked API fixtures. Not a live FSRS or persistence proof. */
const fixture = {
  ok: true,
  title: 'Fixture: Biology final',
  plan: {
    exam: '2027-01-20T23:59:59.000Z',
    from: '2027-01-06',
    targetRecall: 0.85,
    days: [
      {
        date: '2027-01-06',
        rest: false,
        meanExamRecallAfter: 0.8,
        reviews: [
          {
            cardId: 31,
            deckId: 2,
            deck: 'Fixture: Biology',
            label: 'Cell respiration',
            recallBefore: 0.5,
            examRecallAfter: 0.85,
            gain: 0.35,
            nth: 1,
          },
          {
            cardId: 32,
            deckId: 2,
            deck: 'Fixture: Biology',
            label: 'Photosynthesis',
            recallBefore: 0.6,
            examRecallAfter: 0.85,
            gain: 0.25,
            nth: 1,
          },
        ],
      },
      { date: '2027-01-07', rest: true, meanExamRecallAfter: 0.8, reviews: [] },
      ...Array.from({ length: 12 }, (_, i) => {
        const date = new Date(Date.UTC(2027, 0, 8 + i))
        return {
          date: date.toISOString().slice(0, 10),
          rest: date.getUTCDay() === 4,
          meanExamRecallAfter: 0.8,
          reviews: [],
        }
      }),
    ],
    summary: {
      studyDays: 12,
      restDays: 2,
      plannedReviews: 2,
      distinctCards: 2,
      baseline: 0.6,
      planned: 0.8,
      belowTarget: 1,
      seenCards: 2,
      unseenCards: 1,
      capacityBound: false,
      truncated: false,
      consideredCards: 2,
    },
    confidence: { level: 'low', reason: 'Fixture history only.' },
    options: { perDay: 30, minGain: 0.01, maxReviewsPerCard: 3, maxCards: 4000, restWeekdays: [4] },
    expired: false,
    assumptions: [
      'Fixture model estimates are not validated exam scores. Following the plan means doing real reviews yourself.',
    ],
  },
}

async function setup(page: Page, failSave = false) {
  const reads: string[] = []
  const writes: { path: string; body: unknown }[] = []
  await page.addInitScript(() => localStorage.setItem('lh-onboarding-dismissed', '1'))
  await page.route('**/api/readiness**', (r) =>
    r.fulfill({
      json: {
        ok: true,
        exams: [{ id: 7, title: 'Fixture: Biology final', date: '2027-01-20', courseId: 4 }],
      },
    }),
  )
  await page.route('**/api/decks', (r) =>
    r.fulfill({
      json: {
        decks: [
          { id: 2, name: 'Fixture: Biology' },
          { id: 8, name: 'Fixture: Chemistry' },
        ],
      },
    }),
  )
  await page.route('**/api/curriculum/courses', (r) =>
    r.fulfill({ json: { courses: [{ id: 4, title: 'Fixture: Biology course' }] } }),
  )
  await page.route('**/api/exam-prep?**', (r) => {
    reads.push(r.request().url())
    return r.fulfill({ json: fixture })
  })
  for (const path of ['/api/study-plan', '/api/curriculum/exam']) {
    await page.route(`**${path}`, (r) => {
      if (r.request().method() !== 'POST') return r.fulfill({ json: {} })
      writes.push({ path, body: r.request().postDataJSON() })
      return failSave
        ? r.abort('failed')
        : r.fulfill({
            json: path.endsWith('/exam') ? { ok: true, exam: { id: 10 } } : { ok: true },
          })
    })
  }
  await page.goto('/exam-prep')
  await expect(page.getByTestId('guided-exam-prep')).toBeVisible()
  return { reads, writes }
}

async function preview(page: Page, saved = true) {
  if (saved) await page.getByLabel('Use a saved exam').selectOption('7')
  else {
    await page.getByLabel('Exam title', { exact: true }).fill('New biology deadline')
    await page.getByLabel('Exam date', { exact: true }).fill('2027-01-20')
    await page.getByLabel('Course for this deadline (optional)').selectOption('4')
  }
  await page.getByRole('button', { name: 'Continue', exact: true }).click()
  await page.getByLabel('Fixture: Biology', { exact: true }).check()
  await page.getByRole('button', { name: 'Continue', exact: true }).click()
  await page.getByLabel('Thu', { exact: true }).check()
  await page.getByRole('button', { name: 'Build preview', exact: true }).click()
  await expect(page.getByTestId('prep-summary')).toBeVisible()
  await expect(page.getByTestId('prep-summary')).toContainText('14 days before the exam')
  await expect(page.getByTestId('prep-day')).toHaveCount(14)
}

test('exact materials, canonical review link, no autosave, explicit template replacement', async ({
  page,
}) => {
  const state = await setup(page)
  await page.getByLabel('Use a saved exam').selectOption('7')
  await page.getByRole('button', { name: 'Continue', exact: true }).click()
  await page.getByRole('button', { name: 'Continue', exact: true }).click()
  await expect(
    page
      .getByTestId('guided-exam-prep')
      .getByRole('alert')
      .filter({ hasText: 'Choose at least one deck' }),
  ).toContainText('Choose at least one deck')
  expect(state.reads).toHaveLength(0)
  await page.getByLabel('Fixture: Biology', { exact: true }).check()
  await page.getByRole('button', { name: 'Continue', exact: true }).click()
  await page.getByLabel('Thu', { exact: true }).check()
  await page.getByRole('button', { name: 'Build preview', exact: true }).click()
  await expect(page.getByTestId('prep-summary')).toBeVisible()
  await expect(page.getByTestId('prep-summary')).toContainText('14 days before the exam')
  await expect(page.getByTestId('prep-day')).toHaveCount(14)
  const query = new URL(state.reads[0]!).searchParams
  expect(query.get('deckIds')).toBe('2')
  expect(query.get('examId')).toBe('7')
  expect(query.get('rest')).toBe('4')
  expect(query.has('courseId')).toBe(false)
  await expect(
    page.getByRole('link', { name: 'Study first planned day', exact: false }),
  ).toHaveAttribute('href', '/review?cardIds=31,32')
  expect(state.writes).toHaveLength(0)
  await expect(page.getByText('ALL active courses', { exact: false })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Save exam deadline', exact: true })).toHaveCount(0)
  await page.getByLabel('Total study minutes per week').fill('240')
  await page.getByLabel('Weekly template rest day').selectOption('6')
  await page.getByRole('button', { name: 'Review weekly template change' }).click()
  expect(state.writes).toHaveLength(0)
  await page.getByRole('button', { name: 'Cancel', exact: true }).click()
  expect(state.writes).toHaveLength(0)
  await page.getByRole('button', { name: 'Review weekly template change' }).click()
  await page.getByRole('button', { name: 'Replace weekly template', exact: true }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Weekly template saved' })).toContainText(
    'Weekly template saved',
  )
  expect(state.writes).toEqual([
    { path: '/api/study-plan', body: { weeklyMinutes: 240, restDay: 6 } },
  ])
  await expect(
    page.getByRole('button', { name: 'Replace weekly template', exact: true }),
  ).toHaveCount(0)
})

test('new deadline saves only on request, reuses its ID after Back', async ({ page }) => {
  const state = await setup(page)
  await preview(page, false)
  expect(state.writes).toHaveLength(0)
  await expect(
    page.getByText("This preview's new deadline is not saved yet", { exact: false }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Save exam deadline', exact: true }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Exam deadline saved' })).toContainText(
    'Exam deadline saved',
  )
  expect(state.writes).toEqual([
    {
      path: '/api/curriculum/exam',
      body: { action: 'set', title: 'New biology deadline', date: '2027-01-20', courseId: 4 },
    },
  ])
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await expect(page.getByTestId('prep-summary')).toHaveCount(0)
  await page.getByRole('button', { name: 'Build preview', exact: true }).click()
  await expect(page.getByTestId('prep-summary')).toBeVisible()
  await expect(page.getByTestId('prep-summary')).toContainText('14 days before the exam')
  await expect(page.getByTestId('prep-day')).toHaveCount(14)
  expect(new URL(state.reads.at(-1)!).searchParams.get('examId')).toBe('10')
  await expect(page.getByRole('button', { name: 'Save exam deadline', exact: true })).toHaveCount(0)
})

test('uncertain insert response is not retried blindly', async ({ page }) => {
  const state = await setup(page, true)
  await preview(page, false)
  await page.getByRole('button', { name: 'Save exam deadline', exact: true }).click()
  await expect(
    page
      .getByTestId('guided-exam-prep')
      .getByRole('alert')
      .filter({ hasText: 'could not be confirmed' }),
  ).toContainText('could not be confirmed')
  await expect(page.getByRole('button', { name: 'Save exam deadline', exact: true })).toBeDisabled()
  expect(state.writes).toHaveLength(1)
})

for (const theme of ['light', 'dark'] as const) {
  test(`fixture guided flow remains readable on narrow ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' })
    await page.addInitScript((t) => localStorage.setItem('lh-theme', t), theme)
    await setup(page)
    await page.evaluate((t) => {
      document.documentElement.classList.toggle('dark', t === 'dark')
      document.documentElement.dataset.theme = 'atelier'
    }, theme)
    await preview(page)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    ).toBeLessThanOrEqual(1)
    await page.screenshot({ path: `ui-screenshots/guided-fixture-${theme}.png`, fullPage: true })
    await page.getByRole('button', { name: 'Back', exact: true }).click()
    await expect(page.getByTestId('prep-summary')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Build preview', exact: true })).toBeVisible()
  })
}
