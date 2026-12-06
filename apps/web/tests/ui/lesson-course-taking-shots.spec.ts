import { expect, test, type Page } from '@playwright/test'
import { applyViewport, type Look, prepare, shotPath } from './studios-shots-helpers'

/**
 * The course-taking screen at the level a learner meets it: the lesson with its course track and
 * progress, the next step, and the final exam entry. The lesson API is mocked in the browser, so
 * this is the real page over fixture data. Frames go to ui-screenshots/ with the other UI shots,
 * which CI uploads as the ui-shots artifact.
 */

const LESSON_ID = 3
const COURSE_ID = 1
const TOTAL = 12

const LOOKS: { name: string; look: Look; lang: 'en' | 'ar' }[] = [
  { name: 'lesson-en', look: { theme: 'light', rtl: false }, lang: 'en' },
  { name: 'lesson-ar', look: { theme: 'light', rtl: true }, lang: 'ar' },
  { name: 'lesson-en', look: { theme: 'light', rtl: false, width: 360 }, lang: 'en' },
  { name: 'lesson-ar', look: { theme: 'light', rtl: true, width: 360 }, lang: 'ar' },
]

function lessonView(lang: 'en' | 'ar') {
  const lessonTitle = (n: number) => (lang === 'ar' ? `الدرس ${n}` : `Lesson ${n}`)
  return {
    lesson: {
      id: LESSON_ID,
      unitId: 1,
      title: lang === 'ar' ? 'أثر الاختبار المسبق' : 'The pretesting effect',
      type: 'concept',
      estMinutes: 12,
      order: 2,
      objective:
        lang === 'ar'
          ? 'تفهم لماذا يفيد التخمين قبل القراءة.'
          : 'Understand why guessing before reading helps.',
      content: {
        body: '',
        summary:
          lang === 'ar'
            ? 'محاولة الإجابة قبل أن تتعلم الإجابة تحسّن ما تتذكره.'
            : 'Trying to answer a question before you are taught the answer improves how much you remember of it.',
        reflection: [],
        cardIds: [],
      },
    },
    course: {
      id: COURSE_ID,
      title: lang === 'ar' ? 'أساسيات علم التعلم' : 'Learning Science Essentials',
      emoji: null,
      language: lang,
    },
    module: { id: 1, title: lang === 'ar' ? 'الاسترجاع والاختبار' : 'Retrieval and testing' },
    position: { index: 3, total: TOTAL },
    status: 'in_progress',
    locked: false,
    exercises: [],
    progress: null,
    prevLessonId: 2,
    nextLessonId: 4,
    neighbours: {
      prev: { id: 2, title: lessonTitle(2) },
      next: { id: 4, title: lessonTitle(4) },
    },
    courseProgress: { completed: 2, total: TOTAL },
    track: Array.from({ length: TOTAL }, (_, i) => ({
      id: i + 1,
      title: lessonTitle(i + 1),
      status: i < 2 ? 'completed' : 'not_started',
      current: i === 2,
    })),
    exam: { questions: 20, passScore: 0.8, minutes: 30, attempts: 0, bestScore: null },
  }
}

async function mockLesson(page: Page, lang: 'en' | 'ar') {
  await page.route(`**/api/curriculum/lessons/${LESSON_ID}**`, (route) => {
    if (route.request().method() !== 'GET') {
      return route.fulfill({ json: { ok: true, status: 'in_progress', xpEarned: 0 } })
    }
    return route.fulfill({ json: { ...lessonView(lang), exercises: [] } })
  })
}

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => {
    window.localStorage.setItem('lh-onboarding-dismissed', '1')
  })
})

for (const { name, look, lang } of LOOKS) {
  test(`the lesson track, next step and exam entry (${name}, ${look.rtl ? 'rtl' : 'ltr'}, ${look.width ?? 1280}px)`, async ({
    page,
  }) => {
    await prepare(page, look)
    await applyViewport(page, look)
    await mockLesson(page, lang)
    await page.goto(`/courses/lesson?id=${LESSON_ID}`)

    const title = lang === 'ar' ? 'أثر الاختبار المسبق' : 'The pretesting effect'
    await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible({
      timeout: 60_000,
    })

    // The track: one link per lesson of the course, with the current step marked.
    const trackName = lang === 'ar' ? 'دروس هذه الدورة' : 'Lessons in this course'
    const track = page.getByRole('list', { name: trackName })
    await expect(track).toBeVisible()
    await expect(track.getByRole('link')).toHaveCount(TOTAL)
    await expect(track.locator('[aria-current="step"]')).toHaveCount(1)

    // The next step and the exam entry, which leads to the exam page for this course.
    const exam = page.getByRole('link', {
      name: lang === 'ar' ? 'افتح الاختبار النهائي' : 'Open the final exam',
    })
    await expect(exam).toBeVisible()
    await expect(exam).toHaveAttribute('href', `/courses/exam?id=${COURSE_ID}`)

    await page.screenshot({ path: shotPath('course-taking', name, look), fullPage: true })
  })
}
