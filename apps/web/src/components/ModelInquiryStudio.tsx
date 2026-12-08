'use client'

import { useAppTranslator } from '@/lib/use-app-translator'
import { useStoredSetting } from '@/lib/settings-store'
import { formatPercent } from '@learning-hub/core/i18n/index'
import React, { useState } from 'react'
import {
  GEDANKEN_SCENARIOS,
  getGedankenScenario,
  perturbExtremeCase,
  simulateMentalAnimation,
  evaluateInquirySession,
  generateModelInquiryFsrsDeck,
  type GedankenScenario,
  type InquiryEvaluation,
  type GeneratedFSRSCard,
  type InquirySessionInput,
} from '@learning-hub/core/model-inquiry'
import { Panel } from '@/ui/Panel'
import { Button } from '@/ui/Button'
import { TextArea } from '@/ui/Field'
import { ModelInquiryHUD } from '@/ui/ModelInquiryHUD'
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  GitBranch,
  Layers,
  Maximize2,
  PlayCircle,
  Sparkles,
  Telescope,
  TrendingUp,
} from 'lucide-react'
import { MotionSurface } from '@/motion'
import { MathText } from '@/ui/MathText'

export function ModelInquiryStudio() {
  const { t, locale } = useAppTranslator()
  // A percentage is the formatter's job, not the template's (#6951): the sign follows the reader's
  // numerals setting, and formatPercent keeps the digits and the sign in one isolated run itself, so
  // a template that typed the sign was deciding it for the reader instead.
  const numerals = useStoredSetting<string>('language.numerals')
  const percent = (fraction: number) =>
    formatPercent(fraction, locale, { fractionDigits: 0 }, numerals)

  const [activeScenario, setActiveScenario] = useState<GedankenScenario>(GEDANKEN_SCENARIOS[0]!)
  const [activePhase, setActivePhase] = useState<
    'initial_model' | 'extreme_perturbation' | 'simulative_animation' | 'bridging_synthesis'
  >('initial_model')

  // Phase 1: Initial Model state
  const [initialNotes, setInitialNotes] = useState<string>(
    'Initial intuition: heavy objects have more gravitational mass pulling them toward Earth, which seems like it should overcome inertia faster.',
  )

  // Phase 2: Extreme Case state
  const [selectedCaseId, setSelectedCaseId] = useState<string>(
    activeScenario.extremeCases[0]?.id || '',
  )
  const [casePredictions, setCasePredictions] = useState<Record<string, string>>({
    ec_feather_cannonball:
      'In a vacuum, the feather exerts zero aerodynamic drag; the composite falls at the exact same rate as the cannonball alone.',
    ec_split_identical_halves:
      'Two identical halves fall with identical velocity whether connected or separated by a vacuum.',
    ec_vacuum_medium: 'Removing the medium eliminates differential air resistance entirely.',
  })
  const [perturbationResults, setPerturbationResults] = useState<
    Record<string, { behavior: string; consequence: string }>
  >({})

  // Phase 3: Mental Animation state
  const [orderedStepIds, setOrderedStepIds] = useState<string[]>(
    activeScenario.simulativeSteps.map((s) => s.id),
  )
  const [simResults, setSimResults] = useState<{
    fidelity: number
    observations: string[]
    contradictions: string[]
  } | null>(null)

  // Phase 4: Bridging & Synthesis state
  const [selectedBridgeId, setSelectedBridgeId] = useState<string>(
    activeScenario.bridgingAnalogies[0]?.id || '',
  )
  const [bridgingExplanation, setBridgingExplanation] = useState<string>(
    'The symmetrical mass distribution of two adjacent identical bricks anchors the structural invariance: connecting them with a microscopic thread cannot change their downward acceleration.',
  )
  const [revisedHypothesis, setRevisedHypothesis] = useState<string>(
    'Gravitational mass equals inertial mass; all objects experience identical gravitational acceleration g = F/m regardless of total mass in the absence of aerodynamic drag.',
  )

  // Evaluation & Deck export state
  const [evaluation, setEvaluation] = useState<InquiryEvaluation | null>(null)
  const [generatedDeck, setGeneratedDeck] = useState<GeneratedFSRSCard[] | null>(null)
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false)

  // Handle scenario switch
  const handleSelectScenario = (scenario: GedankenScenario) => {
    setActiveScenario(scenario)
    setActivePhase('initial_model')
    setSelectedCaseId(scenario.extremeCases[0]?.id || '')
    setSelectedBridgeId(scenario.bridgingAnalogies[0]?.id || '')
    setOrderedStepIds(scenario.simulativeSteps.map((s) => s.id))
    setPerturbationResults({})
    setSimResults(null)
    setEvaluation(null)
    setGeneratedDeck(null)
    // Scenario switch must clear per-scenario evaluation inputs — the stale
    // Galileo predictions/bridging text otherwise leak into the new
    // scenario's ECDI and bridging-analogy scores.
    setCasePredictions({})
    setBridgingExplanation('')

    // Reset default text based on scenario
    if (scenario.id === 'galileo_falling_bodies') {
      setInitialNotes(
        'Initial intuition: heavier cannonball should fall faster than a light wooden ball.',
      )
      setRevisedHypothesis(
        'Gravitational mass equals inertial mass; all objects experience identical gravitational acceleration g = F/m regardless of total mass.',
      )
    } else if (scenario.id === 'maxwells_demon_entropy') {
      setInitialNotes(
        'Initial intuition: a frictionless microscopic trapdoor requires zero energy to sort particles.',
      )
      setRevisedHypothesis(
        "Landauer's Principle: Information is physical; resetting memory dissipates minimum heat k_B * T * ln(2), conserving the Second Law.",
      )
    } else if (scenario.id === 'einsteins_light_chaser') {
      setInitialNotes(
        'Initial intuition: running at velocity c should let you see a static frozen electromagnetic wave.',
      )
      setRevisedHypothesis(
        'Light speed c is invariant in all reference frames; Maxwell equations require dynamic induction; gravity curves spacetime.',
      )
    } else if (scenario.id === 'darwins_natural_selection') {
      setInitialNotes(
        'Initial intuition: purposeful adaptation requires either conscious striving or an external designer.',
      )
      setRevisedHypothesis(
        'Variation + Heritability + Differential Reproductive Fitness acts as an algorithmic environmental sieve across deep time.',
      )
    } else {
      setInitialNotes(
        'Initial intuition: any well-defined deterministic computer program can be analyzed for termination.',
      )
      setRevisedHypothesis(
        'Reductio ad absurdum via diagonal self-reference proves undecidability of the Halting Problem and formal computation limits.',
      )
    }
  }

  // Trigger Extreme Case Perturbation
  const handleRunPerturbation = (caseId: string) => {
    const res = perturbExtremeCase(activeScenario.id, caseId)
    if (res.valid) {
      setPerturbationResults((prev) => ({
        ...prev,
        [caseId]: {
          behavior: res.asymptoticBehavior,
          consequence: res.consequence,
        },
      }))
    }
  }

  // Trigger Simulative Mental Animation
  const handleRunSimulation = () => {
    const sim = simulateMentalAnimation(activeScenario.id, orderedStepIds)
    setSimResults({
      fidelity: sim.fidelityScore,
      observations: sim.observations,
      contradictions: sim.contradictionsExposed,
    })
  }

  // Trigger Full Session Evaluation & FSRS Generation
  const handleRunEvaluation = () => {
    setIsEvaluating(true)
    const input: InquirySessionInput = {
      scenarioId: activeScenario.id,
      initialModelNotes: initialNotes,
      selectedExtremeCaseIds:
        Object.keys(perturbationResults).length > 0
          ? Object.keys(perturbationResults)
          : activeScenario.extremeCases.map((e) => e.id),
      extremeCasePredictions: casePredictions,
      simulativeStepOrder: orderedStepIds,
      identifiedContradictions: simResults?.contradictions || [
        'Paradoxical branch contradiction revealed in thought experiment',
      ],
      selectedBridgingId: selectedBridgeId,
      bridgingExplanation: bridgingExplanation,
      revisedModelHypothesis: revisedHypothesis,
    }

    const evalResult = evaluateInquirySession(input)
    setEvaluation(evalResult)

    const deck = generateModelInquiryFsrsDeck(activeScenario.id, evalResult)
    setGeneratedDeck(deck)
    setIsEvaluating(false)
  }

  return (
    <MotionSurface id="studio.model-inquiry" className="max-w-7xl mx-auto space-y-6 pb-12">
      {/* Studio Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-ac-text font-semibold text-xs tracking-wider uppercase">
            <Telescope className="h-4 w-4" />
            {t('s4m.modelinquiry.01')}
          </div>
          <h1 className="text-2xl font-extrabold text-strong mt-1">
            {t('s4m.modelinquiry.02')}
          </h1>
          <h1 className="text-2xl font-extrabold text-strong mt-1">{t('s4m.modelinquiry.02')}</h1>
          <p className="text-sm text-secondary mt-1">
            {t('s4m.modelinquiry.48')}
          </p>
        </div>

        {/* Scenario Selector Dropdown */}
        <div className="flex flex-wrap items-center gap-2 max-w-full">
          <span className="text-xs font-medium text-tertiary">{t('s4m.modelinquiry.03')}</span>
          <select
            value={activeScenario.id}
            onChange={(e) => {
              const found = getGedankenScenario(e.target.value)
              if (found) handleSelectScenario(found)
            }}
            className="px-3 py-2 rounded-lg border border-neutral-300 bg-white text-sm font-semibold text-strong focus:outline-none focus:ring-2 focus:ring-indigo-500/40 dark:border-[var(--hub-border)] dark:bg-[var(--hub-panel)]"
          >
            {GEDANKEN_SCENARIOS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Real-Time Telemetry HUD if evaluated, or preview banner */}
      {evaluation ? (
        <ModelInquiryHUD
          evaluation={evaluation}
          scenarioTitle={activeScenario.title}
          activePhase={activePhase}
        />
      ) : (
        <Panel className="border-s-4 border-s-indigo-500/60 p-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs uppercase font-semibold text-tertiary">
                {activeScenario.historicalOrigin}
              </div>
              <h2 className="text-base font-bold text-strong mt-0.5">
                {t('s4m.modelinquiry.49', { name: activeScenario.targetPhenomenon })}
              </h2>
              <p className="text-xs text-secondary mt-1">
                {t('s4m.modelinquiry.50', { name: activeScenario.folkConception })}
              </p>
            </div>
            <Button
              onClick={handleRunEvaluation}
              variant="primary"
              className="whitespace-nowrap flex items-center gap-1.5 self-start sm:self-auto"
            >
              <Sparkles className="h-4 w-4" />
              {t('s4m.modelinquiry.04')}
            </Button>
          </div>
        </Panel>
      )}

      {/* 4-Phase Interactive Tabs */}
      <div className="flex items-center gap-2 border-b border-neutral-200 dark:border-[var(--hub-border)] pb-2 overflow-x-auto">
        <button
          onClick={() => setActivePhase('initial_model')}
          className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-2 whitespace-nowrap [@media(pointer:coarse)]:min-h-11 ${
            activePhase === 'initial_model'
              ? 'bg-indigo-500/10 text-ac-text dark:text-indigo-400 border border-indigo-500/30'
              : 'text-secondary hover:text-strong'
          }`}
        >
          <BookOpen className="h-4 w-4" />
          1. Initial Model (M0)
        </button>

        <button
          onClick={() => setActivePhase('extreme_perturbation')}
          className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-2 whitespace-nowrap [@media(pointer:coarse)]:min-h-11 ${
            activePhase === 'extreme_perturbation'
              ? 'bg-indigo-500/10 text-ac-text dark:text-indigo-400 border border-indigo-500/30'
              : 'text-secondary hover:text-strong'
          }`}
        >
          <Maximize2 className="h-4 w-4" />
          2. Extreme Cases (EC)
        </button>

        <button
          onClick={() => setActivePhase('simulative_animation')}
          className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-2 whitespace-nowrap [@media(pointer:coarse)]:min-h-11 ${
            activePhase === 'simulative_animation'
              ? 'bg-indigo-500/10 text-ac-text dark:text-indigo-400 border border-indigo-500/30'
              : 'text-secondary hover:text-strong'
          }`}
        >
          <PlayCircle className="h-4 w-4" />
          3. Mental Simulation (SAF)
        </button>

        <button
          onClick={() => setActivePhase('bridging_synthesis')}
          className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-2 whitespace-nowrap [@media(pointer:coarse)]:min-h-11 ${
            activePhase === 'bridging_synthesis'
              ? 'bg-indigo-500/10 text-ac-text dark:text-indigo-400 border border-indigo-500/30'
              : 'text-secondary hover:text-strong'
          }`}
        >
          <GitBranch className="h-4 w-4" />
          4. Bridging & Canonical (Mk+1)
        </button>
      </div>

      {/* Phase 1: Initial Mental Model & Assumptions */}
      {activePhase === 'initial_model' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Panel className="space-y-4">
            <h3 className="text-base font-bold text-strong flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-ac-text" />
              {t('s4m.modelinquiry.05')}
            </h3>
            <p className="text-xs text-secondary leading-relaxed">{t('s4m.modelinquiry.39')}</p>

            <div className="space-y-2">
              {activeScenario.initialModelAssumptions.map((assumption, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-lg border border-neutral-200 bg-neutral-100 text-xs text-secondary flex items-start gap-2.5 dark:border-[var(--hub-border)] dark:bg-[var(--hub-sunken)]"
                >
                  <span className="font-bold text-tertiary">#{idx + 1}</span>
                  <span>{assumption}</span>
                </div>
              ))}
            </div>

            <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-status-warning-text dark:text-amber-400">
              <span className="font-semibold">{t('s4m.modelinquiry.06')} </span>
              {activeScenario.folkConception}
            </div>
          </Panel>

          <Panel className="space-y-4">
            <h3 className="text-base font-bold text-strong flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-ac-text" />
              {t('s4m.modelinquiry.07')}
            </h3>
            <p className="text-xs text-secondary">{t('s4m.modelinquiry.40')}</p>
            <TextArea
              label={t('s4m.modelinquiry.08')}
              value={initialNotes}
              onChange={(e) => setInitialNotes(e.target.value)}
              rows={6}
              placeholder={t('s4m.modelinquiry.09')}
              className="w-full text-xs"
            />
            <div className="flex justify-end">
              <Button
                onClick={() => setActivePhase('extreme_perturbation')}
                variant="primary"
                className="flex items-center gap-1.5"
              >
                {t('s4m.modelinquiry.10')}
                <ChevronRight className="h-4 w-4 rtl:-scale-x-100" />
              </Button>
            </div>
          </Panel>
        </div>
      )}

      {/* Phase 2: Extreme Case Perturbation */}
      {activePhase === 'extreme_perturbation' && (
        <div className="space-y-6">
          <Panel className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-strong flex items-center gap-2">
                  <Maximize2 className="h-4 w-4 text-amber-500" />
                  {t('s4m.modelinquiry.11')}
                </h3>
                <p className="text-xs text-secondary mt-0.5">
                  {t('s4m.modelinquiry.51')}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {activeScenario.extremeCases.map((ec) => {
                const isSelected = selectedCaseId === ec.id
                const hasRun = Boolean(perturbationResults[ec.id])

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
                    key={ec.id}
                    onClick={() => setSelectedCaseId(ec.id)}
                    className={`p-4 rounded-xl border cursor-pointer transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
                      isSelected
                        ? 'border-indigo-500 bg-indigo-500/10 shadow-sm'
                        : 'border-neutral-200 dark:border-[var(--hub-border)] bg-white dark:bg-[var(--hub-panel)] hover:border-indigo-500/50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-strong">{ec.name}</span>
                      {hasRun && <CheckCircle2 className="h-4 w-4 text-emerald-500" />}
                    </div>
                    <div className="text-11 text-tertiary mt-1">{t('s4m.modelinquiry.52', { unit: ec.unit })}</div>
                    <div className="mt-2 text-xs space-y-1">
                      <div className="text-secondary">
                        <span className="text-tertiary">{t('s4m.modelinquiry.12')} </span>
                        {ec.baselineValue}
                      </div>
                      <div className="font-semibold text-amber-600 dark:text-amber-400">
                        <span className="text-tertiary">{t('s4m.modelinquiry.13')} </span>
                        {ec.extremeLimit}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </Panel>

          {/* Active Extreme Case Detail & Prediction */}
          {selectedCaseId && (
            <Panel className="space-y-4 border-s-4 border-s-amber-500">
              {(() => {
                const ec = activeScenario.extremeCases.find((e) => e.id === selectedCaseId)
                if (!ec) return null
                const result = perturbationResults[ec.id]

                return (
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h4 className="text-base font-bold text-strong">{ec.name}</h4>
                        <p className="text-xs text-secondary mt-0.5">
                          {t('s4m.modelinquiry.53', { name: ec.intuitiveExpectation })}
                        </p>
                      </div>
                      <Button
                        onClick={() => handleRunPerturbation(ec.id)}
                        variant="primary"
                        className="flex items-center gap-1.5 self-start sm:self-auto"
                      >
                        <PlayCircle className="h-4 w-4" />
                        {t('s4m.modelinquiry.14')}
                      </Button>
                    </div>

                    <div className="space-y-1.5">
                      <TextArea
                        label={t('s4m.modelinquiry.15')}
                        value={casePredictions[ec.id] || ''}
                        onChange={(e) =>
                          setCasePredictions({
                            ...casePredictions,
                            [ec.id]: e.target.value,
                          })
                        }
                        rows={2}
                        placeholder={t('s4m.modelinquiry.16')}
                        className="w-full text-xs"
                      />
                    </div>

                    {result && (
                      <div className="p-3.5 rounded-lg border border-indigo-500/30 bg-indigo-500/10 space-y-2">
                        <div className="flex items-center gap-2 text-xs font-bold text-ac-text dark:text-indigo-300">
                          <CheckCircle2 className="h-4 w-4 text-ac-text" />
                          {result.behavior}
                        </div>
                        <div className="text-xs text-secondary leading-relaxed">
                          <span className="font-semibold text-strong">
                            {t('s4m.modelinquiry.54')}{' '}
                          </span>
                          {result.consequence}
                        </div>
                        <div className="text-11 text-tertiary">
                          <span className="font-semibold">{t('s4m.modelinquiry.17')} </span>
                          {ec.scientificExplanation}
                        </div>
                      </div>
                    )}
                  </div>
                )
              })()}
            </Panel>
          )}

          <div className="flex justify-between items-center">
            <Button
              onClick={() => setActivePhase('initial_model')}
              variant="secondary"
              className="text-xs"
            >
              {t('s4m.modelinquiry.18')}
            </Button>
            <Button
              onClick={() => setActivePhase('simulative_animation')}
              variant="primary"
              className="flex items-center gap-1.5 text-xs"
            >
              {t('s4m.modelinquiry.19')}
              <ChevronRight className="h-4 w-4 rtl:-scale-x-100" />
            </Button>
          </div>
        </div>
      )}

      {/* Phase 3: Dynamic Mental Animation & Contradiction Crucible */}
      {activePhase === 'simulative_animation' && (
        <div className="space-y-6">
          <Panel className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-strong flex items-center gap-2">
                  <PlayCircle className="h-4 w-4 text-sky-500" />
                  {t('s4m.modelinquiry.20')}
                </h3>
                <p className="text-xs text-secondary mt-0.5">{t('s4m.modelinquiry.41')}</p>
              </div>
              <Button
                onClick={handleRunSimulation}
                variant="primary"
                className="flex items-center gap-1.5 self-start sm:self-auto"
              >
                <PlayCircle className="h-4 w-4" />
                {t('s4m.modelinquiry.21')}
              </Button>
            </div>

            <div className="space-y-3">
              {activeScenario.simulativeSteps.map((step, idx) => (
                <div
                  key={step.id}
                  className="p-3.5 rounded-xl border border-neutral-200 dark:border-[var(--hub-border)] bg-white dark:bg-[var(--hub-panel)] space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-ac-text flex items-center gap-1.5">
                      <span className="h-5 w-5 rounded-full bg-indigo-500/10 text-ac-text dark:text-indigo-400 flex items-center justify-center text-11 font-bold">
                        {idx + 1}
                      </span>
                      Step {step.stepOrder}
                    </span>
                    {step.revealedContradiction && (
                      <span className="px-2 py-0.5 rounded text-10 font-semibold bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-500/30 flex items-center gap-1">
                        <AlertTriangle className="h-3 w-3 text-rose-500" />
                        {t('s4m.modelinquiry.22')}
                      </span>
                    )}
                  </div>

                  <div className="text-xs font-semibold text-strong">{step.action}</div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-11 pt-1">
                    <div className="p-2 rounded bg-[var(--bg-subtle)] text-secondary">
                      <span className="font-semibold text-tertiary">{t('s4m.modelinquiry.23')} </span>
                      {step.causalMechanism}
                    </div>
                    <div className="p-2 rounded bg-neutral-100 dark:bg-[var(--hub-sunken)] text-secondary">
                      <span className="font-semibold text-tertiary">{t('s4m.modelinquiry.24')} </span>
                      <span className="font-semibold text-tertiary">
                        {t('s4m.modelinquiry.23')}{' '}
                      </span>
                      {step.causalMechanism}
                    </div>
                    <div className="p-2 rounded bg-neutral-100 dark:bg-[var(--hub-sunken)] text-secondary">
                      <span className="font-semibold text-tertiary">
                        {t('s4m.modelinquiry.24')}{' '}
                      </span>
                      {step.expectedObservation}
                    </div>
                  </div>

                  {step.revealedContradiction && (
                    <div className="p-2.5 rounded bg-rose-500/10 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-400 font-medium">
                      <span className="font-bold">{t('s4m.modelinquiry.25')} </span>
                      {step.revealedContradiction}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {simResults && (
              <div className="p-4 rounded-xl border border-sky-500/30 bg-sky-500/10 space-y-2 mt-4">
                <div className="flex items-center justify-between text-xs font-bold text-sky-700 dark:text-sky-300">
                  <span>{t('s4m.modelinquiry.26')}</span>
                  <span>{t('s4m.modelinquiry.55', { n: percent(simResults.fidelity / 100) })}</span>
                </div>
                <div className="text-xs text-secondary leading-relaxed">
                  {t('s4m.modelinquiry.56', { n: simResults.contradictions.length })}
                </div>
              </div>
            )}
          </Panel>

          <div className="flex justify-between items-center">
            <Button
              onClick={() => setActivePhase('extreme_perturbation')}
              variant="secondary"
              className="text-xs"
            >
              {t('s4m.modelinquiry.27')}
            </Button>
            <Button
              onClick={() => setActivePhase('bridging_synthesis')}
              variant="primary"
              className="flex items-center gap-1.5 text-xs"
            >
              {t('s4m.modelinquiry.28')}
              <ChevronRight className="h-4 w-4 rtl:-scale-x-100" />
            </Button>
          </div>
        </div>
      )}

      {/* Phase 4: Bridging Analogy & Canonical Model Modification */}
      {activePhase === 'bridging_synthesis' && (
        <div className="space-y-6">
          <Panel className="space-y-4">
            <h3 className="text-base font-bold text-strong flex items-center gap-2">
              <GitBranch className="h-4 w-4 text-purple-500" />
              {t('s4m.modelinquiry.29')}
            </h3>
            <p className="text-xs text-secondary">{t('s4m.modelinquiry.42')}</p>

            <div className="space-y-4">
              {activeScenario.bridgingAnalogies.map((bridge) => {
                const isSelected = selectedBridgeId === bridge.id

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
                    key={bridge.id}
                    onClick={() => setSelectedBridgeId(bridge.id)}
                    className={`p-4 rounded-xl border cursor-pointer transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] space-y-3 ${
                      isSelected
                        ? 'border-purple-500 bg-purple-500/10'
                        : 'border-neutral-200 dark:border-[var(--hub-border)] bg-white dark:bg-[var(--hub-panel)] hover:border-purple-500/40'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-strong">{t('s4m.modelinquiry.30')}</span>
                      <span className="text-xs font-bold text-strong">
                        {t('s4m.modelinquiry.30')}
                      </span>
                      {isSelected && <CheckCircle2 className="h-4 w-4 text-purple-500" />}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div className="p-2.5 rounded-lg bg-[var(--bg-subtle)] space-y-1">
                        <div className="text-10 uppercase font-bold text-tertiary">
                          {t('s4m.modelinquiry.31')}
                        </div>
                        <div className="text-secondary leading-relaxed">
                          {bridge.anchorIntuition}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20 space-y-1">
                        <div className="text-10 uppercase font-bold text-ac-text">
                          {t('s4m.modelinquiry.32')}
                        </div>
                        <div className="text-strong leading-relaxed font-medium">
                          {bridge.intermediateBridge}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-lg bg-[var(--bg-subtle)] space-y-1">
                        <div className="text-10 uppercase font-bold text-tertiary">
                          {t('s4m.modelinquiry.33')}
                        </div>
                        <div className="text-secondary leading-relaxed">{bridge.targetSystem}</div>
                      </div>
                    </div>

                    <div className="p-2.5 rounded-lg bg-white dark:bg-[var(--hub-panel)] border border-neutral-200 dark:border-[var(--hub-border)] text-xs text-secondary">
                      <span className="font-semibold text-strong">
                        {t('s4m.modelinquiry.57')}{' '}
                      </span>
                      {bridge.resolvingInsight}
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="space-y-1.5 pt-2">
              <TextArea
                label={t('s4m.modelinquiry.34')}
                value={bridgingExplanation}
                onChange={(e) => setBridgingExplanation(e.target.value)}
                rows={2}
                className="w-full text-xs"
              />
            </div>
          </Panel>

          {/* Canonical Resolution & Revised Model Hypothesis */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Panel className="space-y-4 border-s-4 border-s-emerald-500">
              <h3 className="text-base font-bold text-strong flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-emerald-500" />
                {t('s4m.modelinquiry.58', { name: activeScenario.canonicalResolution.title })}
              </h3>
              <p className="text-xs text-secondary leading-relaxed">
                {activeScenario.canonicalResolution.mechanism}
              </p>

              <div className="space-y-2">
                <span className="text-xs font-semibold text-tertiary uppercase tracking-wider">
                  {t('s4m.modelinquiry.35')}
                </span>
                {activeScenario.canonicalResolution.keyPrinciples.map((prin, i) => (
                  <div
                    key={i}
                    className="p-2.5 rounded-lg bg-neutral-100 dark:bg-[var(--hub-sunken)] border border-neutral-200 dark:border-[var(--hub-border)] text-xs text-secondary flex items-start gap-2"
                  >
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{prin}</span>
                  </div>
                ))}
              </div>
            </Panel>

            <Panel className="space-y-4">
              <h3 className="text-base font-bold text-strong flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-ac-text" />
                {t('s4m.modelinquiry.43')}
              </h3>
              <p className="text-xs text-secondary">{t('s4m.modelinquiry.44')}</p>
              <TextArea
                label={t('s4m.modelinquiry.36')}
                value={revisedHypothesis}
                onChange={(e) => setRevisedHypothesis(e.target.value)}
                rows={5}
                className="w-full text-xs"
              />

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  onClick={handleRunEvaluation}
                  variant="primary"
                  disabled={isEvaluating}
                  className="flex items-center gap-1.5 text-xs font-bold"
                >
                  <Sparkles className="h-4 w-4" />
                  {t('s4m.modelinquiry.37')}
                </Button>
              </div>
            </Panel>
          </div>

          {/* Generated FSRS-6 Deck Preview */}
          {generatedDeck && (
            <Panel className="space-y-4 border-s-4 border-s-indigo-500">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-strong flex items-center gap-2">
                    <Layers className="h-4 w-4 text-ac-text" />
                    {t('s4m.modelinquiry.45')} ({generatedDeck.length} {t('s4m.modelinquiry.46')})
                  </h3>
                  <p className="text-xs text-secondary mt-0.5">{t('s4m.modelinquiry.47')}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {generatedDeck.map((card) => (
                  <div
                    key={card.id}
                    className="p-4 rounded-xl border border-neutral-200 dark:border-[var(--hub-border)] bg-white dark:bg-[var(--hub-panel)] space-y-2.5"
                  >
                    <div className="flex items-center justify-between text-11 text-tertiary">
                      <span className="font-mono">{card.id}</span>
                      <span className="px-2 py-0.5 rounded bg-indigo-500/10 text-ac-text dark:text-indigo-400 font-semibold">
                        {t('s4m.modelinquiry.59', { n: card.initialDifficulty })}
                      </span>
                    </div>

                    <div className="text-xs font-semibold text-strong">
                      <MathText text={card.front} />
                    </div>

                    <div className="p-2.5 rounded bg-[var(--bg-subtle)] text-xs text-secondary leading-relaxed border border-[var(--border-subtle)]">
                      <MathText text={card.back} />
                    </div>

                    <div className="flex flex-wrap gap-1 pt-1">
                      {card.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-1.5 py-0.5 rounded text-10 font-medium bg-[var(--bg-subtle)] text-tertiary"
                        >
                          <bdi dir="auto">#{tag}</bdi>
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </Panel>
          )}

          <div className="flex justify-between items-center">
            <Button
              onClick={() => setActivePhase('simulative_animation')}
              variant="secondary"
              className="text-xs"
            >
              {t('s4m.modelinquiry.38')}
            </Button>
          </div>
        </div>
      )}
    </MotionSurface>
  )
}
