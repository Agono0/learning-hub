/**
 * /retention-planner as a real component tree, for scripts/browser-render.mjs.
 *
 * The route needs a served app; this does not. It renders the page component with the app's own
 * compiled stylesheet and answers the one API call the page makes with a result computed by the
 * real planner (`runRetentionPlanner`) over a synthetic card set. So the layout, the copy and the
 * numbers are the app's; the cards are not a real learner's.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { runRetentionPlanner } from '@learning-hub/core/retention-planner/recommend'
import { Providers } from '../../../src/components/Providers'
import Page from '../../../app/retention-planner/page'

const DAY = 86_400_000
const NOW = new Date('2026-12-06T09:00:00.000Z')

const cards = Array.from({ length: 140 }, (_, i) => ({
  id: i + 1,
  deckId: 1,
  state: i % 6 === 0 ? 0 : 2,
  suspended: false,
  stability: 1 + (i % 17),
  difficulty: 4 + (i % 4),
  due: new Date(NOW.getTime() - (i % 10) * DAY).toISOString(),
  lastReview: new Date(NOW.getTime() - ((i % 30) + 1) * DAY).toISOString(),
  scheduledDays: 1 + (i % 20),
  reps: i % 12,
  lapses: i % 3,
}))

const reviews = cards.flatMap((card, i) =>
  [0, 1, 2].map((k) => ({
    id: i * 3 + k + 1,
    cardId: card.id,
    rating: ((i + k) % 4) + 1,
    reviewedAt: new Date(NOW.getTime() - ((i % 20) + k * 4 + 1) * DAY).toISOString(),
    elapsedDays: 1 + ((i + k) % 9),
    timeMs: 4000 + ((i * 37 + k * 11) % 9000),
  })),
)

const json = (body: unknown) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })

let planned: unknown = null

window.fetch = (async (input: RequestInfo | URL) => {
  const url = String(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url)
  if (url.includes('/api/retention-planner')) {
    if (!planned) {
      planned = await runRetentionPlanner({
        cards,
        reviews,
        weights: null,
        currentRetention: 0.9,
        currentSource: 'global',
        now: NOW,
        deckId: null,
      })
    }
    return json({ ok: true, result: planned, cardsTruncated: false })
  }
  if (url.includes('/api/settings')) {
    return json({ ok: true, settings: { desiredRetention: 0.9, theme: 'light' } })
  }
  return json({ ok: true })
}) as typeof window.fetch

createRoot(document.getElementById('root')!).render(
  <Providers>
    <Page />
  </Providers>,
)
