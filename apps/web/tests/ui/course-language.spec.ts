import { mkdirSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

/**
 * Course lifecycle and language, against the real server and real Chromium (LMS-184).
 *
 * The seeded courses come from the LHCF import path, which is how a course really arrives: one
 * declares Arabic, one declares English, and one deliberately leaves the language out. The run
 * proves the activation path refuses that last one with the field named and accepts it once the
 * document states a language, and then captures the course page in English and Arabic at desktop
 * and phone sizes so the language line and its direction are seen, not assumed. Course changes
 * through the lifecycle route are refused in this build (no verified caller), so the run seeds
 * everything through the author's document.
 */

const shotDir = 'test-results/shots/course-language'
mkdirSync(shotDir, { recursive: true })

const arabicBody = 'استخدم JavaScript لكتابة الدالة، ثم اطبع الناتج.'

const courseDoc = (
  slug: string,
  title: string,
  language?: string,
  body = 'One paragraph of theory.',
) => ({
  lhcf: 1,
  slug,
  title,
  subtitle: 'A short course used to check the language line',
  track: 'Language checks',
  ...(language ? { language } : {}),
  estHours: 1,
  outcomes: ['Say what the course is about'],
  modules: [
    {
      slug: `${slug}-module`,
      title: 'One module',
      lessons: [
        {
          slug: `${slug}-lesson`,
          title: 'One lesson',
          objective: 'Read one short lesson',
          type: 'concept',
          estMinutes: 10,
          summary: 'A short summary.',
          theory: [{ heading: 'The idea', body }],
          exercises: [],
        },
      ],
    },
  ],
})

/** A cookie-authenticated write must say it comes from this origin, as a browser page would. */
const sameOrigin = { 'sec-fetch-site': 'same-origin' }

const importCourse = async (page: Page, doc: unknown) => {
  const res = await page.request.post('/api/curriculum/import', {
    data: { text: JSON.stringify(doc), format: 'json' },
    headers: sameOrigin,
  })
  expect(res.ok()).toBeTruthy()
  const body = (await res.json()) as { ok: boolean; preview: { slug: string } }
  expect(body.ok).toBe(true)
  return body
}

const courseIdBySlug = async (page: Page, slug: string) => {
  const res = await page.request.get('/api/curriculum/courses')
  const body = (await res.json()) as { courses: { id: number; slug: string | null }[] }
  return body.courses.find((course) => course.slug === slug)?.id ?? null
}

const publish = (page: Page, courseId: number) =>
  page.request.post('/api/curriculum/enrolments', {
    data: { action: 'publish', courseId },
    headers: sameOrigin,
  })

const openCourse = async (page: Page, courseId: number, locale: 'en' | 'ar') => {
  await page.addInitScript((lang) => {
    window.localStorage.setItem('language.locale', JSON.stringify(lang))
    window.localStorage.setItem('lh-onboarding-dismissed', '1')
  }, locale)
  await page.goto(`/courses/course?id=${courseId}`)
  await expect(page.getByTestId('course-language').first()).toBeVisible({ timeout: 60_000 })
}

test.describe('course language and publishing', () => {
  test('refuses publish before a language, publishes after it, and shows the line in both languages', async ({
    page,
  }) => {
    await importCourse(page, courseDoc('ui-lang-en', 'English course', 'en'))
    await importCourse(page, courseDoc('ui-lang-ar', 'دورة عربية', 'ar'))
    await importCourse(page, courseDoc('ui-lang-none', 'Course without a language'))

    const unstated = await courseIdBySlug(page, 'ui-lang-none')
    expect(unstated).not.toBeNull()

    const refused = await publish(page, unstated!)
    expect(refused.status()).toBe(400)
    const refusal = (await refused.json()) as { error: string; detail: { field: string } }
    expect(refusal.error).toBe('language_required')
    expect(refusal.detail.field).toBe('language')

    // The language is the course document's, and re-importing the same slug states it in place.
    // The lifecycle route refuses a language change (no verified caller in this build), so the
    // author's document is the only path, which is how a course really gets its language.
    await importCourse(page, courseDoc('ui-lang-none', 'Course without a language', 'en'))
    expect((await publish(page, unstated!)).ok()).toBeTruthy()

    const arabic = await courseIdBySlug(page, 'ui-lang-ar')
    expect(arabic).not.toBeNull()
    expect((await publish(page, arabic!)).ok()).toBeTruthy()

    // English interface, desktop then phone.
    await page.setViewportSize({ width: 1280, height: 900 })
    await openCourse(page, arabic!, 'en')
    await page.screenshot({ path: `${shotDir}/en-desktop.png`, fullPage: true })
    await page.setViewportSize({ width: 390, height: 844 })
    await page.screenshot({ path: `${shotDir}/en-phone.png`, fullPage: true })

    // Arabic interface, desktop then phone: the interface mirrors and the line is Arabic.
    await page.setViewportSize({ width: 1280, height: 900 })
    await openCourse(page, arabic!, 'ar')
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    await page.screenshot({ path: `${shotDir}/ar-desktop.png`, fullPage: true })
    await page.setViewportSize({ width: 390, height: 844 })
    await page.screenshot({ path: `${shotDir}/ar-phone.png`, fullPage: true })
  })
})

test.describe('enrolling in a course written in another language', () => {
  test('states the mismatch on the enrol panel, keeps the enrol action, and enrols', async ({
    page,
  }) => {
    await importCourse(page, courseDoc('ui-lang-enrol-ar', 'دورة للتسجيل', 'ar'))
    await importCourse(page, courseDoc('ui-lang-enrol-en', 'Course to enrol in', 'en'))
    const arabic = await courseIdBySlug(page, 'ui-lang-enrol-ar')
    expect(arabic).not.toBeNull()
    expect((await publish(page, arabic!)).ok()).toBeTruthy()

    await page.setViewportSize({ width: 1280, height: 900 })
    await openCourse(page, arabic!, 'en')

    // The interface stays English while the course is Arabic: the panel's own line appears, the
    // page stays ltr, and the enrol action is still there. The panel line has its own id so the
    // page-level line elsewhere on the page cannot make this ambiguous.
    const enrolLine = page.getByTestId('enrol-language')
    await expect(enrolLine).toBeVisible()
    await expect(enrolLine).toContainText('Language')
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')
    const enrolButton = page.getByRole('button', { name: /Enrol|Request to enrol/ }).first()
    await expect(enrolButton).toBeEnabled()
    await page.screenshot({ path: `${shotDir}/en-desktop-enrol-mismatch.png`, fullPage: true })
    await enrolButton.click()
    await expect(page.getByText(/enrolled|You are enrolled/i).first()).toBeVisible({
      timeout: 30_000,
    })
  })
})

test.describe('filtering the catalogue by language', () => {
  test('states the hidden count and keeps the order of what it shows', async ({ page }) => {
    await importCourse(page, courseDoc('ui-lang-cat-ar', 'دورة في الكتالوج', 'ar'))
    await importCourse(page, courseDoc('ui-lang-cat-en', 'Catalogue course', 'en'))
    await page.addInitScript(() => {
      window.localStorage.setItem('language.locale', JSON.stringify('en'))
      window.localStorage.setItem('lh-onboarding-dismissed', '1')
    })
    await page.goto('/courses')
    const titles = page.locator('a[href^="/courses/course?id="]')
    await expect(titles.first()).toBeVisible({ timeout: 60_000 })
    const before = await titles.evaluateAll((nodes) =>
      nodes.map((node) => (node.textContent ?? '').trim()).filter(Boolean),
    )
    const excludedBefore = await page.getByTestId('language-excluded').innerText()
    expect(excludedBefore).toMatch(/Showing every course/i)

    await page.getByLabel('Language', { exact: true }).selectOption('ar')
    await expect(page.getByTestId('language-excluded')).toContainText(/\d+/)
    const excludedText = await page.getByTestId('language-excluded').innerText()
    const hidden = Number(excludedText.replace(/\D+/g, ''))
    expect(hidden).toBeGreaterThan(0)

    const after = await titles.evaluateAll((nodes) =>
      nodes.map((node) => (node.textContent ?? '').trim()).filter(Boolean),
    )
    // Every course still shown was shown before, in the same relative order.
    const kept = before.filter((title) => after.includes(title))
    expect(after).toEqual(kept)
    await page.screenshot({ path: `${shotDir}/en-desktop-catalogue-filter.png`, fullPage: true })
  })
})

test.describe('a lesson written in another language than the interface', () => {
  test('takes its direction from its own script, keeps the author text, and leaves the labels English', async ({
    page,
  }) => {
    await importCourse(page, courseDoc('ui-lang-lesson-ar', 'درس عربي', 'ar', arabicBody))
    const courseId = await courseIdBySlug(page, 'ui-lang-lesson-ar')
    expect(courseId).not.toBeNull()
    expect((await publish(page, courseId!)).ok()).toBeTruthy()

    const overview = await page.request.get(`/api/curriculum/courses/${courseId}`)
    const body = (await overview.json()) as {
      modules: { lessons: { id: number }[] }[]
    }
    const lessonId = body.modules[0]?.lessons[0]?.id
    expect(lessonId).toBeDefined()

    await page.addInitScript(() => {
      window.localStorage.setItem('language.locale', JSON.stringify('en'))
      window.localStorage.setItem('lh-onboarding-dismissed', '1')
    })
    await page.goto(`/courses/lesson?id=${lessonId}`)
    const theory = page.getByTestId('theory-body').first()
    await expect(theory).toBeVisible({ timeout: 60_000 })
    await expect(theory).toHaveAttribute('dir', 'rtl')
    // The author's text is rendered as written, including the Latin run inside it.
    await expect(theory).toContainText(arabicBody)
    // The interface around it stays English and left to right.
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')
    await expect(page.getByRole('heading', { name: 'The idea' })).toBeVisible()
    // The declared course language is what `lang` carries; nothing is inferred from direction.
    await expect(theory).toHaveAttribute('lang', 'ar')
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.screenshot({ path: `${shotDir}/en-desktop-lesson-arabic.png`, fullPage: true })
    await page.setViewportSize({ width: 390, height: 844 })
    await page.screenshot({ path: `${shotDir}/en-phone-lesson-arabic.png`, fullPage: true })
  })
})
