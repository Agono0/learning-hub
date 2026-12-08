/**
 * Browser harness for /review (the FSRS session screen).
 *
 * Why: `next dev` cannot boot on this box (see RUN.md), so the page is mounted here as the route
 * mounts it — the real default export, inside a QueryClientProvider, with `next/navigation` and
 * `@/lib/transport` stubbed by the build aliases and every `/api/*` answer served by the fixture
 * table below.
 *
 *   ?state=setup     the setup screen: decks exist, nothing started
 *   ?state=empty     started, nothing due -> the empty panel
 *   ?state=card      started, first card in its question phase
 *   ?state=revealed  the same card with the answer showing (the grade row is up)
 *   ?state=wrong     revealed, graded Again -> the next card under the hypercorrection notice
 *   ?state=long      a long basic card, revealed (the overflow / rhythm case)
 *   ?state=done      a finished three-card session -> the summary
 *
 * Language comes from the stored setting (`language.locale`), which the shooter seeds before load,
 * so Arabic runs the real catalog path through `LocaleBootstrap`.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { LayoutTree, setHarnessPathname } from './layout-tree'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import ReviewPage from '../app/review/page'
import { LocaleBootstrap } from '../src/components/LocaleBootstrap'

const params = new URLSearchParams(window.location.search)
const state = params.get('state') ?? 'setup'
const storedLocale = (() => {
  try {
    return String(JSON.parse(localStorage.getItem('language.locale') ?? '"en"'))
  } catch {
    return 'en'
  }
})()
const ar = storedLocale.startsWith('ar')

document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'

const decks = [
  { id: 1, name: ar ? 'أفعال عربية' : 'Arabic verbs', emoji: '📚', due: 24, total: 120 },
  {
    id: 2,
    name: ar ? 'علم الأحياء — انقسام الخلية' : 'Biology — cell division',
    emoji: '🧬',
    due: 8,
    total: 64,
  },
  { id: 3, name: ar ? 'تصميم الأنظمة' : 'Systems design', emoji: '🧠', due: 3, total: 40 },
]

// The grade badges read the interval parts, so the fixture carries the same values as data.
const intervals = {
  1: { count: 10, unit: 'minute', lessThanOne: false },
  2: { count: 1, unit: 'day', lessThanOne: false },
  3: { count: 3, unit: 'day', lessThanOne: false },
  4: { count: 7, unit: 'day', lessThanOne: false },
}

function basic(id: number, front: string, back: string) {
  return {
    id,
    deckId: 1,
    type: 'basic' as const,
    content: { basic: { front, back } },
    tags: [],
    state: 2,
    reps: id * 2,
    stability: 4.2 * id,
    due: '2026-12-05T09:00:00.000Z',
    intervals,
  }
}

const shortCard = ar
  ? basic(11, 'ما هو مبدأ التكرار المتباعد؟', 'مراجعة المادة في لحظة قريبة من النسيان، لا قبلها.')
  : basic(
      11,
      'What is the core idea of spaced repetition?',
      'Review at the edge of forgetting, not before it.',
    )

const secondCard = ar
  ? basic(
      12,
      'ما الفرق بين الاستدعاء والتعرف؟',
      'الاستدعاء إنتاج الإجابة من الذاكرة، والتعرف مجرد اختيارها من قائمة معروضة.',
    )
  : basic(
      12,
      'How does recall differ from recognition?',
      'Recall produces the answer from memory; recognition only picks it out of a list in front of you.',
    )

const thirdCard = ar
  ? basic(
      13,
      'ماذا يقيس معامل الصعوبة في FSRS؟',
      'مدى ثبات المادة في ذاكرة المتعلم مقابل سهولة استرجاعها.',
    )
  : basic(
      13,
      'What does the difficulty factor in FSRS measure?',
      'How stubborn a card is for this learner, apart from how easy it is to recall today.',
    )

const longCard = ar
  ? basic(
      21,
      'اشرح كيف يقلل التكرار المتباعد من تكلفة الدراسة على المدى الطويل، مع الإشارة إلى العلاقة بين قوة الذاكرة وفاصل المراجعة التالي، واذكر عاملاً واحداً يجعل هذا الفاصل أقصر من المتوقع.',
      'كل استدعاء ناجح يزيد من قوة الذاكرة، وهذا يسمح بفاصل أطول قبل المراجعة التالية، فينخفض عدد المرات التي تحتاج فيها إلى رؤية البطاقة نفسها خلال العام. أما الفاصل فيقصر عندما تفشل في الاستدعاء، أو عندما تكون البطاقة جديدة، أو عندما تختلط عليك بطاقات متشابهة في الجلسة نفسها، لأن المحرك يعيد حساب الصعوبة بعد كل محاولة.',
    )
  : basic(
      21,
      'Explain how spaced repetition lowers the long-run cost of study, naming the link between memory strength and the next interval, and one factor that shortens that interval.',
      'Every successful recall raises memory strength, which allows a longer gap before the card is shown again, so the number of times you have to see it across a year falls. The gap shrinks when a recall fails, when the card is new, or when near-identical cards interfere with each other inside the same session, because the scheduler recomputes difficulty after every attempt.',
    )

// A session link (`?cardIds=`) is how the page auto-starts, so every state after setup is driven
// through the real start path rather than by faking component state.
if (state !== 'setup' && !params.get('cardIds')) {
  const next = new URL(window.location.href)
  next.searchParams.set('cardIds', String(state === 'long' ? 21 : 11))
  window.history.replaceState(null, '', next.toString())
}

/**
 * The rows this session answers from, and the writes that move them. A grade merges into the row the
 * request names - reps, due - so a later read returns the card as graded, two cards graded
 * differently are two different rows, and an undo puts the row back. Answering from a canned body
 * over a static array is what made a grade of card 11 and a grade of card 12 indistinguishable
 * (#3276, docs/browser-render.md "What a mutation proof must assert").
 */
const cards =
  state === 'long' ? [longCard, secondCard, thirdCard] : [shortCard, secondCard, thirdCard]
const store: typeof cards = state === 'empty' ? [] : cards

/** The row a grade moved, with what it looked like before, so `/api/review/undo` can restore it. */
const undoRows: { index: number; row: (typeof cards)[number] }[] = []

/** Every /api call the page made, so a probe can assert which id a write named. */
const calls: { method: string; path: string; body: unknown }[] = []

;(window as unknown as { __review: unknown }).__review = {
  cards: () => store,
  calls: () => calls,
}

const preReview = {
  id: 11,
  due: '2026-12-05T09:00:00.000Z',
  stability: 4.2,
  difficulty: 5.1,
  elapsedDays: 3,
  scheduledDays: 3,
  reps: 4,
  lapses: 1,
  state: 2,
  lastReview: '2026-12-02T09:00:00.000Z',
  learningStep: 0,
}

function json(body: unknown) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })
}

window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  const path = url.replace(/^https?:\/\/[^/]+/, '')
  const method = (init?.method ?? 'GET').toUpperCase()
  calls.push({ method, path, body: init?.body ? JSON.parse(String(init.body)) : undefined })

  if (path.startsWith('/api/decks')) return json({ decks })
  if (path.startsWith('/api/settings'))
    return json({ settings: { learnerProfile: { appliedKnobs: { reviewDefaultLimit: 20 } } } })
  if (path.startsWith('/api/review?') || path === '/api/review') {
    if (method === 'POST') {
      const body = init?.body ? JSON.parse(String(init.body)) : {}
      const at = store.findIndex((card) => card.id === body.cardId)
      if (at < 0) return json({ error: `harness: no card ${body.cardId}` })
      const graded = store[at]!
      // The row the request named is the row that moves: nothing else in the store is touched.
      undoRows.push({ index: at, row: { ...graded } })
      graded.reps += 1
      graded.due = new Date(
        Date.now() + (typeof body.grade === 'number' && body.grade >= 3 ? 3 : 0) * 86_400_000,
      ).toISOString()
      return json({
        ok: true,
        card: graded,
        preReview,
        revlogId: 900 + graded.id,
        nextIntervals: intervals,
        intervalDays: body.grade >= 3 ? 3 : 0,
        xp: body.grade >= 3 ? 12 : 4,
        streak: { current: 6, best: 19 },
        hypercorrection:
          state === 'wrong' && body.grade === 1
            ? {
                isEligible: true,
                prompt: ar
                  ? 'ما الذي جعلك تخطئ في هذه البطاقة تحديداً؟ اكتب الفرق بين الإجابتين في سطر واحد.'
                  : 'What pulled you to the wrong answer on this card? Write the difference between the two answers in one line.',
                contrastNote: ar
                  ? 'المقارنة بين الإجابتين تمنع تكرار الخطأ نفسه في المرة القادمة.'
                  : 'Contrasting the two answers is what keeps the same slip from repeating.',
              }
            : { isEligible: false },
      })
    }
    return json({ cards: store, course: null, corrections: [] })
  }
  if (path.startsWith('/api/world/verify/review')) return json({ valid: true, coinsAwarded: 3 })
  if (path.startsWith('/api/review/undo')) {
    const held = undoRows.pop()
    if (held) store[held.index] = held.row
    return json({ ok: true })
  }
  if (path.startsWith('/api/audio/digest'))
    return json({ ok: true, script: { cues: [{ text: 'harness', pauseMs: 0 }] } })

  console.warn('[review-harness] unhandled', method, path)
  return new Response(JSON.stringify({ error: 'harness: no server' }), {
    status: 404,
    headers: { 'content-type': 'application/json' },
  })
}

const client = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
})

// The route this entry stands in for, so the shell highlights it (#8002).
setHarnessPathname('/review')
createRoot(document.getElementById('root') as HTMLElement).render(
  <LayoutTree>
    <QueryClientProvider client={client}>
      {/* AppShell's phone content box: max-w-6xl, 1rem inline padding, 4.5rem bottom for the tab bar. */}
      <main
        id="main-content"
        className="min-w-0 flex-1 pb-[calc(4.5rem+env(safe-area-inset-bottom))]"
      >
        <div className="mx-auto max-w-6xl py-4 ps-[max(1rem,env(safe-area-inset-left))] pe-[max(1rem,env(safe-area-inset-right))]">
          <LocaleBootstrap />
          <ReviewPage />
        </div>
      </main>
    </QueryClientProvider>
  </LayoutTree>,
)
