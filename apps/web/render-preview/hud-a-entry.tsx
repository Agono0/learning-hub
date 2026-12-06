/** S4-S51 host for the first half of the *HUD.tsx files. ?hud=<name>&lang=en|ar. Each name mounts the Studio that owns the HUD (the HUD is its first block) or the HUD itself with a fixture. */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { AnchoredInstructionStudio } from '@/components/AnchoredInstructionStudio'
import { ArgumentationStudio } from '@/components/ArgumentationStudio'
import { CognitiveApprenticeshipStudio } from '@/components/CognitiveApprenticeshipStudio'
import { CognitiveLoadStudio } from '@/components/CognitiveLoadStudio'
import { ComplexProblemSolvingStudio } from '@/components/ComplexProblemSolvingStudio'
import { ContrastingCasesStudio } from '@/components/ContrastingCasesStudio'
import { CounterfactualStudio } from '@/components/CounterfactualStudio'
import { DeliberatePracticeStudio } from '@/components/DeliberatePracticeStudio'
import { DesirableDifficultyStudio } from '@/components/DesirableDifficultyStudio'
import { DualCodingStudio } from '@/components/DualCodingStudio'
import { DualProcessStudio } from '@/components/DualProcessStudio'
import { DynamicAssessmentStudio } from '@/components/DynamicAssessmentStudio'
import { ElementInteractivityStudio } from '@/components/ElementInteractivityStudio'
import { EpistemicNetworkStudio } from '@/components/EpistemicNetworkStudio'
import { CollaborativeScriptsStudio } from '@/components/CollaborativeScriptsStudio'

import { CollaborativeScriptsHUD } from '@/ui/CollaborativeScriptsHUD'
import { GenerationMatrixHUD } from '@/ui/GenerationMatrixHUD'
import { CANONICAL_COLLABORATIVE_SCENARIOS } from '@learning-hub/core/collaborative/content'
import { createGenerationLadder, evaluateGenerationTrial } from '@learning-hub/core/generation'
import { evaluateCollaborativeDiscourse, generateCollaborativePeerTurn } from '@learning-hub/core/collaborative/collaborative-engine'

const scenario = CANONICAL_COLLABORATIVE_SCENARIOS[0]!
const peerOpen = {
  id: 'turn-peer-0',
  speaker: 'peer_partner' as const,
  role: scenario.simulatedPeer.role,
  text: scenario.simulatedPeer.initialArgument,
  speechAct: 'transactive_critique' as const,
  epistemicKeywords: ['initial_challenge'],
}
const learnerMsg =
  'I disagree because the synaptic tag only holds if protein synthesis arrives in time, so we should add that boundary condition to the joint invariant.'
const turns = [
  peerOpen,
  {
    id: 'turn-learner-1',
    speaker: 'learner' as const,
    role: 'synthesizer' as const,
    text: learnerMsg,
    speechAct: 'transactive_extension' as const,
    epistemicKeywords: [],
  },
  generateCollaborativePeerTurn(scenario, learnerMsg, 1),
]
const collabEval = (full: boolean) =>
  evaluateCollaborativeDiscourse(scenario, {
    scenarioId: scenario.id,
    learnerInitialPosition: full ? 'Late-LTP provides the protein synthesis substrate.' : '',
    dialogueTurns: full ? turns : [peerOpen],
    jointSynthesis: full
      ? 'Both processes share a tag-and-capture invariant: LTP stabilises only when proteins arrive within the tagging window.'
      : '',
    individualTransferAnswer: '',
  })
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

const q = new URLSearchParams(window.location.search)
const hud = q.get('hud') ?? 'anchored'
const lang = q.get('lang') === 'ar' ? 'ar' : 'en'
try {
  window.localStorage.setItem('language.locale', JSON.stringify(lang))
} catch {}

const VIEWS: Record<string, () => React.ReactNode> = {
  anchored: () => <AnchoredInstructionStudio />,
  argumentation: () => <ArgumentationStudio />,
  apprenticeship: () => <CognitiveApprenticeshipStudio />,
  cogload: () => <CognitiveLoadStudio />,
  collaborative: () => <CollaborativeScriptsStudio />,
  cps: () => <ComplexProblemSolvingStudio />,
  contrasting: () => <ContrastingCasesStudio />,
  counterfactual: () => <CounterfactualStudio />,
  deliberate: () => <DeliberatePracticeStudio />,
  desirable: () => <DesirableDifficultyStudio />,
  dualcoding: () => <DualCodingStudio />,
  dualprocess: () => <DualProcessStudio />,
  dynamic: () => <DynamicAssessmentStudio />,
  interactivity: () => <ElementInteractivityStudio />,
  epistemic: () => <EpistemicNetworkStudio />,
  'collab-empty': () => (
    <CollaborativeScriptsHUD evaluation={collabEval(false)} scenarioTitle={scenario.title} />
  ),
  'collab-full': () => (
    <CollaborativeScriptsHUD evaluation={collabEval(true)} scenarioTitle={scenario.title} />
  ),
  genmatrix: () => <GenerationMatrixHUD ladder={ladder} onSubmitAttempt={() => {}} />,
  'genmatrix-result': () => (
    <GenerationMatrixHUD ladder={ladder} onSubmitAttempt={() => {}} evaluationResult={genResult} />
  ),
}

document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
createRoot(document.getElementById('root') as HTMLElement).render(
  <main className="min-h-screen bg-neutral-50 text-neutral-900 dark:bg-(--hub-bg) dark:text-neutral-100">
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 space-y-6">
      {(VIEWS[hud] ?? VIEWS.anchored)()}
    </div>
  </main>,
)
