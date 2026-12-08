/**
 * RV-curriculum: mount `/curriculum` with a track, a skill tree, an exam countdown and reading
 * sources in it.
 *
 * No harness entry mounted this page, so every manifest row for it described a page nobody had a
 * frame of. This entry answers the four reads the page makes - `GET /api/curriculum` ({tracks}),
 * `GET /api/curriculum/skills` ({skills, radar, recommendations}), `GET /api/curriculum/exam`
 * ({exam, plan}) and `GET /api/reading` ({sources}) - with payloads shaped by the interfaces at the
 * top of app/curriculum/page.tsx, plus `GET /api/ai/transport` with AI unconfigured so the page
 * shows its manual builder rather than a generate button that cannot work.
 *
 * The data is a fixture: this proves the page's loaded layout, not what the server would return.
 * The box is the app shell's own (`mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6`), so spacing is
 * judged against the real wrapper.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { LayoutTree, setHarnessPathname } from './layout-tree'
import { LocaleBootstrap } from '../src/components/LocaleBootstrap'
import { AmbientAura } from '@/components/ui/card-aura'
import CurriculumPage from '../app/curriculum/page'
import '../app/curriculum/curriculum-lane-catalogs'

const params = new URLSearchParams(window.location.search)
const lang = params.get('lang') === 'ar' ? 'ar' : 'en'
document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
window.localStorage.setItem('language.locale', JSON.stringify(lang))

const json = (x: unknown) =>
  new Response(JSON.stringify(x), { status: 200, headers: { 'content-type': 'application/json' } })

const lesson = (id: number, title: string, objective: string, type: string, done: string | null) => ({
  id,
  title,
  objective,
  bloomVerb: 'understand',
  type,
  completedAt: done,
  order: id,
})

const tracks = [
  {
    id: 1,
    title: 'Learning science',
    emoji: '📚',
    description: 'How memory works, and how to study with it instead of against it.',
    courses: [
      {
        id: 11,
        trackId: 1,
        title: 'Learning Science: Spacing & Recall',
        description: 'Spacing, retrieval and interleaving, with practice in every lesson.',
        units: [
          {
            id: 1,
            title: 'Spacing',
            order: 1,
            lessons: [
              lesson(11, 'The forgetting curve', 'Read the curve and what it predicts', 'concept', '2026-11-24T10:00:00.000Z'),
              lesson(12, 'Choosing the gap', 'Pick a review gap for one topic', 'concept', '2026-11-26T10:00:00.000Z'),
            ],
          },
          {
            id: 2,
            title: 'Recall',
            order: 2,
            lessons: [
              lesson(13, 'Interleaving practice', 'Mix three topics in one session', 'exercise', null),
              lesson(14, 'Writing good questions', 'Turn notes into prompts', 'concept', null),
            ],
          },
        ],
      },
    ],
  },
]

const skills = [
  { id: 1, name: 'Spacing', pKnown: 0.82, masteryLevel: 3, masteryLabel: 'Solid', unlocked: true, prerequisites: [], dependants: [2], elo: 1240 },
  { id: 2, name: 'Retrieval practice', pKnown: 0.61, masteryLevel: 2, masteryLabel: 'Getting there', unlocked: true, prerequisites: [1], dependants: [3], elo: 1180 },
  { id: 3, name: 'Interleaving', pKnown: 0.34, masteryLevel: 1, masteryLabel: 'Started', unlocked: false, prerequisites: [2], dependants: [], elo: 1090 },
  { id: 4, name: 'Metacognition', pKnown: 0.12, masteryLevel: 0, masteryLabel: 'Not started', unlocked: false, prerequisites: [], dependants: [], elo: 1000 },
]

const radar = {
  skills: [
    { skillId: 1, name: 'Spacing', pKnown: 0.82, attempts: 42 },
    { skillId: 2, name: 'Retrieval practice', pKnown: 0.61, attempts: 30 },
    { skillId: 3, name: 'Interleaving', pKnown: 0.34, attempts: 12 },
  ],
  leeches: [{ cardId: 5, lapses: 4, preview: 'Which interval is too short?' }],
  overconfidentCards: 2,
  // A catalog message, not a finished sentence: main moved the radar into
  // app/curriculum/weakness-radar-panel.tsx, which writes `summary` through
  // renderMessage(radar.summary, t.t). A plain string there reaches t() with an undefined key.
  summary: { key: 'cls.mock.radar.skill', params: { skill: 'Interleaving', pct: 34 } },
}

const recommendations = [
  { skillId: 3, name: 'Interleaving', pKnown: 0.34, unlocks: 2, reason: 'Lowest recall among unlocked skills' },
  { skillId: 2, name: 'Retrieval practice', pKnown: 0.61, unlocks: 1, reason: 'Blocks interleaving' },
]

const exam = { id: 1, title: 'Learning science mock', date: '2026-12-18' }

const plan = {
  daysLeft: 12,
  cramWarning: false,
  warning: null,
  days: [
    {
      date: '2026-12-07',
      daysUntilExam: 11,
      focusSkills: [{ skillId: 3, name: 'Interleaving', pKnown: 0.34, minutes: 20 }],
      mockExam: false,
      expressiveWriting: true,
    },
    {
      date: '2026-12-08',
      daysUntilExam: 10,
      focusSkills: [{ skillId: 2, name: 'Retrieval practice', pKnown: 0.61, minutes: 15 }],
      mockExam: false,
      expressiveWriting: false,
    },
    {
      date: '2026-12-12',
      daysUntilExam: 6,
      focusSkills: [],
      mockExam: true,
      expressiveWriting: false,
    },
  ],
  optimalGap: { minDays: 1, maxDays: 4, recommendedDays: 2 },
}

const sources = [
  { id: 1, title: 'Make It Stick (notes)' },
  { id: 2, title: 'Spacing effect, lecture 3' },
]

window.fetch = (async (input: RequestInfo | URL) => {
  const url = typeof input === 'string' ? input : input.toString()
  if (url.includes('/api/sync'))
    return json({ ok: true, sync: { provider: 'local', pending: 0 } })
  const path = url.split('?')[0]!
  if (path.endsWith('/api/curriculum/skills')) return json({ skills, radar, recommendations })
  if (path.endsWith('/api/curriculum/exam')) return json({ exam, plan })
  if (path.endsWith('/api/curriculum')) return json({ tracks })
  if (path.endsWith('/api/reading')) return json({ sources })
  if (path.endsWith('/api/ai/transport')) return json({ configured: false, provider: null, model: null })
  // An unlisted read answers with empty collections rather than a 404: a panel that destructures a
  // payload would otherwise throw and take the page down mid-shot.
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
    sources: [],
    courses: [],
    tracks: [],
  })
}) as typeof window.fetch

// globals.css puts the surface on <body>, so the shell shot needs it there too (SHELL-FRAMES.md).
document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'

// The route this entry stands in for, so the shell highlights it (#8002).
setHarnessPathname('/curriculum')
createRoot(document.getElementById('root') as HTMLElement).render(
  <LayoutTree>
    <LocaleBootstrap />
    <AmbientAura />
    <>
      <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
        <CurriculumPage />
      </div>
    </>
  </LayoutTree>,
)
