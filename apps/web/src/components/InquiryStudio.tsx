/**
 * @file apps/web/src/components/InquiryStudio.tsx
 * @description Dual-Space Scientific Discovery & Inquiry Simulation Studio.
 *
 * Implements:
 * - David Klahr & Kevin Dunbar (1988) Scientific Discovery as Dual Search (SDDS)
 * - Zhe Chen & David Klahr (1999) Control of Variables Strategy (VOTAT)
 * - Clark Chinn & William Brewer (1993) Anomalous Data Epistemic Taxonomy
 * - Dynamic parameter simulation and calibrated FSRS-6 review cards
 *
 * Strictly follows UI Design Signature: zero ghost classes, mode-aware tokens.
 */

'use client'

import React, { useState } from 'react'
import {
  type AnomalousDataReaction,
  type AnomalousDataSubmission,
  calculateInquiryMetrics,
  generateInquiryFSRSCards,
  getCanonicalInquiryLabs,
  type InquiryLab,
  type InquiryMetrics,
  type InquiryTrialResult,
  runInquiryTrial,
} from '@learning-hub/core/inquiry'
import { Badge, Button, Panel } from '@/ui'
import { Tabs } from '@/ui/Tabs'
import { InquiryHUD } from '@/ui/InquiryHUD'
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Download,
  FlaskConical,
  HelpCircle,
  Lightbulb,
  Microscope,
  Play,
  Sparkles,
  Target,
} from 'lucide-react'
import { MotionSurface } from '@/motion'
// The lanes this studio paints, one subset module per lane rather than the shared registry.
import '@/ui/lane-catalogs/subsets/src-components--s4-ar-studios'
import '@/ui/lane-catalogs/subsets/src-components--l10c-studios'
import { useAppTranslator } from '@/lib/use-app-translator'

export function InquiryStudio() {
  const { t } = useAppTranslator()
  const labs = getCanonicalInquiryLabs()
  const [selectedLabId, setSelectedLabId] = useState<string>(labs[0]!.id)
  const currentLab: InquiryLab = labs.find((l) => l.id === selectedLabId) ?? labs[0]!

  // Active Tab
  const [activeTab, setActiveTab] = useState<
    'hypothesis_design' | 'empirical_trials' | 'anomalous_data' | 'causal_synthesis'
  >('hypothesis_design')

  // Variable Slider States (keyed by variable ID)
  const [variableSettings, setVariableSettings] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {}
    for (const v of currentLab.independentVariables) {
      initial[v.id] = v.defaultValue
    }
    return initial
  })

  // Learner Hypothesis
  const [hypothesisText, setHypothesisText] = useState<string>(t('s4m.inquiry.32'))
  const [isFalsificationProbe, setIsFalsificationProbe] = useState<boolean>(false)

  // Trials Execution History
  const [trials, setTrials] = useState<InquiryTrialResult[]>([])

  // Anomalous Data Submissions
  const [anomalousSubmissions, setAnomalousSubmissions] = useState<AnomalousDataSubmission[]>([])
  const [selectedReaction, setSelectedReaction] = useState<AnomalousDataReaction>('theory_revision')
  const [reactionExplanation, setReactionExplanation] = useState<string>(t('s4m.inquiry.33'))

  // Handle Lab Switch
    // Resolve before moving state: a picker only offers ids from this list, but a stale or
    // hand-edited one must not leave the selection naming one item while the panel shows the
    // first. An id that names nothing leaves the selection where it was.
  const handleSelectLab = (labId: string) => {
    const nextLab = labs.find((l) => l.id === labId)
    if (!nextLab) return
    setSelectedLabId(labId)
    const initial: Record<string, number> = {}
    for (const v of nextLab.independentVariables) {
      initial[v.id] = v.defaultValue
    }
    setVariableSettings(initial)
    setTrials([])
    setAnomalousSubmissions([])
    setActiveTab('hypothesis_design')
  }

  // Handle Variable Change
  const handleVariableChange = (varId: string, val: number) => {
    setVariableSettings((prev) => ({
      ...prev,
      [varId]: val,
    }))
  }

  // Run Empirical Trial
  const handleRunTrial = () => {
    const prevTrial = trials[trials.length - 1]
    const result = runInquiryTrial(
      currentLab,
      trials.length,
      variableSettings,
      prevTrial?.variableSettings,
    )
    setTrials((prev) => [...prev, result])
    setActiveTab('empirical_trials')
  }

  // Submit Anomalous Data Resolution
  const handleSubmitAnomaly = () => {
    const anomaly = currentLab.anomalousScenarios[0]
    if (!anomaly) return
    const newSubmission: AnomalousDataSubmission = {
      anomalyId: anomaly.id,
      reaction: selectedReaction,
      articulatedExplanation: reactionExplanation,
    }
    setAnomalousSubmissions([newSubmission])
    setActiveTab('causal_synthesis')
  }

  // Real-time Metrics Calculation
  const metrics: InquiryMetrics = calculateInquiryMetrics({
    lab: currentLab,
    trials,
    anomalousSubmissions,
    falsificationTrialCount: trials.filter((_t, idx) => idx % 2 === 1).length,
    finalHypothesisCapturesInvariant: anomalousSubmissions.some(
      (s) => s.reaction === 'theory_revision',
    ),
  })

  // Calibrated Cards
  const calibratedCards = generateInquiryFSRSCards(currentLab, metrics)

  return (
    <MotionSurface id="studio.inquiry" className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Studio Header & Lab Selector */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-neutral-200 dark:border-(--hub-border) pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-teal-500/10 text-status-success-text dark:text-status-success-text">
              <FlaskConical className="w-5 h-5" />
            </span>
            <h1 className="text-xl font-bold text-strong">{t('s4m.inquiry.01')}</h1>
          </div>
          <p className="text-xs text-secondary mt-1">{t('s4m.inquiry.02')}</p>
        </div>

        {/* Lab Selector Dropdown */}
        <div className="flex flex-wrap items-center gap-2 max-w-full">
          <label className="text-xs font-semibold text-secondary whitespace-nowrap">
            {t('s4m.inquiry.03')}
          </label>
          <select
            value={selectedLabId}
            onChange={(e) => handleSelectLab(e.target.value)}
            className="text-xs px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-(--hub-border) bg-(--glass-bg) text-strong focus:outline-none focus:ring-1 focus:ring-teal-500 font-medium"
          >
            {labs.map((l) => (
              <option key={l.id} value={l.id}>
                {l.title} ({l.domain})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Telemetry HUD */}
      <InquiryHUD
        metrics={metrics}
        activeLabTitle={`${currentLab.title} — ${currentLab.subtitle}`}
      />

      {/* 4 Navigation Tabs */}
      <Tabs
        label={t('s4m.inquiry.29')}
        value={activeTab}
        onChange={(k) =>
          setActiveTab(
            k as 'hypothesis_design' | 'empirical_trials' | 'anomalous_data' | 'causal_synthesis',
          )
        }
        items={[
          {
            key: 'hypothesis_design',
            label: '1. Hypothesis & Workbench',
          },
          {
            key: 'empirical_trials',
            label: `2. Empirical Trials (${trials.length})`,
          },
          {
            key: 'anomalous_data',
            label: '3. Anomalous Crucible',
          },
          {
            key: 'causal_synthesis',
            label: '4. Causal Law & Cards',
          },
        ]}
      />

      {/* TAB 1: HYPOTHESIS FORMULATION & PARAMETER WORKBENCH */}
      {activeTab === 'hypothesis_design' && (
        <div className="space-y-6">
          <Panel className="p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-(--hub-border) pb-3">
              <div>
                <span className="text-10 font-semibold tracking-wider uppercase text-status-success-text dark:text-status-success-text">
                  {t('s4m.inquiry.04')}
                </span>
                <h2 className="text-base font-bold text-strong">{currentLab.title}</h2>
                <p className="text-xs text-secondary">{currentLab.subtitle}</p>
              </div>
              <Badge tone="accent" className="text-xs">
                {currentLab.domain}
              </Badge>
            </div>

            {/* Research Question Banner */}
            <div className="p-3.5 rounded-lg bg-teal-50/40 dark:bg-teal-950/20 border border-teal-200 dark:border-teal-900/40 text-xs space-y-1">
              <span className="font-semibold text-teal-800 dark:text-status-success-text flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5" />
                {t('s4m.inquiry.05')}
              </span>
              <p className="text-strong font-medium leading-relaxed">
                {currentLab.researchQuestion}
              </p>
            </div>

            {/* Theoretical Premise */}
            <div className="panel-inset p-3.5 text-xs space-y-1">
              <span className="font-semibold text-strong flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-status-success-text" />
                {t('s4m.inquiry.06')}
              </span>
              <p className="text-secondary leading-relaxed">{currentLab.theoreticalPremise}</p>
            </div>

            {/* Parameter Sliders Workbench */}
            <div className="space-y-4 pt-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-strong flex items-center gap-1.5">
                  <Target className="w-3.5 h-3.5 text-status-success-text" />
                  {t('s4m.inquiry.07')}
                </span>
                <span className="text-11 text-tertiary">{t('s4m.inquiry.08')}</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {currentLab.independentVariables.map((v) => {
                  const val = variableSettings[v.id] ?? v.defaultValue
                  return (
                    <div key={v.id} className="panel-inset p-3.5 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-strong">
                          {v.name} ({v.symbol})
                        </span>
                        <span className="font-mono font-bold text-status-success-text dark:text-status-success-text">
                          {val} {v.unit}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={v.min}
                        max={v.max}
                        step={v.step}
                        value={val}
                        onChange={(e) => handleVariableChange(v.id, parseFloat(e.target.value))}
                        className="w-full accent-(--ac-strong) cursor-pointer"
                      />
                      <p className="text-11 text-tertiary">{v.description}</p>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Learner Hypothesis Input */}
            <div className="space-y-2 pt-2 border-t border-neutral-200 dark:border-(--hub-border)">
              <label className="text-xs font-semibold text-strong flex items-center gap-1.5">
                <Lightbulb className="w-3.5 h-3.5 text-status-warning-text" />
                {t('s4m.inquiry.09')}
              </label>
              <textarea
                value={hypothesisText}
                onChange={(e) => setHypothesisText(e.target.value)}
                rows={2}
                className="w-full text-xs p-3 rounded-lg border border-neutral-200 dark:border-(--hub-border) bg-(--glass-bg) text-strong focus:outline-none focus:ring-1 focus:ring-teal-500 leading-relaxed font-sans"
                placeholder={t('s4m.inquiry.30')}
              />
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="falsifyCheck"
                  checked={isFalsificationProbe}
                  onChange={(e) => setIsFalsificationProbe(e.target.checked)}
                  className="h-6 w-6 shrink-0 cursor-pointer rounded accent-(--ac-strong) [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11"
                />
                <label
                  htmlFor="falsifyCheck"
                  className="text-xs text-secondary cursor-pointer select-none"
                >
                  {t('s4m.inquiry.10')}
                </label>
              </div>
            </div>

            {/* Execute Trial Button */}
            <div className="flex justify-end pt-3">
              <Button
                variant="primary"
                onClick={handleRunTrial}
                className="text-xs px-4 py-2 flex items-center gap-1.5 bg-teal-700 hover:bg-teal-800 text-white"
              >
                <Play className="w-3.5 h-3.5" />
                {t('s4m.inquiry.trial.execute', { number: trials.length + 1 })}
              </Button>
            </div>
          </Panel>
        </div>
      )}

      {/* TAB 2: EMPIRICAL TRIALS & VOTAT AUDIT */}
      {activeTab === 'empirical_trials' && (
        <div className="space-y-6">
          <Panel className="p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-(--hub-border) pb-3">
              <div>
                <span className="text-10 font-semibold tracking-wider uppercase text-status-success-text dark:text-status-success-text">
                  {t('s4m.inquiry.11')}
                </span>
                <h2 className="text-base font-bold text-strong">{t('s4m.inquiry.12')}</h2>
              </div>
              <Badge
                tone={metrics.votatRigorIndex >= 0.8 ? 'success' : 'warning'}
                className="text-xs"
              >
                VOTAT Rigor: {(metrics.votatRigorIndex * 100).toFixed(0)}%
              </Badge>
            </div>

            {trials.length === 0 ? (
              <div className="p-8 text-center text-xs text-secondary space-y-3">
                <Microscope className="w-8 h-8 mx-auto text-tertiary" />
                <p>{t('s4m.inquiry.13')}</p>
                <Button
                  variant="secondary"
                  onClick={() => setActiveTab('hypothesis_design')}
                  className="text-xs"
                >
                  {t('s4m.inquiry.14')}
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {trials.map((trial, idx) => (
                  <div
                    key={idx}
                    className={`p-4 rounded-xl border text-xs space-y-2.5 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
                      trial.votatCompliantWithPrevious
                        ? 'border-neutral-200 dark:border-(--hub-border) bg-(--glass-bg)'
                        : 'border-amber-300 dark:border-amber-900/50 bg-amber-50/20 dark:bg-amber-950/10'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold px-2 py-0.5 rounded bg-neutral-100 dark:bg-(--hub-panel-2) text-strong">
                          {t('s4m.inquiry.trial.number', { number: trial.trialIndex + 1 })}
                        </span>
                        {idx > 0 && (
                          <span
                            className={`flex items-center gap-1 font-semibold ${
                              trial.votatCompliantWithPrevious
                                ? 'text-status-success-text'
                                : 'text-status-warning-text dark:text-status-warning-text'
                            }`}
                          >
                            {trial.votatCompliantWithPrevious ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                {t('s4m.inquiry.15')}
                              </>
                            ) : (
                              <>
                                <AlertTriangle className="w-3.5 h-3.5" />
                                {t('s4m.inquiry.trial.confounded', {
                                  count: trial.confoundingVariableIds.length,
                                })}
                              </>
                            )}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3">
                        {Object.entries(trial.observedOutputs).map(([k, val]) => (
                          <div key={k} className="flex items-center gap-1">
                            <span className="text-secondary font-medium">{k}:</span>
                            <span className="font-mono font-bold text-status-success-text dark:text-status-success-text">
                              {val}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Settings Pills */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      {Object.entries(trial.variableSettings).map(([vId, val]) => {
                        const isVaried = trial.variedVariableIds.includes(vId)
                        return (
                          <span
                            key={vId}
                            className={`px-2 py-0.5 rounded text-11 font-mono ${
                              isVaried
                                ? 'bg-teal-500/20 text-status-success-text dark:text-status-success-text font-bold border border-teal-500/30'
                                : 'bg-neutral-100 dark:bg-(--hub-panel-2) text-secondary'
                            }`}
                          >
                            {vId}: {val}
                          </span>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-between items-center pt-3 border-t border-neutral-200 dark:border-(--hub-border)">
              <Button
                variant="secondary"
                onClick={() => setActiveTab('hypothesis_design')}
                className="text-xs"
              >
                {t('s4m.inquiry.16')}
              </Button>
              <Button
                variant="primary"
                onClick={() => setActiveTab('anomalous_data')}
                className="text-xs px-4 py-2 flex items-center gap-1.5 bg-teal-700 hover:bg-teal-800 text-white"
              >
                {t('s4m.inquiry.17')}
                <ArrowRight className="w-3.5 h-3.5 rtl:-scale-x-100" />
              </Button>
            </div>
          </Panel>
        </div>
      )}

      {/* TAB 3: ANOMALOUS EVIDENCE & EPISTEMIC RESOLUTION */}
      {activeTab === 'anomalous_data' && (
        <div className="space-y-6">
          <Panel className="p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-(--hub-border) pb-3">
              <div>
                <span className="text-10 font-semibold tracking-wider uppercase text-status-warning-text dark:text-status-warning-text">
                  {t('s4m.inquiry.18')}
                </span>
                <h2 className="text-base font-bold text-strong">
                  {currentLab.anomalousScenarios[0]?.title ?? 'Contradictory Observation'}
                </h2>
              </div>
              <Badge tone="warning" className="text-xs">
                {t('s4m.inquiry.19')}
              </Badge>
            </div>

            {/* Anomaly Discovery Box */}
            <div className="p-4 rounded-xl bg-amber-50/40 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 space-y-2">
              <span className="text-xs font-bold text-amber-800 dark:text-status-warning-text flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-status-warning-text" />
                {t('s4m.inquiry.20')}
              </span>
              <p className="text-xs sm:text-sm font-medium text-strong leading-relaxed">
                {currentLab.anomalousScenarios[0]?.counterEvidenceObservation}
              </p>
              <div className="pt-2 border-t border-amber-200/60 dark:border-amber-900/40 text-xs">
                <span className="font-semibold text-secondary">{t('s4m.inquiry.21')} </span>
                <span className="text-strong">
                  {currentLab.anomalousScenarios[0]?.naiveMisconceptionRefuted}
                </span>
              </div>
            </div>

            {/* Chinn & Brewer 7-Reaction Selector */}
            <div className="space-y-3 pt-2">
              <label className="text-xs font-bold text-strong flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-ac-text" />
                {t('s4m.inquiry.22')}
              </label>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {[
                  {
                    key: 'theory_revision' as AnomalousDataReaction,
                    label: 'Theory / Model Revision (Recommended)',
                    desc: 'Restructure core schema to integrate the invariant mechanism.',
                  },
                  {
                    key: 'peripheral_change' as AnomalousDataReaction,
                    label: 'Peripheral Auxiliary Change',
                    desc: 'Tweak a minor assumption while keeping the core hypothesis intact.',
                  },
                  {
                    key: 'reinterpretation' as AnomalousDataReaction,
                    label: 'Data Reinterpretation',
                    desc: 'Rationalize the observation as supporting your original idea.',
                  },
                  {
                    key: 'hold_in_abeyance' as AnomalousDataReaction,
                    label: 'Hold in Abeyance',
                    desc: 'Acknowledge the contradiction but postpone revising the model.',
                  },
                  {
                    key: 'exclude' as AnomalousDataReaction,
                    label: 'Scope Exclusion',
                    desc: 'Claim this observation lies outside the boundary of the theory.',
                  },
                  {
                    key: 'reject' as AnomalousDataReaction,
                    label: 'Reject Data as Error',
                    desc: 'Dismiss the data as faulty instrument or experimental noise.',
                  },
                ].map((item) => (
                  <div
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        e.currentTarget.click()
                      }
                    }}
                    key={item.key}
                    onClick={() => setSelectedReaction(item.key)}
                    className={`p-3 rounded-lg border text-xs cursor-pointer transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
                      selectedReaction === item.key
                        ? 'border-teal-500 bg-teal-50/30 dark:bg-teal-950/20 ring-1 ring-teal-500'
                        : 'border-neutral-200 dark:border-(--hub-border) bg-(--glass-bg) hover:border-neutral-300'
                    }`}
                  >
                    <div className="font-bold text-strong">{item.label}</div>
                    <div className="text-11 text-secondary mt-0.5">{item.desc}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Epistemic Articulation Textarea */}
            <div className="space-y-2 pt-2 border-t border-neutral-200 dark:border-(--hub-border)">
              <label className="text-xs font-semibold text-strong">{t('s4m.inquiry.23')}</label>
              <textarea
                value={reactionExplanation}
                onChange={(e) => setReactionExplanation(e.target.value)}
                rows={3}
                className="w-full text-xs p-3 rounded-lg border border-neutral-200 dark:border-(--hub-border) bg-(--glass-bg) text-strong focus:outline-none focus:ring-1 focus:ring-teal-500 leading-relaxed font-sans"
                placeholder={t('s4m.inquiry.31')}
              />
            </div>

            <div className="flex justify-end pt-3">
              <Button
                variant="primary"
                onClick={handleSubmitAnomaly}
                className="text-xs px-4 py-2 flex items-center gap-1.5 bg-teal-700 hover:bg-teal-800 text-white"
              >
                {t('s4m.inquiry.24')}
                <ArrowRight className="w-3.5 h-3.5 rtl:-scale-x-100" />
              </Button>
            </div>
          </Panel>
        </div>
      )}

      {/* TAB 4: CAUSAL LAW SYNTHESIS & CALIBRATED CARDS */}
      {activeTab === 'causal_synthesis' && (
        <div className="space-y-6">
          <Panel className="p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-(--hub-border) pb-3">
              <div>
                <span className="text-10 font-semibold tracking-wider uppercase text-status-success-text dark:text-status-success-text">
                  {t('s4m.inquiry.25')}
                </span>
                <h2 className="text-base font-bold text-strong">{t('s4m.inquiry.26')}</h2>
              </div>
              <Badge tone="success" className="text-xs">
                {t('s4m.inquiry.27')}
              </Badge>
            </div>

            {/* Canonical Invariant Box */}
            <div className="p-4 rounded-xl bg-teal-50/30 dark:bg-teal-950/20 border border-teal-200 dark:border-teal-900/40 space-y-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-status-success-text dark:text-status-success-text" />
                <span className="text-xs font-bold text-teal-900 dark:text-teal-200">
                  {t('s4m.inquiry.28')}
                </span>
              </div>
              <p className="text-xs sm:text-sm font-semibold text-strong leading-relaxed">
                {currentLab.canonicalInvariantLaw}
              </p>
              <p className="text-xs text-secondary leading-relaxed pt-1">
                {currentLab.anomalousScenarios[0]?.canonicalExplanation}
              </p>
            </div>

            {/* Calibrated FSRS-6 Review Flashcards */}
            <div className="space-y-3 pt-3 border-t border-neutral-200 dark:border-(--hub-border)">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold text-strong flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-status-success-text" />
                    {t('s4m.inquiry.cards.title', { count: calibratedCards.length })}
                  </h3>
                  <p className="text-11 text-secondary">
                    {t('s4m.inquiry.cards.note', {
                      index: metrics.scientificDiscoveryIndex,
                    })}
                  </p>
                </div>
                <div className="flex max-w-56 flex-col items-end gap-1">
                  {/* Nothing is sent anywhere (#2480): this studio has no request of its own and
                      there is no inquiry export endpoint, so the button used to flip its own label
                      to "Deck Synchronized" and claim a sync that never happened. It stays off and
                      says why until there is something behind it. */}
                  <Button
                    variant="primary"
                    disabled
                    aria-describedby="inquiry-export-note"
                    className="text-xs px-3 py-1.5 flex items-center gap-1.5 bg-teal-700 hover:bg-teal-800 text-white"
                  >
                    <Download className="w-3 h-3" />
                    {t('s4m.inquiry.cards.export')}
                  </Button>
                  <p id="inquiry-export-note" className="text-10 text-secondary text-end">
                    {t('s4m.inquiry.cards.exportNote')}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {calibratedCards.map((card, idx) => (
                  <div key={idx} className="panel-inset p-3.5 space-y-2 text-xs">
                    <div className="flex items-center justify-between border-b border-neutral-200 dark:border-(--hub-border) pb-1.5">
                      <span className="font-semibold text-strong truncate">
                        {card.targetFactor}
                      </span>
                      <span className="text-10 px-1.5 py-0.5 rounded bg-neutral-200/60 dark:bg-(--hub-panel) font-mono text-secondary">
                        {card.cardDepth}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <span className="text-10 font-bold uppercase text-secondary">
                        {t('s4m.inquiry.card.front')}
                      </span>
                      <p className="text-strong font-medium leading-relaxed">{card.front}</p>
                    </div>

                    <div className="space-y-1 pt-1 border-t border-neutral-200 dark:border-(--hub-border)">
                      <span className="text-10 font-bold uppercase text-secondary">
                        {t('s4m.inquiry.card.back')}
                      </span>
                      <p className="text-secondary leading-relaxed">{card.back}</p>
                    </div>

                    <div className="flex items-center justify-between text-10 text-tertiary pt-2 border-t border-neutral-200 dark:border-(--hub-border) font-mono">
                      <span>
                        {t('s4m.inquiry.card.stability', { days: card.initialStabilityDays })}
                      </span>
                      <span>
                        {t('s4m.inquiry.card.difficulty', { difficulty: card.initialDifficulty })}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Panel>
        </div>
      )}
    </MotionSurface>
  )
}
