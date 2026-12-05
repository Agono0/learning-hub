/**
 * Browser harness for the Teaching card on a course page (LMS-205), used to check the fix for the
 * collapsed label: at 390 the two text fields' labels stacked one character per line behind the
 * Role select and the Add a teacher button.
 *
 *   ?state=unrecorded   no teaching line yet, the form is the whole card (the reported state)
 *   ?state=long-name    two teachers with long names, then the form (real content, narrow width)
 *
 * The card is mounted the way the course page mounts it: the real component, inside a Panel, at the
 * page's own padding.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { registerCatalog } from '@learning-hub/core/i18n'
import { ar as arL9 } from '@learning-hub/core/i18n/catalogs/lanes/l9-courses-social.ar'
import { CourseTeachingLine } from '../src/components/CourseTeachingLine'

const params = new URLSearchParams(window.location.search)
const state = params.get('state') ?? 'unrecorded'
const lang = params.get('lang') === 'ar' ? 'ar' : 'en'

document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'
if (lang === 'ar') registerCatalog('ar', arL9)
document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'

const unrecorded = {
  ok: true,
  line: { recorded: false, unstaffed: false, current: [], departed: [] },
  audit: [],
  canManage: true,
}

const longName = {
  ok: true,
  line: {
    recorded: true,
    unstaffed: false,
    current: [
      {
        teacherId: 'teacher-1',
        name: lang === 'ar' ? 'د. عبد الرحمن محمد السيد' : 'Dr Abdelrhman Mohamed Elsayed',
        role: 'owner',
      },
      {
        teacherId: 'teacher-2',
        name: lang === 'ar' ? 'أ. نورهان عبد العظيم' : 'Nourhan Abdelazim Ibrahim',
        role: 'co_teacher',
      },
    ],
    departed: [],
  },
  audit: [],
  canManage: true,
}

const realFetch = window.fetch.bind(window)
window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  if (!url.includes('/api/curriculum/teaching')) return realFetch(input as RequestInfo, init)
  const body = state === 'long-name' ? longName : unrecorded
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })
}

const client = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
})

createRoot(document.getElementById('root') as HTMLElement).render(
  <QueryClientProvider client={client}>
    <main className="mx-auto w-full max-w-3xl space-y-5 px-4 py-6">
      <CourseTeachingLine courseId={1} locale={lang} />
    </main>
  </QueryClientProvider>,
)
