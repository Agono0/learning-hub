/**
 * `/courses/lesson` completes for a learner who answers a prompt other than the first (#2304).
 *
 * The reflection setter wrote straight into `next[i]`, so answering the second prompt before the
 * first left index 0 as a hole. `JSON.stringify` turns a hole into `null`, the handler's schema
 * (`z.array(z.string().max(5000))`) refuses it, and the 400 arrives before `completeLesson` runs -
 * so the lesson never completed. The blur save did not repair it because it never calls the setter.
 *
 * This test answers the second prompt only, on purpose: a test that fills the first prompt produces
 * a dense array on the broken code too and would pass either way.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en as coursesCopy } from '@learning-hub/core/i18n/catalogs/lanes/courses-learner'

const VIEW = {
  lesson: {
    id: 7,
    title: 'Photosynthesis',
    type: 'theory',
    estMinutes: 10,
    objective: 'Explain where the oxygen comes from',
    content: {
      body: '',
      reflection: ['Why does a plant need light?', 'How would you explain it to a friend?'],
    },
  },
  course: { id: 3, title: 'Biology', emoji: '🌱', language: 'en' },
  module: { title: 'Plants' },
  exercises: [],
  status: 'in_progress',
  locked: false,
  position: { index: 1, total: 4 },
  progress: { reflections: null },
  prevLessonId: null,
  nextLessonId: null,
  neighbours: { prev: null, next: null },
  courseProgress: { completed: 1, total: 4 },
  track: [{ id: 7, title: 'Photosynthesis', status: 'in_progress', current: true }],
  exam: null,
}

const lessonAction = vi.fn(
  async (_id: number, body: { action: string; reflections?: string[] }) => {
    // What the wire does to the payload: JSON.stringify writes a hole as null.
    const wire =
      body.reflections === undefined ? undefined : JSON.parse(JSON.stringify(body.reflections))
    if (body.action === 'complete' && (wire ?? []).some((r: unknown) => typeof r !== 'string')) {
      throw new Error('HTTP 400: reflections.0 expected string, received null')
    }
    return { ok: true as const, xpEarned: 10, nextLessonId: null }
  },
)

vi.mock('../../src/lib/curriculum-api', () => ({
  curriculumApi: {
    lesson: vi.fn(async () => VIEW),
    lessonAction: (id: number, body: { action: string; reflections?: string[] }) =>
      lessonAction(id, body),
  },
  curriculumKeys: {
    all: ['curriculum'],
    lesson: (id: number) => ['curriculum', 'lesson', id],
  },
}))
vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams('id=7'),
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {}, prefetch: () => {} }),
  usePathname: () => '/courses/lesson',
}))

import LessonPage from '../../app/courses/lesson/page'

function reflectionBox(question: string): HTMLTextAreaElement {
  const label = Array.from(document.querySelectorAll('label')).find((l) =>
    (l.textContent ?? '').includes(question),
  )
  const box = label?.querySelector('textarea')
  if (!box) throw new Error(`no reflection box for ${question}`)
  return box
}

afterEach(cleanup)

describe('/courses/lesson completion', () => {
  it('completes when the learner answers the second prompt and skips the first', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <LessonPage />
      </QueryClientProvider>,
    )

    expect(await screen.findByText('How would you explain it to a friend?')).toBeTruthy()

    fireEvent.change(reflectionBox('How would you explain it to a friend?'), {
      target: { value: 'It takes light, water and air and makes sugar.' },
    })
    fireEvent.click(screen.getByText(coursesCopy['cls.lesson.markComplete']!).closest('button')!)

    await waitFor(() => {
      expect(lessonAction.mock.calls.some((c) => c[1].action === 'complete')).toBe(true)
    })
    const complete = lessonAction.mock.calls.find((c) => c[1].action === 'complete')!
    expect(complete[1].reflections).toEqual(['', 'It takes light, water and air and makes sugar.'])
    // And the write lands: the page shows the completion it was told about.
    expect(
      await screen.findByText(coursesCopy['cls.lesson.completeXp']!.replace('{xp}', '10')),
    ).toBeTruthy()
  })
})
