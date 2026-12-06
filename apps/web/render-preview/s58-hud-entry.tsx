/** S4-S58 host: ?hud=<name>&lang=en|ar. Mounts the three HUDs with empty and full fixtures. */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { GenerationMatrixHUD } from '@/ui/GenerationMatrixHUD'
import { KnowledgeSpaceHUD } from '@/ui/KnowledgeSpaceHUD'
import { SystemDynamicsHUD } from '@/ui/SystemDynamicsHUD'
import { createGenerationLadder, evaluateGenerationTrial } from '@learning-hub/core/generation'

const ladder = createGenerationLadder(
  'Spaced Repetition',
  'Expanding review intervals optimize consolidation right before memory traces decay',
)
const genResult = evaluateGenerationTrial({
  concept: ladder.concept,
  tier: ladder.tier,
  expectedAnswer: ladder.expectedAnswer,
  userAttempt: ladder.expectedAnswer.split(' ').slice(0, -2).join(' '),
  latencyMs: 4200,
} as never)

const base = {
  sfdr: 0,
  flia: 0,
  dam: 0,
  ars: 0,
  sdi: 0,
  maturityTier: 'linear_reductionist' as const,
  strengths: [],
  systemicFeedback: [],
  archetypeDiscrepancies: [],
  leveragePointAnalysis: 'No intervention proposed yet.',
}
const full = {
  ...base,
  sfdr: 88,
  flia: 92,
  dam: 80,
  ars: 100,
  sdi: 90,
  maturityTier: 'leverage_strategist' as const,
}
const diagnosis = {
  diagnosedState: { itemIds: ['a', 'b'], stateId: '{a,b}' },
  innerFringe: ['b'],
  outerFringe: ['c', 'd'],
} as never

const q = new URLSearchParams(window.location.search)
const hud = q.get('hud') ?? 'genmatrix'
const lang = q.get('lang') === 'ar' ? 'ar' : 'en'
try {
  window.localStorage.setItem('language.locale', JSON.stringify(lang))
} catch {}

const VIEWS: Record<string, () => React.ReactNode> = {
  'sd-zero': () => <SystemDynamicsHUD evaluation={base} scenarioTitle="Fishery collapse" />,
  'sd-full': () => <SystemDynamicsHUD evaluation={full} scenarioTitle="Fishery collapse" />,
  'sd-unconfirmed': () => (
    <SystemDynamicsHUD
      evaluation={{ ...full, ars: 45, sdi: 60 }}
      scenarioTitle="Fishery collapse"
    />
  ),
  'ks-null': () => <KnowledgeSpaceHUD diagnosis={null} domainTitle="Algebra" />,
  'ks-data': () => <KnowledgeSpaceHUD diagnosis={diagnosis} domainTitle="Algebra" />,
  genmatrix: () => (
    <GenerationMatrixHUD ladder={ladder} onSubmitAttempt={() => {}} evaluationResult={genResult} />
  ),
}
document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
createRoot(document.getElementById('root') as HTMLElement).render(
  <main className="min-h-screen bg-neutral-50 text-neutral-900 dark:bg-(--hub-bg) dark:text-neutral-100">
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 space-y-6">
      {(VIEWS[hud] ?? VIEWS.genmatrix)()}
    </div>
  </main>,
)
