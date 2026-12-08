/**
 * RV-courses-loaded: mount `/courses` with the catalogue and the starter library answering as if
 * the owner had two courses and had not installed the starter yet.
 *
 * The existing `courses-fail-entry.tsx` shoots this page in its failure state only, so no frame in
 * the repo shows the page with courses in it. This one answers the two reads the page makes -
 * `GET /api/curriculum/courses` and `GET /api/starter` - with payloads shaped by the page's own
 * types (`CatalogCourse` from packages/db/src/repos/learning.ts, `StarterStatusResponse` in
 * app/courses/page.tsx). The data is invented: this proves the page's loaded layout, not what the
 * server would return.
 *
 * The box is the app shell's own (`mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6`), so spacing is
 * judged against the real wrapper. `?lang=ar` registers and boots the Arabic lane catalogs.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { LayoutTree, setHarnessPathname } from './layout-tree'
import { LocaleBootstrap } from '../src/components/LocaleBootstrap'
import { AmbientAura } from '@/components/ui/card-aura'
import CoursesPage from '../app/courses/page'
import '../app/courses/courses-lane-catalogs'

const params = new URLSearchParams(window.location.search)
const lang = params.get('lang') === 'ar' ? 'ar' : 'en'
document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
window.localStorage.setItem('language.locale', JSON.stringify(lang))

const json = (x: unknown) =>
  new Response(JSON.stringify(x), { status: 200, headers: { 'content-type': 'application/json' } })

const courses = [
  {
    id: 11,
    slug: 'spacing-and-recall',
    title: 'Learning Science: Spacing & Recall',
    subtitle: 'Why spreading practice beats cramming',
    emoji: '🧠',
    level: 'intermediate',
    language: 'English',
    estHours: 8,
    track: { id: 1, title: 'Learning science', emoji: '📚' },
    progress: { completed: 3, total: 12, fraction: 0.25 },
    nextLesson: { id: 14, title: 'Interleaving practice' },
    certified: false,
    lhcf: false,
    updatedAt: '2026-11-28T09:12:00.000Z',
    unstaffed: false,
  },
  {
    id: 12,
    slug: 'arabic-reading',
    title: 'Arabic Reading: Short Vowels',
    subtitle: null,
    emoji: '📖',
    level: 'beginner',
    language: 'Arabic',
    estHours: 5,
    track: { id: 2, title: 'Languages', emoji: '🗣️' },
    progress: { completed: 0, total: 9, fraction: 0 },
    nextLesson: null,
    certified: false,
    lhcf: true,
    updatedAt: null,
    unstaffed: false,
  },
]

const starter = {
  ok: true,
  seededQuotes: 12,
  seededMnemonics: 4,
  courses: [
    {
      slug: 'physics-foundations',
      title: 'Physics Foundations',
      subtitle: 'Forces, motion and energy from first principles',
      emoji: '🔭',
      track: 'Science',
      level: 'beginner',
      estHours: 6,
      lessonsCount: 18,
      exercisesCount: 42,
      installed: false,
      courseId: null,
    },
    {
      slug: 'study-skills',
      title: 'Study Skills',
      subtitle: 'Read, recall and revise without cramming',
      emoji: '🗂️',
      track: 'Learning science',
      level: 'beginner',
      estHours: 4,
      lessonsCount: 10,
      exercisesCount: 24,
      installed: false,
      courseId: null,
    },
  ],
}

window.fetch = (async (input: RequestInfo | URL) => {
  const url = typeof input === 'string' ? input : input.toString()
  if (url.includes('/api/sync'))
    return json({ ok: true, sync: { provider: 'local', pending: 0 } })
  if (url.includes('/api/curriculum/courses')) return json({ courses })
  if (url.includes('/api/starter')) return json(starter)
  return json({ error: 'stub' })
}) as typeof window.fetch

// globals.css puts the surface on <body>, so the shell shot needs it there too (SHELL-FRAMES.md).
document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'

// The route this entry stands in for, so the shell highlights it (#8002).
setHarnessPathname('/courses')
createRoot(document.getElementById('root') as HTMLElement).render(
  <LayoutTree>
    <LocaleBootstrap />
    <AmbientAura />
    <>
      <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
        <CoursesPage />
      </div>
    </>
  </LayoutTree>,
)
