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
  course: { id: 1, title: lang === 'ar' ? 'أساسيات علم التعلم' : 'Learning Science Essentials', emoji: '📘', language: lang },
  module: { id: 1, title: lang === 'ar' ? 'الاسترجاع والاختبار' : 'Retrieval and testing' },
  position: { index: 3, total: 12 },
  status: 'in_progress',
  locked: false,
  exercises: [],
  progress: null,
  prevLessonId: 2,
  nextLessonId: 4,
}

window.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === 'string' ? input : input.toString()
  if (url.startsWith('/api/curriculum/lessons/')) {
    if (init?.method === 'POST') {
      return new Response(JSON.stringify({ ok: true, status: 'saved' }), {
        headers: { 'content-type': 'application/json' },
      })
    }
    return new Response(JSON.stringify(view), { headers: { 'content-type': 'application/json' } })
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
  return new Response(JSON.stringify({ ok: true }), { headers: { 'content-type': 'application/json' } })
}) as typeof window.fetch

const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })

createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={qc}>
    <div className="mx-auto w-[390px]">
      <LessonPage />
    </div>
  </QueryClientProvider>,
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
