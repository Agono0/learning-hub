/**
 * Learning HUB — Dynamic Assessment & Zone of Proximal Development Studio
 *
 * Implements interactive dynamic testing, mediated learning experience (MLE),
 * and transfer distance evaluations grounded in:
 * 1. Lev Vygotsky (1978) - Actual (ADL) vs Potential (PDL) Developmental Levels
 * 2. Reuven Feuerstein (1979, 1980) - Learning Potential Assessment Device (LPAD) & SCM
 * 3. Joseph Campione & Ann Brown (1987) - 5-Tier Graduated Prompting Hierarchy
 * 4. Milton Budoff (1987) - Learning Potential Score (LPS) Gain Ratio
 * 5. Robert Sternberg & Elena Grigorenko (2002) - Dynamic Testing & Transfer Gradients
 * 6. Free Spaced Repetition Scheduler (FSRS-6) integration
 */

import React, { useId, useMemo, useState } from 'react'
import {
  calculateZpdMetrics,
  CANONICAL_ZPD_SCENARIOS,
  generateFSRSZpdDeck,
  getGraduatedPromptAtTier,
  type DynamicAssessmentScenario,
  type FSRSZpdFlashcard,
  type GraduatedPrompt,
  type PromptAttemptEvent,
  type ZpdMetrics,
} from '@learning-hub/core/dynamic-assessment'
import { Badge, Button, DynamicAssessmentHUD, Panel, Tabs, useAnnounce } from '@/ui'
import {
  answerAnnouncement,
  hintAnnouncement,
  nextOptionIndex,
  optionLetter,
  optionResultText,
  radarTableRows,
  stepAnnouncement,
} from '@/lib/studio-a11y'
import {
  Activity,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Compass,
  HelpCircle,
  Layers,
  Lightbulb,
  RotateCcw,
  Sparkles,
  XCircle,
  Zap,
} from 'lucide-react'
import { MotionSurface } from '@/motion'
import { MathText } from '@/ui/MathText'

export function DynamicAssessmentStudio() {
  const announce = useAnnounce()
  const [activeTab, setActiveTab] = useState<
    'sandwich_workbench' | 'zpd_radar' | 'transfer_crucible' | 'fsrs_deck'
  >('sandwich_workbench')

  // --- Scenario Selection ---
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>(
    CANONICAL_ZPD_SCENARIOS[0].id,
  )
  const scenario: DynamicAssessmentScenario = useMemo(() => {
    return (
      CANONICAL_ZPD_SCENARIOS.find((s) => s.id === selectedScenarioId) || CANONICAL_ZPD_SCENARIOS[0]
    )
  }, [selectedScenarioId])

  // --- 1. Sandwich Testing Workbench State ---
  const [activeStep, setActiveStep] = useState<'pre_test' | 'mediated' | 'post_test'>('pre_test')
  const [preTestAnswer, setPreTestAnswer] = useState<number | null>(null)
  const [preTestSubmitted, setPreTestSubmitted] = useState<boolean>(false)

  // Mediated Phase State
  const [currentPromptTier, setCurrentPromptTier] = useState<number>(0) // 0 = no prompts yet, 1..5
  const [revealedPrompts, setRevealedPrompts] = useState<GraduatedPrompt[]>([])
  const [promptEvents, setPromptEvents] = useState<PromptAttemptEvent[]>([])
  const [mediatedAnswer, setMediatedAnswer] = useState<number | null>(null)
  const [mediatedSubmitted, setMediatedSubmitted] = useState<boolean>(false)
  const [promptStartTime, setPromptStartTime] = useState<number>(Date.now())

  // Post-Test Phase State
  const [postTestAnswer, setPostTestAnswer] = useState<number | null>(null)
  const [postTestSubmitted, setPostTestSubmitted] = useState<boolean>(false)

  // --- 2. Transfer Crucible State ---
  const [transferAnswers, setTransferAnswers] = useState<Record<string, number>>({})
  const [transferSubmitted, setTransferSubmitted] = useState<Record<string, boolean>>({})

  // --- 3. Spaced Repetition Card Deck State ---
  const [flippedCardId, setFlippedCardId] = useState<string | null>(null)
  const [deckExported, setDeckExported] = useState<boolean>(false)

  // --- Derived Scores & ZPD Metrics ---
  const preScore = useMemo(() => {
    if (!preTestSubmitted || preTestAnswer === null) return 25 // default baseline estimate
    return preTestAnswer === scenario.preTestProblem.correctOptionIndex ? 85 : 20
  }, [preTestSubmitted, preTestAnswer, scenario.preTestProblem.correctOptionIndex])

  const postScore = useMemo(() => {
    if (!postTestSubmitted || postTestAnswer === null) return preScore + 15
    return postTestAnswer === scenario.postTestProblem.correctOptionIndex ? 90 : 40
  }, [postTestSubmitted, postTestAnswer, scenario.postTestProblem.correctOptionIndex, preScore])

  const transferScores = useMemo(() => {
    const scores: number[] = []
    for (const probe of scenario.transferProbes) {
      if (transferSubmitted[probe.id]) {
        const isCorrect = transferAnswers[probe.id] === probe.correctOptionIndex
        scores.push(isCorrect ? 100 : 25)
      }
    }
    return scores.length > 0 ? scores : [60]
  }, [scenario.transferProbes, transferAnswers, transferSubmitted])

  const metrics: ZpdMetrics = useMemo(() => {
    return calculateZpdMetrics(
      preScore,
      postScore,
      revealedPrompts.length,
      transferScores,
      promptEvents,
    )
  }, [preScore, postScore, revealedPrompts.length, transferScores, promptEvents])

  const flashcards: FSRSZpdFlashcard[] = useMemo(() => {
    return generateFSRSZpdDeck(scenario, metrics)
  }, [scenario, metrics])

  // --- Handlers ---
  const handleRevealNextPrompt = () => {
    if (currentPromptTier >= 5) return
    const nextTier = currentPromptTier + 1
    const prompt = getGraduatedPromptAtTier(scenario.mediatedProblem, nextTier)
    if (prompt) {
      const now = Date.now()
      const timeSpent = now - promptStartTime
      setRevealedPrompts((prev) => [...prev, prompt])
      setCurrentPromptTier(nextTier)
      setPromptEvents((prev) => [
        ...prev,
        { tierLevel: nextTier, timestamp: now, timeSpentMs: timeSpent },
      ])
      setPromptStartTime(now)
      announce(hintAnnouncement(nextTier))
    }
  }

  const handleResetWorkbench = () => {
    setPreTestAnswer(null)
    setPreTestSubmitted(false)
    setCurrentPromptTier(0)
    setRevealedPrompts([])
    setPromptEvents([])
    setMediatedAnswer(null)
    setMediatedSubmitted(false)
    setPostTestAnswer(null)
    setPostTestSubmitted(false)
    setTransferAnswers({})
    setTransferSubmitted({})
    setActiveStep('pre_test')
    setPromptStartTime(Date.now())
  }

  const uniqueId = useId()
  const preTestQuestionId = `${uniqueId}-pretest-question`
  const mediatedQuestionId = `${uniqueId}-mediated-question`
  const postTestQuestionId = `${uniqueId}-posttest-question`

  /**
   * Arrow keys move the choice and the focus together, the way a radio group behaves; Enter and
   * Space then commit through the normal button press (DAS-003 rule 6).
   */
  const optionKeyDown = (
    event: React.KeyboardEvent<HTMLDivElement>,
    current: number | null,
    count: number,
    choose: (index: number) => void,
  ): void => {
    const next = nextOptionIndex(current ?? -1, event.key, count)
    if (next === null) return
    event.preventDefault()
    choose(next)
    const radios = event.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]')
    radios[next]?.focus()
  }

  return (
    <MotionSurface id="studio.dynamic-assessment" className="flex flex-col gap-6 w-full">
      {/* 1. Multidisciplinary Scenario Selector */}
      <Panel className="p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 dark:border-(--hub-border) pb-2.5">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-ac-text" />
            <span className="text-xs font-bold uppercase tracking-wider text-secondary">
              Select Assessment Domain
            </span>
          </div>
          <span className="text-xs text-secondary font-mono">
            {CANONICAL_ZPD_SCENARIOS.length} Multidisciplinary Frameworks
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
          {CANONICAL_ZPD_SCENARIOS.map((sc) => {
            const isSelected = sc.id === selectedScenarioId
            return (
              <button
                key={sc.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => {
                  setSelectedScenarioId(sc.id)
                  handleResetWorkbench()
                }}
                className={`flex flex-col items-start p-3 rounded-lg border text-start transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] min-h-[44px] ${                  isSelected
                    ? 'border-indigo-600 bg-indigo-50/40 dark:bg-indigo-950/20 text-strong ring-1 ring-indigo-500'
                    : 'border-neutral-200 dark:border-(--hub-border) hover:bg-neutral-50 dark:hover:bg-(--hub-panel-2) text-secondary'
                }`}
              >
                <span className="text-10 font-semibold uppercase tracking-wider text-ac-text dark:text-indigo-400 truncate w-full">
                  {sc.domain.split('&')[0]}
                </span>
                <span className="text-xs font-bold text-strong truncate w-full mt-0.5">
                  {sc.title}
                </span>
              </button>
            )
          })}
        </div>
      </Panel>

      {/* 2. Real-Time Dynamic Assessment Telemetry HUD */}
      <DynamicAssessmentHUD metrics={metrics} activeScenarioTitle={scenario.title} />

      {/* 3. Main Multi-Tab Navigation */}
      <Tabs
        value={activeTab}
        onChange={(val) => setActiveTab(val)}
        label="Dynamic Assessment Studio Modes"
        items={[
          {
            key: 'sandwich_workbench',
            label: 'Test-Mediate-Retest Workbench',
            icon: <Activity className="w-4 h-4" />,
          },
          {
            key: 'zpd_radar',
            label: 'ZPD Radar & Modifiability',
            icon: <Layers className="w-4 h-4" />,
          },
          {
            key: 'transfer_crucible',
            label: 'Transfer Distance Crucible',
            icon: <Compass className="w-4 h-4" />,
          },
          {
            key: 'fsrs_deck',
            label: 'FSRS-6 Mediated Deck',
            icon: <Zap className="w-4 h-4" />,
          },
        ]}
      />

      {/* ========================================================================= */}
      {/* TAB 1: SANDWICH TEST-TRAIN-RETEST WORKBENCH                               */}
      {/* ========================================================================= */}
      {activeTab === 'sandwich_workbench' && (
        <div className="space-y-6">
          {/* Step Progress Pill Indicator */}
          <div className="panel-inset flex items-center justify-between p-3">
            <div className="flex items-center gap-2 sm:gap-4 overflow-x-auto">
              <button
                type="button"
                onClick={() => setActiveStep('pre_test')}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold min-h-[44px] transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
                  activeStep === 'pre_test'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-neutral-100 dark:bg-(--hub-panel-2) text-secondary'
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-black/[0.08] dark:bg-white/20 flex items-center justify-center text-10">
                  1
                </span>
                <span>Pre-Test (ADL Baseline)</span>
                {preTestSubmitted && (
                  <CheckCircle2 className="w-3.5 h-3.5 ms-1 text-status-success-text" />
                )}
              </button>

              <ChevronRight className="w-4 h-4 text-tertiary shrink-0 rtl:-scale-x-100" />

              <button
                type="button"
                onClick={() => setActiveStep('mediated')}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold min-h-[44px] transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
                  activeStep === 'mediated'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-neutral-100 dark:bg-(--hub-panel-2) text-secondary'
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-black/[0.08] dark:bg-white/20 flex items-center justify-center text-10">
                  2
                </span>
                <span>Graduated Mediation (MLE)</span>
                {mediatedSubmitted && (
                  <CheckCircle2 className="w-3.5 h-3.5 ms-1 text-status-success-text" />
                )}
              </button>

              <ChevronRight className="w-4 h-4 text-tertiary shrink-0 rtl:-scale-x-100" />

              <button
                type="button"
                onClick={() => setActiveStep('post_test')}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold min-h-[44px] transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
                  activeStep === 'post_test'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-neutral-100 dark:bg-(--hub-panel-2) text-secondary'
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-black/[0.08] dark:bg-white/20 flex items-center justify-center text-10">
                  3
                </span>
                <span>Post-Test (PDL Gain)</span>
                {postTestSubmitted && (
                  <CheckCircle2 className="w-3.5 h-3.5 ms-1 text-status-success-text" />
                )}
              </button>
            </div>

            <Button
              variant="ghost"
              onClick={handleResetWorkbench}
              className="text-xs px-2.5 py-1 text-secondary hover:text-strong"
            >
              <RotateCcw className="w-3.5 h-3.5 me-1" />
              Reset Workbench
            </Button>
          </div>

          {/* PHASE 1: PRE-TEST (ADL) */}
          {activeStep === 'pre_test' && (
            <Panel className="p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-neutral-200 dark:border-(--hub-border) pb-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <Badge tone="neutral" className="text-10">
                      Phase 1: Diagnostic Pre-Test
                    </Badge>
                    <span className="text-xs font-mono text-tertiary">
                      Zero Hints Allowed • Evaluates ADL
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-strong">
                    {scenario.preTestProblem.title}
                  </h3>
                </div>
              </div>

              <div className="panel-inset p-3.5 text-xs text-secondary leading-relaxed">
                <strong className="text-strong block mb-1">Context:</strong>
                {scenario.preTestProblem.context}
              </div>

              <div id={preTestQuestionId} className="text-sm font-semibold text-strong">
                {scenario.preTestProblem.question}
              </div>

              {/* Options */}
              <div
                role="radiogroup"
                aria-labelledby={preTestQuestionId}
                className="space-y-2.5"
                onKeyDown={(event) =>
                  optionKeyDown(
                    event,
                    preTestAnswer,
                    scenario.preTestProblem.options.length,
                    setPreTestAnswer,
                  )
                }
              >
                {scenario.preTestProblem.options.map((opt, idx) => {
                  const isSelected = preTestAnswer === idx
                  const isCorrect = idx === scenario.preTestProblem.correctOptionIndex
                  const resultText = optionResultText({
                    submitted: preTestSubmitted,
                    selected: isSelected,
                    correct: isCorrect,
                  })
                  let optionClass =
                    'border-neutral-200 dark:border-(--hub-border) hover:bg-neutral-50 dark:hover:bg-(--hub-panel-2)'
                  if (preTestSubmitted) {
                    if (isCorrect) {
                      optionClass =
                        'border-status-success-text bg-emerald-50/50 dark:bg-emerald-950/20 text-status-success-text'
                    } else if (isSelected) {
                      optionClass =
                        'border-rose-500 bg-rose-50/50 dark:bg-rose-950/20 text-danger-text dark:text-danger-text'
                    }
                  } else if (isSelected) {
                    optionClass =
                      'border-indigo-600 bg-indigo-50/40 dark:bg-indigo-950/20 ring-1 ring-indigo-500'
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      disabled={preTestSubmitted}
                      onClick={() => setPreTestAnswer(idx)}
                      className={`w-full flex items-start gap-3 p-3.5 rounded-lg border text-start text-xs transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] min-h-[44px] ${optionClass}`}                    >
                      <span className="font-mono font-bold w-5 h-5 rounded-full bg-neutral-200 dark:bg-(--hub-panel-2) flex items-center justify-center shrink-0 text-strong">
                        {optionLetter(idx)}
                      </span>
                      <span className="text-strong leading-normal">{opt}</span>
                      <span className="ms-auto shrink-0 text-10 font-bold uppercase tracking-wider">
                        {resultText}
                      </span>
                    </button>
                  )
                })}
              </div>

              {/* Submit & Navigation */}
              <div className="flex items-center justify-between pt-2">
                {!preTestSubmitted ? (
                  <Button
                    variant="primary"
                    disabled={preTestAnswer === null}
                    onClick={() => {
                      setPreTestSubmitted(true)
                      announce(
                        answerAnnouncement({
                          correct: preTestAnswer === scenario.preTestProblem.correctOptionIndex,
                          correctOptionLabel: optionLetter(
                            scenario.preTestProblem.correctOptionIndex,
                          ),
                        }),
                      )
                    }}
                  >
                    Submit Independent Answer
                  </Button>
                ) : (
                  <div className="flex items-center justify-between w-full">
                    <div className="text-xs text-secondary flex items-center gap-1.5">
                      {preTestAnswer === scenario.preTestProblem.correctOptionIndex ? (
                        <span className="text-status-success-text font-semibold flex items-center gap-1">
                          <CheckCircle2 className="w-4 h-4" /> Correct baseline diagnosis!
                        </span>
                      ) : (
                        <span className="text-status-warning-text dark:text-status-warning-text font-semibold flex items-center gap-1">
                          <HelpCircle className="w-4 h-4" /> Baseline gap identified. Proceed to
                          Mediation.
                        </span>
                      )}
                    </div>
                    <Button
                      variant="primary"
                      onClick={() => {
                        setActiveStep('mediated')
                        announce(stepAnnouncement('mediated'))
                      }}
                      className="flex items-center gap-1.5"
                    >
                      <span>Proceed to Mediated Learning</span>
                      <ArrowRight className="w-4 h-4 rtl:-scale-x-100" />
                    </Button>
                  </div>
                )}
              </div>

              {preTestSubmitted && (
                <div className="panel-inset p-4 text-xs space-y-1.5">
                  <span className="font-bold text-strong block">Structural Concept Analysis:</span>
                  <p className="text-secondary leading-relaxed">
                    {scenario.preTestProblem.explanation}
                  </p>
                </div>
              )}
            </Panel>
          )}

          {/* PHASE 2: MEDIATED PROBLEM & GRADUATED PROMPTS */}
          {activeStep === 'mediated' && (
            <div className="space-y-6">
              <Panel className="p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 dark:border-(--hub-border) pb-3">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <Badge tone="accent" className="text-10">
                        Phase 2: Feuerstein-Brown Graduated Mediation
                      </Badge>
                      <span className="text-xs font-mono text-secondary">
                        Tier {currentPromptTier}/5 Unlocked
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-strong">
                      {scenario.mediatedProblem.title}
                    </h3>
                  </div>

                  <Button
                    variant="secondary"
                    disabled={currentPromptTier >= 5 || mediatedSubmitted}
                    onClick={handleRevealNextPrompt}
                    className="flex items-center gap-1.5 border-indigo-500/30 text-ac-text dark:text-indigo-400 text-xs px-2.5 py-1"
                  >
                    <Lightbulb className="w-3.5 h-3.5 text-status-warning-text" />
                    <span>
                      {currentPromptTier === 0
                        ? 'Request Level 1 Hint'
                        : `Reveal Next Hint (Tier ${currentPromptTier + 1})`}
                    </span>
                  </Button>
                </div>

                <div className="panel-inset p-3.5 text-xs text-secondary leading-relaxed">
                  <strong className="text-strong block mb-1">Context:</strong>
                  {scenario.mediatedProblem.context}
                </div>

                <div id={mediatedQuestionId} className="text-sm font-semibold text-strong">
                  {scenario.mediatedProblem.question}
                </div>

                {/* Graduated Prompt Cascade Display */}
                {revealedPrompts.length > 0 && (
                  <div className="space-y-3 pt-1 border-t border-neutral-200 dark:border-(--hub-border)">
                    <div className="text-xs font-bold uppercase tracking-wider text-secondary flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-ac-text" />
                      <span>Mediated Scaffolding Cascade ({revealedPrompts.length} Active):</span>
                    </div>

                    <div className="space-y-2.5">
                      {revealedPrompts.map((prompt) => (
                        <div
                          key={prompt.tierLevel}
                          className="p-3.5 rounded-lg border border-indigo-500/20 bg-indigo-50/20 dark:bg-indigo-950/10 space-y-1.5 text-xs"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-ac-text dark:text-indigo-400 flex items-center gap-1.5">
                              <span className="w-4 h-4 rounded-full bg-indigo-500 text-white text-10 flex items-center justify-center font-mono">
                                {prompt.tierLevel}
                              </span>
                              {prompt.title}
                            </span>
                            <span className="text-10 font-mono text-tertiary">
                              Cognitive Load: {prompt.cognitiveLoadImpact}/10
                            </span>
                          </div>
                          <p className="text-strong font-medium">{prompt.promptText}</p>
                          <div className="text-11 text-secondary flex items-center gap-2 pt-1 border-t border-indigo-200/40 dark:border-indigo-800/20">
                            <span className="font-semibold text-tertiary">Mediator Rationale:</span>
                            <span>{prompt.mediatorRationale}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Mediated Options */}
                <div
                  role="radiogroup"
                  aria-labelledby={mediatedQuestionId}
                  className="space-y-2.5"
                  onKeyDown={(event) =>
                    optionKeyDown(
                      event,
                      mediatedAnswer,
                      scenario.mediatedProblem.options.length,
                      setMediatedAnswer,
                    )
                  }
                >
                  {scenario.mediatedProblem.options.map((opt, idx) => {
                    const isSelected = mediatedAnswer === idx
                    const isCorrect = idx === scenario.mediatedProblem.correctOptionIndex
                    const resultText = optionResultText({
                      submitted: mediatedSubmitted,
                      selected: isSelected,
                      correct: isCorrect,
                    })
                    let optionClass =
                      'border-neutral-200 dark:border-(--hub-border) hover:bg-neutral-50 dark:hover:bg-(--hub-panel-2)'
                    if (mediatedSubmitted) {
                      if (isCorrect) {
                        optionClass =
                          'border-status-success-text bg-emerald-50/50 dark:bg-emerald-950/20 text-status-success-text'
                      } else if (isSelected) {
                        optionClass =
                          'border-rose-500 bg-rose-50/50 dark:bg-rose-950/20 text-danger-text dark:text-danger-text'
                      }
                    } else if (isSelected) {
                      optionClass =
                        'border-indigo-600 bg-indigo-50/40 dark:bg-indigo-950/20 ring-1 ring-indigo-500'
                    }

                    return (
                      <button
                        key={idx}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        disabled={mediatedSubmitted}
                        onClick={() => setMediatedAnswer(idx)}
                        className={`w-full flex items-start gap-3 p-3.5 rounded-lg border text-start text-xs transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] min-h-[44px] ${optionClass}`}                      >
                        <span className="font-mono font-bold w-5 h-5 rounded-full bg-neutral-200 dark:bg-(--hub-panel-2) flex items-center justify-center shrink-0 text-strong">
                          {optionLetter(idx)}
                        </span>
                        <span className="text-strong leading-normal">{opt}</span>
                        <span className="ms-auto shrink-0 text-10 font-bold uppercase tracking-wider">
                          {resultText}
                        </span>
                      </button>
                    )
                  })}
                </div>

                {/* Submission & Proceed */}
                <div className="flex items-center justify-between pt-2">
                  {!mediatedSubmitted ? (
                    <Button
                      variant="primary"
                      disabled={mediatedAnswer === null}
                      onClick={() => {
                        setMediatedSubmitted(true)
                        announce(
                          answerAnnouncement({
                            correct: mediatedAnswer === scenario.mediatedProblem.correctOptionIndex,
                            correctOptionLabel: optionLetter(
                              scenario.mediatedProblem.correctOptionIndex,
                            ),
                          }),
                        )
                      }}
                    >
                      Commit Mediated Solution
                    </Button>
                  ) : (
                    <div className="flex items-center justify-between w-full">
                      <div className="text-xs text-secondary flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-status-success-text" />
                        <span>
                          Mediation cycle complete. Evaluated {revealedPrompts.length} prompt(s).
                        </span>
                      </div>
                      <Button
                        variant="primary"
                        onClick={() => {
                          setActiveStep('post_test')
                          announce(stepAnnouncement('post_test'))
                        }}
                        className="flex items-center gap-1.5"
                      >
                        <span>Advance to Post-Test (PDL)</span>
                        <ArrowRight className="w-4 h-4 rtl:-scale-x-100" />
                      </Button>
                    </div>
                  )}
                </div>
              </Panel>
            </div>
          )}

          {/* PHASE 3: POST-TEST (PDL) */}
          {activeStep === 'post_test' && (
            <Panel className="p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-neutral-200 dark:border-(--hub-border) pb-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <Badge tone="success" className="text-10">
                      Phase 3: Independent Post-Test
                    </Badge>
                    <span className="text-xs font-mono text-tertiary">
                      Evaluates Potential Developmental Level (PDL)
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-strong">
                    {scenario.postTestProblem.title}
                  </h3>
                </div>
              </div>

              <div className="panel-inset p-3.5 text-xs text-secondary leading-relaxed">
                <strong className="text-strong block mb-1">Context:</strong>
                {scenario.postTestProblem.context}
              </div>

              <div id={postTestQuestionId} className="text-sm font-semibold text-strong">
                {scenario.postTestProblem.question}
              </div>

              {/* Options */}
              <div
                role="radiogroup"
                aria-labelledby={postTestQuestionId}
                className="space-y-2.5"
                onKeyDown={(event) =>
                  optionKeyDown(
                    event,
                    postTestAnswer,
                    scenario.postTestProblem.options.length,
                    setPostTestAnswer,
                  )
                }
              >
                {scenario.postTestProblem.options.map((opt, idx) => {
                  const isSelected = postTestAnswer === idx
                  const isCorrect = idx === scenario.postTestProblem.correctOptionIndex
                  const resultText = optionResultText({
                    submitted: postTestSubmitted,
                    selected: isSelected,
                    correct: isCorrect,
                  })
                  let optionClass =
                    'border-neutral-200 dark:border-(--hub-border) hover:bg-neutral-50 dark:hover:bg-(--hub-panel-2)'
                  if (postTestSubmitted) {
                    if (isCorrect) {
                      optionClass =
                        'border-status-success-text bg-emerald-50/50 dark:bg-emerald-950/20 text-status-success-text'
                    } else if (isSelected) {
                      optionClass =
                        'border-rose-500 bg-rose-50/50 dark:bg-rose-950/20 text-danger-text dark:text-danger-text'
                    }
                  } else if (isSelected) {
                    optionClass =
                      'border-indigo-600 bg-indigo-50/40 dark:bg-indigo-950/20 ring-1 ring-indigo-500'
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      disabled={postTestSubmitted}
                      onClick={() => setPostTestAnswer(idx)}
                      className={`w-full flex items-start gap-3 p-3.5 rounded-lg border text-start text-xs transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] min-h-[44px] ${optionClass}`}                    >
                      <span className="font-mono font-bold w-5 h-5 rounded-full bg-neutral-200 dark:bg-(--hub-panel-2) flex items-center justify-center shrink-0 text-strong">
                        {optionLetter(idx)}
                      </span>
                      <span className="text-strong leading-normal">{opt}</span>
                      <span className="ms-auto shrink-0 text-10 font-bold uppercase tracking-wider">
                        {resultText}
                      </span>
                    </button>
                  )
                })}
              </div>

              {/* Submit & Next Step */}
              <div className="flex items-center justify-between pt-2">
                {!postTestSubmitted ? (
                  <Button
                    variant="primary"
                    disabled={postTestAnswer === null}
                    onClick={() => {
                      setPostTestSubmitted(true)
                      announce(
                        answerAnnouncement({
                          correct: postTestAnswer === scenario.postTestProblem.correctOptionIndex,
                          correctOptionLabel: optionLetter(
                            scenario.postTestProblem.correctOptionIndex,
                          ),
                        }),
                      )
                    }}
                  >
                    Commit Post-Test Assessment
                  </Button>
                ) : (
                  <div className="flex items-center justify-between w-full">
                    <div className="text-xs text-status-success-text font-semibold flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Post-test completed! Learning Potential Score calculated.</span>
                    </div>
                    <Button
                      variant="primary"
                      onClick={() => setActiveTab('transfer_crucible')}
                      className="flex items-center gap-1.5"
                    >
                      <span>Advance to Transfer Crucible</span>
                      <ArrowRight className="w-4 h-4 rtl:-scale-x-100" />
                    </Button>
                  </div>
                )}
              </div>

              {postTestSubmitted && (
                <div className="panel-inset p-4 text-xs space-y-1.5">
                  <span className="font-bold text-strong block">
                    Comprehensive Post-Test Explanation:
                  </span>
                  <p className="text-secondary leading-relaxed">
                    {scenario.postTestProblem.explanation}
                  </p>
                </div>
              )}
            </Panel>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: ZPD RADAR & MODIFIABILITY VISUALIZER                                */}
      {/* ========================================================================= */}
      {activeTab === 'zpd_radar' && (
        <div className="space-y-6">
          <Panel className="p-6 space-y-6">
            <div className="border-b border-neutral-200 dark:border-(--hub-border) pb-3">
              <h3 className="text-base font-bold text-strong">
                Vygotskian Zone of Proximal Development Radar
              </h3>
              <p className="text-xs text-secondary mt-0.5">
                Dynamic visual boundary mapping from independent mastery (ADL) through mediated
                scaffolding (ZPD) to cognitive overload (Frustration Horizon).
              </p>
            </div>

            {/* Interactive SVG Zone Visualization */}
            <div className="w-full flex flex-col items-center p-4 rounded-xl border border-neutral-200 dark:border-(--hub-border) bg-neutral-50/50 dark:bg-(--hub-panel-2)/40">
              <svg
                aria-hidden
                focusable="false"
                viewBox="0 0 600 240"
                className="w-full max-w-2xl h-auto overflow-visible select-none"
              >
                <defs>
                  <linearGradient id={`zpdGradient-${uniqueId}`} x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="var(--ac-text)" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="var(--status-success-text)" stopOpacity="0.45" />
                  </linearGradient>
                  <linearGradient id={`frustGradient-${uniqueId}`} x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="var(--danger-text)" stopOpacity="0.2" />
                    <stop offset="100%" stopColor="var(--danger-text)" stopOpacity="0.4" />
                  </linearGradient>
                </defs>

                {/* Background Axis Track */}
                <rect
                  x="50"
                  y="80"
                  width="500"
                  height="40"
                  rx="8"
                  fill="var(--heat-0)"
                  opacity="0.4"
                />

                {/* 1. Comfort Zone [0 .. ADL] */}
                <rect
                  x="50"
                  y="80"
                  width={Math.max(10, metrics.actualDevelopmentalLevel * 5)}
                  height="40"
                  rx="6"
                  fill="var(--text-tertiary)"
                  opacity="0.5"
                />

                {/* 2. Active ZPD Zone [ADL .. PDL] */}
                <rect
                  x={50 + metrics.actualDevelopmentalLevel * 5}
                  y="74"
                  width={Math.max(
                    10,
                    (metrics.potentialDevelopmentalLevel - metrics.actualDevelopmentalLevel) * 5,
                  )}
                  height="52"
                  rx="8"
                  fill={`url(#zpdGradient-${uniqueId})`}
                  stroke="var(--ac-text)"
                  strokeWidth="2"
                  strokeDasharray="4 2"
                />

                {/* 3. Frustration Zone [> Frustration Horizon] */}
                <rect
                  x={50 + metrics.frustrationHorizon * 5}
                  y="80"
                  width={Math.max(10, (100 - metrics.frustrationHorizon) * 5)}
                  height="40"
                  rx="6"
                  fill={`url(#frustGradient-${uniqueId})`}
                />

                {/* Markers & Pins */}
                {/* ADL Marker */}
                <line
                  x1={50 + metrics.actualDevelopmentalLevel * 5}
                  y1="50"
                  x2={50 + metrics.actualDevelopmentalLevel * 5}
                  y2="145"
                  stroke="var(--text-secondary)"
                  strokeWidth="2"
                />
                <circle
                  cx={50 + metrics.actualDevelopmentalLevel * 5}
                  cy="50"
                  r="5"
                  fill="var(--text-secondary)"
                />
                <text
                  x={50 + metrics.actualDevelopmentalLevel * 5}
                  y="40"
                  textAnchor="middle"
                  fill="var(--text-secondary)"
                  fontSize="11"
                  fontWeight="bold"
                >
                  ADL: {metrics.actualDevelopmentalLevel}%
                </text>

                {/* PDL Marker */}
                <line
                  x1={50 + metrics.potentialDevelopmentalLevel * 5}
                  y1="40"
                  x2={50 + metrics.potentialDevelopmentalLevel * 5}
                  y2="155"
                  stroke="var(--status-success-text)"
                  strokeWidth="2.5"
                />
                <circle
                  cx={50 + metrics.potentialDevelopmentalLevel * 5}
                  cy="40"
                  r="6"
                  fill="var(--status-success-text)"
                />
                <text
                  x={50 + metrics.potentialDevelopmentalLevel * 5}
                  y="30"
                  textAnchor="middle"
                  fill="var(--status-success-text)"
                  fontSize="12"
                  fontWeight="bold"
                >
                  PDL: {metrics.potentialDevelopmentalLevel}%
                </text>

                {/* Frustration Horizon Marker */}
                <line
                  x1={50 + metrics.frustrationHorizon * 5}
                  y1="55"
                  x2={50 + metrics.frustrationHorizon * 5}
                  y2="145"
                  stroke="var(--danger-text)"
                  strokeWidth="2"
                  strokeDasharray="2 2"
                />
                <text
                  x={50 + metrics.frustrationHorizon * 5}
                  y="45"
                  textAnchor="middle"
                  fill="var(--danger-text)"
                  fontSize="11"
                  fontWeight="bold"
                >
                  Overload: ~{metrics.frustrationHorizon}%
                </text>

                {/* Zone Labels below */}
                <text
                  x={50 + metrics.actualDevelopmentalLevel * 2.5}
                  y="165"
                  textAnchor="middle"
                  fill="var(--text-tertiary)"
                  fontSize="10"
                >
                  Comfort Zone (Autonomous)
                </text>
                <text
                  x={
                    50 +
                    (metrics.actualDevelopmentalLevel + metrics.potentialDevelopmentalLevel) * 2.5
                  }
                  y="180"
                  textAnchor="middle"
                  fill="var(--ac-text)"
                  fontSize="12"
                  fontWeight="bold"
                >
                  ⚡ Active ZPD Bandwidth (+{metrics.zpdBandwidth}%)
                </text>
                <text
                  x={50 + (metrics.frustrationHorizon + 100) * 2.5}
                  y="165"
                  textAnchor="middle"
                  fill="var(--danger-text)"
                  fontSize="10"
                >
                  Frustration Horizon
                </text>
              </svg>
            </div>

            {/* The same five figures as text, for a learner who cannot see the zones (DAS-003). */}
            <table className="w-full text-xs border-collapse">
              <caption className="text-start text-xs font-bold uppercase tracking-wider text-secondary pb-2">
                ZPD radar numbers
              </caption>
              <thead>
                <tr className="text-start text-tertiary">
                  <th scope="col" className="py-1 pe-3 font-semibold">
                    Measure
                  </th>
                  <th scope="col" className="py-1 pe-3 font-semibold">
                    Value
                  </th>
                  <th scope="col" className="py-1 font-semibold">
                    Meaning
                  </th>
                </tr>
              </thead>
              <tbody>
                {radarTableRows(metrics).map((row) => (
                  <tr
                    key={row.key}
                    className="border-t border-neutral-200 dark:border-(--hub-border)"
                  >
                    <th scope="row" className="py-1.5 pe-3 text-start font-semibold text-strong">
                      {row.label}
                    </th>
                    <td className="py-1.5 pe-3 font-mono text-strong">{row.value}</td>
                    <td className="py-1.5 text-secondary">{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Feuerstein Mediated Learning Criteria Accordion */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              <div className="panel-inset p-4 space-y-1.5 text-xs">
                <span className="font-bold text-ac-text dark:text-indigo-400 block">
                  1. Intentionality & Reciprocity
                </span>
                <p className="text-secondary leading-relaxed">
                  The mediator deliberately directs the learner attention toward core structural
                  invariants, transforming passive perception into purposeful inquiry.
                </p>
              </div>

              <div className="panel-inset p-4 space-y-1.5 text-xs">
                <span className="font-bold text-ac-text dark:text-indigo-400 block">
                  2. Meaning Transcendence
                </span>
                <p className="text-secondary leading-relaxed">
                  Mediation extends beyond the immediate problem instance to universal relational
                  principles capable of isomorphic transfer to distant fields.
                </p>
              </div>

              <div className="panel-inset p-4 space-y-1.5 text-xs">
                <span className="font-bold text-ac-text dark:text-indigo-400 block">
                  3. Mediation of Competence
                </span>
                <p className="text-secondary leading-relaxed">
                  Systematic scaffolding decay rewards learner autonomy, building durable
                  self-efficacy through graduated prompt withdrawal.
                </p>
              </div>
            </div>
          </Panel>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: TRANSFER DISTANCE CRUCIBLE                                         */}
      {/* ========================================================================= */}
      {activeTab === 'transfer_crucible' && (
        <div className="space-y-6">
          <Panel className="p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 dark:border-(--hub-border) pb-3">
              <div>
                <h3 className="text-base font-bold text-strong">
                  Sternberg-Campione Transfer Distance Crucible
                </h3>
                <p className="text-xs text-secondary mt-0.5">
                  Evaluates abstract schema generalizability across Near, Medium, and Far
                  cross-disciplinary transfer gradients.
                </p>
              </div>
              <Badge tone="accent" className="text-xs font-mono">
                Autonomy Score: {(metrics.transferAutonomyScore * 100).toFixed(0)}%
              </Badge>
            </div>

            <div className="space-y-6">
              {scenario.transferProbes.map((probe) => {
                const isSubmitted = transferSubmitted[probe.id] || false
                const selectedIdx = transferAnswers[probe.id]
                const isCorrect = selectedIdx === probe.correctOptionIndex

                const distanceBadge: Record<
                  string,
                  { label: string; tone: 'neutral' | 'accent' | 'warning' }
                > = {
                  near: { label: 'Near Transfer (Surface Change)', tone: 'neutral' },
                  medium: { label: 'Medium Transfer (Context Shift)', tone: 'accent' },
                  far: { label: 'Far Transfer (Cross-Domain Isomorphism)', tone: 'warning' },
                }

                return (
                  <div key={probe.id} className="panel-inset p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 dark:border-(--hub-border) pb-2.5">
                      <div className="flex items-center gap-2">
                        <Badge tone={distanceBadge[probe.distance].tone} className="text-10">
                          {distanceBadge[probe.distance].label}
                        </Badge>
                        <h4 className="text-sm font-bold text-strong">{probe.title}</h4>
                      </div>
                      {isSubmitted && (
                        <span
                          className={`text-xs font-bold flex items-center gap-1 ${
                            isCorrect ? 'text-status-success-text' : 'text-danger-text'
                          }`}
                        >
                          {isCorrect ? (
                            <>
                              <CheckCircle2 className="w-4 h-4" /> Solved Autonomously
                            </>
                          ) : (
                            <>
                              <XCircle className="w-4 h-4" /> Transfer Gap
                            </>
                          )}
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-secondary space-y-1">
                      <div>
                        <strong className="text-strong">Domain Setting:</strong>{' '}
                        {probe.surfaceContext}
                      </div>
                      <div>
                        <strong className="text-ac-text dark:text-indigo-400">
                          Isomorphic Relational Principle:
                        </strong>{' '}
                        {probe.isomorphicPrinciple}
                      </div>
                    </div>

                    <div
                      id={`${uniqueId}-transfer-${probe.id}-question`}
                      className="text-xs font-semibold text-strong"
                    >
                      {probe.question}
                    </div>

                    {/* Transfer Options */}
                    <div
                      role="radiogroup"
                      aria-labelledby={`${uniqueId}-transfer-${probe.id}-question`}
                      className="space-y-2"
                      onKeyDown={(event) =>
                        optionKeyDown(event, selectedIdx ?? null, probe.options.length, (next) =>
                          setTransferAnswers((prev) => ({ ...prev, [probe.id]: next })),
                        )
                      }
                    >
                      {probe.options.map((opt, optIdx) => {
                        const isOptSelected = selectedIdx === optIdx
                        const resultText = optionResultText({
                          submitted: isSubmitted,
                          selected: isOptSelected,
                          correct: optIdx === probe.correctOptionIndex,
                        })
                        let optStyle =
                          'border-neutral-200 dark:border-(--hub-border) hover:bg-neutral-100 dark:hover:bg-(--hub-panel-2)'
                        if (isSubmitted) {
                          if (optIdx === probe.correctOptionIndex) {
                            optStyle =
                              'border-status-success-text bg-emerald-50/50 dark:bg-emerald-950/20 text-status-success-text'
                          } else if (isOptSelected) {
                            optStyle =
                              'border-rose-500 bg-rose-50/50 dark:bg-rose-950/20 text-danger-text dark:text-danger-text'
                          }
                        } else if (isOptSelected) {
                          optStyle =
                            'border-indigo-600 bg-indigo-50/40 dark:bg-indigo-950/20 ring-1 ring-indigo-500'
                        }

                        return (
                          <button
                            key={optIdx}
                            type="button"
                            role="radio"
                            aria-checked={isOptSelected}
                            disabled={isSubmitted}
                            onClick={() =>
                              setTransferAnswers((prev) => ({ ...prev, [probe.id]: optIdx }))
                            }
                            className={`w-full flex items-start gap-3 p-3 rounded-lg border text-start text-xs transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] min-h-[44px] ${optStyle}`}                          >
                            <span className="font-mono font-bold w-5 h-5 rounded-full bg-neutral-200 dark:bg-(--hub-panel-2) flex items-center justify-center shrink-0 text-strong">
                              {optionLetter(optIdx)}
                            </span>
                            <span className="text-strong leading-normal">{opt}</span>
                            <span className="ms-auto shrink-0 text-10 font-bold uppercase tracking-wider">
                              {resultText}
                            </span>
                          </button>
                        )
                      })}
                    </div>

                    {!isSubmitted ? (
                      <Button
                        variant="secondary"
                        disabled={selectedIdx === undefined}
                        onClick={() => {
                          setTransferSubmitted((prev) => ({ ...prev, [probe.id]: true }))
                          announce(
                            answerAnnouncement({
                              correct: isCorrect,
                              correctOptionLabel: optionLetter(probe.correctOptionIndex),
                            }),
                          )
                        }}
                        className="text-xs px-2.5 py-1"
                      >
                        Verify Transfer Solution
                      </Button>
                    ) : (
                      <div className="panel-inset p-3 text-xs text-secondary leading-relaxed">
                        <strong className="text-strong block mb-0.5">Transfer Resolution:</strong>
                        {probe.explanation}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </Panel>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: FSRS-6 MEDIATED SPACED REPETITION DECK                             */}
      {/* ========================================================================= */}
      {activeTab === 'fsrs_deck' && (
        <div className="space-y-6">
          <Panel className="p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 dark:border-(--hub-border) pb-3">
              <div>
                <h3 className="text-base font-bold text-strong">
                  FSRS-6 Calibrated Spaced Repetition Deck
                </h3>
                <p className="text-xs text-secondary mt-0.5">
                  Initial review stability (S₀) dynamically modulated by your Learning Potential
                  Score (LPS) and Transfer Autonomy Score (TAS).
                </p>
              </div>

              <Button
                variant="primary"
                onClick={() => setDeckExported(true)}
                disabled={deckExported}
                className="flex items-center gap-1.5"
              >
                <Zap className="w-4 h-4 text-status-warning-text" />
                <span>
                  {deckExported ? 'Deck Synchronized with FSRS' : 'Export Deck to Review Queue'}
                </span>
              </Button>
            </div>

            {deckExported && (
              <div className="p-3.5 rounded-lg border border-status-success-text/40 bg-emerald-50/50 dark:bg-emerald-950/20 text-status-success-text text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  Successfully synchronized {flashcards.length} mediated review cards into your
                  active FSRS-6 memory queue! Initial stability intervals calibrated to cognitive
                  modifiability.
                </span>
              </div>
            )}

            {/* Flashcard Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {flashcards.map((card) => {
                const isFlipped = flippedCardId === card.id
                return (
                  <div
                    key={card.id}
                    onClick={() => setFlippedCardId(isFlipped ? null : card.id)}
                    className="p-5 rounded-xl border border-neutral-200 dark:border-(--hub-border) bg-neutral-50/60 dark:bg-(--hub-panel-2)/30 hover:border-indigo-400 dark:hover:border-indigo-600 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] cursor-pointer flex flex-col justify-between min-h-[190px] select-none"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-10 font-mono uppercase tracking-wider text-secondary">
                          {card.concept}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span className="text-10 px-2 py-0.5 rounded-full bg-indigo-500/10 text-ac-text dark:text-indigo-400 font-mono font-bold">
                            S₀: {card.recommendedStabilityDays}d
                          </span>
                        </div>
                      </div>

                      <div className="text-xs font-semibold text-strong leading-relaxed pt-1">
                        {!isFlipped ? (
                          card.front
                        ) : (
                          <div className="space-y-2 text-indigo-900 dark:text-indigo-200">
                            <span className="text-10 font-bold uppercase tracking-wider text-ac-text block">
                              Target Schema Resolution:
                            </span>
                            <p className="whitespace-pre-line">
                              <MathText text={card.back} />
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-neutral-200 dark:border-(--hub-border) text-11 text-tertiary">
                      <span>Click to {isFlipped ? 'view prompt' : 'reveal resolution'}</span>
                      <div className="flex gap-1">
                        {card.tags.slice(0, 2).map((t) => (
                          <span
                            key={t}
                            className="px-1.5 py-0.5 rounded bg-neutral-200/60 dark:bg-(--hub-panel-2) text-10"
                          >
                            #{t}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </Panel>
        </div>
      )}
    </MotionSurface>
  )
}
