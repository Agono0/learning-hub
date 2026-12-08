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
import { Badge, Button, Panel, useAnnounce } from '@/ui'
import { Tabs } from '@/ui/Tabs'
import { DynamicAssessmentHUD } from '@/ui/DynamicAssessmentHUD'
import {
  answerAnnouncement,
  hintAnnouncement,
  isolateFigure,
  nextOptionIndex,
  optionLetter,
  optionResultText,
  radarTableRows,
  stepAnnouncement,
  svgMetricLabel,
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
import { useAppTranslator } from '@/lib/use-app-translator'

/** Maps the plain-English strings that lib/studio-a11y returns onto the active locale. */
function loc(t: (k: string, p?: Record<string, string | number>) => string, s: string): string {
  const EXACT_KEYS: Record<string, string> = {
    Correct: 's4n.a11y.correct',
    'Not correct': 's4n.a11y.notCorrect',
    'ADL, actual developmental level': 's4n.a11y.adl',
    'Pre-test, no hints': 's4n.a11y.adlNote',
    'PDL, potential developmental level': 's4n.a11y.pdl',
    'Post-test after mediation': 's4n.a11y.pdlNote',
    'ZPD bandwidth': 's4n.a11y.bw',
    'PDL minus ADL': 's4n.a11y.bwNote',
    'Learning potential score': 's4n.a11y.lps',
    'Budoff gain ratio, 0 to 1': 's4n.a11y.lpsNote',
    'Cognitive modifiability index': 's4n.a11y.cmi',
    'Feuerstein, 0 to 1': 's4n.a11y.cmiNote',
  }
  if (EXACT_KEYS[s]) return t(EXACT_KEYS[s])
  const step = /^Step (\d+) of (\d+): (.*)$/.exec(s)
  if (step) {
    const names: Record<string, string> = {
      'independent pre-test': 'pre_test',
      'mediated learning': 'mediated',
      'independent post-test': 'post_test',
    }
    return t('s4n.a11y.step', {
      i: step[1],
      n: step[2],
      name: names[step[3]] ? t(`s4n.a11y.step.${names[step[3]]}`) : step[3],
    })
  }
  const hint = /^Hint (\d+) of (\d+) shown$/.exec(s)
  if (hint) return t('s4n.a11y.hint', { i: hint[1], n: hint[2] })
  const wrong = /^Not correct, the answer is (.+)$/.exec(s)
  if (wrong) return t('s4n.a11y.wrong', { x: wrong[1] })
  return s
}

export function DynamicAssessmentStudio() {
  const { t } = useAppTranslator()
  const announce0 = useAnnounce()
  const announce = (msg: string) => announce0(loc(t, msg))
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
              {t('s4m.dynamicassessment.02')}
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
                className={`flex flex-col items-start p-3 rounded-lg border text-start transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] min-h-[44px] ${
                  isSelected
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
        label={t('s4m.dynamicassessment.01')}
        items={[
          {
            key: 'sandwich_workbench',
            label: t('s4n.dyn.tab1'),
            icon: <Activity className="w-4 h-4" />,
          },
          {
            key: 'zpd_radar',
            label: t('s4n.dyn.tab2'),
            icon: <Layers className="w-4 h-4" />,
          },
          {
            key: 'transfer_crucible',
            label: t('s4n.dyn.tab3'),
            icon: <Compass className="w-4 h-4" />,
          },
          {
            key: 'fsrs_deck',
            label: t('s4n.dyn.tab4'),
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
                    ? 'bg-ac-fill text-white shadow-sm'
                    : 'bg-neutral-100 dark:bg-(--hub-panel-2) text-secondary'
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-black/10 dark:bg-white/20 flex items-center justify-center text-10">
                  1
                </span>
                <span>{t('s4m.dynamicassessment.03')}</span>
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
                    ? 'bg-ac-fill text-white shadow-sm'
                    : 'bg-neutral-100 dark:bg-(--hub-panel-2) text-secondary'
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-black/10 dark:bg-white/20 flex items-center justify-center text-10">
                  2
                </span>
                <span>{t('s4m.dynamicassessment.04')}</span>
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
                    ? 'bg-ac-fill text-white shadow-sm'
                    : 'bg-neutral-100 dark:bg-(--hub-panel-2) text-secondary'
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-black/10 dark:bg-white/20 flex items-center justify-center text-10">
                  3
                </span>
                <span>{t('s4m.dynamicassessment.05')}</span>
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
              {t('s4m.dynamicassessment.06')}
            </Button>
          </div>

          {/* PHASE 1: PRE-TEST (ADL) */}
          {activeStep === 'pre_test' && (
            <Panel className="p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-neutral-200 dark:border-(--hub-border) pb-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <Badge tone="neutral" className="text-10">
                      {t('s4m.dynamicassessment.07')}
                    </Badge>
                    <span className="text-xs font-mono text-tertiary">
                      {t('s4m.dynamicassessment.08')}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-strong">
                    {scenario.preTestProblem.title}
                  </h3>
                </div>
              </div>

              <div className="panel-inset p-3.5 text-xs text-secondary leading-relaxed">
                <strong className="text-strong block mb-1">{t('s4m.dynamicassessment.09')}</strong>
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
                      className={`w-full flex items-start gap-3 p-3.5 rounded-lg border text-start text-xs transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] min-h-[44px] ${optionClass}`}
                    >
                      <span className="font-mono font-bold w-5 h-5 rounded-full bg-neutral-200 dark:bg-(--hub-panel-2) flex items-center justify-center shrink-0 text-strong">
                        {optionLetter(idx)}
                      </span>
                      <span className="text-strong leading-normal">{opt}</span>
                      <span className="ms-auto shrink-0 text-10 font-bold uppercase tracking-wider">
                        {loc(t, resultText)}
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
                    {t('s4m.dynamicassessment.10')}
                  </Button>
                ) : (
                  <div className="flex items-center justify-between w-full">
                    <div className="text-xs text-secondary flex items-center gap-1.5">
                      {preTestAnswer === scenario.preTestProblem.correctOptionIndex ? (
                        <span className="text-status-success-text font-semibold flex items-center gap-1">
                          <CheckCircle2 className="w-4 h-4" /> {t('s4m.dynamicassessment.11')}
                        </span>
                      ) : (
                        <span className="text-status-warning-text dark:text-status-warning-text font-semibold flex items-center gap-1">
                          <HelpCircle className="w-4 h-4" /> {t('s4m.dynamicassessment.12')}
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
                      <span>{t('s4m.dynamicassessment.13')}</span>
                      <ArrowRight className="w-4 h-4 rtl:-scale-x-100" />
                    </Button>
                  </div>
                )}
              </div>

              {preTestSubmitted && (
                <div className="panel-inset p-4 text-xs space-y-1.5">
                  <span className="font-bold text-strong block">
                    {t('s4m.dynamicassessment.14')}
                  </span>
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
                        {t('s4m.dynamicassessment.15')}
                      </Badge>
                      <span className="text-xs font-mono text-secondary">
                        {t('s4n.dyn.tierUnlocked', { i: currentPromptTier })}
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
                        ? t('s4n.dyn.hint1')
                        : t('s4n.dyn.hintN', { i: currentPromptTier + 1 })}
                    </span>
                  </Button>
                </div>

                <div className="panel-inset p-3.5 text-xs text-secondary leading-relaxed">
                  <strong className="text-strong block mb-1">
                    {t('s4m.dynamicassessment.16')}
                  </strong>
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
                      <span>{t('s4n.dyn.cascade', { n: revealedPrompts.length ?? 0 })}</span>
                    </div>

                    <div className="space-y-2.5">
                      {revealedPrompts.map((prompt) => (
                        <div
                          key={prompt.tierLevel}
                          className="p-3.5 rounded-lg border border-indigo-500/20 bg-indigo-50/20 dark:bg-indigo-950/10 space-y-1.5 text-xs"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-ac-text dark:text-indigo-400 flex items-center gap-1.5">
                              <span className="w-4 h-4 rounded-full bg-ac-fill text-white text-10 flex items-center justify-center font-mono">
                                {prompt.tierLevel}
                              </span>
                              {prompt.title}
                            </span>
                            <span className="text-10 font-mono text-tertiary">
                              {t('s4n.dyn.load', { n: prompt.cognitiveLoadImpact })}
                            </span>
                          </div>
                          <p className="text-strong font-medium">{prompt.promptText}</p>
                          <div className="text-11 text-secondary flex items-center gap-2 pt-1 border-t border-indigo-200/40 dark:border-indigo-800/20">
                            <span className="font-semibold text-tertiary">
                              {t('s4m.dynamicassessment.17')}
                            </span>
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
                        className={`w-full flex items-start gap-3 p-3.5 rounded-lg border text-start text-xs transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] min-h-[44px] ${optionClass}`}
                      >
                        <span className="font-mono font-bold w-5 h-5 rounded-full bg-neutral-200 dark:bg-(--hub-panel-2) flex items-center justify-center shrink-0 text-strong">
                          {optionLetter(idx)}
                        </span>
                        <span className="text-strong leading-normal">{opt}</span>
                        <span className="ms-auto shrink-0 text-10 font-bold uppercase tracking-wider">
                          {loc(t, resultText)}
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
                      {t('s4m.dynamicassessment.18')}
                    </Button>
                  ) : (
                    <div className="flex items-center justify-between w-full">
                      <div className="text-xs text-secondary flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-status-success-text" />
                        <span>{t('s4n.dyn.cycle', { n: revealedPrompts.length ?? 0 })}</span>
                      </div>
                      <Button
                        variant="primary"
                        onClick={() => {
                          setActiveStep('post_test')
                          announce(stepAnnouncement('post_test'))
                        }}
                        className="flex items-center gap-1.5"
                      >
                        <span>{t('s4m.dynamicassessment.19')}</span>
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
                      {t('s4m.dynamicassessment.20')}
                    </Badge>
                    <span className="text-xs font-mono text-tertiary">
                      {t('s4m.dynamicassessment.21')}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-strong">
                    {scenario.postTestProblem.title}
                  </h3>
                </div>
              </div>

              <div className="panel-inset p-3.5 text-xs text-secondary leading-relaxed">
                <strong className="text-strong block mb-1">{t('s4m.dynamicassessment.22')}</strong>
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
                      className={`w-full flex items-start gap-3 p-3.5 rounded-lg border text-start text-xs transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] min-h-[44px] ${optionClass}`}
                    >
                      <span className="font-mono font-bold w-5 h-5 rounded-full bg-neutral-200 dark:bg-(--hub-panel-2) flex items-center justify-center shrink-0 text-strong">
                        {optionLetter(idx)}
                      </span>
                      <span className="text-strong leading-normal">{opt}</span>
                      <span className="ms-auto shrink-0 text-10 font-bold uppercase tracking-wider">
                        {loc(t, resultText)}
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
                    {t('s4m.dynamicassessment.23')}
                  </Button>
                ) : (
                  <div className="flex items-center justify-between w-full">
                    <div className="text-xs text-status-success-text font-semibold flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{t('s4m.dynamicassessment.24')}</span>
                    </div>
                    <Button
                      variant="primary"
                      onClick={() => setActiveTab('transfer_crucible')}
                      className="flex items-center gap-1.5"
                    >
                      <span>{t('s4m.dynamicassessment.25')}</span>
                      <ArrowRight className="w-4 h-4 rtl:-scale-x-100" />
                    </Button>
                  </div>
                )}
              </div>

              {postTestSubmitted && (
                <div className="panel-inset p-4 text-xs space-y-1.5">
                  <span className="font-bold text-strong block">
                    {t('s4m.dynamicassessment.26')}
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
              <h3 className="text-base font-bold text-strong">{t('s4m.dynamicassessment.27')}</h3>
              <p className="text-xs text-secondary mt-0.5">{t('s4m.dynamicassessment.28')}</p>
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
                  {svgMetricLabel(
                    t('s60.radar.adl'),
                    metrics.actualDevelopmentalLevel,
                    t('s60.unit.percent'),
                  )}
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
                  {svgMetricLabel(
                    t('s60.radar.pdl'),
                    metrics.potentialDevelopmentalLevel,
                    t('s60.unit.percent'),
                  )}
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
                  {svgMetricLabel(
                    t('s60.radar.overload'),
                    `~${metrics.frustrationHorizon}`,
                    t('s60.unit.percent'),
                  )}
                </text>

                {/* Zone Labels below */}
                <text
                  x={50 + metrics.actualDevelopmentalLevel * 2.5}
                  y="165"
                  textAnchor="middle"
                  fill="var(--text-tertiary)"
                  fontSize="10"
                >
                  {t('s4m.dynamicassessment.29')}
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
                  {`${t('s60.radar.zpdActive')} ${isolateFigure(`(+${metrics.zpdBandwidth}${t('s60.unit.percent')})`)}`}
                </text>
                <text
                  x={50 + (metrics.frustrationHorizon + 100) * 2.5}
                  y="165"
                  textAnchor="middle"
                  fill="var(--danger-text)"
                  fontSize="10"
                >
                  {t('s4m.dynamicassessment.30')}
                </text>
              </svg>
            </div>

            {/* The same five figures as text, for a learner who cannot see the zones (DAS-003). */}
            <table className="w-full text-xs border-collapse">
              <caption className="text-start text-xs font-bold uppercase tracking-wider text-secondary pb-2">
                {t('s4m.dynamicassessment.31')}
              </caption>
              <thead>
                <tr className="text-start text-tertiary">
                  <th scope="col" className="py-1 pe-3 font-semibold">
                    {t('s4m.dynamicassessment.32')}
                  </th>
                  <th scope="col" className="py-1 pe-3 font-semibold">
                    {t('s4m.dynamicassessment.33')}
                  </th>
                  <th scope="col" className="py-1 font-semibold">
                    {t('s4m.dynamicassessment.34')}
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
                      {loc(t, row.label)}
                    </th>
                    <td className="py-1.5 pe-3 font-mono text-strong">{row.value}</td>
                    <td className="py-1.5 text-secondary">{loc(t, row.note)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Feuerstein Mediated Learning Criteria Accordion */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              <div className="panel-inset p-4 space-y-1.5 text-xs">
                <span className="font-bold text-ac-text dark:text-indigo-400 block">
                  {t('s4m.dynamicassessment.35')}
                </span>
                <p className="text-secondary leading-relaxed">{t('s4m.dynamicassessment.36')}</p>
              </div>

              <div className="panel-inset p-4 space-y-1.5 text-xs">
                <span className="font-bold text-ac-text dark:text-indigo-400 block">
                  {t('s4m.dynamicassessment.37')}
                </span>
                <p className="text-secondary leading-relaxed">{t('s4m.dynamicassessment.38')}</p>
              </div>

              <div className="panel-inset p-4 space-y-1.5 text-xs">
                <span className="font-bold text-ac-text dark:text-indigo-400 block">
                  {t('s4m.dynamicassessment.39')}
                </span>
                <p className="text-secondary leading-relaxed">{t('s4m.dynamicassessment.40')}</p>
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
                <h3 className="text-base font-bold text-strong">{t('s4m.dynamicassessment.41')}</h3>
                <p className="text-xs text-secondary mt-0.5">{t('s4m.dynamicassessment.42')}</p>
              </div>
              <Badge tone="accent" className="text-xs font-mono">
                {t('s4n.dyn.autonomy', { n: metrics.transferAutonomyScore * 100 })}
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
                  near: { label: t('s4n.dyn.near'), tone: 'neutral' },
                  medium: { label: t('s4n.dyn.medium'), tone: 'accent' },
                  far: { label: t('s4n.dyn.far'), tone: 'warning' },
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
                              <CheckCircle2 className="w-4 h-4" /> {t('s4m.dynamicassessment.43')}
                            </>
                          ) : (
                            <>
                              <XCircle className="w-4 h-4" /> {t('s4m.dynamicassessment.44')}
                            </>
                          )}
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-secondary space-y-1">
                      <div>
                        <strong className="text-strong">{t('s4m.dynamicassessment.45')}</strong>{' '}
                        {probe.surfaceContext}
                      </div>
                      <div>
                        <strong className="text-ac-text dark:text-indigo-400">
                          {t('s4m.dynamicassessment.46')}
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
                            className={`w-full flex items-start gap-3 p-3 rounded-lg border text-start text-xs transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] min-h-[44px] ${optStyle}`}
                          >
                            <span className="font-mono font-bold w-5 h-5 rounded-full bg-neutral-200 dark:bg-(--hub-panel-2) flex items-center justify-center shrink-0 text-strong">
                              {optionLetter(optIdx)}
                            </span>
                            <span className="text-strong leading-normal">{opt}</span>
                            <span className="ms-auto shrink-0 text-10 font-bold uppercase tracking-wider">
                              {loc(t, resultText)}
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
                        {t('s4m.dynamicassessment.47')}
                      </Button>
                    ) : (
                      <div className="panel-inset p-3 text-xs text-secondary leading-relaxed">
                        <strong className="text-strong block mb-0.5">
                          {t('s4m.dynamicassessment.48')}
                        </strong>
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
                <h3 className="text-base font-bold text-strong">{t('s4m.dynamicassessment.49')}</h3>
                <p className="text-xs text-secondary mt-0.5">{t('s4m.dynamicassessment.50')}</p>
              </div>

              <Button
                variant="primary"
                onClick={() => setDeckExported(true)}
                disabled={deckExported}
                className="flex items-center gap-1.5"
              >
                <Zap className="w-4 h-4 text-status-warning-text" />
                <span>{deckExported ? t('s4q.dynam.019') : t('s4q.dynam.020')}</span>
              </Button>
            </div>

            {deckExported && (
              <div className="p-3.5 rounded-lg border border-status-success-text/40 bg-emerald-50/50 dark:bg-emerald-950/20 text-status-success-text text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{t('s4n.dyn.synced', { n: flashcards.length })}</span>
              </div>
            )}

            {/* Flashcard Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {flashcards.map((card) => {
                const isFlipped = flippedCardId === card.id
                return (
                  <div
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        e.currentTarget.click()
                      }
                    }}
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
                            {t('s4n.dyn.s0', { n: card.recommendedStabilityDays })}
                          </span>
                        </div>
                      </div>

                      <div className="text-xs font-semibold text-strong leading-relaxed pt-1">
                        {!isFlipped ? (
                          card.front
                        ) : (
                          <div className="space-y-2 text-indigo-900 dark:text-indigo-200">
                            <span className="text-10 font-bold uppercase tracking-wider text-ac-text block">
                              {t('s4m.dynamicassessment.51')}
                            </span>
                            <p className="whitespace-pre-line">
                              <MathText text={card.back} />
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-neutral-200 dark:border-(--hub-border) text-11 text-tertiary">
                      <span>
                        {t('s4n.dyn.click', {
                          what: isFlipped ? t('s4n.dyn.prompt') : t('s4n.dyn.reveal'),
                        })}
                      </span>
                      <div className="flex gap-1">
                        {card.tags.slice(0, 2).map((t) => (
                          <span
                            key={t}
                            className="px-1.5 py-0.5 rounded bg-neutral-200/60 dark:bg-(--hub-panel-2) text-10"
                          >
                            <bdi dir="auto">#{t}</bdi>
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
