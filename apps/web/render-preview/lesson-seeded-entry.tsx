/**
 * `/courses/lesson` with a lesson that exists, in both languages.
 *
 * The older `lesson-entry.tsx` renders the page with no lesson id, so every frame of it is the "No
 * lesson selected" empty state - no steps, no exercise, nothing to judge. This entry reads a lesson
 * the way the page does, but the payload is not hand-written: `seed-harness-data.ts` puts a course,
 * a unit and five lessons into the database the app uses and writes what `getLessonView` - the
 * function the route itself calls - returned for the middle lesson, 3 of 5. `lesson-seeded.json` is
 * that output, and `harness-seeded.json` names every id the script wrote.
 *
 * Arabic is the real catalog: `courses-lane-catalogs` registers the lanes and `LocaleBootstrap`
 * boots the locale, the same pair the curriculum entry uses. Without them an "ar" shot is English
 * text in an RTL box, which is the harness trap, not a translation.
 *
 *   ?lang=ar   Arabic, dir=rtl, the registered catalog
 *   ?width=N   the column width the frame is shot at
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { LayoutTree, setHarnessPathname } from './layout-tree'
import { LocaleBootstrap } from '../src/components/LocaleBootstrap'
import { AmbientAura } from '@/components/ui/card-aura'
import LessonPage from '../app/courses/lesson/page'
import '../app/courses/courses-lane-catalogs'
import view from './lesson-seeded.json'

const params = new URLSearchParams(window.location.search)
const lang = params.get('lang') === 'ar' ? 'ar' : 'en'
document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
window.localStorage.setItem('language.locale', JSON.stringify(lang))

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })

window.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === 'string' ? input : input.toString()
  const method = (init?.method ?? 'GET').toUpperCase()
  const path = url.split('?')[0]!
  if (url.includes('/api/sync'))
    return json({ ok: true, sync: { provider: 'local', pending: 0 } })
  if (path.startsWith('/api/n/') && method === 'GET') {
    // `curriculumApi.lesson` reads `/api/n/<id>` since the key-route move; the older
    // `/api/curriculum/lessons/<id>` path is kept below for a tree that still uses it.
    return json(view)
  }
  if (path.startsWith('/api/curriculum/lessons/') && path.split('/').length === 5) {
    if (method === 'POST') return json({ ok: true, status: 'saved' })
    return json(view)
  }
  if (url.includes('/discussion')) {
    return json({
      ok: true,
      viewer: { actorId: 'me', teacher: false, enrolled: false },
      questions: [],
      count: 0,
      showsSearch: false,
      unanswered: null,
      reports: null,
      appeals: null,
    })
  }
  // An unlisted read answers with empty collections rather than a 404: the page's side panels each
  // destructure a payload, and a 404 body makes one of them throw instead of rendering its empty
  // state, which would take the whole page down in a shot.
  if (method === 'GET')
    return json({
      ok: true,
      items: [],
      rows: [],
      list: [],
      entries: [],
      terms: [],
      attempts: [],
      learners: [],
      pending: [],
      nodes: [],
      edges: [],
      announcements: [],
    })
  return json({ ok: true })
}) as typeof window.fetch

// globals.css puts the surface on <body>, so the shell shot needs it there too (SHELL-FRAMES.md).
document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'

// The route this entry stands in for, so the shell highlights it (#8002).
setHarnessPathname('/courses/lesson')
createRoot(document.getElementById('root') as HTMLElement).render(
  <LayoutTree>
    <LocaleBootstrap />
    <AmbientAura />
    <>
      <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
        <LessonPage />
      </div>
    </>
  </LayoutTree>,
)
