'use client'

import { formatAppPercent } from '@/lib/format'
import { useAppTranslator } from '@/lib/use-app-translator'
import React, { useState, useMemo } from 'react'
import {
  KeyRound,
  Sparkles,
  AlertTriangle,
  Compass,
  ArrowRight,
  Layers,
  Unlock,
} from 'lucide-react'
import { Panel, Badge } from '@/ui'
import { Tabs } from '@/ui/Tabs'
import { ThresholdLiminalHUD } from '@/ui/ThresholdLiminalHUD'
import {
  getStandardThresholdConcepts,
  getStandardMimicryProbes,
  computeThresholdSignificanceIndex,
  computeOscillationIndex,
  evaluateLiminalTrajectory,
  bridgeThresholdToCurriculum,
  type LiminalPhase,
  type ThresholdReasoningValue,
  type ThresholdDiagnosticResult,
  type ThresholdCurriculumBridge,
} from '@learning-hub/core/threshold/threshold-engine'
import { MotionSurface } from '@/motion'

/** One attempt as the oscillation tracker reads it: confidence against performance, 0 to 100 each. */
type LiminalEvaluation = {
  timestamp: string
  confidenceScore: number
  performanceScore: number
  isMimicryDetected: boolean
  notes: string
}

/**
 * A concept's short name: the part before the ampersand. The seed titles are long
 * ("Memory Indirection & Pointer Semantics") and a sentence that names two of them needs the short
 * form. It is the same cut the concept picker makes with a discipline name.
 */
function shortConceptName(concept: { title?: string } | undefined): string {
  return concept?.title ? concept.title.split('&')[0].trim() : ''
}

export function ThresholdStudio() {
  const { t } = useAppTranslator()
  const [activeTab, setActiveTab] = useState<
    'benchmarks' | 'mimicry' | 'trajectory' | 'curriculum'
  >('benchmarks')
  const concepts = useMemo(() => getStandardThresholdConcepts(), [])
  const [selectedConceptId, setSelectedConceptId] = useState<string>(concepts[0].id)
  const probes = useMemo(() => getStandardMimicryProbes(), [])

  // Selected probe answers
  const [selectedOptionIds, setSelectedOptionIds] = useState<Record<string, string>>({
    probe_pointers_swap: 'ptr_opt_genuine',
    probe_opp_cost_ticket: 'opp_opt_genuine',
  })

  // Diagnostic state
  const [diagnosticResult, setDiagnosticResult] = useState<ThresholdDiagnosticResult>(() => {
    return evaluateLiminalTrajectory('tc_pointers_memory', {
      probe_pointers_swap: 'ptr_opt_genuine',
    })
  })

  // Attempt history for the oscillation tracker. Two seeded attempts give the index a real series
  // before the learner answers anything; each probe answer appends one more.
  const [evaluations, setEvaluations] = useState<LiminalEvaluation[]>(() => [
    {
      timestamp: '2026-01-01T00:00:00.000Z',
      confidenceScore: 80,
      performanceScore: 40,
      isMimicryDetected: false,
      notes: 'seeded attempt: confident, performed poorly',
    },
    {
      timestamp: '2026-01-01T00:05:00.000Z',
      confidenceScore: 90,
      performanceScore: 85,
      isMimicryDetected: false,
      notes: 'seeded attempt: confident, performed well',
    },
  ])

  const [curriculumBridge, setCurriculumBridge] = useState<ThresholdCurriculumBridge>(() => {
    return bridgeThresholdToCurriculum(0.8, 100, 'POST_LIMINAL_TRANSFORMED', 'tc_pointers_memory')
  })

  const currentConcept = concepts.find((c) => c.id === selectedConceptId) ?? concepts[0]
  const currentProbes = probes.filter((p) => p.thresholdConceptId === selectedConceptId)

  // Confidence is the mirror of the mimicry risk (a confident-looking answer set), performance is
  // the diagnosed fluency score. The index is the mean drift of that gap across attempts.
  const oscillationIndex = useMemo(() => computeOscillationIndex(evaluations), [evaluations])

  const handleSelectOption = (probeId: string, optionId: string) => {
    const nextAnswers = { ...selectedOptionIds, [probeId]: optionId }
    setSelectedOptionIds(nextAnswers)
    const result = evaluateLiminalTrajectory(selectedConceptId, nextAnswers)
    setDiagnosticResult(result)
    setEvaluations((prev) => [
      ...prev,
      {
        timestamp: new Date().toISOString(),
        confidenceScore: Math.round(100 - result.mimicryRiskScore),
        performanceScore: Math.round(result.overallFluencyScore),
        isMimicryDetected: result.mimicryRiskScore >= 50,
        notes: `${selectedConceptId} probe attempt`,
      },
    ])
    const bridge = bridgeThresholdToCurriculum(
      0.8,
      result.overallFluencyScore,
      result.phase,
      selectedConceptId,
    )
    setCurriculumBridge(bridge)
  }

  const handleConceptChange = (conceptId: string) => {
    setSelectedConceptId(conceptId)
    const result = evaluateLiminalTrajectory(conceptId, selectedOptionIds)
    setDiagnosticResult(result)
    setEvaluations((prev) => [
      ...prev,
      {
        timestamp: new Date().toISOString(),
        confidenceScore: Math.round(100 - result.mimicryRiskScore),
        performanceScore: Math.round(result.overallFluencyScore),
        isMimicryDetected: result.mimicryRiskScore >= 50,
        notes: `${conceptId} concept switch`,
      },
    ])
    const bridge = bridgeThresholdToCurriculum(
      0.8,
      result.overallFluencyScore,
      result.phase,
      conceptId,
    )
    setCurriculumBridge(bridge)
  }

  const phase: LiminalPhase = diagnosticResult.phase
  const fluencyScore = diagnosticResult.overallFluencyScore

  /** A reasoning row's value, composed from the engine's data and translated here. */
  const renderReasoningValue = (value: ThresholdReasoningValue): string => {
    switch (value.kind) {
      case 'phase':
        return `${t(value.phaseKey)} (${value.fluencyScore}%)`
      case 'multiplier':
        return t('s4m.threshold.note.gateway.value', { value: `${value.multiplier}` })
      case 'unlocks':
        return value.conceptKeys.map((key) => t(key)).join(', ')
      default:
        return ''
    }
  }

  return (
    <MotionSurface id="studio.threshold" className="space-y-6">
      {/* Liminal Navigation HUD */}
      <ThresholdLiminalHUD
        phase={phase}
        fluencyScore={fluencyScore}
        mimicryRiskScore={diagnosticResult.mimicryRiskScore}
        oscillationStability={diagnosticResult.oscillationStability}
        unlockedDownstreamCount={currentConcept.unlockedDownstreamConcepts.length}
        canCrossPortal={diagnosticResult.canCrossPortal}
        remediationSummary={t(diagnosticResult.prescribedRemediationKey)}
      />

      <div
        data-testid="threshold-oscillation-index"
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-xs dark:border-(--hub-border) dark:bg-(--hub-sunken)"
      >
        <div>
          <span className="font-bold uppercase tracking-wider text-strong">
            {t('s4m.threshold.01')}
          </span>
          <p className="mt-1 text-secondary">
            {t('s4m.threshold.26')} {evaluations.length} {t('s4m.threshold.27')}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-mono text-xl font-bold text-strong">
            {oscillationIndex.toFixed(2)}
          </span>
          <Badge
            tone={
              oscillationIndex >= 0.5 ? 'warning' : oscillationIndex >= 0.2 ? 'neutral' : 'success'
            }
          >
            {oscillationIndex >= 0.5
              ? t('s4m.threshold.oscillation.turbulent')
              : oscillationIndex >= 0.2
                ? t('s4m.threshold.oscillation.drifting')
                : t('s4m.threshold.oscillation.settled')}
          </Badge>
        </div>
      </div>

      {/* Main Studio Tabs */}
      <Tabs
        label={t('s4m.threshold.02')}
        items={[
          { key: 'benchmarks', label: t('s4m.threshold.37') },
          { key: 'mimicry', label: t('s4m.threshold.38') },
          { key: 'trajectory', label: t('s4m.threshold.39') },
          { key: 'curriculum', label: t('s4m.threshold.40') },
        ]}
        value={activeTab}
        onChange={(key) => setActiveTab(key)}
      />

      {/* ── TAB 1: Benchmark Gateways ── */}
      {activeTab === 'benchmarks' && (
        <div className="space-y-6">
          <Panel>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-neutral-100 dark:border-(--hub-border)">
              <div>
                <h3 className="text-base font-semibold text-strong flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-status-warning-text" />
                  {t('s4m.threshold.36')}
                </h3>
                <p className="text-xs text-secondary mt-0.5">
                  {t('s4m.threshold.41')}
                </p>
              </div>

              {/* Discipline concept selector */}
              <select
                value={selectedConceptId}
                onChange={(e) => handleConceptChange(e.target.value)}
                className="panel-inset text-xs p-2"
              >
                {concepts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {t(c.titleKey)} ({t(c.disciplineKey).split('&')[0].trim()})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Concept Profile Card */}
              <div className="panel-inset p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-secondary">
                    {t(currentConcept.disciplineKey)}
                  </span>
                  <Badge tone="accent">
                    {t('s4m.threshold.42')}{' '}
                    {computeThresholdSignificanceIndex(currentConcept.criteriaScores).toFixed(2)}
                  </Badge>
                </div>

                <h4 className="text-lg font-bold text-strong">{t(currentConcept.titleKey)}</h4>
                <p className="text-xs text-secondary leading-relaxed">
                  {t(currentConcept.portalKey)}
                </p>

                <div className="panel-inset p-3 space-y-2">
                  <div className="text-xs font-semibold text-strong flex items-center gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5 text-status-warning-text" />
                    {t('s4m.threshold.43', { name: t(currentConcept.troublesomeTypeKey) })}
                  </div>
                  <p className="text-xs text-secondary italic">
                    {t(currentConcept.natureKey)}
                  </p>
                </div>

                {/* 5 Criteria Meyer & Land Breakdown */}
                <div className="space-y-2 text-xs">
                  <div className="font-semibold text-strong">5 Threshold Defining Criteria:</div>
                  <div className="space-y-1.5">
                    <div>
                      <div className="flex justify-between text-11 mb-0.5 text-secondary">
                        <span>{t('s4m.threshold.03')}</span>
                        <span className="font-semibold">
                          {`${formatAppPercent(currentConcept.criteriaScores.transformativeScore)}`}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-neutral-200 dark:bg-(--hub-surface) overflow-hidden">
                        <div
                          className="h-full rounded-full bg-emerald-500"
                          style={{
                            width: `${currentConcept.criteriaScores.transformativeScore * 100}%`,
                          }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-11 mb-0.5 text-secondary">
                        <span>{t('s4m.threshold.04')}</span>
                        <span className="font-semibold">
                          {`${formatAppPercent(currentConcept.criteriaScores.irreversibleScore)}`}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-neutral-200 dark:bg-(--hub-surface) overflow-hidden">
                        <div
                          className="h-full rounded-full bg-blue-500"
                          style={{
                            width: `${currentConcept.criteriaScores.irreversibleScore * 100}%`,
                          }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-11 mb-0.5 text-secondary">
                        <span>{t('s4m.threshold.05')}</span>
                        <span className="font-semibold">
                          {`${formatAppPercent(currentConcept.criteriaScores.integrativeScore)}`}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-neutral-200 dark:bg-(--hub-surface) overflow-hidden">
                        <div
                          className="h-full rounded-full bg-indigo-500"
                          style={{
                            width: `${currentConcept.criteriaScores.integrativeScore * 100}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Unlocked Downstream Knowledge Cluster */}
              <div className="panel-inset p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-secondary">
                    {t('s4m.threshold.06')}
                  </span>
                  <Badge tone="success">{t('s4m.threshold.07')}</Badge>
                </div>

                <p className="text-xs text-secondary">
                  {t('s4m.threshold.28')}
                </p>

                <div className="space-y-2">
                  {currentConcept.downstreamKeys.map((key, idx) => (
                    <div
                      key={idx}
                      className="panel-inset flex items-center justify-between p-3 text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <Unlock className="h-4 w-4 text-status-success-text shrink-0" />
                        <span className="font-semibold text-strong">{t(key)}</span>
                      </div>
                      <Badge tone="neutral">{t('s4m.threshold.08')}</Badge>
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-neutral-200 dark:border-(--hub-border) text-xs text-secondary">
                  <span className="font-semibold text-strong">{t('s4m.threshold.09')} </span>
                  {currentConcept.prerequisiteKeys.map((key) => t(key)).join(', ')}
                </div>
              </div>
            </div>
          </Panel>
        </div>
      )}

      {/* ── TAB 2: Mimicry vs Integration Probes ── */}
      {activeTab === 'mimicry' && (
        <div className="space-y-6">
          <Panel>
            <div className="mb-4 pb-3 border-b border-neutral-100 dark:border-(--hub-border)">
              <h3 className="text-base font-semibold text-strong flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-status-warning-text" />
                {t('s4m.threshold.10')}
              </h3>
              <p className="text-xs text-secondary mt-0.5">
                {t('s4m.threshold.29')}
              </p>
            </div>

            {currentProbes.length === 0 ? (
              <div className="p-6 text-center text-xs text-secondary">
                {t('s4m.threshold.30', {
                  first: shortConceptName(concepts[0]),
                  second: shortConceptName(concepts[1]),
                })}
              </div>
            ) : (
              <div className="space-y-6">
                {currentProbes.map((probe) => {
                  const selectedId = selectedOptionIds[probe.id]
                  return (
                    <div key={probe.id} className="panel-inset p-4 space-y-4">
                      {/* Comparison: Standard vs Perturbed */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="panel-inset p-3 space-y-1.5">
                          <div className="text-11 font-bold uppercase tracking-wider text-secondary">
                            {t('s4m.threshold.11')}
                          </div>
                          <p className="text-xs text-strong">{probe.standardProblem}</p>
                          <div className="text-11 text-secondary font-mono bg-neutral-50 dark:bg-(--hub-sunken) p-1.5 rounded">
                            {probe.standardAnswer}
                          </div>
                        </div>

                        <div className="p-3 rounded-lg bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 space-y-1.5">
                          <div className="text-11 font-bold uppercase tracking-wider text-status-warning-text dark:text-status-warning-text">
                            {t('s4m.threshold.12')}
                          </div>
                          <p className="text-xs text-strong">{probe.perturbedProblem}</p>
                        </div>
                      </div>

                      {/* Diagnostic Options */}
                      <div className="space-y-2 pt-2">
                        <div className="text-xs font-semibold text-strong">
                          {t('s4m.threshold.13')}
                        </div>
                        {probe.options.map((opt) => {
                          const isSelected = selectedId === opt.id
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
                              key={opt.id}
                              onClick={() => handleSelectOption(probe.id, opt.id)}
                              className={`p-3 rounded-lg border text-xs cursor-pointer transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
                                isSelected
                                  ? opt.isGenuineIntegration
                                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 text-emerald-950 dark:text-emerald-200 font-medium'
                                    : 'bg-rose-50 dark:bg-rose-950/40 border-rose-400 text-rose-950 dark:text-rose-200 font-medium'
                                  : 'bg-(--glass-bg) border-neutral-200 dark:border-(--hub-border) text-secondary hover:border-neutral-300'
                              }`}
                            >
                              <div className="flex items-center justify-between mb-1">
                                <span className="font-medium text-strong">{opt.text}</span>
                                {isSelected && (
                                  <Badge tone={opt.isGenuineIntegration ? 'success' : 'danger'}>
                                    {opt.isGenuineIntegration ? 'GENUINE' : 'MIMICRY'}
                                  </Badge>
                                )}
                              </div>
                              {isSelected && (
                                <p className="text-11 text-secondary pt-1 border-t border-neutral-200 dark:border-(--hub-border)">
                                  {opt.explanation}
                                </p>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </Panel>
        </div>
      )}

      {/* ── TAB 3: Liminal Space Trajectory ── */}
      {activeTab === 'trajectory' && (
        <div className="space-y-6">
          <Panel>
            <div className="mb-4 pb-3 border-b border-neutral-100 dark:border-(--hub-border)">
              <h3 className="text-base font-semibold text-strong flex items-center gap-2">
                <Compass className="h-4 w-4 text-blue-500" />
                {t('s4m.threshold.31')}
              </h3>
              <p className="text-xs text-secondary mt-0.5">
                {t('s4m.threshold.32')}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              {/* Stage 1: Pre-liminal */}
              <div
                className={`p-4 rounded-xl border text-xs space-y-2 ${
                  phase === 'PRE_LIMINAL'
                    ? 'border-indigo-400 bg-indigo-50/50 dark:bg-indigo-950/30 font-medium'
                    : 'border-neutral-200 dark:border-(--hub-border) bg-neutral-50 dark:bg-(--hub-sunken) opacity-70'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-strong uppercase tracking-wider">
                    1. Pre-Liminal
                  </span>
                  <Badge tone={phase === 'PRE_LIMINAL' ? 'accent' : 'neutral'}>
                    {t('s4m.threshold.14')}
                  </Badge>
                </div>
                <p className="text-secondary leading-relaxed">
                  {t('s4m.threshold.33')}
                </p>
              </div>

              {/* Stage 2: Liminal */}
              <div
                className={`p-4 rounded-xl border text-xs space-y-2 ${
                  phase === 'LIMINAL_OSCILLATING'
                    ? 'border-amber-400 bg-amber-50/50 dark:bg-amber-950/30 font-medium'
                    : 'border-neutral-200 dark:border-(--hub-border) bg-neutral-50 dark:bg-(--hub-sunken) opacity-70'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-strong uppercase tracking-wider">2. Liminal</span>
                  <Badge tone={phase === 'LIMINAL_OSCILLATING' ? 'warning' : 'neutral'}>
                    {t('s4m.threshold.15')}
                  </Badge>
                </div>
                <p className="text-secondary leading-relaxed">
                  {t('s4m.threshold.34')}
                </p>
              </div>

              {/* Stage 3: Post-liminal */}
              <div
                className={`p-4 rounded-xl border text-xs space-y-2 ${
                  phase === 'POST_LIMINAL_TRANSFORMED'
                    ? 'border-emerald-400 bg-emerald-50/50 dark:bg-emerald-950/30 font-medium'
                    : 'border-neutral-200 dark:border-(--hub-border) bg-neutral-50 dark:bg-(--hub-sunken) opacity-70'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-strong uppercase tracking-wider">
                    3. Post-Liminal
                  </span>
                  <Badge tone={phase === 'POST_LIMINAL_TRANSFORMED' ? 'success' : 'neutral'}>
                    {t('s4m.threshold.16')}
                  </Badge>
                </div>
                <p className="text-secondary leading-relaxed">
                  {t('s4m.threshold.35')}
                </p>
              </div>
            </div>

            <div className="panel-inset p-4 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-secondary">
                {t('s4m.threshold.17')}
              </div>
              <p className="text-xs text-strong leading-relaxed">
                {t(diagnosticResult.prescribedRemediationKey)}
              </p>
            </div>
          </Panel>
        </div>
      )}

      {/* ── TAB 4: Downstream Gateway Multiplier ── */}
      {activeTab === 'curriculum' && (
        <div className="space-y-6">
          <Panel>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-neutral-100 dark:border-(--hub-border)">
              <div>
                <h3 className="text-base font-semibold text-strong flex items-center gap-2">
                  <Layers className="h-4 w-4 text-ac-text" />
                  {t('s4m.threshold.18')}
                </h3>
                <p className="text-xs text-secondary mt-0.5">{t('s4m.threshold.19')}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="panel-inset p-4 space-y-4">
                <div className="text-xs font-bold uppercase tracking-wider text-secondary">
                  {t('s4m.threshold.20')}
                </div>

                <div className="flex items-center justify-between pb-3 border-b border-neutral-200 dark:border-(--hub-border)">
                  <div>
                    <div className="text-xs text-secondary">{t('s4m.threshold.21')}</div>
                    <div className="text-lg font-bold text-strong">
                      {`${formatAppPercent(curriculumBridge.originalMastery)}`}
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-secondary rtl:-scale-x-100" />
                  <div>
                    <div className="text-xs text-secondary">{t('s4m.threshold.22')}</div>
                    <div className="text-lg font-bold text-status-success-text dark:text-status-success-text">
                      {`${formatAppPercent(curriculumBridge.modulatedMastery)}`}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-secondary">{t('s4m.threshold.23')}</span>
                  <span className="font-bold text-ac-text dark:text-indigo-400">
                    {`${curriculumBridge.gatewayMultiplier}x`}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-secondary">{t('s4m.threshold.24')}</span>
                  <span className="font-bold text-strong">
                    {t('s4m.threshold.competencies', {
                      count: `${curriculumBridge.unlockedConceptsCount}`,
                    })}
                  </span>
                </div>
              </div>

              <div className="panel-inset p-4 space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-secondary">
                  {t('s4m.threshold.25')}
                </div>
                <div className="space-y-1.5 text-xs text-secondary">
                  {curriculumBridge.reasoningRows.map((row, idx) => (
                    <div key={idx} className="flex items-start gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-status-warning-text shrink-0 mt-0.5" />
                      <span>
                        <span className="font-semibold text-strong">{t(row.labelKey)}</span>
                        {row.value && row.value.kind !== 'text'
                          ? `: ${renderReasoningValue(row.value)}`
                          : null}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Panel>
        </div>
      )}
    </MotionSurface>
  )
}
