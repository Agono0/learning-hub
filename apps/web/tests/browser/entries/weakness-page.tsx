/**
 * /weakness as a real component tree, for scripts/browser-render.mjs.
 *
 * The route needs a served app; this does not. It renders the page component inside the app's own
 * providers, with the app's compiled stylesheet, and answers the two GETs the page makes with a
 * fixed fixture: three confusion pairs, four topic forecasts and two leeches. The copy, the layout
 * and the colours are the app's; the learner is not.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { Providers } from '../../../src/components/Providers'
import Page from '../../../app/weakness/page'

const pairs = [
  {
    cardIdA: 1041,
    cardIdB: 2210,
    previewA: 'What does a confidence interval describe?',
    previewB: 'What does a credible interval describe?',
    failCoOccurrenceCount: 7,
    interferenceProbability: 0.62,
    contrastPrompt:
      'A confidence interval is about the procedure across repeated samples; a credible interval is a statement about the parameter after the data.',
  },
  {
    cardIdA: 1188,
    cardIdB: 1190,
    previewA: 'Precision = ?',
    previewB: 'Recall = ?',
    failCoOccurrenceCount: 5,
    interferenceProbability: 0.48,
    contrastPrompt:
      'Precision divides by what you flagged; recall divides by what was actually there.',
  },
  {
    cardIdA: 3302,
    cardIdB: 3315,
    previewA: 'Big-O of a balanced search',
    previewB: 'Big-O of a hash lookup',
    failCoOccurrenceCount: 3,
    interferenceProbability: 0.31,
    contrastPrompt: 'The first bounds comparisons; the second bounds probes at a good load factor.',
  },
]

const forecasts = [
  {
    deckId: 7,
    deckName: 'Statistical inference',
    currentRetention: 0.91,
    projectedRetention7d: 0.88,
    projectedRetention14d: 0.83,
    projectedRetention30d: 0.71,
    urgentCardsCount: 12,
  },
  {
    deckId: 8,
    deckName: 'Algorithms and data structures',
    currentRetention: 0.78,
    projectedRetention7d: 0.72,
    projectedRetention14d: 0.66,
    projectedRetention30d: 0.54,
    urgentCardsCount: 3,
  },
  {
    deckId: 12,
    deckName: 'Linear algebra',
    currentRetention: 0.86,
    projectedRetention7d: 0.84,
    projectedRetention14d: 0.81,
    projectedRetention30d: 0.74,
    urgentCardsCount: 0,
  },
  {
    deckId: 19,
    deckName: 'Egyptian Arabic idioms',
    currentRetention: 0.69,
    projectedRetention7d: 0.64,
    projectedRetention14d: 0.58,
    projectedRetention30d: 0.46,
    urgentCardsCount: 21,
  },
]

const leeches = [
  {
    cardId: 1041,
    lapses: 9,
    originalFront: 'Explain how a confidence interval and a credible interval differ.',
    originalBack:
      'Frequentist coverage versus posterior probability. Coverage is a property of the procedure. The posterior is a statement about the parameter given the data and the prior.',
    candidates: [
      {
        front: 'A confidence interval is a statement about…',
        back: '…the procedure: how often intervals built this way cover the truth.',
        rationale: 'Splits the definition away from the interpretation.',
        format: 'basic' as const,
      },
      {
        front: 'A credible interval is a statement about…',
        back: '…the parameter, given the data and the prior.',
        rationale: 'Keeps the Bayesian half on its own card.',
        format: 'basic' as const,
      },
      {
        front: 'Which interval needs a prior?',
        back: 'The credible interval.',
        rationale: 'The discriminating fact, minimal.',
        format: 'basic' as const,
      },
    ],
  },
  {
    cardId: 2210,
    lapses: 6,
    originalFront: 'When do you use precision and when recall?',
    originalBack:
      'Precision when false positives cost more, recall when false negatives cost more. F1 balances them.',
    candidates: [
      {
        front: 'High precision means…',
        back: 'Few false positives among the flagged items.',
        rationale: 'One idea per card.',
        format: 'basic' as const,
      },
      {
        front: 'High recall means…',
        back: 'Few missed positives.',
        rationale: 'One idea per card.',
        format: 'basic' as const,
      },
    ],
  },
]

const body = {
  ok: true,
  confusionPairs: pairs,
  topicForecasts: forecasts,
  leechDecompositions: leeches,
  totalCards: 412,
  leechCount: leeches.length,
}

const history = {
  ok: true,
  snapshots: [
    { day: '2026-12-06', leechCount: 2, overconfidentCards: 5 },
    { day: '2026-12-05', leechCount: 4, overconfidentCards: 6 },
  ],
  trend: {
    points: 2,
    lastChecked: '2026-12-06',
    leechCount: { latest: 2, previous: 4, delta: -2, direction: 'improving' },
    overconfidentCards: { latest: 5, previous: 6, delta: -1, direction: 'improving' },
  },
}

const json = (payload: unknown) =>
  new Response(JSON.stringify(payload), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })

window.fetch = (async (input: RequestInfo | URL) => {
  const url = String(
    typeof input === 'string' ? input : input instanceof URL ? input.href : input.url,
  )
  if (url.includes('/api/curriculum/skills/weakness-v2')) return json(body)
  if (url.includes('/api/curriculum/skills/weakness-history')) return json(history)
  return json({ ok: true })
}) as typeof window.fetch

createRoot(document.getElementById('root')!).render(
  <Providers>
    <Page />
  </Providers>,
)
