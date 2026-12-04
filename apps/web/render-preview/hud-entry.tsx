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

import { TechniqueAuditHUD } from '@/ui/TechniqueAuditHUD'
import { ConceptSchemaHUD } from '@/ui/ConceptSchemaHUD'
import { AnalogicalTransferHUD } from '@/ui/AnalogicalTransferHUD'
import { SpatialLocusHUD } from '@/ui/SpatialLocusHUD'
import { auditDesirableDifficulty, TECHNIQUE_IDS } from '@learning-hub/core/difficulty-audit'

import { FadedScaffoldingHUD } from '@/ui/FadedScaffoldingHUD'
import { ToulminArgumentHUD } from '@/ui/ToulminArgumentHUD'
import { CognitiveFlexibilityHUD } from '@/ui/CognitiveFlexibilityHUD'
import { ReflectiveEquilibriumHUD } from '@/ui/ReflectiveEquilibriumHUD'

const hud = new URLSearchParams(window.location.search).get('hud') ?? 'skills'
const skill = Object.values(CANONICAL_SKILLS)[0]!
const noop = () => {}

const HUDS: Record<string, () => React.ReactNode> = {
  skills: () => (
    <SkillsHUD
      skill={skill}
      currentPhaseIndex={1}
      lastResult={{
        skillName: skill.meta.title,
        timestamp: '2026-12-04',
        rawOutput: '',
        clarityIndex: 72,
        rigorScore: 88,
        ambiguitiesResolved: [],
        assumptionsSurfaced: [],
        suggestedNextSkill: 'to-prd',
      }}
      onSelectNextSkill={noop}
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
      prerequisites={[]}
      onStartRemedialDrill={noop}
      onSimulateLearningPath={noop}
      onClose={noop}
    />
  ),
  feedback: () => (
    <FeedbackStudioHUD
      feedbackQualityIndex={74}
      formativeAlignmentScore={80}
      levelBalanceScore={62}
      selfFocusSafetyScore={91}
      statementCount={7}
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
  exam: () => (
    <AdaptiveExamHUD
      currentTheta={0.4}
      currentSem={0.38}
      targetSem={0.3}
      questionNumber={12}
      totalQuestionsLimit={30}
      timeRemainingSeconds={1260}
    />
  ),
  technique: () => (
    <TechniqueAuditHUD
      report={auditDesirableDifficulty({
        windowDays: 7,
        minutesByTechnique: Object.fromEntries(
          TECHNIQUE_IDS.slice(0, 4).map((id, i) => [id, 40 + i * 35]),
        ),
      })}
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
  analogical: () => (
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
  locus: () => (
    <SpatialLocusHUD
      locus={{
        id: 'l1',
        title: 'Library pedestal',
        position: [1, 0, 2],
        rotationY: 0,
        assetType: 'pedestal_plaque',
      }}
      distanceMeters={3.2}
      stereoPan={-0.4}
      retentionBonusMultiplier={1.25}
      cardContent={{ front: 'Capital of Peru?', back: 'Lima' }}
      onRecordRecall={noop}
      onStartTour={noop}
      onClose={noop}
    />
  ),
  faded: () => (
    <FadedScaffoldingHUD
      stage={2}
      strategy="adaptive"
      domain="Algebra"
      problemTitle="Solve 3x + 7 = 22"
      activeStepIndex={2}
      totalSteps={5}
      elementInteractivity={0.6}
      cognitiveLoad={{
        intrinsicLoad: 2.4,
        extraneousLoad: 1.1,
        germaneLoad: 1.8,
        totalLoad: 5.3,
        workingMemoryCapacity: 4,
        overloadProbability: 0.58,
        isOverloaded: true,
        recommendedIntervention: 'fade_faster',
      }}
      onStageChange={noop}
      onStrategyChange={noop}
    />
  ),
  toulmin: () => (
    <ToulminArgumentHUD
      onAddNode={noop}
      onChallengeNode={noop}
      onExportCards={noop}
      graph={{
        id: 'g1',
        topic: 'Should homework be abolished?',
        primaryClaimId: 'c',
        nodes: [
          {
            id: 'c',
            type: 'claim',
            text: 'Homework should be abolished',
            authorRole: 'learner',
            confidence: 0.7,
            verified: false,
          },
          {
            id: 'g',
            type: 'ground',
            text: 'Studies show weak effect in primary school',
            authorRole: 'learner',
            confidence: 0.8,
            verified: true,
          },
          {
            id: 'w',
            type: 'warrant',
            text: 'Practices without measurable benefit should be dropped',
            authorRole: 'neutral',
            confidence: 0.6,
            verified: false,
          },
          {
            id: 'r',
            type: 'rebuttal',
            text: 'Unless it builds study habits',
            authorRole: 'antithesis',
            confidence: 0.5,
            verified: false,
          },
        ],
        edges: [
          { id: 'e1', source: 'g', target: 'c', relation: 'supports', strength: 0.8 },
          { id: 'e2', source: 'w', target: 'c', relation: 'warrants', strength: 0.7 },
          { id: 'e3', source: 'r', target: 'c', relation: 'rebuts', strength: 0.5 },
        ],
      }}
    />
  ),
  flex: () => (
    <CognitiveFlexibilityHUD
      activeHat="black_hat"
      activeLens="socio_economic"
      onSelectHat={noop}
      onSelectLens={noop}
      evaluation={{
        perspectiveDispersionIndex: 0.52,
        hatCoverageCount: 3,
        lensCoverageCount: 2,
        crissCrossDensity: 0.4,
        reductiveBiasMastery: 60,
        cognitiveFlexibilityScore: 58,
        cognitiveRigidityWarning: true,
        feedbackSummary: 'Explore more hats.',
      }}
    />
  ),
  reflective: () => (
    <ReflectiveEquilibriumHUD
      activeTier="general_principle"
      onSelectTier={noop}
      evaluation={{
        coherenceIndex: 66,
        resolvedTriadCount: 3,
        skippedTriadIds: [],
        unresolvedContradictionCount: 2,
        compositeEpistemicScore: 61,
        isEquilibriumAchieved: false,
        feedbackSummary: 'Resolve the open contradictions.',
        brierMetrics: {
          brierScore: 0.21,
          brierCalibrationIndex: 0.79,
          meanSubjectiveConfidence: 0.82,
          empiricalAccuracyRate: 0.64,
          overconfidenceGap: 0.18,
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
      }}
    />
  ),
  sleep: () => (
    <SleepConsolidationHUD
      activeCuesCount={24}
      playedCuesCount={9}
      currentFrequency={40}
      isNightMode={false}
      onToggleNightMode={noop}
      onMintQueue={noop}
    />
  ),
}

const lang = new URLSearchParams(window.location.search).get('lang') === 'ar' ? 'ar' : 'en'
try {
  window.localStorage.setItem('language.locale', JSON.stringify(lang))
} catch {}
document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
createRoot(document.getElementById('root') as HTMLElement).render(
  <main className="min-h-screen bg-neutral-50 text-neutral-900 dark:bg-(--hub-bg) dark:text-neutral-100">
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 space-y-6">
      {(HUDS[hud] ?? HUDS.skills)()}
    </div>
  </main>,
)
