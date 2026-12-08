/**
 * RV-courses-course: mount `/courses/course?id=<id>` with a course overview in it.
 *
 * The route reads its id from the query and shows "No course selected" without one, so every frame
 * of it in the repo so far is the empty state. This entry answers `GET /api/curriculum/courses/<id>`
 * with a payload shaped by `CourseOverview` (packages/db/src/repos/learning.ts) plus the two side
 * reads the page makes (glossary, graph), inside the app shell's own box.
 *
 * The data is a fixture: this proves the page's loaded layout, not what the server would return.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { LayoutTree, setHarnessPathname } from './layout-tree'
import { LocaleBootstrap } from '../src/components/LocaleBootstrap'
import { AmbientAura } from '@/components/ui/card-aura'
import CoursePage from '../app/courses/course/page'
import '../app/courses/courses-lane-catalogs'

const params = new URLSearchParams(window.location.search)
const lang = params.get('lang') === 'ar' ? 'ar' : 'en'
document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
window.localStorage.setItem('language.locale', JSON.stringify(lang))

const json = (x: unknown) =>
  new Response(JSON.stringify(x), { status: 200, headers: { 'content-type': 'application/json' } })

const lesson = (id: number, title: string, type: string, objective: string, minutes: number, done: boolean) => ({
  id,
  title,
  type,
  objective,
  estMinutes: minutes,
  status: done ? 'completed' : 'not_started',
  locked: false,
  exercises: 3,
})

const overview = {
  course: {
    id: 11,
    slug: 'spacing-and-recall',
    title: 'Learning Science: Spacing & Recall',
    subtitle: 'Why spreading practice beats cramming',
    emoji: '🧠',
    level: 'intermediate',
    language: 'en',
    estHours: 8,
    track: { id: 1, title: 'Learning science', emoji: '📚' },
    progress: { completed: 3, total: 5, fraction: 0.6 },
    nextLesson: { id: 14, title: 'Interleaving practice' },
    certified: false,
    lhcf: false,
    updatedAt: '2026-11-28T09:12:00.000Z',
    unstaffed: false,
    description:
      'A short course on why spacing and retrieval beat rereading, with practice built into every lesson.',
    outcomes: ['Plan a spaced schedule', 'Write retrieval questions', 'Read a forgetting curve'],
    prerequisites: [],
    audience: 'Anyone studying for an exam',
    tags: ['memory', 'study skills'],
    teaching: { recorded: true, current: [], departed: [], unstaffed: false },
  },
  modules: [
    {
      id: 1,
      slug: 'spacing',
      title: 'Spacing',
      description: 'Why the gap between reviews matters',
      lessons: [
        lesson(11, 'The forgetting curve', 'concept', 'Read the curve and what it predicts', 10, true),
        lesson(12, 'Choosing the gap', 'concept', 'Pick a review gap for one topic', 12, true),
        lesson(13, 'Spacing in practice', 'exercise', 'Build a two-week schedule', 15, true),
      ],
    },
    {
      id: 2,
      slug: 'recall',
      title: 'Recall',
      description: 'Testing yourself instead of rereading',
      lessons: [
        lesson(14, 'Interleaving practice', 'exercise', 'Mix three topics in one session', 12, false),
        lesson(15, 'Writing good questions', 'concept', 'Turn notes into prompts', 10, false),
      ],
    },
  ],
  projects: [],
  exam: { questions: 20, passScore: 70, minutes: 30, bestScore: null, attempts: 0 },
  certificate: { eligible: false, missing: ['Exam not passed'], issued: null },
  teaching: { recorded: true, current: [], departed: [], unstaffed: false },
}

window.fetch = (async (input: RequestInfo | URL) => {
  const url = typeof input === 'string' ? input : input.toString()
  if (url.includes('/api/sync'))
    return json({ ok: true, sync: { provider: 'local', pending: 0 } })
  if (/\/api\/curriculum\/courses\/\d+/.test(url)) return json(overview)
  if (/\/api\/curriculum\/enrolments\//.test(url))
    return json({
      view: {
        record: null,
        availability: { enrolled: false, reason: null, archived: false },
        learners: [],
        pending: [],
        canEnrol: true,
      },
    })
  if (url.includes('/api/curriculum/enrolments'))
    return json({
      courses: [],
      view: {
        record: null,
        availability: { enrolled: false, reason: null, archived: false },
        learners: [],
        pending: [],
        canEnrol: true,
      },
    })
  if (url.includes('/api/curriculum/teaching-system'))
    return json({
      ok: true,
      course: { systemId: null, patch: {} },
      resolved: {},
      why: [],
      adaptation: null,
      systems: [],
      profiles: [],
      rejected: [],
      canManage: false,
    })
  if (url.includes('/api/curriculum/exam-attempts'))
    return json({
      hasExam: true,
      passMark: 70,
      staff: false,
      policy: { cooldownMinutes: null, maxAttempts: null },
      limitNotice: '',
      retake: { allowed: true },
      attempts: [],
    })
  if (url.includes('/api/curriculum/announcements'))
    return json({ staff: false, recipients: null, announcements: [], level: 'all', delivery: null })
  if (url.includes('/api/curriculum/recertification'))
    return json({
      ok: true,
      preview: { wouldReissue: 0, wouldFail: 0, alreadyCurrent: 0, failures: {} },
      run: null,
    })
  if (url.includes('/export'))
    return json({
      format: 'LHCF',
      copyNote: 'A copy of your own data.',
      excludes: [],
      info: { format: 'LHCF', copyNote: 'A copy of your own data.', excludes: [] },
    })
  if (url.includes('/api/curriculum/learner-record'))
    return json({
      record: {
        courseTitle: 'Learning Science: Spacing & Recall',
        enrolled: false,
        accessEndedAt: null,
        endReason: null,
        retention: { phase: 'active' },
        windowDays: 90,
        warningDue: false,
        submissions: [],
        certificate: null,
      },
    })
  // `CourseTeachingLine` reads `/api/n?courseId=` since the key-route move; the older
  // `/api/curriculum/teaching` path is kept below for a tree that still uses it.
  if (url.split('?')[0] === '/api/n')
    return json({ ok: true, line: overview.teaching, audit: [], canManage: false })
  // The teaching-systems panel (`CourseTeachingSystemPanel`) reads `/api/courses/teaching`.
  if (url.split('?')[0] === '/api/courses/teaching')
    return json({
      ok: true,
      course: { systemId: 'spaced-retrieval', patch: {} },
      resolved: {},
      why: [],
      adaptation: null,
      systems: [
        {
          id: 'spaced-retrieval',
          label: 'Spaced retrieval',
          blurb: 'Short sessions that come back after a gap.',
          evidence: 'The testing and spacing effects, replicated many times.',
          caveat: null,
          changes: 'Sessions are shorter and repeat across days.',
        },
      ],
      profiles: [],
      rejected: [],
      canManage: false,
    })
  if (url.includes('/api/curriculum/teaching')) return json({ line: overview.teaching })
  if (url.includes('/api/curriculum/glossary')) return json({ terms: [] })
  if (url.includes('/api/graph')) return json({ nodes: [], edges: [] })
  if (url.startsWith('/api/') || url.includes('/api/'))
    return json({
      ok: true,
      items: [],
      rows: [],
      list: [],
      entries: [],
      announcements: [],
      terms: [],
      excludes: [],
      attempts: [],
      learners: [],
      pending: [],
      nodes: [],
      edges: [],
    })
  return json({ error: 'stub' }, 404)
}) as typeof window.fetch

// globals.css puts the surface on <body>, so the shell shot needs it there too (SHELL-FRAMES.md).
document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'

// The route this entry stands in for, so the shell highlights it (#8002).
setHarnessPathname('/courses/course')
createRoot(document.getElementById('root') as HTMLElement).render(
  <LayoutTree>
    <LocaleBootstrap />
    <AmbientAura />
    <>
      <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
        <CoursePage />
      </div>
    </>
  </LayoutTree>,
)
