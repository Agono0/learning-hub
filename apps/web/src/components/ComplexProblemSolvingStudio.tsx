'use client'

// The lanes this studio paints, one subset module per lane rather than the shared registry.
import '@/ui/lane-catalogs/subsets/src-components--s4-ar-studios'
import '@/ui/lane-catalogs/subsets/src-components--l10c-studios'
import { useAppTranslator } from '@/lib/use-app-translator'
import React, { useState, useMemo } from 'react'
import {
  listMicroWorldScenarios,
  simulateMicroWorldStep,
  evaluateCPSSession,
  generateCPSFSRSDeck,
  type MicroWorldScenario,
  type MicroWorldState,
  type CPSSessionEvaluation,
  type GeneratedCPSFSRSCard,
} from '@learning-hub/core/complex-problem-solving'
import { Panel } from '@/ui/Panel'
import { Button } from '@/ui/Button'
import { ComplexProblemSolvingHUD } from '@/ui/ComplexProblemSolvingHUD'
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Eye,
  Layers,
  Play,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react'
import { MotionSurface } from '@/motion'

export function ComplexProblemSolvingStudio() {
  const { t } = useAppTranslator()
  const scenarios = useMemo(() => listMicroWorldScenarios(), [])
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>(scenarios[0]!.id)

  const activeScenario = useMemo(
    () => scenarios.find((s) => s.id === selectedScenarioId) || scenarios[0]!,
    [scenarios, selectedScenarioId],
  )

  // Initialize initial micro-world state
  const buildInitialState = (scenario: MicroWorldScenario): MicroWorldState => {
    const values: Record<string, number> = {}
    for (const v of scenario.variables) {
      values[v.id] = v.initialValue
    }
    return {
      currentCycle: 1,
      variableValues: values,
      activeDelays: [],
      inspectedVariables: scenario.variables.filter((v) => v.isObservable).map((v) => v.id),
      executedPolicyIds: [],
      systemCollapsed: false,
    }
  }

  const [state, setState] = useState<MicroWorldState>(() => buildInitialState(activeScenario))
  const [selectedPolicyIds, setSelectedPolicyIds] = useState<string[]>([])
  const [lastFeedback, setLastFeedback] = useState<string[]>([])
  const [deck, setDeck] = useState<GeneratedCPSFSRSCard[] | null>(null)

  // Switch scenario
  const handleSelectScenario = (id: string) => {
    // Resolve before moving state: a picker only offers ids from this list, but a stale or
    // hand-edited one must not leave the selection naming one item while the panel shows the
    // first. An id that names nothing leaves the selection where it was.
    const sc = scenarios.find((s) => s.id === id)
    if (!sc) return
    setSelectedScenarioId(id)
    setState(buildInitialState(sc))
    setSelectedPolicyIds([])
    setLastFeedback([])
    setDeck(null)
  }

  // Reset current scenario
  const handleReset = () => {
    setState(buildInitialState(activeScenario))
    setSelectedPolicyIds([])
    setLastFeedback([])
    setDeck(null)
  }

  // Toggle policy selection for the upcoming cycle
  const handleTogglePolicy = (policyId: string) => {
    if (state.systemCollapsed) return
    setSelectedPolicyIds((prev) =>
      prev.includes(policyId) ? prev.filter((p) => p !== policyId) : [...prev, policyId],
    )
  }

  // Inspect variable (for uninspected variables)
  const handleInspectVariable = (varId: string) => {
    if (!state.inspectedVariables.includes(varId)) {
      setState((prev) => ({
        ...prev,
        inspectedVariables: [...prev.inspectedVariables, varId],
      }))
    }
  }

  // Advance decision cycle
  const handleAdvanceCycle = () => {
    if (state.systemCollapsed) return
    const result = simulateMicroWorldStep(
      activeScenario.id,
      state,
      selectedPolicyIds,
      state.inspectedVariables,
    )
    setState(result.nextState)
    setLastFeedback(result.stepFeedback)
    setSelectedPolicyIds([])
  }

  // Evaluate session telemetry
  const evaluation: CPSSessionEvaluation = useMemo(
    () => evaluateCPSSession(activeScenario.id, state),
    [activeScenario.id, state],
  )

  // Generate FSRS spaced repetition deck
  const handleGenerateDeck = () => {
    const generated = generateCPSFSRSDeck(activeScenario.id, evaluation)
    setDeck(generated)
  }

  return (
    <MotionSurface id="studio.complex-problem-solving" className="space-y-6">
      {/* Top Banner / Scenario Selector */}
      <Panel className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-wider font-semibold text-tertiary">
              <SlidersHorizontal className="h-4 w-4 text-cyan-500" />
              {t('studios.cps.title')}
            </div>
            <h1 className="text-2xl font-extrabold text-strong mt-1">
              {t('s4m.complexproblemsolving.01')}
            </h1>
            <p className="text-xs text-secondary mt-1">
              {t('studios.cps.groundingOpen', { year: '1996' })}
              <i>The Logic of Failure</i>
              {t('studios.cps.groundingRest')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 max-w-full">
            <Button variant="secondary" onClick={handleReset} className="flex items-center gap-1.5">
              <RotateCcw className="h-4 w-4" />
              {t('s4m.chrome.resetSimulation')}
            </Button>
          </div>
        </div>

        {/* Scenario Selection Tabs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 pt-2 border-t border-neutral-200 dark:border-[var(--hub-border)]">
          {scenarios.map((sc) => {
            const isSelected = sc.id === activeScenario.id
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => handleSelectScenario(sc.id)}
                className={`p-3 rounded-lg border text-start transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
                  isSelected
                    ? 'border-cyan-500 bg-cyan-500/10 text-strong shadow-sm'
                    : 'border-neutral-200 dark:border-[var(--hub-border)] bg-white dark:bg-[var(--hub-panel)] hover:bg-neutral-100 dark:hover:bg-[var(--hub-sunken)] text-secondary'
                }`}
              >
                <div className="text-xs font-semibold flex items-center justify-between">
                  <span className="truncate">{sc.domain}</span>
                  {isSelected && <CheckCircle2 className="h-3.5 w-3.5 text-cyan-500 shrink-0" />}
                </div>
                <div className="text-11 text-tertiary mt-1 line-clamp-2">{sc.title}</div>
              </button>
            )
          })}
        </div>
      </Panel>

      {/* Main Dörner Telemetry HUD */}
      <ComplexProblemSolvingHUD
        evaluation={evaluation}
        scenarioTitle={activeScenario.title}
        currentCycle={state.currentCycle}
      />

      {/* System Collapse Emergency Alert */}
      {state.systemCollapsed && (
        <Panel className="border-2 border-rose-500 bg-rose-500/10 space-y-3">
          <div className="flex items-start gap-3">
            <AlertOctagon className="h-6 w-6 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h3 className="text-base font-bold text-rose-700 dark:text-rose-400">
                {t('s4m.complexproblemsolving.collapse.title', { cycle: state.currentCycle })}
              </h3>
              <p className="text-xs text-rose-600 dark:text-rose-300 leading-relaxed font-medium">
                {state.collapseReason || t('s4m.complexproblemsolving.collapse.reason')}
              </p>
              <div className="text-xs text-secondary pt-2">
                <span className="font-semibold text-strong">
                  {t('s4m.complexproblemsolving.failure.mode')}
                </span>
                {activeScenario.canonicalFailureMode.trapDescription}
              </div>
              <div className="text-xs text-emerald-700 dark:text-emerald-400 pt-1">
                <span className="font-semibold">{t('studios.cps.remediation')}</span>
                {activeScenario.canonicalFailureMode.remedyPrinciple}
              </div>
            </div>
          </div>
        </Panel>
      )}

      {/* Grid: Micro-World System State + Active Delayed Cascades */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: System Variables & Telemetry (2 cols wide) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Micro-World Variables Monitor */}
          <Panel className="space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-[var(--hub-border)] pb-3">
              <div>
                <h3 className="text-sm font-bold text-strong flex items-center gap-2">
                  <Activity className="h-4 w-4 text-cyan-500" />
                  {t('s4m.complexproblemsolving.vars.title')}
                </h3>
                <p dir="auto" className="text-xs text-tertiary">
                  {t('studios.cps.params')}
                </p>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-neutral-100 dark:bg-[var(--hub-sunken)] border border-neutral-200 dark:border-[var(--hub-border)] text-secondary">
                {t('s4m.complexproblemsolving.vars.cycle', { cycle: state.currentCycle })}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {activeScenario.variables.map((variable) => {
                const currentVal = state.variableValues[variable.id] ?? variable.initialValue
                const isSafe = currentVal >= variable.minSafe && currentVal <= variable.maxSafe
                const isInspected = state.inspectedVariables.includes(variable.id)

                return (
                  <div
                    key={variable.id}
                    className={`p-3.5 rounded-lg border transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
                      !isSafe
                        ? 'border-rose-500/50 bg-rose-500/5'
                        : isInspected
                          ? 'border-neutral-200 dark:border-[var(--hub-border)] bg-(--glass-bg)'
                          : 'border-dashed border-neutral-200 dark:border-[var(--hub-border)] bg-neutral-100/40 dark:bg-[var(--hub-sunken)]/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs font-bold text-strong">{variable.name}</span>
                          {variable.isCritical && (
                            <span className="px-1.5 py-0.5 text-10 font-semibold rounded bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-500/20">
                              {t('s4m.complexproblemsolving.vars.critical')}
                            </span>
                          )}
                          {!variable.isObservable && (
                            <span className="px-1.5 py-0.5 text-10 font-semibold rounded bg-amber-500/10 text-status-warning-text dark:text-amber-400 border border-amber-500/20">
                              {t('s4m.complexproblemsolving.vars.latent')}
                            </span>
                          )}
                        </div>
                        <p className="text-11 text-tertiary mt-0.5 line-clamp-1">
                          {variable.description}
                        </p>
                      </div>

                      <div className="text-end shrink-0">
                        <div
                          className={`text-base font-extrabold ${
                            isSafe
                              ? 'text-strong'
                              : 'text-rose-600 dark:text-rose-400 flex items-center justify-end gap-1'
                          }`}
                        >
                          {!isSafe && <AlertTriangle className="h-3.5 w-3.5 shrink-0" />}
                          {currentVal}{' '}
                          <span className="text-11 font-normal text-tertiary">{variable.unit}</span>
                        </div>
                        <div className="text-10 text-tertiary">
                          {t('s4m.complexproblemsolving.vars.safe', {
                            min: variable.minSafe,
                            max: variable.maxSafe,
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Inspection & Monitoring Action */}
                    <div className="mt-2.5 pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-11">
                      <span className="text-tertiary flex items-center gap-1">
                        <Eye className="h-3 w-3 text-cyan-500" />
                        {isInspected
                          ? t('s4m.complexproblemsolving.vars.observed')
                          : t('s4m.complexproblemsolving.vars.uninspected')}
                      </span>
                      {!isInspected && (
                        <button
                          type="button"
                          onClick={() => handleInspectVariable(variable.id)}
                          className="text-cyan-600 dark:text-cyan-400 font-semibold hover:underline"
                        >
                          {t('s4m.chrome.inspectVariable')}
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </Panel>

          {/* Policy Decision Interventions Dashboard */}
          <Panel className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-neutral-200 dark:border-[var(--hub-border)] pb-3">
              <div>
                <h3 className="text-sm font-bold text-strong flex items-center gap-2">
                  <Layers className="h-4 w-4 text-cyan-500" />
                  {t('s4m.complexproblemsolving.policy.title', { cycle: state.currentCycle })}
                </h3>
                <p dir="auto" className="text-xs text-tertiary">
                  {t('studios.cps.interventions')}
                </p>
              </div>

              <Button
                variant="primary"
                onClick={handleAdvanceCycle}
                disabled={state.systemCollapsed}
                className="flex items-center gap-1.5 self-start sm:self-auto"
              >
                <Play className="h-4 w-4" />
                {t('s4m.complexproblemsolving.02')}
              </Button>
            </div>

            <div className="space-y-3">
              {activeScenario.availablePolicies.map((policy) => {
                const isSelected = selectedPolicyIds.includes(policy.id)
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
                    key={policy.id}
                    onClick={() => handleTogglePolicy(policy.id)}
                    className={`p-3.5 rounded-lg border transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] cursor-pointer ${
                      isSelected
                        ? 'border-cyan-500 bg-cyan-500/10 shadow-sm'
                        : 'border-neutral-200 dark:border-[var(--hub-border)] bg-(--glass-bg) hover:bg-neutral-100/50 dark:hover:bg-[var(--hub-sunken)]/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => {}} // handled by parent onClick
                            className="rounded border-neutral-200 dark:border-[var(--hub-border)] text-cyan-600 focus:ring-cyan-500 h-6 w-6 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11"
                          />
                          <span className="text-xs font-bold text-strong">{policy.name}</span>
                          <span className="text-10 px-1.5 py-0.5 rounded bg-[var(--bg-subtle)] text-secondary border border-[var(--border-subtle)] uppercase">
                            {policy.category}
                          </span>
                          {policy.isSustainable && (
                            <span className="text-10 px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 font-semibold">
                              {t('s4m.complexproblemsolving.policy.sustainable')}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-secondary">{policy.rationalJustification}</p>
                      </div>

                      <div className="text-end shrink-0">
                        <div className="text-xs font-bold text-cyan-600 dark:text-cyan-400">
                          {t('s4m.complexproblemsolving.policy.direct', {
                            delta:
                              policy.directDelta > 0
                                ? `+${policy.directDelta}`
                                : policy.directDelta,
                          })}
                        </div>
                        <div className="text-11 text-tertiary">
                          {t('s4m.complexproblemsolving.policy.cost', {
                            points: policy.costResource,
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Delayed Side Effects Preview */}
                    {policy.delayedSideEffects.length > 0 && (
                      <div className="mt-2.5 pt-2 border-t border-[var(--border-subtle)] space-y-1 text-11">
                        <div className="font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {t('s4m.complexproblemsolving.policy.cascades', {
                            count: policy.delayedSideEffects.length,
                          })}
                        </div>
                        {policy.delayedSideEffects.map((se, idx) => (
                          <div key={idx} className="text-secondary ps-4">
                            {t('s4m.complexproblemsolving.policy.cascadeItem', {
                              cycles: se.delayPeriods,
                              description: se.description,
                            })}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </Panel>
        </div>

        {/* Right Column: Active Delayed Cascades & Step Feedback (1 col wide) */}
        <div className="space-y-6">
          {/* Active Delayed Effects Queue */}
          <Panel className="space-y-3">
            <h3 className="text-sm font-bold text-strong flex items-center gap-2 border-b border-neutral-200 dark:border-[var(--hub-border)] pb-2">
              <Clock className="h-4 w-4 text-amber-500" />
              {t('s4m.complexproblemsolving.delays.title')}
            </h3>
            {state.activeDelays.length === 0 ? (
              <div className="p-4 rounded-lg bg-neutral-100/50 dark:bg-[var(--hub-sunken)]/50 border border-dashed border-neutral-200 dark:border-[var(--hub-border)] text-center text-xs text-tertiary">
                {t('studios.cps.noCascades')}
              </div>
            ) : (
              <div className="space-y-2">
                {state.activeDelays.map((delay, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-lg border border-amber-500/30 bg-amber-500/5 space-y-1"
                  >
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-status-warning-text dark:text-amber-400 flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {t('s4m.complexproblemsolving.delays.matures', {
                          count: delay.cyclesRemaining,
                        })}
                      </span>
                      <span className="font-bold text-strong">
                        {t('s4m.complexproblemsolving.delays.delta', {
                          delta: delay.delta > 0 ? `+${delay.delta}` : delay.delta,
                        })}
                      </span>
                    </div>
                    <p className="text-11 text-secondary leading-normal">{delay.description}</p>
                  </div>
                ))}
              </div>
            )}
          </Panel>

          {/* Last Decision Cycle Execution Feedback */}
          <Panel className="space-y-3">
            <h3 className="text-sm font-bold text-strong flex items-center gap-2 border-b border-neutral-200 dark:border-[var(--hub-border)] pb-2">
              <ArrowRight className="h-4 w-4 text-cyan-500 rtl:-scale-x-100" />
              {t('s4m.complexproblemsolving.feedback.title')}
            </h3>
            {lastFeedback.length === 0 ? (
              <div className="p-4 rounded-lg bg-neutral-100/50 dark:bg-[var(--hub-sunken)]/50 border border-dashed border-neutral-200 dark:border-[var(--hub-border)] text-center text-xs text-tertiary">
                {t('studios.cps.advanceHint')}
              </div>
            ) : (
              <ul className="space-y-1.5 text-xs text-secondary ps-2">
                {lastFeedback.map((fb, idx) => (
                  <li key={idx} className="flex items-start gap-1.5">
                    <span className="text-cyan-500 font-bold">•</span>
                    <span className={fb.includes('CRITICAL') ? 'text-rose-600 font-semibold' : ''}>
                      {fb}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          {/* FSRS-6 Practice Deck Generator */}
          <Panel className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-strong flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-ac-text" />
                {t('studios.cps.deckTitle')}
              </h3>
              <Button
                variant="secondary"
                onClick={handleGenerateDeck}
                className="text-xs flex items-center gap-1"
              >
                <Sparkles className="h-3.5 w-3.5 text-ac-text" />
                {t('s4m.chrome.generate')}
              </Button>
            </div>
            <p dir="auto" className="text-xs text-tertiary">
              {t('studios.cps.deckNote')}
            </p>

            {deck && (
              <div className="space-y-2 pt-2 border-t border-neutral-200 dark:border-[var(--hub-border)]">
                <div className="text-xs font-semibold text-strong flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {deck.length} Calibrated Cards Generated
                </div>
                <div className="max-h-60 overflow-y-auto space-y-2 pe-1">
                  {deck.map((card) => (
                    <div
                      key={card.id}
                      className="p-2.5 rounded-lg border border-neutral-200 dark:border-[var(--hub-border)] bg-(--glass-bg) space-y-1"
                    >
                      <div className="text-xs font-semibold text-strong">{card.front}</div>
                      <div className="text-11 text-secondary leading-normal">{card.back}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Panel>
        </div>
      </div>
    </MotionSurface>
  )
}
