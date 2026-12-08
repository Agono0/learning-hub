/**
 * Browser harness for `/courses/lesson`, the reader. Two things are checked here and nothing else:
 * the header says where the lesson sits ("Lesson 3 of 12"), and the reflection field says whether the
 * answer reached the server. `?state=saved` types an answer and leaves the field, which is the save the
 * page did not have.
 *
 * The fetch below answers the two endpoints the page uses; everything else is the real component.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { LayoutTree, setHarnessPathname } from './layout-tree'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import LessonPage from '../app/courses/lesson/page'
import '../app/courses/courses-lane-catalogs'

const params = new URLSearchParams(window.location.search)
const lang = params.get('lang') === 'ar' ? 'ar' : 'en'
const state = params.get('state') === 'saved' ? 'saved' : 'reader'

document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
window.localStorage.setItem('language.locale', JSON.stringify(lang))

const view = {
  lesson: {
    id: 1,
    unitId: 1,
    title: lang === 'ar' ? 'أثر الاختبار المسبق' : 'The Pretesting Effect',
    type: 'concept',
    estMinutes: 12,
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
      reflection: [
        lang === 'ar'
          ? 'أين خمّنت قبل أن تعرف في آخر أسبوع؟'
          : 'Where did you guess before you knew, in the last week?',
      ],
    },
  },
  course: {
    id: 1,
    title: lang === 'ar' ? 'أساسيات علم التعلم' : 'Learning Science Essentials',
    emoji: '📘',
    language: lang,
  },
  module: { id: 1, title: lang === 'ar' ? 'الاسترجاع والاختبار' : 'Retrieval and testing' },
  position: { index: 3, total: 12 },
  status: 'in_progress',
  locked: false,
  exercises: [],
  progress: null,
  prevLessonId: 2,
  nextLessonId: 4,
  neighbours: {
    prev: { id: 2, title: lang === 'ar' ? 'الدرس 2' : 'Lesson 2' },
    next: { id: 4, title: lang === 'ar' ? 'الدرس 4' : 'Lesson 4' },
  },
  courseProgress: { completed: 2, total: 12 },
  track: Array.from({ length: 12 }, (_, i) => ({
    id: i + 1,
    title: lang === 'ar' ? `الدرس ${i + 1}` : `Lesson ${i + 1}`,
    status: i < 2 ? 'completed' : 'not_started',
    current: i === 2,
  })),
  exam: { questions: 20, passScore: 0.8, minutes: 30, attempts: 0, bestScore: null },
}

/** The reflections the fixture server holds for lesson 1, and every request the page made. */
let savedReflections: string[] | null = null
const calls: { method: string; path: string; body: unknown; status: number }[] = []
;(window as unknown as { lessonHarness: unknown }).lessonHarness = {
  calls: () => calls,
  reflections: () => savedReflections,
}
const asJson = (body: unknown, status: number, method: string, path: string, sent?: unknown) => {
  calls.push({ method, path, body: sent, status })
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

window.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === 'string' ? input : input.toString()
  const method = (init?.method ?? 'GET').toUpperCase()
  const path = url.split('?')[0]!
  if (path.startsWith('/api/curriculum/lessons/')) {
    if (method === 'POST') {
      const sent = init?.body ? JSON.parse(String(init.body)) : undefined
      // Only a reflect that carries an array of strings is a save. Anything else is refused, so a
      // page that sends the wrong action or an empty body does not get a "saved" it did not earn.
      if (
        sent?.action === 'reflect' &&
        Array.isArray(sent.reflections) &&
        sent.reflections.every((r: unknown) => typeof r === 'string')
      ) {
        savedReflections = sent.reflections
        return asJson({ ok: true, status: 'saved' }, 200, method, path, sent)
      }
      // The reader also posts `start` on mount and `complete` from its last section
      // (app/courses/lesson/page.tsx:53, :207). Neither carries a reflection, so neither may touch
      // the store, but both are real actions the page sends and a 400 for them logged a console
      // error on every run of the reflection spec.
      if (sent?.action === 'start' || sent?.action === 'complete') {
        return asJson({ ok: true }, 200, method, path, sent)
      }
      return asJson({ error: 'unsupported lesson action' }, 400, method, path, sent)
    }
    // The next read returns what was saved, the way the route does.
    const progress = savedReflections
      ? { ...(view.progress ?? {}), reflections: savedReflections }
      : view.progress
    return asJson({ ...view, progress }, 200, method, path)
  }
  if (url.includes('/discussion')) {
    // The lesson page mounts the discussion panel under the reader; it needs a viewer and an empty list.
    return new Response(
      JSON.stringify({
        ok: true,
        viewer: { actorId: 'me', teacher: false, enrolled: false },
        questions: [],
        count: 0,
        showsSearch: false,
        unanswered: null,
        reports: null,
        appeals: null,
      }),
      { headers: { 'content-type': 'application/json' } },
    )
  }
  return new Response(JSON.stringify({ ok: true }), {
    headers: { 'content-type': 'application/json' },
  })
}) as typeof window.fetch

const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })

// The route this entry stands in for, so the shell highlights it (#8002).
setHarnessPathname('/courses/lesson')
createRoot(document.getElementById('root')!).render(
  <LayoutTree>
    <div className="mx-auto w-[390px]">
      <LessonPage />
    </div>
  </LayoutTree>,
)

if (state === 'saved') {
  // The save happens on blur, so the shot types an answer and leaves the field the way a learner does.
  window.setTimeout(() => {
    const field = document.querySelector<HTMLTextAreaElement>('textarea')
    if (!field) return
    field.focus()
    field.value = 'I guessed the answer on a quiz before studying and it stuck.'
    field.dispatchEvent(new Event('input', { bubbles: true }))
    field.blur()
  }, 600)
}
