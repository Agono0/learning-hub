/** S4-S61 host: ?view=contrasting|arena|nemesis|weakness mounts one surface whose ProgressBar callers moved. Seeded fixtures. */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { LayoutTree, setHarnessPathname } from './layout-tree'
import { ar as arabicCatalog } from '@learning-hub/core/i18n/catalogs/ar'
import { registerCatalog } from '@learning-hub/core/i18n/catalogs/registry'
import {
  CANONICAL_CONTRASTING_SETS,
  evaluateContrastingAttempt,
} from '@learning-hub/core/contrasting'
import { ContrastingCasesHUD } from '@/ui/ContrastingCasesHUD'
import { ArenaProgressPanel } from '@/components/arena/ArenaProgressPanel'
import { NemesisPanel } from '@/components/arena/NemesisPanel'
import WeaknessRadarPage from '../app/weakness/page'

registerCatalog('ar', arabicCatalog)
const view = new URLSearchParams(window.location.search).get('view') ?? 'contrasting'

const day = (i: number) => ({
  date: `2026-11-${String((i % 28) + 1).padStart(2, '0')}`,
  runs: i % 3,
  level: (i % 5) as 0 | 1 | 2 | 3 | 4,
})
const card = (id: number, accuracy: number) => ({
  cardId: id,
  front: `Card ${id}: what is the capital of country ${id}?`,
  format: 'basic',
  attempts: 10,
  correct: Math.round(accuracy * 10),
  misses: 10 - Math.round(accuracy * 10),
  accuracy,
  overconfidentMisses: 1,
  avgTimeMs: 4200,
  correctStreak: 0,
  worstMissStreak: 3,
  recentDelta: -0.1,
  tier: 'shaky',
  nemesisScore: 0.7,
})
const fixtures: Record<string, unknown> = {
  '/api/arena/progress': {
    rank: {
      points: 80,
      tier: { key: 'squire', name: 'Squire', min: 60 },
      next: { key: 'knight', name: 'Knight', min: 200 },
      intoTier: 20,
      tierSpan: 140,
      progressPct: 14,
    },
    heatmap: {
      days: Array.from({ length: 28 }, (_, i) => day(i)),
      totalRuns: 20,
      activeDays: 12,
      currentStreak: 2,
      longestStreak: 5,
      busiestDay: null,
    },
  },
  '/api/arena/nemesis': {
    sampledRuns: 12,
    cardsSeen: 30,
    tiers: { new: 2, shaky: 3, learning: 5, steady: 10, mastered: 10 },
    nemeses: [card(1, 0.4), card(2, 0.25), card(3, 0.7)],
    redeemed: [],
  },
  '/api/curriculum/skills/weakness-v2': {
    ok: true,
    confusionPairs: [],
    leechDecompositions: [],
    totalCards: 200,
    leechCount: 0,
    topicForecasts: [
      {
        deckId: 1,
        deckName: 'Biology',
        currentRetention: 0.9,
        projectedRetention7d: 0.8,
        projectedRetention14d: 0.7,
        projectedRetention30d: 0.5,
        urgentCardsCount: 3,
      },
      {
        deckId: 2,
        deckName: 'Chemistry',
        currentRetention: 0.62,
        projectedRetention7d: 0.5,
        projectedRetention14d: 0.4,
        projectedRetention30d: 0.3,
        urgentCardsCount: 0,
      },
      {
        deckId: 3,
        deckName: 'Physics',
        currentRetention: 0.25,
        projectedRetention7d: 0.2,
        projectedRetention14d: 0.15,
        projectedRetention30d: 0.1,
        urgentCardsCount: 8,
      },
    ],
  },
}
window.fetch = (async (input: RequestInfo | URL) => {
  const url = String(input).split('?')[0]!
  const body = fixtures[url]
  return new Response(JSON.stringify(body ?? {}), { status: body ? 200 : 404 })
}) as typeof window.fetch

function Surface(): React.ReactElement {
  if (view === 'arena') return <ArenaProgressPanel />
  if (view === 'nemesis') return <NemesisPanel />
  if (view === 'weakness')
    return (
      <LayoutTree>
        <WeaknessRadarPage />
      </LayoutTree>
    )
  const set = CANONICAL_CONTRASTING_SETS[0]!
  const evaluation = evaluateContrastingAttempt(set, {
    setId: set.id,
    inventedMetricName: 'Packing Density Ratio',
    formulaDescription:
      'Dividing mass by volume yields density; values below 1.0 float, above 1.0 sink.',
    selectedDimensionIds: ['dim-mass-vol-ratio', 'dim-displacement-equilibrium'],
    variantRankings: [
      'cyl-balsa-disc',
      'cyl-hollow-steel',
      'cyl-oak-block',
      'cyl-neutral-gel',
      'cyl-aluminum-rod',
      'cyl-lead-bullet',
    ],
    impasseEncountered: true,
    reflectionNotes: 'Heavy oak floats while light lead sinks because of displaced water volume.',
  })
  return <ContrastingCasesHUD evaluation={evaluation} activeSetTitle={set.title} />
}
// The route this entry stands in for, so the shell highlights it (#8002).
setHarnessPathname('/weakness')
createRoot(document.getElementById('root')!).render(
  <div className="mx-auto max-w-4xl p-3">
    <Surface />
  </div>,
)
