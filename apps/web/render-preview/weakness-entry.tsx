/**
 * Browser harness for /weakness (S4-S65). `?tab=pairs|forecast|leeches&lang=en|ar`.
 * The page's default export is mounted as it is, inside a stand-in for AppShell's content box.
 * API answers are a fetch stub with the engine's own shapes (`packages/core/src/weakness.ts`).
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { LayoutTree, setHarnessPathname } from './layout-tree'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import WeaknessPage from '../app/weakness/page'
import { ensureCatalog } from '@learning-hub/core/i18n/index'

const params = new URLSearchParams(window.location.search)
const lang = params.get('lang') === 'ar' ? 'ar' : 'en'
const tab = params.get('tab') ?? 'pairs'
document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'
try {
  window.localStorage.setItem('language.locale', JSON.stringify(lang))
} catch {
  // English page; the probe reports the language.
}

const weakness = {
  ok: true,
  totalCards: 412,
  leechCount: 3,
  confusionPairs: [
    {
      cardIdA: 101,
      cardIdB: 117,
      previewA: 'Mitosis: what happens in prophase?',
      previewB: 'Meiosis I: what happens in prophase I?',
      failCoOccurrenceCount: 4,
      interferenceProbability: 0.62,
      contrastPrompt: 'Mitosis keeps one division; meiosis I pairs homologous chromosomes.',
    },
    {
      cardIdA: 230,
      cardIdB: 231,
      previewA: 'ما وظيفة الريبوسوم؟',
      previewB: 'ما وظيفة الشبكة الإندوبلازمية؟',
      failCoOccurrenceCount: 2,
      interferenceProbability: 0.4,
      contrastPrompt: 'Ribosome builds protein; the ER folds and ships it.',
    },
  ],
  topicForecasts: [
    {
      deckId: 1,
      deckName: 'Biology 101',
      currentRetention: 0.91,
      projectedRetention7d: 0.84,
      projectedRetention14d: 0.77,
      projectedRetention30d: 0.62,
      urgentCardsCount: 0,
    },
    {
      deckId: 2,
      deckName: 'Organic chemistry',
      currentRetention: 0.74,
      projectedRetention7d: 0.66,
      projectedRetention14d: 0.55,
      projectedRetention30d: 0.41,
      urgentCardsCount: 6,
    },
    {
      deckId: 3,
      deckName: 'تاريخ العلوم',
      currentRetention: 0.38,
      projectedRetention7d: 0.3,
      projectedRetention14d: 0.22,
      projectedRetention30d: 0.12,
      urgentCardsCount: 11,
    },
  ],
  leechDecompositions: [
    {
      cardId: 88,
      lapses: 9,
      originalFront: 'Krebs cycle',
      originalBack:
        'Acetyl-CoA joins oxaloacetate to make citrate. Citrate is oxidised, releasing CO2 and NADH. Oxaloacetate is regenerated.',
      candidates: [
        {
          front: 'Krebs cycle (Part 1/3)',
          back: 'Acetyl-CoA joins oxaloacetate to make citrate',
          format: 'basic',
          rationale: 'Split multi-fact answer into single atomic question.',
        },
        {
          front: 'Krebs cycle (Part 2/3)',
          back: 'Citrate is oxidised, releasing CO2 and NADH',
          format: 'basic',
          rationale: 'Split multi-fact answer into single atomic question.',
        },
      ],
    },
  ],
}
const history = {
  ok: true,
  snapshots: [
    { day: '2026-12-04', leechCount: 3, overconfidentCards: 5, totalCards: 412, leechThreshold: 8 },
    { day: '2026-12-03', leechCount: 4, overconfidentCards: 5, totalCards: 410, leechThreshold: 8 },
  ],
  trend: {
    points: 2,
    lastChecked: '2026-12-04',
    leechCount: { latest: 3, previous: 4, delta: -1, direction: 'improving' },
    overconfidentCards: { latest: 5, previous: 5, delta: 0, direction: 'steady' },
  },
}
const realFetch = window.fetch.bind(window)
window.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(input)
  const json = (b: unknown) =>
    new Response(JSON.stringify(b), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
  if (url.includes('weakness-history')) return json(history)
  if (url.includes('weakness-v2')) return json(weakness)
  if (url.includes('/api/')) return json({})
  return realFetch(input, init)
}) as typeof window.fetch

const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
void ensureCatalog(lang).then(() => {
  // The route this entry stands in for, so the shell highlights it (#8002).
  setHarnessPathname('/weakness')
  createRoot(document.getElementById('root')!).render(
    <LayoutTree>
      <QueryClientProvider client={client}>
        <div id="screen" className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6" data-tab={tab}>
          <WeaknessPage />
        </div>
      </QueryClientProvider>
    </LayoutTree>,
  )
  const index = ['pairs', 'forecast', 'leeches'].indexOf(tab)
  if (index > 0) {
    const timer = setInterval(() => {
      const tabs = document.querySelectorAll<HTMLElement>('[role="tab"]')
      if (tabs.length > index) {
        tabs[index].click()
        clearInterval(timer)
      }
    }, 100)
  }
})
