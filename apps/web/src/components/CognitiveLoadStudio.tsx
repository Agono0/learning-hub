/**
 * Learning HUB — Cognitive Load Theory (CLT) & Flow State Balancer Studio
 *
 * Implements an interactive cognitive telemetry workbench grounded in:
 * 1. John Sweller (1988, 2011) - Tripartite Cognitive Load (Intrinsic, Extraneous, Germane)
 * 2. Fred Paas & Jeroen J. G. van Merriënboer (1993) - 2D Cognitive Efficiency Metric (E-score)
 * 3. Mihaly Csikszentmihalyi (1990) - Flow Channel & Optimal Challenge-to-Skill Balance
 * 4. Robert Yerkes & John Dodson (1908) - Inverted-U Arousal-Performance Law
 * 5. Malcolm Pollock, Paul Chandler & John Sweller (2002) - Isolated-Elements Scaffolding Continuum
 * 6. Free Spaced Repetition Scheduler (FSRS-6) dynamic modulation
 */

import React, { useMemo, useState } from 'react'
import {
  CALIBRATED_COGNITIVE_LOAD_SCENARIOS,
  evaluateComprehensiveCognitiveLoad,
  type BenchmarkLoadScenario,
  type ComprehensiveCognitiveLoadEvaluation,
  type ElementScaffoldStage,
} from '@learning-hub/core/cognitive-load'
import { Badge, Button, Panel, ProgressBar } from '@/ui'
import { Tabs } from '@/ui/Tabs'
import { CognitiveLoadFlowHUD } from '@/ui/CognitiveLoadFlowHUD'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l10c-studios'
import '@/ui/lane-catalogs/subsets/src-components--s4-ar-studios'
import { CognitiveLoadBannerCheck } from './CognitiveLoadBannerCheck'
import {
  Activity,
  Brain,
  CheckCircle2,
  ChevronRight,
  Flame,
  Lightbulb,
  Sliders,
  Sparkles,
  Workflow,
  Zap,
} from 'lucide-react'

export function CognitiveLoadStudio() {
  const { t } = useAppTranslator()
  const [activeTab, setActiveTab] = useState<
    'flow_balancer' | 'paas_matrix' | 'pollock_scaffold' | 'fsrs_modulation'
  >('flow_balancer')

  // --- Scenario State ---
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>(
    'distributed_paxos_consensus',
  )
  const scenario: BenchmarkLoadScenario = useMemo(() => {
    return (
      CALIBRATED_COGNITIVE_LOAD_SCENARIOS[selectedScenarioId] ??
      CALIBRATED_COGNITIVE_LOAD_SCENARIOS['distributed_paxos_consensus']!
    )
  }, [selectedScenarioId])

  // --- Interactive Telemetry Controls State ---
  const [latencyMs, setLatencyMs] = useState<number>(3500)
  const [baselineMs, setBaselineMs] = useState<number>(4000)
  const [jitterMs, setJitterMs] = useState<number>(120)
  const [backspaces, setBackspaces] = useState<number>(1)
  const [recentErrors, setRecentErrors] = useState<number>(0)
  const [mentalEffort, setMentalEffort] = useState<number>(4)
  const [learnerMastery, setLearnerMastery] = useState<number>(0.75)
  const [taskDifficulty, setTaskDifficulty] = useState<number>(0.78)

  // Synthetic keypress timestamps generated from jitter slider
  const syntheticTimestamps = useMemo(() => {
    const baseInterval = 150
    const timestamps = [0]
    for (let i = 1; i < 8; i++) {
      const noise = Math.sin(i * 1.5) * jitterMs
      const interval = Math.max(40, baseInterval + noise)
      timestamps.push(timestamps[i - 1]! + interval)
    }
    return timestamps
  }, [jitterMs])

  // --- Master Comprehensive Cognitive Load Evaluation ---
  const evaluation: ComprehensiveCognitiveLoadEvaluation = useMemo(() => {
    return evaluateComprehensiveCognitiveLoad({
      responseLatencyMs: latencyMs,
      baselineLatencyMs: baselineMs,
      keystrokeTimestamps: syntheticTimestamps,
      backspaceCount: backspaces,
      recentErrorsInLast5Cards: recentErrors,
      subjectiveMentalEffortRating: mentalEffort,
      learnerDomainMastery: learnerMastery,
      targetTaskDifficulty: taskDifficulty,
      taskElementCount: scenario.elementInteractivityScore,
    })
  }, [
    latencyMs,
    baselineMs,
    syntheticTimestamps,
    backspaces,
    recentErrors,
    mentalEffort,
    learnerMastery,
    taskDifficulty,
    scenario.elementInteractivityScore,
  ])

  // --- Tab 3: Pollock Scaffolding State ---
  const [activeStageIndex, setActiveStageIndex] = useState<1 | 2 | 3>(1)
  const [learnerAnswerInput, setLearnerAnswerInput] = useState<string>('')
  const [solutionRevealed, setSolutionRevealed] = useState<boolean>(false)
  const [_stageCompleted, setStageCompleted] = useState<Record<number, boolean>>({})

  const currentStage: ElementScaffoldStage = useMemo(() => {
    return (
      scenario.defaultScaffoldStages.find((s) => s.phaseIndex === activeStageIndex) ??
      scenario.defaultScaffoldStages[0]!
    )
  }, [scenario, activeStageIndex])

  // Preset loaders for instant exploration
  const applyPreset = (preset: 'flow' | 'overload' | 'underload') => {
    if (preset === 'flow') {
      setLatencyMs(3400)
      setBaselineMs(4000)
      setJitterMs(60)
      setBackspaces(0)
      setRecentErrors(0)
      setMentalEffort(4)
      setLearnerMastery(0.8)
      setTaskDifficulty(0.82)
    } else if (preset === 'overload') {
      setLatencyMs(13500)
      setBaselineMs(3800)
      setJitterMs(420)
      setBackspaces(7)
      setRecentErrors(3)
      setMentalEffort(9)
      setLearnerMastery(0.25)
      setTaskDifficulty(0.92)
    } else {
      setLatencyMs(800)
      setBaselineMs(4200)
      setJitterMs(15)
      setBackspaces(0)
      setRecentErrors(0)
      setMentalEffort(1)
      setLearnerMastery(0.95)
      setTaskDifficulty(0.35)
    }
  }

  return (
    <div className="space-y-6">
      {/* Real-time Telemetry HUD */}
      <CognitiveLoadFlowHUD evaluation={evaluation} activeScenarioTitle={scenario.title} />

      {/* Scenario Selection Header */}
      <Panel className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-secondary">
                {t('studios.clt.benchmarkDomain')}
              </span>
              <span className="text-10 px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-(--hub-panel-2) text-secondary font-mono">
                {t('s4m.cognitiveload.interactivity', {
                  score: scenario.elementInteractivityScore,
                })}
              </span>
            </div>
            <h2 className="text-base font-bold text-strong">{scenario.title}</h2>
            <p className="text-xs text-secondary max-w-2xl">
              {scenario.intrinsicComplexityDescription}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {Object.values(CALIBRATED_COGNITIVE_LOAD_SCENARIOS).map((s) => (
              <Button
                key={s.id}
                variant={selectedScenarioId === s.id ? 'primary' : 'secondary'}
                className="text-xs px-2.5 py-1"
                onClick={() => {
                  setSelectedScenarioId(s.id)
                  setActiveStageIndex(1)
                  setSolutionRevealed(false)
                  setLearnerAnswerInput('')
                }}
              >
                {s.domain.split('&')[0]?.trim()}
              </Button>
            ))}
          </div>
        </div>
      </Panel>

      {/* 4 Interactive Workbench Tabs */}
      <Tabs
        value={activeTab}
        onChange={(tabId) => setActiveTab(tabId)}
        label={t('studios.clt.tabsLabel')}
        items={[
          {
            key: 'flow_balancer',
            label: t('studios.clt.tabFlow'),
            icon: <Sliders className="w-4 h-4" />,
          },
          {
            key: 'paas_matrix',
            label: t('studios.clt.tabPaas'),
            icon: <Activity className="w-4 h-4" />,
          },
          {
            key: 'pollock_scaffold',
            label: t('studios.clt.tabScaffold'),
            icon: <Workflow className="w-4 h-4" />,
          },
          {
            key: 'fsrs_modulation',
            label: t('studios.clt.tabFsrs'),
            icon: <Zap className="w-4 h-4" />,
          },
        ]}
      />

      {/* TAB 1: REAL-TIME FLOW & LOAD BALANCER */}
      {activeTab === 'flow_balancer' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left 2 Cols: Interactive Telemetry Controls */}
            <div className="lg:col-span-2 space-y-4">
              <Panel className="p-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 dark:border-(--hub-border) pb-3">
                  <div className="flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-ac-text dark:text-indigo-400" />
                    <h3 className="text-sm font-bold text-strong">
                      {t('studios.clt.telemetryTitle')}
                    </h3>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 max-w-full">
                    <span className="text-11 text-secondary">{t('studios.clt.profiles')}</span>
                    <Button
                      variant="secondary"
                      className="text-xs px-2 py-0.5"
                      onClick={() => applyPreset('flow')}
                    >
                      {t('studios.clt.zoneOptimal')}
                    </Button>
                    <Button
                      variant="secondary"
                      className="text-xs px-2 py-0.5"
                      onClick={() => applyPreset('overload')}
                    >
                      {t('studios.clt.zoneOverload')}
                    </Button>
                    <Button
                      variant="secondary"
                      className="text-xs px-2 py-0.5"
                      onClick={() => applyPreset('underload')}
                    >
                      {t('s4m.cognitiveload.preset.underload')}
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Slider 1: Response Latency */}
                  <div className="panel-inset space-y-1.5 p-3">
                    <div className="flex justify-between text-xs">
                      <span className="text-secondary">{t('studios.clt.latency')}</span>
                      <span className="font-mono font-bold text-strong">
                        {(latencyMs / 1000).toFixed(1)}s (baseline {(baselineMs / 1000).toFixed(1)}
                        s)
                      </span>
                    </div>
                    <input
                      type="range"
                      min={400}
                      max={20000}
                      step={200}
                      value={latencyMs}
                      onChange={(e) => setLatencyMs(Number(e.target.value))}
                      className="w-full accent-indigo-600 cursor-pointer"
                    />
                    <div className="flex justify-between text-10 text-secondary">
                      <span>{t('studios.clt.latencyInstant')}</span>
                      <span>{t('studios.clt.latencyStall')}</span>
                    </div>
                  </div>

                  {/* Slider 2: Keystroke Hesitation Jitter */}
                  <div className="panel-inset space-y-1.5 p-3">
                    <div className="flex justify-between text-xs">
                      <span className="text-secondary">{t('studios.clt.jitter')}</span>
                      <span className="font-mono font-bold text-strong">{jitterMs} ms</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={600}
                      step={10}
                      value={jitterMs}
                      onChange={(e) => setJitterMs(Number(e.target.value))}
                      className="w-full accent-indigo-600 cursor-pointer"
                    />
                    <div className="flex justify-between text-10 text-secondary">
                      <span>{t('studios.clt.jitterRhythmic')}</span>
                      <span>{t('studios.clt.jitterPause')}</span>
                    </div>
                  </div>

                  {/* Slider 3: Backspaces / Edit Churn */}
                  <div className="panel-inset space-y-1.5 p-3">
                    <div className="flex justify-between text-xs">
                      <span className="text-secondary">{t('studios.clt.churn')}</span>
                      <span className="font-mono font-bold text-strong">{backspaces} deletes</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={12}
                      step={1}
                      value={backspaces}
                      onChange={(e) => setBackspaces(Number(e.target.value))}
                      className="w-full accent-indigo-600 cursor-pointer"
                    />
                    <div className="flex justify-between text-10 text-secondary">
                      <span>{t('studios.clt.churnClean')}</span>
                      <span>{t('studios.clt.churnHigh')}</span>
                    </div>
                  </div>

                  {/* Slider 4: Recent Error Burst */}
                  <div className="panel-inset space-y-1.5 p-3">
                    <div className="flex justify-between text-xs">
                      <span className="text-secondary">{t('studios.clt.errorBurst')}</span>
                      <span className="font-mono font-bold text-strong">
                        {recentErrors} in last 5 cards
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={5}
                      step={1}
                      value={recentErrors}
                      onChange={(e) => setRecentErrors(Number(e.target.value))}
                      className="w-full accent-indigo-600 cursor-pointer"
                    />
                    <div className="flex justify-between text-10 text-secondary">
                      <span>0 Errors</span>
                      <span>{t('studios.clt.errorBurstHigh')}</span>
                    </div>
                  </div>

                  {/* Slider 5: Learner Mastery */}
                  <div className="panel-inset space-y-1.5 p-3">
                    <div className="flex justify-between text-xs">
                      <span className="text-secondary">{t('studios.clt.priorMastery')}</span>
                      <span className="font-mono font-bold text-strong">
                        {Math.round(learnerMastery * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.1}
                      max={1.0}
                      step={0.05}
                      value={learnerMastery}
                      onChange={(e) => setLearnerMastery(Number(e.target.value))}
                      className="w-full accent-indigo-600 cursor-pointer"
                    />
                    <div className="flex justify-between text-10 text-secondary">
                      <span>{t('studios.clt.masteryNovice')}</span>
                      <span>{t('studios.clt.masteryExpert')}</span>
                    </div>
                  </div>

                  {/* Slider 6: Task Difficulty */}
                  <div className="panel-inset space-y-1.5 p-3">
                    <div className="flex justify-between text-xs">
                      <span className="text-secondary">{t('studios.clt.taskChallenge')}</span>
                      <span className="font-mono font-bold text-strong">
                        {Math.round(taskDifficulty * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.1}
                      max={1.0}
                      step={0.05}
                      value={taskDifficulty}
                      onChange={(e) => setTaskDifficulty(Number(e.target.value))}
                      className="w-full accent-indigo-600 cursor-pointer"
                    />
                    <div className="flex justify-between text-10 text-secondary">
                      <span>{t('studios.clt.challengeTrivial')}</span>
                      <span>{t('studios.clt.challengeHigh')}</span>
                    </div>
                  </div>
                </div>
              </Panel>

              {/* Diagnostic Narrative Callout */}
              <Panel className="p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-ac-text dark:text-indigo-400" />
                  <h4 className="text-xs font-bold text-strong uppercase tracking-wider">
                    {t('studios.clt.synthesisTitle')}
                  </h4>
                </div>

                <div className="space-y-2">
                  {evaluation.narrativeDiagnostics.length > 0 ? (
                    evaluation.narrativeDiagnostics.map((diag, i) => (
                      <div key={i} className="panel-inset p-2.5 text-xs text-strong">
                        {diag}
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-secondary">{t('studios.clt.synthesisBalanced')}</p>
                  )}
                </div>
              </Panel>
            </div>

            {/* Right Col: Csikszentmihalyi Flow Corridor Visualization */}
            <div className="space-y-4">
              <Panel className="p-5 space-y-4">
                <div className="flex items-center gap-2 border-b border-neutral-200 dark:border-(--hub-border) pb-3">
                  <Flame className="w-4 h-4 text-amber-500" />
                  <h3 className="text-sm font-bold text-strong">{t('studios.clt.flowTitle')}</h3>
                </div>

                <div className="space-y-2 text-xs">
                  <p className="text-secondary leading-relaxed">{t('studios.clt.flowDesc')}</p>

                  <div className="panel-inset p-3 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="font-semibold text-strong">
                        {t('studios.clt.currentZone')}
                      </span>
                      <Badge
                        tone={
                          evaluation.flowEvaluation.isWithinFlowCorridor ? 'success' : 'warning'
                        }
                      >
                        {evaluation.flowEvaluation.flowZone.toUpperCase()}
                      </Badge>
                    </div>

                    <div className="flex justify-between text-secondary">
                      <span>{t('studios.clt.ratio')}</span>
                      <span className="font-mono font-bold text-strong">
                        {evaluation.flowEvaluation.challengeToSkillRatio.toFixed(2)}
                      </span>
                    </div>

                    <div className="flex justify-between text-secondary">
                      <span>{t('studios.clt.coherence')}</span>
                      <span className="font-mono font-bold text-strong">
                        {Math.round(evaluation.flowEvaluation.flowChannelCoherence * 100)}%
                      </span>
                    </div>

                    <div className="pt-1">
                      <ProgressBar
                        value={evaluation.flowEvaluation.flowChannelCoherence}
                        label={t('studios.clt.coherenceLabel')}
                      />
                    </div>
                  </div>

                  <div className="p-3 rounded-lg border border-neutral-200 dark:border-(--hub-border) bg-indigo-50/30 dark:bg-indigo-950/20 text-xs space-y-1">
                    <span className="font-bold text-ac-text dark:text-indigo-300">
                      {t('studios.clt.guidance')}
                    </span>
                    <p className="text-secondary">{evaluation.flowEvaluation.guidance}</p>
                  </div>
                </div>
              </Panel>

              {/* Prescribed Micro-Intervention */}
              <Panel className="p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Lightbulb className="w-4 h-4 text-amber-500" />
                  <h4 className="text-xs font-bold text-strong uppercase tracking-wider">
                    {t('studios.clt.intervention')}
                  </h4>
                </div>

                <div className="panel-inset p-3 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-strong">
                      {evaluation.recommendedIntervention === 'none'
                        ? 'Maintain Autonomous Practice'
                        : evaluation.recommendedIntervention === 'worked_example'
                          ? 'Fade to Step-by-Step Worked Example'
                          : evaluation.recommendedIntervention === 'format_stepdown'
                            ? 'Step Down Format to Multiple Choice'
                            : evaluation.recommendedIntervention === 'scaffold_hint'
                              ? 'Provide Subgoal Scaffolding Hint'
                              : evaluation.recommendedIntervention === 'rest_pause'
                                ? 'Cognitive Rest Pause (High Arousal)'
                                : 'Accelerate Spacing & Novel Interleaving'}
                    </span>
                  </div>
                  <p className="text-xs text-secondary leading-relaxed">
                    {evaluation.recommendedIntervention === 'worked_example'
                      ? 'Error burst detected. Fading to complete worked example prevents cognitive thrashing and preserves motivation.'
                      : evaluation.recommendedIntervention === 'format_stepdown'
                        ? 'High backspace churn signals structural syntax uncertainty. Step down from active recall code writing to structured card selection.'
                        : evaluation.recommendedIntervention === 'scaffold_hint'
                          ? 'Working memory near capacity. Provide intermediate subgoal cues to reduce element interactivity.'
                          : evaluation.recommendedIntervention === 'accelerate_challenge'
                            ? 'Effortless retrieval. Interleave novel high-interactivity problems or expand spacing intervals.'
                            : 'Optimal acquisition corridor maintained. Continue standard active recall.'}
                  </p>
                </div>
              </Panel>
              <CognitiveLoadBannerCheck
                input={{
                  responseLatencyMs: latencyMs,
                  baselineLatencyMs: baselineMs,
                  backspaceCount: backspaces,
                  recentErrorCount: recentErrors,
                  keystrokeTimestamps: syntheticTimestamps,
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PAAS 2D EFFICIENCY & YERKES-DODSON MATRIX */}
      {activeTab === 'paas_matrix' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Left: Paas & Van Merriënboer 2D Efficiency Matrix */}
            <Panel className="p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-neutral-200 dark:border-(--hub-border) pb-3">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-ac-text" />
                  <h3 className="text-sm font-bold text-strong">{t('studios.clt.paasTitle')}</h3>
                </div>
                <Badge
                  tone={
                    evaluation.paasEfficiency.cognitiveEfficiencyIndex >= 0 ? 'success' : 'danger'
                  }
                >
                  E = {evaluation.paasEfficiency.cognitiveEfficiencyIndex > 0 ? '+' : ''}
                  {evaluation.paasEfficiency.cognitiveEfficiencyIndex.toFixed(2)}
                </Badge>
              </div>

              <p className="text-xs text-secondary leading-relaxed">{t('studios.clt.paasDesc')}</p>

              {/* Subjective Mental Effort Rating Selector (1 to 9 Paas scale) */}
              <div className="panel-inset space-y-2 p-3">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-semibold text-strong">{t('studios.clt.paasEffort')}</span>
                  <span className="font-mono font-bold text-strong">{mentalEffort} / 9</span>
                </div>
                <div className="grid grid-cols-9 gap-1">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((rating) => (
                    <button
                      key={rating}
                      onClick={() => setMentalEffort(rating)}
                      className={`py-2 text-xs font-mono font-bold rounded transition-colors ${
                        mentalEffort === rating
                          ? 'bg-ac-fill text-white'
                          : 'bg-(--glass-bg) hover:bg-neutral-100 dark:hover:bg-(--hub-panel-2) border border-neutral-200 dark:border-(--hub-border) text-secondary'
                      }`}
                    >
                      {rating}
                    </button>
                  ))}
                </div>
                <div className="flex justify-between text-10 text-secondary pt-1">
                  <span>{t('studios.clt.paasEffortLow')}</span>
                  <span>5: Moderate</span>
                  <span>{t('studios.clt.paasEffortHigh')}</span>
                </div>
              </div>

              {/* 4 Quadrants Display */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div
                  className={`p-3 rounded-lg border ${
                    evaluation.paasEfficiency.quadrant === 'high_efficiency'
                      ? 'border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/20'
                      : 'border-neutral-200 dark:border-(--hub-border) bg-neutral-50/20 dark:bg-(--hub-panel-2)/20'
                  }`}
                >
                  <span className="font-bold text-emerald-700 dark:text-emerald-400 block mb-1">
                    {t('studios.clt.q1Title')}
                  </span>
                  <p className="text-11 text-secondary">{t('studios.clt.q1Desc')}</p>
                </div>

                <div
                  className={`p-3 rounded-lg border ${
                    evaluation.paasEfficiency.quadrant === 'medium_efficiency'
                      ? 'border-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/20'
                      : 'border-neutral-200 dark:border-(--hub-border) bg-neutral-50/20 dark:bg-(--hub-panel-2)/20'
                  }`}
                >
                  <span className="font-bold text-ac-text dark:text-indigo-400 block mb-1">
                    {t('studios.clt.q2Title')}
                  </span>
                  <p className="text-11 text-secondary">{t('studios.clt.q2Desc')}</p>
                </div>

                <div
                  className={`p-3 rounded-lg border ${
                    evaluation.paasEfficiency.quadrant === 'low_efficiency'
                      ? 'border-amber-500 bg-amber-50/40 dark:bg-amber-950/20'
                      : 'border-neutral-200 dark:border-(--hub-border) bg-neutral-50/20 dark:bg-(--hub-panel-2)/20'
                  }`}
                >
                  <span className="font-bold text-status-warning-text dark:text-amber-400 block mb-1">
                    {t('studios.clt.q3Title')}
                  </span>
                  <p className="text-11 text-secondary">{t('studios.clt.q3Desc')}</p>
                </div>

                <div
                  className={`p-3 rounded-lg border ${
                    evaluation.paasEfficiency.quadrant === 'critical_thrashing'
                      ? 'border-rose-500 bg-rose-50/40 dark:bg-rose-950/20'
                      : 'border-neutral-200 dark:border-(--hub-border) bg-neutral-50/20 dark:bg-(--hub-panel-2)/20'
                  }`}
                >
                  <span className="font-bold text-rose-700 dark:text-rose-400 block mb-1">
                    {t('studios.clt.q4Title')}
                  </span>
                  <p className="text-11 text-secondary">{t('studios.clt.q4Desc')}</p>
                </div>
              </div>

              <div className="panel-inset p-3 text-xs">
                <span className="font-bold text-strong block mb-1">
                  {t('studios.clt.clinical')}
                </span>
                <p className="text-secondary">{evaluation.paasEfficiency.interpretation}</p>
              </div>
            </Panel>

            {/* Right: Yerkes-Dodson Inverted-U Arousal Law */}
            <Panel className="p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-neutral-200 dark:border-(--hub-border) pb-3">
                <div className="flex items-center gap-2">
                  <Flame className="w-4 h-4 text-amber-500" />
                  <h3 className="text-sm font-bold text-strong">{t('studios.clt.yerkesTitle')}</h3>
                </div>
                <Badge
                  tone={evaluation.flowEvaluation.isWithinFlowCorridor ? 'success' : 'warning'}
                >
                  {evaluation.flowEvaluation.yerkesDodsonArousalPct}% Arousal
                </Badge>
              </div>

              <p className="text-xs text-secondary leading-relaxed">
                {t('studios.clt.yerkesDesc')}
              </p>

              <div className="panel-inset p-4 space-y-3">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-secondary">{t('studios.clt.arousalCurrent')}</span>
                  <span className="font-mono font-bold text-strong">
                    {evaluation.flowEvaluation.yerkesDodsonArousalPct}%
                  </span>
                </div>
                <ProgressBar
                  value={evaluation.flowEvaluation.yerkesDodsonArousalPct / 100}
                  label={t('studios.clt.arousalCurrentLabel')}
                />

                <div className="flex justify-between items-center text-xs pt-1">
                  <span className="text-secondary">{t('studios.clt.arousalTarget')}</span>
                  <span className="font-mono font-bold text-ac-text dark:text-indigo-400">
                    {evaluation.flowEvaluation.optimalArousalTargetPct}% Optimal
                  </span>
                </div>
                <ProgressBar
                  value={evaluation.flowEvaluation.optimalArousalTargetPct / 100}
                  label={t('studios.clt.arousalTargetLabel')}
                />
              </div>

              <div className="space-y-2 text-xs">
                <div className="panel-inset p-3 space-y-1">
                  <span className="font-bold text-strong">{t('studios.clt.arousalRegions')}</span>
                  <div className="grid grid-cols-3 gap-2 text-center pt-1 text-11">
                    <div className="p-1.5 rounded bg-neutral-100 dark:bg-(--hub-panel-2)">
                      <span className="font-bold block text-secondary">&lt; 40%</span>
                      <span className="text-secondary">{t('studios.clt.arousalUnder')}</span>
                    </div>
                    <div className="p-1.5 rounded bg-emerald-100/60 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300">
                      <span className="font-bold block">45% - 65%</span>
                      <span>{t('studios.clt.arousalPeak')}</span>
                    </div>
                    <div className="p-1.5 rounded bg-rose-100/60 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300">
                      <span className="font-bold block">&gt; 75%</span>
                      <span>{t('studios.clt.arousalOver')}</span>
                    </div>
                  </div>
                </div>
              </div>
            </Panel>
          </div>
        </div>
      )}

      {/* TAB 3: SWELLER INTRINSIC LOAD & SCAFFOLDING CRUCIBLE */}
      {activeTab === 'pollock_scaffold' && (
        <div className="space-y-6">
          <Panel className="p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 dark:border-(--hub-border) pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <Workflow className="w-4 h-4 text-ac-text dark:text-indigo-400" />
                  <h3 className="text-sm font-bold text-strong">
                    {t('studios.clt.scaffoldTitle')}
                  </h3>
                </div>
                <p className="text-xs text-secondary mt-0.5">{t('studios.clt.scaffoldDesc')}</p>
              </div>

              {/* Phase Step Selector */}
              <div className="flex flex-wrap items-center gap-2 max-w-full">
                {scenario.defaultScaffoldStages.map((stg) => (
                  <Button
                    key={stg.phaseIndex}
                    variant={activeStageIndex === stg.phaseIndex ? 'primary' : 'secondary'}
                    className="text-xs px-2.5 py-1"
                    onClick={() => {
                      setActiveStageIndex(stg.phaseIndex as 1 | 2 | 3)
                      setSolutionRevealed(false)
                      setLearnerAnswerInput('')
                    }}
                  >
                    {t('s4m.cognitiveload.stage.tab', {
                      number: stg.phaseIndex,
                      phase: stg.phase.replace('_', ' '),
                    })}
                  </Button>
                ))}
              </div>
            </div>

            {/* Active Stage Card */}
            <div className="panel-inset p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <Badge tone="accent" className="text-xs font-mono">
                    {t('s4m.cognitiveload.stage.badge', { number: currentStage.phaseIndex })}
                  </Badge>
                  <h4 className="text-base font-bold text-strong mt-1">{currentStage.title}</h4>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-secondary">{t('studios.clt.interactivity')}</span>
                  <Badge tone="neutral" className="font-mono">
                    {currentStage.elementInteractivityCount} interacting elements
                  </Badge>
                  <span className="text-secondary">{t('studios.clt.wmChunks')}</span>
                  <Badge tone="success" className="font-mono">
                    {currentStage.targetWorkingMemoryChunks} ch
                  </Badge>
                </div>
              </div>

              <div className="panel-inset p-3 space-y-1">
                <span className="text-xs font-semibold text-secondary uppercase tracking-wider">
                  {t('studios.clt.instruction')}
                </span>
                <p className="text-xs text-strong leading-relaxed">{currentStage.instruction}</p>
              </div>

              {/* Sample Problem Prompt */}
              <div className="p-4 rounded-lg bg-indigo-50/40 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-900/50 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-ac-text dark:text-indigo-300">
                  <Brain className="w-4 h-4" />
                  <span>{t('studios.clt.problemPrompt')}</span>
                </div>
                <p className="text-sm font-medium text-strong">{currentStage.samplePrompt}</p>
              </div>

              {/* Learner Answer Input Box */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-secondary">
                  {t('studios.clt.answerLabel')}
                </label>
                <textarea
                  rows={3}
                  value={learnerAnswerInput}
                  onChange={(e) => setLearnerAnswerInput(e.target.value)}
                  placeholder={t('studios.clt.answerPlaceholder')}
                  className="w-full p-3 rounded-lg text-xs bg-(--glass-bg) border border-neutral-200 dark:border-(--hub-border) text-strong focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                />
              </div>

              {/* Actions & Verification */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <Button
                  variant="secondary"
                  className="text-xs px-2.5 py-1"
                  onClick={() => setSolutionRevealed(!solutionRevealed)}
                >
                  <Lightbulb className="w-3.5 h-3.5 me-1" />
                  {solutionRevealed ? 'Hide Solution' : 'Reveal Solution & Schema'}
                </Button>

                <div className="flex flex-wrap items-center gap-2 max-w-full">
                  <Button
                    variant="primary"
                    className="text-xs px-2.5 py-1"
                    disabled={!learnerAnswerInput.trim()}
                    onClick={() => {
                      setStageCompleted((prev) => ({ ...prev, [activeStageIndex]: true }))
                      setSolutionRevealed(true)
                    }}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 me-1" />
                    {t('studios.clt.verify')}
                  </Button>

                  {activeStageIndex < 3 && (
                    <Button
                      variant="secondary"
                      className="text-xs px-2.5 py-1"
                      onClick={() => {
                        setActiveStageIndex((prev) => (prev + 1) as 1 | 2 | 3)
                        setSolutionRevealed(false)
                        setLearnerAnswerInput('')
                      }}
                    >
                      {t('studios.clt.nextPhase')}
                      <ChevronRight className="w-3.5 h-3.5 ms-1 rtl:-scale-x-100" />
                    </Button>
                  )}
                </div>
              </div>

              {/* Verified Solution Panel */}
              {solutionRevealed && (
                <div className="p-4 rounded-lg bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-300 dark:border-emerald-800 space-y-2 animate-fade-in">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{t('studios.clt.solutionKey')}</span>
                  </div>
                  <p className="text-xs font-mono text-strong leading-relaxed">
                    {currentStage.solutionKey}
                  </p>
                </div>
              )}
            </div>
          </Panel>
        </div>
      )}

      {/* TAB 4: FSRS COGNITIVE MODULATION */}
      {activeTab === 'fsrs_modulation' && (
        <div className="space-y-6">
          <Panel className="p-5 space-y-5">
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-(--hub-border) pb-3">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-ac-text dark:text-indigo-400" />
                <h3 className="text-sm font-bold text-strong">{t('studios.clt.fsrsTitle')}</h3>
              </div>
              <Badge tone="accent">
                FSRS Retention Factor:{' '}
                {evaluation.fsrsModulation.recommendedIntervalFactor.toFixed(2)}x
              </Badge>
            </div>

            <p className="text-xs text-secondary leading-relaxed">{t('studios.clt.fsrsDesc')}</p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Stability Multiplier Card */}
              <div className="panel-inset p-4 space-y-2">
                <span className="text-xs font-semibold text-secondary">
                  {t('studios.clt.stability')}
                </span>
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-bold font-mono text-strong">
                    {evaluation.fsrsModulation.stabilityMultiplier.toFixed(2)}x
                  </span>
                </div>
                <p className="text-11 text-secondary">
                  {evaluation.fsrsModulation.stabilityMultiplier > 1.0
                    ? t('studios.clt.stabilityBoosted')
                    : evaluation.fsrsModulation.stabilityMultiplier < 1.0
                      ? 'Contracted: High cognitive load flags fragile consolidation; interval safely shortened.'
                      : 'Baseline: Standard FSRS stability progression.'}
                </p>
              </div>

              {/* Difficulty Delta Card */}
              <div className="panel-inset p-4 space-y-2">
                <span className="text-xs font-semibold text-secondary">
                  {t('studios.clt.difficultyDelta')}
                </span>
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-bold font-mono text-strong">
                    {evaluation.fsrsModulation.difficultyDelta > 0 ? '+' : ''}
                    {evaluation.fsrsModulation.difficultyDelta.toFixed(1)}
                  </span>
                </div>
                <p className="text-11 text-secondary">{t('studios.clt.difficultyDesc')}</p>
              </div>

              {/* Next Interval Preview Card */}
              <div className="panel-inset p-4 space-y-2">
                <span className="text-xs font-semibold text-secondary">
                  {t('studios.clt.nextInterval')}
                </span>
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-bold font-mono text-success">
                    {Math.round(4.0 * evaluation.fsrsModulation.recommendedIntervalFactor)} days
                  </span>
                  <span className="text-xs text-secondary">
                    {t('studios.clt.nextIntervalBaseline')}
                  </span>
                </div>
                <p className="text-11 text-secondary">{t('studios.clt.intervalNote')}</p>
              </div>
            </div>

            {/* Interactive Flashcard Simulator */}
            <div className="panel-inset p-4 space-y-3">
              <span className="text-xs font-bold text-strong uppercase tracking-wider block">
                {t('studios.clt.simTitle')}
              </span>

              <div className="panel-inset p-4 space-y-3">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-secondary">{scenario.title}</span>
                  <Badge tone="accent" className="text-10">
                    CLI: {evaluation.cli.toFixed(2)}
                  </Badge>
                </div>
                <h4 className="text-sm font-semibold text-strong">
                  {scenario.defaultScaffoldStages[0]!.samplePrompt}
                </h4>
                <div className="panel-inset p-3 text-xs font-mono text-secondary">
                  {t('s4m.cognitiveload.stage.targetAnswer', {
                    answer: scenario.defaultScaffoldStages[0]!.solutionKey,
                  })}
                </div>

                <p className="text-11 text-tertiary dark:text-faint">
                  {t('studios.clt.scheduleProjection')}
                </p>
                <div className="grid grid-cols-4 gap-2 pt-2" data-testid="clt-schedule-projection">
                  <div className="rounded border border-rose-200 bg-rose-50 p-2 text-center dark:border-rose-900 dark:bg-rose-950/30">
                    <span className="block text-10 text-rose-600 dark:text-rose-400 font-semibold">
                      {t('s4m.cognitiveload.grade.again')}
                    </span>
                    <span className="text-xs font-bold font-mono text-strong">
                      {Math.max(
                        1,
                        Math.round(1 * evaluation.fsrsModulation.recommendedIntervalFactor),
                      )}
                      d
                    </span>
                  </div>
                  <div className="rounded border border-amber-200 bg-amber-50 p-2 text-center dark:border-amber-900 dark:bg-amber-950/30">
                    <span className="block text-10 text-amber-600 dark:text-amber-400 font-semibold">
                      {t('s4m.cognitiveload.grade.hard')}
                    </span>
                    <span className="text-xs font-bold font-mono text-strong">
                      {Math.max(
                        1,
                        Math.round(2 * evaluation.fsrsModulation.recommendedIntervalFactor),
                      )}
                      d
                    </span>
                  </div>
                  <div className="rounded border border-indigo-200 bg-indigo-50 p-2 text-center dark:border-indigo-900 dark:bg-indigo-950/30">
                    <span className="block text-10 text-ac-text dark:text-indigo-400 font-semibold">
                      {t('s4m.cognitiveload.grade.good')}
                    </span>
                    <span className="text-xs font-bold font-mono text-strong">
                      {Math.max(
                        2,
                        Math.round(4 * evaluation.fsrsModulation.recommendedIntervalFactor),
                      )}
                      d
                    </span>
                  </div>
                  <div className="rounded border border-emerald-200 bg-emerald-50 p-2 text-center dark:border-emerald-900 dark:bg-emerald-950/30">
                    <span className="block text-10 text-emerald-600 dark:text-emerald-400 font-semibold">
                      {t('s4m.cognitiveload.grade.easy')}
                    </span>
                    <span className="text-xs font-bold font-mono text-strong">
                      {Math.max(
                        3,
                        Math.round(7 * evaluation.fsrsModulation.recommendedIntervalFactor),
                      )}
                      d
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </Panel>
        </div>
      )}
    </div>
  )
}
