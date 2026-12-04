/**
 * Section 4 slice S4-S54 harness: mounts one of the twelve HUDs this slice keyed, inside a
 * max-w-6xl content box (same width the app gives a HUD). Pick it with `?hud=exam`. The runner
 * seeds `language.locale` in localStorage and sets lang/dir before this bundle runs, so the
 * translator reads the Arabic catalog when the shot says Arabic.
 *
 * Every value here is a seeded fixture, not app data: the HUDs are telemetry panels and need a
 * populated evaluation to show their chrome at all. Engine-generated sentences inside an
 * evaluation (feedback text, pathology titles, scaffold instructions) stay English by design, the
 * same as the seeded scenario content the panels are given.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { ar as arabicCatalog } from '@learning-hub/core/i18n/catalogs/ar'
import { registerCatalog } from '@learning-hub/core/i18n/catalogs/registry'

import { AdaptiveExamHUD } from '@/ui/AdaptiveExamHUD'
import { AnalogicalTransferHUD } from '@/ui/AnalogicalTransferHUD'
import { AnchoredInstructionHUD } from '@/ui/AnchoredInstructionHUD'
import { ArgumentationHUD } from '@/ui/ArgumentationHUD'
import { CardiacCoherenceHUD } from '@/ui/CardiacCoherenceHUD'
import { CognitiveApprenticeshipHUD } from '@/ui/CognitiveApprenticeshipHUD'
import { CognitiveFlexibilityHUD } from '@/ui/CognitiveFlexibilityHUD'
import { CognitiveLoadFlowHUD } from '@/ui/CognitiveLoadFlowHUD'
import { CollaborativeScriptsHUD } from '@/ui/CollaborativeScriptsHUD'
import { ComplexProblemSolvingHUD } from '@/ui/ComplexProblemSolvingHUD'
import { ConceptInspectorHUD } from '@/ui/ConceptInspectorHUD'
import { ConceptSchemaHUD } from '@/ui/ConceptSchemaHUD'

registerCatalog('ar', arabicCatalog)

const noop = () => {}

const HUDS: Record<string, () => React.ReactNode> = {
  exam: () => (
    <AdaptiveExamHUD
      currentTheta={0.4}
      currentSem={0.38}
      targetSem={0.3}
      questionNumber={12}
      totalQuestionsLimit={30}
      timeRemainingSeconds={1260}
      sprtDecision="continue"
    />
  ),
  analogy: () => (
    <AnalogicalTransferHUD
      currentSuiteTitle="Solar system vs atom"
      baseDomainName="Solar system"
      targetDomainName="Atom"
      telemetry={{
        suiteId: 's1',
        entityAlignmentAccuracy: 0.8,
        predicatePreservationAccuracy: 0.7,
        systematicityScore: 64,
        surfaceFeatureDisparity: 0.6,
        schemaInductionMaturity: 55,
        spontaneousTransferProbability: 0.48,
        fsrsStabilityBonus: 1.6,
        misalignedEntities: ['sun'],
        missingPredicates: ['attracts'],
        confidenceScore: 4,
        calibrationGap: 0.2,
        timeSpentMs: 42000,
        passMark: 70,
        passed: false,
        feedbackMessage: 'Close. Map the causal relation.',
        schemaSynthesisAdvice: 'State the shared central-force schema.',
      }}
    />
  ),
  anchored: () => (
    <AnchoredInstructionHUD
      activeCaseTitle="Rescue at the reservoir"
      evaluation={
        {
          maturityBand: 'contextual_strategist',
          ikrs: 68,
          sgai: 61,
          eier: 57,
          cpr: 44,
          decisionApproved: false,
          subGoalFeedback: [
            { subGoalId: 'survey', status: 'optimal', message: 'Site survey sequenced first.' },
            {
              subGoalId: 'capacity',
              status: 'dependency_violated',
              message: 'Capacity computed before the inflow rate.',
            },
          ],
          strengths: ['Anchors every step to the story context.'],
          vulnerabilities: ['Drops the reservoir inflow constraint.'],
          pedagogicalFeedback: ['Re-read the anchor before planning the second step.'],
        } as unknown as React.ComponentProps<typeof AnchoredInstructionHUD>['evaluation']
      }
    />
  ),
  argumentation: () => (
    <ArgumentationHUD
      activeDebateTitle="Should the school ban phones?"
      evaluation={
        {
          masteryBand: 'mechanistically_reasoned',
          tapLevel: 3,
          ers: 66,
          ccs: 72,
          eqi: 58,
          rdi: 61,
          evidenceSideFit: 54,
          epistemicStrengths: ['Warrant names the mechanism.'],
          vulnerabilities: ['No counter-theory rebuttal yet.'],
        } as unknown as React.ComponentProps<typeof ArgumentationHUD>['evaluation']
      }
    />
  ),
  cardiac: () => (
    <CardiacCoherenceHUD
      interBeatIntervals={[810, 840, 870, 900, 860, 830, 850, 880, 910, 870, 840, 820, 860, 890]}
      protocolName="Resonance 5.5"
      isBreathingActive
      onOpenStudio={noop}
    />
  ),
  apprenticeship: () => (
    <CognitiveApprenticeshipHUD
      currentStage="scaffolding"
      onSelectStage={noop}
      metrics={
        {
          participationLevel: 'guided_contributor',
          tacitExtractionRate: 0.46,
          fadingIndex: 0.38,
          extractedPrincipleCount: 5,
          totalAvailablePrinciples: 11,
          stageReadiness: {
            modeling: true,
            coaching: true,
            scaffolding: true,
            articulation: false,
            reflection: false,
            exploration: false,
          },
        } as unknown as React.ComponentProps<typeof CognitiveApprenticeshipHUD>['metrics']
      }
    />
  ),
  flexibility: () => (
    <CognitiveFlexibilityHUD
      activeHat="black_hat"
      activeLens="socio_economic"
      onSelectHat={noop}
      onSelectLens={noop}
      evaluation={
        {
          perspectiveDispersionIndex: 0.52,
          hatCoverageCount: 3,
          lensCoverageCount: 2,
          crissCrossDensity: 0.4,
          reductiveBiasMastery: 60,
          cognitiveFlexibilityScore: 58,
          cognitiveRigidityWarning: true,
          feedbackSummary: 'Explore more hats.',
        } as unknown as React.ComponentProps<typeof CognitiveFlexibilityHUD>['evaluation']
      }
    />
  ),
  loadflow: () => (
    <CognitiveLoadFlowHUD
      activeScenarioTitle="Integrals by parts"
      evaluation={
        {
          cli: 0.72,
          tripartiteLoad: {
            isOverloaded: true,
            totalLoadChunks: 5.2,
            capacityLimit: 4,
            freeWorkingMemoryHeadroom: -1.2,
            intrinsicChunks: 2.6,
            extraneousChunks: 1.4,
            germaneChunks: 1.2,
          },
          paasEfficiency: {
            cognitiveEfficiencyIndex: -0.42,
            quadrant: 'low_efficiency',
            performanceZ: -0.3,
            mentalEffortZ: 0.9,
          },
          flowEvaluation: {
            flowZone: 'anxiety',
            challengeToSkillRatio: 1.8,
            flowChannelCoherence: 0.41,
          },
          recommendedIntervention: 'worked_example',
          fsrsModulation: {
            stabilityMultiplier: 0.82,
            difficultyDelta: 0.4,
            recommendedIntervalFactor: 0.7,
          },
          recommendedScaffoldStage: { instruction: 'Drop to a fully worked example.' },
        } as unknown as React.ComponentProps<typeof CognitiveLoadFlowHUD>['evaluation']
      }
    />
  ),
  collaborative: () => (
    <CollaborativeScriptsHUD
      scenarioTitle="Design a fair grading rubric"
      evaluation={
        {
          maturityBand: 'transactive_critic',
          cei: 64,
          tdi: 58,
          eed: 61,
          scr: 50,
          transactiveCounts: {
            transactive_critique: 4,
            transactive_extension: 3,
            transactive_synthesis: 1,
            non_transactive: 6,
          },
          synthesizedInvariantsIdentified: [],
          strengths: ['Challenges peer premises with counter-warrants.'],
          pedagogicalFeedback: ['Close the loop with an explicit synthesis.'],
        } as unknown as React.ComponentProps<typeof CollaborativeScriptsHUD>['evaluation']
      }
    />
  ),
  cps: () => (
    <ComplexProblemSolvingHUD
      scenarioTitle="Stabilise the harbour town"
      currentCycle={3}
      evaluation={
        {
          tier: 'symptom_firefighter',
          compositeCPSIndex: 52,
          controlEfficiency: 58,
          sideEffectAnticipation: 41,
          thematicFocus: 47,
          feedbackMonitoring: 63,
          detectedPathologies: [
            {
              pathology: 'thematic_vagabonding',
              title: 'Thematic vagabonding',
              evidence: 'Switched goals three times in one cycle.',
              mitigation: 'Hold one goal for a full cycle.',
            },
          ],
        } as unknown as React.ComponentProps<typeof ComplexProblemSolvingHUD>['evaluation']
      }
    />
  ),
  inspector: () => (
    <ConceptInspectorHUD
      title="Bayes' theorem"
      domain="Probability"
      mastery={0.42}
      retention={0.71}
      fsrsStabilityDays={6.5}
      lapses={2}
      dependentsCount={5}
      isBottleneck
      bottleneckReason="Gates four downstream concepts"
      prerequisites={[
        { id: 'p1', title: 'Conditional probability', mastery: 0.55, isMastered: false },
      ]}
      onStartRemedialDrill={noop}
      onSimulateLearningPath={noop}
      onClose={noop}
    />
  ),
  schema: () => (
    <ConceptSchemaHUD
      schemaTitle="Photosynthesis"
      domain="Biology"
      activeConceptLabel="Calvin cycle"
      metrics={{
        totalNodes: 14,
        totalPropositions: 19,
        hierarchicalDepth: 4,
        propositionalValidityScore: 0.82,
        crossLinkSynthesisRatio: 0.21,
        meaningfulLearningIndex: 68,
        dominantAssimilationMode: 'derivative_subsumption',
        detectedAnomalies: [],
        isSchemaSound: true,
      }}
    />
  ),
}

const hud = new URLSearchParams(window.location.search).get('hud') ?? 'exam'

createRoot(document.getElementById('root') as HTMLElement).render(
  <main className="min-h-screen bg-neutral-50 text-neutral-900 dark:bg-(--hub-bg) dark:text-neutral-100">
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 space-y-6">
      {(HUDS[hud] ?? HUDS.exam)()}
    </div>
  </main>,
)
