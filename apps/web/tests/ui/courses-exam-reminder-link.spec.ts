import { expect, test, type Page } from '@playwright/test'

/**
 * NTI-124, at the level a learner meets it: an exam reminder opens the exam
 * itself (`/courses/exam?id=<courseId>&exam=<examId>`).
 *
 * The API is mocked in the browser, so this shows the real client UI over
 * fixture data. What the link looks like is covered in core
 * (`packages/core/tests/notifications.test.ts`); this file covers what the
 * page does with it: the highlight, the scroll, and the honest fallback when
 * the reminder points at an exam this course does not have.
 */

const COURSE_ID = 3
const EXAM_ID = 7

const exercises = Array.from({ length: 8 }, (_, i) => ({
  type: 'mcq',
  prompt: `Question ${i + 1}: which option is right?`,
  options: ['The right one', 'A wrong one'],
  answer: 0,
}))

const exam = {
  exercises,
  passScore: 0.8,
  minutes: 30,
  bestScore: null,
  attempts: 0,
}

async function mockExam(page: Page, examIds: number[]) {
  await page.route(`**/api/curriculum/courses/${COURSE_ID}/exam`, (route) =>
    route.fulfill({ json: { ...exam, examIds } }),
  )
}

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => {
    window.localStorage.setItem('lh-onboarding-dismissed', '1')
  })
})

test('a reminder for this course exam highlights it and puts it in view', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await mockExam(page, [EXAM_ID])

  await page.goto(`/courses/exam?id=${COURSE_ID}&exam=${EXAM_ID}`)

  const header = page.getByTestId('exam-header')
  await expect(header).toBeVisible({ timeout: 60_000 })
  await expect(header).toHaveAttribute('data-highlighted', 'true')
  await expect(header).toHaveClass(/ring-2/)
  // The learner lands on the exam, not above it: the highlighted header is in view.
  await expect(header).toBeInViewport()

  // Nothing tells them they are in the wrong place.
  await expect(page.getByText('That exam is not on this page')).toHaveCount(0)
  // The exam itself is still the page they came for.
  await expect(page.getByRole('heading', { name: 'Final exam' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Submit exam' })).toBeVisible()
})

test('a reminder for a different exam says so and offers the course', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await mockExam(page, [9])

  await page.goto(`/courses/exam?id=${COURSE_ID}&exam=${EXAM_ID}`)

  // The callout, not just its title: the title alone does not name the exam.
  const notice = page
    .locator('[role="status"]')
    .filter({ hasText: 'That exam is not on this page' })
  await expect(notice).toBeVisible({ timeout: 60_000 })
  await expect(notice).toContainText(`The reminder pointed at exam ${EXAM_ID}`)
  await expect(page.getByTestId('exam-header')).toHaveAttribute('data-highlighted', 'false')
  await expect(page.getByTestId('exam-header')).not.toHaveClass(/ring-2/)

  // The course view the link used to open is one click away, and it goes there.
  const courseLink = page.getByRole('link', { name: 'Open the course' })
  await expect(courseLink).toBeVisible()
  await expect(courseLink).toHaveAttribute('href', `/courses/course?id=${COURSE_ID}`)
  await courseLink.click()
  await expect(page).toHaveURL(new RegExp(`/courses/course\\?id=${COURSE_ID}$`))
})

test('a course with no scheduled exam rows treats the reminder as a mismatch', async ({ page }) => {
  await mockExam(page, [])

  await page.goto(`/courses/exam?id=${COURSE_ID}&exam=${EXAM_ID}`)

  await expect(
    page.locator('[role="status"]').filter({ hasText: 'That exam is not on this page' }),
  ).toBeVisible({ timeout: 60_000 })
  await expect(page.getByTestId('exam-header')).toHaveAttribute('data-highlighted', 'false')
})

test('without the exam param the page is the plain course exam', async ({ page }) => {
  await mockExam(page, [EXAM_ID])

  await page.goto(`/courses/exam?id=${COURSE_ID}`)

  const header = page.getByTestId('exam-header')
  await expect(header).toBeVisible({ timeout: 60_000 })
  await expect(header).toHaveAttribute('data-highlighted', 'false')
  await expect(page.getByText('That exam is not on this page')).toHaveCount(0)
})
