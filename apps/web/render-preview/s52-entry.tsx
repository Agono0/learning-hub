/** S4-S52 host: ?hud=<Name>&v=d|p renders one HUD with a default (d) or populated (p) fixture. */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { GenerationMatrixHUD } from '@/ui/GenerationMatrixHUD'
import { InformationGapHUD } from '@/ui/InformationGapHUD'
import { InquiryHUD } from '@/ui/InquiryHUD'
import { InterleavingHUD } from '@/ui/InterleavingHUD'
import { KnowledgeSpaceHUD } from '@/ui/KnowledgeSpaceHUD'
import { MetacognitiveCalibrationHUD } from '@/ui/MetacognitiveCalibrationHUD'
import { ModelInquiryHUD } from '@/ui/ModelInquiryHUD'
import { OntologicalShiftHUD } from '@/ui/OntologicalShiftHUD'
import { PeerInstructionHUD } from '@/ui/PeerInstructionHUD'
import { ProductiveFailureHUD } from '@/ui/ProductiveFailureHUD'
import { ReciprocalTeachingHUD } from '@/ui/ReciprocalTeachingHUD'
import { ReflectiveEquilibriumHUD } from '@/ui/ReflectiveEquilibriumHUD'
import { RepresentationalFluencyHUD } from '@/ui/RepresentationalFluencyHUD'
import { SelfExplanationHUD } from '@/ui/SelfExplanationHUD'
import { SelfRegulatedLearningHUD } from '@/ui/SelfRegulatedLearningHUD'
import { SkillsHUD } from '@/ui/SkillsHUD'
import { SleepConsolidationHUD } from '@/ui/SleepConsolidationHUD'
import { SpatialCognitionHUD } from '@/ui/SpatialCognitionHUD'
import { SpatialLocusHUD } from '@/ui/SpatialLocusHUD'
import { SuccessiveRelearningHUD } from '@/ui/SuccessiveRelearningHUD'
import { SystemDynamicsHUD } from '@/ui/SystemDynamicsHUD'
import { TechniqueAuditHUD } from '@/ui/TechniqueAuditHUD'
import { ThresholdLiminalHUD } from '@/ui/ThresholdLiminalHUD'
import { ToulminArgumentHUD } from '@/ui/ToulminArgumentHUD'
import { CANONICAL_SKILLS } from '@learning-hub/core/skills/skills-engine'
import { auditDesirableDifficulty } from '@learning-hub/core/difficulty-audit'

const q = new URLSearchParams(window.location.search)
const hud = q.get('hud') ?? 'Skills'
const P = q.get('v') === 'p'
const noop = () => {}
const skill = Object.values(CANONICAL_SKILLS)[0]!

const kst = (id: string, title: string) => ({
  id,
  title,
  description: 'd',
  domain: 'Algebra',
  difficulty: 0.5,
  estimatedTimeMinutes: 5,
  slipProbability: 0.1,
  guessProbability: 0.15,
  tags: [],
  skillsRequired: [],
  prompt: 'p',
  solution: 's',
})
const cat = (id: string, label: string) => ({
  id,
  label,
  deepPrinciple: 'Conservation of energy governs the whole process',
  structuralSignature: { a: 'x' },
  discriminationHint: 'Look for what is conserved, not the story.',
})
const toulmin = (types: string[]) => ({
  id: 'g1',
  topic: 'Remote work raises productivity',
  primaryClaimId: 'n0',
  nodes: types.map((t, i) => ({
    id: `n${i}`,
    type: t,
    text: `${t} statement number ${i}: a reasonably long sentence to test wrapping on narrow screens`,
    authorRole: 'learner',
    confidence: 0.6 + i * 0.05,
    verified: i % 2 === 0,
  })),
  edges: types
    .slice(1)
    .map((t, i) => ({
      id: `e${i}`,
      source: `n${i + 1}`,
      target: 'n0',
      relation: 'supports',
      strength: 0.8,
    })),
})

const F: Record<string, () => React.ReactNode> = {
  GenerationMatrixHUD: () => (
    <GenerationMatrixHUD
      ladder={
        {
          concept: 'Photosynthesis',
          tier: P ? 'semantic_anagram' : 'stem_completion',
          tierLevel: P ? 2 : 1,
          challengeText:
            'Reconstruct the definition of photosynthesis from the scrambled tokens below.',
          maskedTarget: 'ph_t_s_nth_s_s',
          scrambledTokens: ['light', 'converts', 'energy', 'into', 'chemical'],
          expectedAnswer: 'light energy into chemical energy',
          hint: 'Starts with light',
          generationMultiplier: 1.45,
        } as any
      }
      onSubmitAttempt={noop}
      evaluationResult={
        P
          ? ({
              concept: 'Photosynthesis',
              tier: 'semantic_anagram',
              similarityScore: 0.82,
              isCorrect: true,
              retentionMultiplier: 1.6,
              recommendedNextTier: 'reverse_query',
              feedback: 'Strong reconstruction of the process.',
            } as any)
          : null
      }
      onAdvanceTier={noop}
    />
  ),
  InformationGapHUD: () => (
    <InformationGapHUD
      metrics={{
        priorKnowledgeLevel: P ? 0.5 : 0,
        epistemicTensionScore: P ? 0.55 : 0,
        cluesRevealedCount: P ? 2 : 0,
        totalAvailableClues: 5,
        gapSalienceIndex: P ? 0.7 : 0,
        memoryFacilitationMultiplier: P ? 1.6 : 1,
        isResolved: false,
        epistemicDriveStatus: P ? 'peak_tension' : 'dormant',
      }}
      collativeVariable={P ? 'incongruity' : 'novelty'}
      currentMysteryTitle="Why does the moon always show the same face to Earth, even though it rotates?"
      onKnowledgeAdjust={noop}
    />
  ),
  InquiryHUD: () => (
    <InquiryHUD
      activeLabTitle={P ? 'Pendulum lab: variables that change the period' : undefined}
      metrics={{
        votatRigorIndex: P ? 0.82 : 0,
        confirmationBiasIndex: P ? 0.4 : 0,
        anomalousDataResolutionIndex: P ? 76 : 0,
        hypothesisEvidenceAlignmentScore: P ? 71 : 0,
        scientificDiscoveryIndex: P ? 88 : 0,
        inquiryMasteryBand: P ? 'Master Empirical Scientist' : 'Unsystematic Explorer',
        sddsSearchEfficiencyRatio: P ? 0.66 : 0,
        qualitativeDiagnostic:
          'Strict single-variable isolation with active falsification of the first hypothesis.',
        pedagogicalAdvice:
          'Next, design a test where the length hypothesis predicts a result that could fail.',
      }}
    />
  ),
  InterleavingHUD: () => (
    <InterleavingHUD
      telemetry={{
        totalAttempts: P ? 24 : 0,
        accuracy: P ? 0.62 : 0,
        matrix: P
          ? ['a', 'b', 'c'].flatMap((t) =>
              ['a', 'b', 'c'].map((c) => ({
                trueCategoryId: t,
                chosenCategoryId: c,
                count: t === c ? 6 : 1,
              })),
            )
          : [],
        surfaceBiasScore: P ? 0.44 : 0,
        meanReactionMs: P ? 2300 : null,
        perCategoryRecall: P
          ? [
              { categoryId: 'a', correct: 6, total: 8, recall: 0.75 },
              { categoryId: 'b', correct: 4, total: 8, recall: 0.5 },
              { categoryId: 'c', correct: 5, total: 8, recall: 0.62 },
            ]
          : [],
        topConfusions: P ? [{ trueCategoryId: 'b', chosenCategoryId: 'a', count: 3 }] : [],
      }}
      sequenceMetrics={{
        categoryEntropy: P ? 1.5 : 0,
        blockingFactor: P ? 0.1 : 1,
        transitionCount: P ? 20 : 0,
        meanAdjacentContrast: P ? 0.7 : 0,
        meanCategoryLag: P ? 2.2 : 0,
      }}
      categories={[
        cat('a', 'Momentum conservation'),
        cat('b', 'Energy conservation'),
        cat('c', 'Angular momentum'),
      ]}
      contrastMatrix={[
        {
          categoryA: 'a',
          categoryB: 'b',
          surfaceDistance: 0.2,
          structuralDistance: 0.8,
          contrastUtility: 0.7,
          confusability: 0.6,
        },
        {
          categoryA: 'a',
          categoryB: 'c',
          surfaceDistance: 0.5,
          structuralDistance: 0.5,
          contrastUtility: 0.4,
          confusability: 0.3,
        },
      ]}
      practiceAccuracy={P ? 0.58 : 0}
    />
  ),
  KnowledgeSpaceHUD: () => (
    <KnowledgeSpaceHUD
      domainTitle={P ? 'Linear equations and inequalities' : undefined}
      session={
        P
          ? ({
              sessionId: 's',
              domainId: 'd',
              step: 5,
              history: [],
              stateProbabilities: {},
              itemMasteryProbabilities: {},
              currentEntropy: 1.2,
              mostLikelyStateId: 'S3',
              confidence: 0.72,
              nextSuggestedItemId: 'i4',
              isTerminated: false,
              terminationReason: 'in_progress',
            } as any)
          : null
      }
      diagnosis={
        P
          ? ({
              diagnosedState: { stateId: 'S3', itemIds: ['i1', 'i2'], level: 2 },
              confidence: 0.72,
              entropy: 1.2,
              innerFringe: ['i2'],
              outerFringe: ['i3', 'i4'],
              masteredItems: [kst('i1', 'Isolate a variable'), kst('i2', 'Combine like terms')],
              readyToLearnItems: [
                kst('i3', 'Distribute over parentheses'),
                kst('i4', 'Solve with variables on both sides'),
              ],
              prerequisiteGaps: [{ itemId: 'i5', missingPrerequisites: ['i3', 'i4'] }],
            } as any)
          : null
      }
    />
  ),
  MetacognitiveCalibrationHUD: () => (
    <MetacognitiveCalibrationHUD
      profile={{
        sampleSize: P ? 40 : 0,
        overallAccuracy: P ? 0.6 : 0,
        meanConfidence: P ? 0.82 : 0,
        brierScore: P ? 0.24 : 0,
        murphyDecomposition: { reliability: 0.1, resolution: 0.05, uncertainty: 0.24 } as any,
        goodmanKruskalGamma: P ? 0.31 : 0,
        absoluteOverconfidenceBias: P ? 0.22 : 0,
        calibrationBins: [],
        hypercorrectionOpportunityRate: P ? 0.4 : 0,
        hypercorrectionCount: P ? 6 : 0,
        metacognitiveCalibrationIndex: P ? 48 : 0,
        status: P ? 'severe_fluency_illusion' : 'no_evidence',
        dominantCognitiveIllusion: P ? 'fluency_illusion' : null,
        recommendations: P
          ? ['Test yourself before rereading.', 'Rate confidence before seeing the answer.']
          : [],
      }}
      lastEpistemicSurpriseScore={P ? 0.8 : 0}
      isHypercorrectionTriggered={P}
      currentIllusion={P ? 'conjunction_fallacy' : null}
    />
  ),
  ModelInquiryHUD: () => (
    <ModelInquiryHUD
      scenarioTitle="Why does a spinning top stay upright?"
      activePhase={P ? 'bridging_synthesis' : undefined}
      evaluation={{
        scenarioId: 's',
        extremeCaseScore: P ? 80 : 0,
        animationFidelityScore: P ? 64 : 0,
        bridgingAnalogyScore: P ? 72 : 0,
        modelModificationScore: P ? 55 : 0,
        compositeIndex: P ? 68 : 0,
        tier: P ? 'perturbation_analyst' : 'folk_intuition',
        tierDescription: 'Tests the model against extreme cases and revises it.',
        feedback: {
          strengths: P ? ['Chose a sharp extreme case.'] : [],
          blindspots: P ? ['Animation skipped friction.'] : [],
          recommendations: P ? ['Add a bridging analogy with a bicycle wheel.'] : [],
        },
        fsrsCardCount: P ? 4 : 0,
      }}
    />
  ),
  OntologicalShiftHUD: () => (
    <OntologicalShiftHUD
      scenarioTitle="Diffusion of a dye in water"
      posnerConditions={{
        dissatisfaction: P ? 0.7 : 0,
        intelligibility: P ? 0.5 : 0,
        plausibility: P ? 0.4 : 0,
        fruitfulness: P ? 0.3 : 0,
      }}
      diagnosis={{
        scenarioId: 's',
        learnerBranch: 'direct_process',
        targetBranch: 'emergent_process',
        isOntologicalMismatch: true,
        discrepancyGap: P ? 0.7 : 1,
        detectedPPrim: 'force_as_mover',
        mentalModelStage: P ? 'synthetic_compromise_model' : 'initial_naive_model',
        posnerAccommodationIndex: P ? 0.5 : 0,
        syntheticCompromiseRisk: P ? 0.6 : 0,
        conceptualShiftReadiness: P ? 0.55 : 0,
      }}
    />
  ),
  PeerInstructionHUD: () => (
    <PeerInstructionHUD
      activeSuiteTitle={P ? 'Newton laws ConcepTest suite' : undefined}
      metrics={{
        hakeNormalizedGain: P ? 0.5 : 0,
        mazurPolarizationIndex: P ? 0.4 : 0,
        peerDiscussionConvergence: P ? 0.7 : 0,
        isomorphicTransferScore: P ? 74 : 0,
        confidenceCalibrationDelta: P ? 0.12 : 0,
        mazurWindowRecommendedAction: P ? 'peer_discussion' : 're_explain',
        engagementBand: P ? 'Robust Conceptual Gain' : 'Transmissionist Baseline',
        smithLearningVerification: P,
        qualitativeSummary: 'Discussion moved most peers to the correct answer.',
        pedagogicalAdvice: 'Keep the 30 to 70 percent window for the next item.',
      }}
    />
  ),
  ProductiveFailureHUD: () => (
    <ProductiveFailureHUD
      activeScenarioTitle={P ? 'Variance before the formula' : undefined}
      pfiNote={P ? null : 'Not scored: generation was skipped'}
      cigNote={P ? null : 'Waiting for all three self ratings'}
      metrics={{
        generationDiversityIndex: P ? 0.7 : 0,
        impasseSensitivityScore: P ? 66 : 0,
        consolidationIntegrationGain: P ? 58 : 0,
        adaptiveTransferScore: P ? 71 : 0,
        productiveFailureIndex: P ? 69 : 0,
        failureToMasteryRatio: P ? 0.8 : 0,
        masteryBand: P ? 'Consolidated Thinker' : 'Novice Intuition',
        qualitativeFeedback: 'You produced several solution types before instruction.',
        recommendedIntervention: 'Compare your best attempt with the canonical method.',
      }}
    />
  ),
  ReciprocalTeachingHUD: () => (
    <ReciprocalTeachingHUD
      activePassageTitle={P ? 'The water cycle: evaporation and condensation' : undefined}
      evaluation={
        {
          totalTurns: P ? 12 : 0,
          userTurnsCount: P ? 6 : 0,
          icap: {
            passiveRatio: P ? 0.1 : 0,
            activeRatio: P ? 0.2 : 0,
            constructiveRatio: P ? 0.4 : 0,
            interactiveRatio: P ? 0.3 : 0,
            ics: P ? 64 : 0,
          },
          strategy: {
            roleFrequencies: {
              questioner: P ? 3 : 0,
              clarifier: P ? 1 : 0,
              summarizer: P ? 2 : 0,
              predictor: 0,
            },
            rsbs: P ? 58 : 0,
            dominantRole: 'questioner',
            neglectedRoles: P ? ['predictor'] : [],
          },
          elaboration: {
            avgScore: P ? 62 : 0,
            edi: P ? 55 : 0,
            causalConnectorsCount: P ? 4 : 0,
            depthCategory: P ? 'moderate' : 'superficial',
          },
          repair: { attemptedRepairs: P ? 3 : 0, successfulRepairs: P ? 2 : 0, mrr: P ? 0.66 : 0 },
          rdms: P ? 63 : 0,
          masteryBand: P ? 'developing_active' : 'novice_passive',
          feedback: P ? ['Good questions, few predictions.'] : [],
          recommendations: P ? ['Try predicting the next paragraph.'] : [],
        } as any
      }
    />
  ),
  ReflectiveEquilibriumHUD: () => (
    <ReflectiveEquilibriumHUD
      activeTier="general_principle"
      onSelectTier={noop}
      evaluation={
        {
          coherenceIndex: P ? 66 : 0,
          resolvedTriadCount: P ? 3 : 0,
          skippedTriadIds: [],
          unresolvedContradictionCount: P ? 2 : 0,
          compositeEpistemicScore: P ? 61 : 0,
          isEquilibriumAchieved: false,
          feedbackSummary: 'Resolve the open contradictions.',
          brierMetrics: {
            brierScore: 0.21,
            brierCalibrationIndex: P ? 0.79 : 0,
            meanSubjectiveConfidence: 0.82,
            empiricalAccuracyRate: 0.64,
            overconfidenceGap: P ? 0.18 : 0,
            calibrationGrade: 'Moderate Overconfidence',
            calibrationBuckets: [
              {
                confidenceBand: '70-79%',
                predictedMean: 0.75,
                observedFrequency: 0.6,
                sampleCount: 5,
              },
            ],
          },
        } as any
      }
    />
  ),
  RepresentationalFluencyHUD: () => (
    <RepresentationalFluencyHUD
      activeModality={P ? 'visual_geometric' : 'symbolic_formal'}
      problemTitle="Gradient descent on a quadratic bowl"
      onModalitySelect={noop}
      metrics={{
        problemId: 'p',
        exploredModalities: P ? ['symbolic_formal', 'visual_geometric', 'computational_code'] : [],
        completedChallengeIds: P ? ['c1', 'c2'] : [],
        correctChallengeIds: P ? ['c1'] : [],
        averageTranslationLatencyMs: P ? 4200 : 0,
        representationalCoordinationGap: P ? 0.4 : 0,
        crossModalCoherenceScore: P ? 0.6 : 0,
        representationalFluencyIndex: P ? 0.55 : 0,
      }}
    />
  ),
  SelfExplanationHUD: () => (
    <SelfExplanationHUD
      currentStepNumber={P ? 3 : 1}
      totalSteps={8}
      activeRuleName={P ? 'Chain rule (composition of derivatives)' : null}
      telemetry={
        P
          ? {
              stepId: 's3',
              stepNumber: 3,
              justificationType: 'goal_operator',
              justificationDepthScore: 64,
              ruleNamingAccuracy: true,
              inversionMastery: false,
              mechanisticKeywordCoverage: 0.5,
              similarityScore: 0.4,
              retentionPotentiationMultiplier: 1.8,
              feedbackMessage: 'Name the rule that licenses this step.',
              identifiedDeficiencies: ['Missing precondition', 'No inverse case'],
            }
          : null
      }
    />
  ),
  SelfRegulatedLearningHUD: () => (
    <SelfRegulatedLearningHUD
      activePhase={P ? 'performance_control' : 'forethought'}
      challengeTitle="Plan and monitor a 90 minute calculus session"
      onPhaseSelect={noop}
      metrics={{
        cyclicalMaturityIndex: P ? 0.6 : 0,
        forethoughtPlanningQuality: P ? 0.7 : 0,
        volitionalControlEfficiency: P ? 0.5 : 0,
        attributionalResilienceScore: P ? 0.4 : 0,
        goalAttainmentScale: P ? 1 : -2,
        completedPhasesCount: P ? 2 : 0,
        isForethoughtComplete: P,
        isPerformanceComplete: false,
        isReflectionComplete: false,
        currentMaturityTier: P ? 'strategic_regulator' : 'naive_regulator',
      }}
    />
  ),
  SkillsHUD: () => (
    <SkillsHUD
      skill={skill}
      currentPhaseIndex={P ? 1 : 0}
      lastResult={
        P
          ? ({
              skillName: skill.meta.title,
              timestamp: '2026-12-04',
              rawOutput: '',
              clarityIndex: 72,
              rigorScore: 88,
              ambiguitiesResolved: ['scope'],
              assumptionsSurfaced: ['one user'],
              suggestedNextSkill: 'to-prd',
            } as any)
          : null
      }
      onSelectNextSkill={noop}
    />
  ),
  SleepConsolidationHUD: () => (
    <SleepConsolidationHUD
      activeCuesCount={P ? 24 : 0}
      playedCuesCount={P ? 9 : 0}
      currentFrequency={P ? 40 : null}
      isNightMode={false}
      onToggleNightMode={noop}
      onMintQueue={noop}
      isMinting={P}
    />
  ),
  SpatialCognitionHUD: () => (
    <SpatialCognitionHUD
      currentDisparityDeg={P ? 90 : 0}
      measuredReactionTimeMs={P ? 2400 : undefined}
      expectedReactionTimeMs={P ? 1800 : undefined}
      isCongruentStimulus={P ? false : undefined}
      metrics={{
        mentalRotationVelocityDegPerSec: P ? 55 : 0,
        chiralityDiscriminationAccuracy: P ? 0.7 : 0,
        kinematicStepCoherence: P ? 0.6 : 0,
        spatialDisparityToleranceDeg: P ? 80 : 0,
        alignmentBiasFactor: P ? 0.2 : 0,
        overallSpatialVisualizationIndex: P ? 0.58 : 0,
        skillTier: P ? 'constrained_3d_animator' : 'piecemeal_2d_rotator',
        recommendations: P ? ['Practice chirality pairs.'] : [],
      }}
    />
  ),
  SpatialLocusHUD: () => (
    <SpatialLocusHUD
      locus={{
        id: 'l1',
        title: P ? 'Pedestal in the north hall of the memory palace' : 'Locus Anchor',
        position: [1.2, 0, -3.4],
        rotationY: 0,
        assetType: 'pedestal_plaque',
      }}
      distanceMeters={P ? 2.4 : 0}
      stereoPan={P ? -0.6 : 0}
      cardContent={P ? { front: 'What is the capital of Australia?', back: 'Canberra' } : undefined}
      onRecordRecall={noop}
      onStartTour={noop}
      onClose={noop}
    />
  ),
  SuccessiveRelearningHUD: () => (
    <SuccessiveRelearningHUD
      currentSessionIndex={P ? 2 : 0}
      totalSessions={4}
      sessionCriterionPercent={P ? 90 : 0}
      activeQueueCount={P ? 14 : 0}
      completedCount={P ? 22 : 0}
      ebbinghausSavingsPercent={P ? 38 : 0}
      retentionDecayLambda={P ? 0.12 : 0}
      estimatedRetention={P ? 0.74 : 0}
      nextSessionDueInDays={P ? 3 : null}
      onAdvanceSession={noop}
      canAdvanceSession={P}
    />
  ),
  SystemDynamicsHUD: () => (
    <SystemDynamicsHUD
      scenarioTitle="Fishery collapse: the tragedy of the commons"
      canonicalArchetype={P ? 'tragedy_of_the_commons' : undefined}
      evaluation={{
        sfdr: P ? 70 : 0,
        flia: P ? 62 : 0,
        dam: P ? 48 : 0,
        ars: P ? 80 : 0,
        sdi: P ? 66 : 0,
        maturityTier: P ? 'feedback_aware' : 'linear_reductionist',
        strengths: P ? ['Separates stocks from flows.'] : [],
        systemicFeedback: P ? ['The reinforcing loop is named but the delay is missed.'] : [],
        archetypeDiscrepancies: P ? ['Labelled as limits to growth'] : [],
        leveragePointAnalysis: P ? 'Quota enforcement is the high-leverage point.' : '',
      }}
    />
  ),
  TechniqueAuditHUD: () => (
    <TechniqueAuditHUD
      report={
        P
          ? auditDesirableDifficulty(
              {
                minutesByTechnique: {
                  rereading: 120,
                  highlighting: 60,
                  practice_testing: 40,
                  distributed_practice: 20,
                },
                windowDays: 14,
              } as any,
              {
                retrievalMinutes: 60,
                sessionCount: 6,
                retrievalMinutesByDay: [10, 0, 20, 0, 30],
                consecutiveSameDeckReviews: 12,
                totalReviews: 40,
                distinctDecks: 3,
              } as any,
            )
          : auditDesirableDifficulty({ minutesByTechnique: {}, windowDays: 14 } as any)
      }
    />
  ),
  ThresholdLiminalHUD: () => (
    <ThresholdLiminalHUD
      phase={P ? 'LIMINAL_OSCILLATING' : 'PRE_LIMINAL'}
      fluencyScore={P ? 62 : 0}
      mimicryRiskScore={P ? 44 : 0}
      oscillationStability={P ? 51 : 0}
      unlockedDownstreamCount={P ? 3 : 0}
      canCrossPortal={P}
    />
  ),
  ToulminArgumentHUD: () => (
    <ToulminArgumentHUD
      graph={
        P
          ? (toulmin(['claim', 'ground', 'warrant', 'backing', 'qualifier', 'rebuttal']) as any)
          : ({
              id: 'g',
              topic: 'Empty argument',
              primaryClaimId: 'n0',
              nodes: [
                {
                  id: 'n0',
                  type: 'claim',
                  text: 'Claim text',
                  authorRole: 'learner',
                  confidence: 0.8,
                  verified: false,
                },
              ],
              edges: [],
            } as any)
      }
      onAddNode={noop}
      onChallengeNode={noop}
      onExportCards={noop}
    />
  ),
}

document.documentElement.lang = 'en'
document.documentElement.dir = 'ltr'
createRoot(document.getElementById('root') as HTMLElement).render(
  <main className="min-h-screen bg-neutral-50 text-neutral-900 dark:bg-(--hub-bg) dark:text-neutral-100">
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 space-y-6">
      {(F[hud] ?? F.SkillsHUD)()}
    </div>
  </main>,
)
