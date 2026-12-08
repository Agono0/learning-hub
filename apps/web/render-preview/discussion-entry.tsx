/**
 * Browser harness for the lesson discussion panel (spec 20.9, LMS-100 to LMS-103).
 *
 * Query: `?lang=en|ar` sets the document language and direction the way `LocaleBootstrap` does, and
 * `?as=learner|teacher|empty` picks the viewer the fixtures answer as. The API is stubbed at
 * `window.fetch`, so the shot is the real component with real data shapes, not a mock of the panel.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { LayoutTree, setHarnessPathname } from './layout-tree'
import { registerCatalog } from '@learning-hub/core/i18n'
import { ar as arLms } from '@learning-hub/core/i18n/catalogs/lanes/lms-discussion.ar'
import { LessonDiscussion } from '../app/courses/lesson/LessonDiscussion'

const params = new URLSearchParams(window.location.search)
const lang = params.get('lang') === 'ar' ? 'ar' : 'en'
const as = params.get('as') ?? 'learner'

// The Arabic lane, registered the way `LocaleBootstrap` fills the catalog after its chunk lands.
registerCatalog('ar', { ...arLms })
document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'

const NOW = Date.UTC(2026, 11, 4, 9, 30)

// Question and answer bodies are what a course in Arabic actually holds: Arabic sentences with a
// Latin term left in place, which is the case the panel's `dir="auto"` blocks have to survive.
const ar = lang === 'ar'
const BODY = {
  q1: ar
    ? 'لماذا ينتقل المثال المحلول الثاني إلى زمن الـ past tense في منتصفه؟'
    : 'Why does the second worked example switch to the past tense halfway through?',
  q2: ar
    ? 'ما الفرق بين tone و shade؟ قائمة المصطلحات تذكر الاثنين.'
    : 'What is the difference between a tone and a shade? The key terms list both.',
  a2: ar
    ? 'لأن المثال يعيد حكاية ما حدث قبل المشهد الموصوف. التحوّل هو زمن الحكاية، لا زمن القاعدة النحوية.'
    : 'Because the example is retelling what already happened before the scene it is describing. The switch is the tense of the story, not of the grammar point.',
  a3: ar
    ? 'أقرأها على أنها نقل عن مصدر في الماضي، ولهذا يبقى الباقي في المضارع.'
    : 'I read it as the writer quoting a source in the past, which is why the rest stays in the present.',
  a4: ar
    ? 'الـ tone يُخلط بالرمادي، والـ shade بالأسود. كلاهما يحفظ درجة اللون.'
    : 'A tone is mixed with grey, a shade with black. Both keep the hue.',
}
const DAY = 24 * 60 * 60 * 1000

const learnerPayload = {
  ok: true as const,
  viewer: { actorId: 'learner', teacher: false, enrolled: true },
  count: 12,
  showsSearch: true,
  unanswered: null,
  reports: null,
  appeals: null,
  questions: [
    {
      id: 'q_1',
      lessonId: '41',
      blockId: 'b7',
      removed: false,
      body: BODY.q1,
      askedBy: 'learner',
      anonymous: true,
      at: NOW - 3 * DAY,
      editedAt: null,
      removalReason: null,
      removalId: null,
      mine: false,
      acceptedAnswerId: 'a_2',
      answers: [
        {
          id: 'a_2',
          body: BODY.a2,
          teacher: true,
          accepted: true,
          at: NOW - 3 * DAY + 3600_000,
          editedAt: null,
          removed: false,
          removalReason: null,
          removalId: null,
          authorId: 'teacher',
        },
        {
          id: 'a_3',
          body: BODY.a3,
          teacher: false,
          accepted: false,
          at: NOW - 2 * DAY,
          editedAt: NOW - 2 * DAY + 600_000,
          removed: false,
          removalReason: null,
          removalId: null,
          authorId: 'quiet',
        },
      ],
    },
    {
      id: 'q_2',
      lessonId: '41',
      blockId: null,
      removed: false,
      body: BODY.q2,
      askedBy: 'quiet',
      anonymous: false,
      at: NOW - DAY,
      editedAt: null,
      removalReason: null,
      removalId: null,
      mine: true,
      acceptedAnswerId: null,
      answers: [
        {
          id: 'a_4',
          body: BODY.a4,
          teacher: false,
          accepted: false,
          at: NOW - DAY + 900_000,
          editedAt: null,
          removed: true,
          removalReason: 'quiz-answers' as const,
          removalId: 'rm_1',
          authorId: 'learner',
        },
      ],
    },
    {
      id: 'q_3',
      lessonId: '41',
      blockId: 'b2',
      removed: true,
      body: null,
      askedBy: 'learner',
      anonymous: false,
      at: NOW - 5 * DAY,
      editedAt: null,
      removalReason: 'off-topic' as const,
      removalId: 'rm_2',
      mine: false,
      acceptedAnswerId: null,
      answers: [],
    },
  ],
}

const teacherPayload = {
  ...learnerPayload,
  // The teacher is not the asker here, so no row is theirs and no "delete my question" shows.
  questions: learnerPayload.questions.map((q) => ({ ...q, mine: false })),
  viewer: { actorId: 'teacher', teacher: true, enrolled: false },
  unanswered: [
    { questionId: 'q_9', lessonId: '38', waitedDays: 11, answers: 0 },
    { questionId: 'q_8', lessonId: '35', waitedDays: 8, answers: 0 },
  ],
  reports: [
    {
      id: 'rp_1',
      itemId: 'a_7',
      itemKind: 'answer' as const,
      reporterId: 'learner',
      reason: 'harassment' as const,
      at: NOW - 4 * 3600_000,
      resolvedAt: null,
    },
  ],
  appeals: [],
}

const emptyPayload = {
  ...learnerPayload,
  count: 0,
  showsSearch: false,
  questions: [],
}

const payload = as === 'teacher' ? teacherPayload : as === 'empty' ? emptyPayload : learnerPayload

const searchHits = {
  ok: true,
  mode: 'fts5',
  count: 12,
  showsSearch: true,
  hits: [
    {
      questionId: 'q_1',
      lessonId: '41',
      question: BODY.q1,
      askedBy: 'learner',
      acceptedPreview: BODY.a2,
    },
  ],
}

/**
 * The fixture server for the discussion routes. A GET returns the questions it holds NOW, and a POST
 * changes them: an ask adds a question the viewer owns, an answer lands under its question, accept
 * and remove-own change those rows. Any action it does not implement is refused with a 400, so a
 * panel that sends one sees the failure instead of the read payload. Every request is recorded.
 */
type Row = { id: string; answers: Record<string, unknown>[] } & Record<string, unknown>
const rows = payload.questions as unknown as Row[]
const calls: { method: string; path: string; body: unknown; status: number }[] = []
;(window as unknown as { discussionHarness: unknown }).discussionHarness = {
  calls: () => calls,
  questions: () => rows,
}
let nextId = 100
const reply = (method: string, path: string, sent: unknown, status: number, out: unknown) => {
  calls.push({ method, path, body: sent, status })
  return new Response(JSON.stringify(out), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

window.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(
    typeof input === 'string' ? input : input instanceof URL ? input.href : input.url,
  )
  const method = (init?.method ?? 'GET').toUpperCase()
  const path = url.split('?')[0]!
  const sent = init?.body ? JSON.parse(String(init.body)) : undefined
  if (method === 'GET' && path === '/api/curriculum/discussion/search')
    return reply(method, path, sent, 200, searchHits)
  if (method === 'GET' && path.startsWith('/api/curriculum/discussion'))
    return reply(method, path, sent, 200, { ...payload, questions: rows, count: rows.length })
  if (method === 'POST' && path === '/api/curriculum/discussion') {
    const find = (id: unknown) => rows.find((q) => q.id === id)
    if (sent?.action === 'ask' && typeof sent.body === 'string' && sent.body.trim() !== '') {
      const q = {
        id: `q_${nextId++}`,
        lessonId: String(sent.lessonId),
        blockId: null,
        removed: false,
        body: sent.body,
        askedBy: payload.viewer.actorId,
        anonymous: Boolean(sent.anonymous),
        at: Date.now(),
        editedAt: null,
        removalReason: null,
        removalId: null,
        mine: true,
        acceptedAnswerId: null,
        answers: [],
      }
      rows.unshift(q)
      return reply(method, path, sent, 200, { ok: true, question: q })
    }
    if (sent?.action === 'answer' && find(sent.questionId) && typeof sent.body === 'string') {
      const answerId = `a_${nextId++}`
      find(sent.questionId)!.answers.push({
        id: answerId,
        body: sent.body,
        teacher: payload.viewer.teacher,
        accepted: false,
        at: Date.now(),
        editedAt: null,
        removed: false,
        removalReason: null,
        removalId: null,
        authorId: payload.viewer.actorId,
      })
      return reply(method, path, sent, 200, { ok: true, answerId })
    }
    if (sent?.action === 'accept' && find(sent.questionId)) {
      const q = find(sent.questionId)!
      q.acceptedAnswerId = sent.answerId
      for (const a of q.answers) a.accepted = a.id === sent.answerId
      return reply(method, path, sent, 200, { ok: true })
    }
    if (sent?.action === 'remove-own' && find(sent.questionId)) {
      const q = find(sent.questionId)!
      q.removed = true
      q.body = null
      return reply(method, path, sent, 200, { ok: true })
    }
    return reply(method, path, sent, 400, { error: 'harness: action not implemented' })
  }
  return reply(method, path, sent, 404, { error: 'harness: no fixture' })
}) as typeof window.fetch

// A lesson's discussion panel, in the app's own tree rather than a hand-made page wrapper (#8002).
setHarnessPathname('/courses/lesson')

createRoot(document.getElementById('root') as HTMLElement).render(
  <LayoutTree>
    <div className="mx-auto max-w-3xl px-4 py-6">
      <LessonDiscussion courseId={12} lessonId={41} locale={lang} />
    </div>
  </LayoutTree>,
)
