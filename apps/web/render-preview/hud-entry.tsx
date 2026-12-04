/** Host page for the shared HUDs (S4-S46). ?hud=skills|sleep|... in a max-w-6xl content box. */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { CANONICAL_SKILLS } from '@learning-hub/core/skills/skills-engine'
import { SkillsHUD } from '@/ui/SkillsHUD'
import { SleepConsolidationHUD } from '@/ui/SleepConsolidationHUD'

import { ConceptInspectorHUD } from '@/ui/ConceptInspectorHUD'
import { FeedbackStudioHUD } from '@/ui/FeedbackStudioHUD'
import { CardiacCoherenceHUD } from '@/ui/CardiacCoherenceHUD'
import { AdaptiveExamHUD } from '@/ui/AdaptiveExamHUD'

const hud = new URLSearchParams(window.location.search).get('hud') ?? 'skills'
const skill = Object.values(CANONICAL_SKILLS)[0]!
const noop = () => {}

const HUDS: Record<string, () => React.ReactNode> = {
  skills: () => (
    <SkillsHUD
      skill={skill}
      currentPhaseIndex={1}
      lastResult={{
        skillName: skill.meta.title, timestamp: '2026-12-04', rawOutput: '', clarityIndex: 72, rigorScore: 88,
        ambiguitiesResolved: [], assumptionsSurfaced: [], suggestedNextSkill: 'to-prd',
      }}
      onSelectNextSkill={noop}
    />
  ),
  inspector: () => (
    <ConceptInspectorHUD title="Bayes' theorem" domain="Probability" mastery={0.42} retention={0.71} fsrsStabilityDays={6.5} lapses={2} dependentsCount={5} isBottleneck bottleneckReason="Gates four downstream concepts" prerequisites={[]} onStartRemedialDrill={noop} onSimulateLearningPath={noop} onClose={noop} />
  ),
  feedback: () => <FeedbackStudioHUD feedbackQualityIndex={74} formativeAlignmentScore={80} levelBalanceScore={62} selfFocusSafetyScore={91} statementCount={7} />,
  cardiac: () => <CardiacCoherenceHUD interBeatIntervals={[810, 840, 870, 900, 860, 830, 850, 880, 910, 870, 840, 820, 860, 890]} protocolName="Resonance 5.5" isBreathingActive onOpenStudio={noop} />,
  exam: () => <AdaptiveExamHUD currentTheta={0.4} currentSem={0.38} targetSem={0.3} questionNumber={12} totalQuestionsLimit={30} timeRemainingSeconds={1260} />,
  sleep: () => (
    <SleepConsolidationHUD activeCuesCount={24} playedCuesCount={9} currentFrequency={40} isNightMode={false} onToggleNightMode={noop} onMintQueue={noop} />
  ),
}

document.documentElement.lang = 'en'
document.documentElement.dir = 'ltr'
createRoot(document.getElementById('root') as HTMLElement).render(
  <main className="min-h-screen bg-neutral-50 text-neutral-900 dark:bg-(--hub-bg) dark:text-neutral-100">
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 space-y-6">{(HUDS[hud] ?? HUDS.skills)()}</div>
  </main>,
)
