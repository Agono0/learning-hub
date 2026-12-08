'use client'

/**
 * @file AnalogicalTransferStudio.tsx
 * @description Interactive Analogical Transfer & Schema Induction Studio.
 *
 * Implements:
 * - Mary L. Gick & Keith J. Holyoak (1980, 1983) Cross-Domain Convergence Schema Induction
 * - Dedre Gentner (1983) Structure-Mapping Theory & Systematicity Principle
 * - Laura R. Novick (1988) Novice Surface Decoys vs Expert Relational Transfer
 * - FSRS-6 Spaced Retrieval Generalization Deck Synthesis
 */

import React, { useEffect, useMemo, useState } from 'react'
import { loadAnalogyProgress, saveAnalogyProgress } from '@/lib/analogy-progress-api'
import { playStudioTone } from '@/lib/studio-tone'
import {
  ANALOGY_PASS_SYSTEMATICITY,
  AnalogicalTransferSession,
  AnalogicalTransferSuite,
  CALIBRATED_ANALOGICAL_SUITES,
  exportAnalogicalToFSRSCards,
  FSRSAnalogicalCard,
} from '@learning-hub/core/analogy/structure-mapping-engine'
import { Badge, Button, Panel } from '@/ui'
import { AnalogicalTransferHUD } from '@/ui/AnalogicalTransferHUD'
import { Markdown } from '@/ui/Markdown'
import { hapticHeavy, hapticLight, hapticMedium } from '../platform/haptics'
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Copy,
  Download,
  GitCompare,
  Layers,
  Network,
  RotateCcw,
  Sparkles,
} from 'lucide-react'
import { MotionSurface } from '@/motion'
import { useAppTranslator } from '@/lib/use-app-translator'
import { writeClipboardText } from '@/lib/clipboard'
import '@/ui/lane-catalogs/m1-state-messages'

export interface AnalogicalTransferStudioProps {
  initialSuites?: Record<string, AnalogicalTransferSuite>
  onExportCards?: (cards: FSRSAnalogicalCard[]) => void
}

type StudioTab =
  'isomorphic_mapping' | 'convergence_schema' | 'false_analogy_crucible' | 'fsrs_deck'

function playStudioAudio(freq: number, duration = 0.15, type: OscillatorType = 'sine') {
  // Through the shared output chain, so the ceiling, the limiter and stopAllAudio apply (APT-809).
  void playStudioTone({ frequency: freq, gain: 0.08, durationSeconds: duration, type })
}

export function AnalogicalTransferStudio({
  initialSuites = CALIBRATED_ANALOGICAL_SUITES,
  onExportCards,
}: AnalogicalTransferStudioProps) {
  const { t } = useAppTranslator()
  const [session, setSession] = useState(() => new AnalogicalTransferSession(initialSuites))
  const [activeTab, setActiveTab] = useState<StudioTab>('isomorphic_mapping')

  // User input states
  const [schemaText, setSchemaText] = useState<string>('')
  const [copyStatus, setCopyStatus] = useState<string | null>(null)

  const sessionState = session.getState()
  const currentSuite = session.getCurrentSuite()
  const currentBase = session.getSelectedBaseAnalog()
  const currentTelemetry = currentSuite
    ? (sessionState.suiteHistory[currentSuite.suiteId] ?? null)
    : null

  // APT-801 (spec 39 file 08): restore the suite the learner left and the
  // schema text they had written, then keep saving as they work. The mapping
  // selections live inside the core session object, which has no restore API
  // yet, so this restores what the studio owns as React state.
  const [progressRestored, setProgressRestored] = useState(false)
  useEffect(() => {
    let stale = false
    loadAnalogyProgress(sessionState.currentSuiteId)
      .then((row) => {
        if (stale) return
        if (row && row.surface === 'analogy') {
          if (row.suiteId && initialSuites[row.suiteId]) session.selectSuite(row.suiteId)
          const schema = row.answers.schema
          if (schema) setSchemaText(schema)
        }
        setProgressRestored(true)
      })
      .catch(() => {
        if (!stale) setProgressRestored(true)
      })
    return () => {
      stale = true
    }
  }, [])

  useEffect(() => {
    if (!progressRestored) return
    const handle = window.setTimeout(() => {
      void saveAnalogyProgress({
        suiteId: sessionState.currentSuiteId,
        surface: 'analogy',
        answers: { schema: schemaText },
        analogyScore:
          currentTelemetry && typeof currentTelemetry.systematicityScore === 'number'
            ? Math.round(currentTelemetry.systematicityScore)
            : null,
      }).catch(() => {
        // Manual mode: nothing is stored, the studio is unaffected.
      })
    }, 800)
    return () => window.clearTimeout(handle)
  }, [progressRestored, sessionState.currentSuiteId, schemaText, currentTelemetry])

  // Generated FSRS Cards
  const fsrsCards = useMemo(() => {
    return exportAnalogicalToFSRSCards(session)
  }, [session, Object.keys(sessionState.suiteHistory).length])

  // Handle Suite Change
  const handleSelectSuite = (suiteId: string) => {
    hapticLight()
    session.selectSuite(suiteId)
    setSchemaText('')
    setSession(Object.assign(Object.create(Object.getPrototypeOf(session)), session))
  }

  // Handle Base Analog Toggle
  const handleSelectBaseAnalog = (idx: number) => {
    hapticLight()
    session.selectBaseAnalog(idx)
    playStudioAudio(440, 0.12, 'sine')
    setSession(Object.assign(Object.create(Object.getPrototypeOf(session)), session))
  }

  // Map Entity
  const handleSetEntityMapping = (baseId: string, targetId: string) => {
    hapticLight()
    session.setEntityMapping(baseId, targetId)
    setSession(Object.assign(Object.create(Object.getPrototypeOf(session)), session))
  }

  // Map Predicate
  const handleSetPredicateMapping = (basePredId: string, targetPredId: string) => {
    hapticLight()
    session.setPredicateMapping(basePredId, targetPredId)
    setSession(Object.assign(Object.create(Object.getPrototypeOf(session)), session))
  }

  // Evaluate Structure Mapping
  const handleEvaluate = () => {
    if (!currentSuite) return

    session.setSchemaText(schemaText)
    const telemetry = session.evaluateCurrentMapping()

    if (telemetry && telemetry.systematicityScore >= ANALOGY_PASS_SYSTEMATICITY) {
      hapticMedium()
      playStudioAudio(659.25, 0.25, 'sine') // E5 chime
    } else {
      hapticLight()
      playStudioAudio(392, 0.2, 'triangle')
    }

    setSession(Object.assign(Object.create(Object.getPrototypeOf(session)), session))
  }

  // Reset mappings
  const handleReset = () => {
    hapticLight()
    session.selectSuite(sessionState.currentSuiteId)
    setSchemaText('')
    setSession(Object.assign(Object.create(Object.getPrototypeOf(session)), session))
  }

  // Copy FSRS cards
  const handleCopyCards = async () => {
    hapticMedium()
    const ok = await writeClipboardText(JSON.stringify(fsrsCards, null, 2))
    if (!ok) {
      setCopyStatus(t('common.copy.failed'))
      setTimeout(() => setCopyStatus(null), 3000)
      return
    }
    setCopyStatus('Copied Analogical FSRS JSON to clipboard!')
    setTimeout(() => setCopyStatus(null), 3000)
  }

  // Export to Deck Engine
  const handleExportDeck = () => {
    hapticHeavy()
    if (onExportCards) {
      onExportCards(fsrsCards)
    }
  }

  return (
    <MotionSurface id="studio.analogical-transfer" className="flex flex-col gap-6">
      {/* Real-time Telemetry HUD */}
      {currentSuite && currentBase && (
        <AnalogicalTransferHUD
          telemetry={currentTelemetry}
          currentSuiteTitle={currentSuite.title}
          targetDomainName={currentSuite.targetProblem.domainName}
          baseDomainName={currentBase.domainName}
        />
      )}

      {/* Suite Selector & Workspace Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        {/* Suite Quick Selector */}
        <div className="flex flex-wrap items-center gap-2 max-w-full">
          <label htmlFor="suite-select" className="text-xs font-semibold text-faint">
            {t('s4m.analogy.05')}
          </label>
          <select
            id="suite-select"
            value={sessionState.currentSuiteId}
            onChange={(e) => handleSelectSuite(e.target.value)}
            className="rounded-xl border border-neutral-200 dark:border-slate-700 bg-white dark:bg-slate-800/90 px-3 py-1.5 text-xs font-bold text-strong focus:outline-none focus:ring-1 focus:ring-sky-500"
          >
            {Object.entries(initialSuites).map(([id, s]) => (
              <option key={id} value={id}>
                {s.title}
              </option>
            ))}
          </select>
          {/* APT-306: which suites the learner has actually passed, judged by the one pass mark. */}
          <span className="text-xs font-semibold text-faint">
            Passed{' '}
            <bdi dir="ltr">
              {sessionState.completedSuiteIds.length}/{Object.keys(initialSuites).length}
            </bdi>
          </span>
          {sessionState.completedSuiteIds.map((id) => (
            <span
              key={id}
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 dark:border-emerald-700/60 bg-emerald-500/10 dark:bg-emerald-900/30 px-2 py-0.5 text-11 font-semibold text-status-success-text"
            >
              <CheckCircle2 className="h-3 w-3" />
              {initialSuites[id]?.title ?? id}
            </span>
          ))}
        </div>

        {/* Workspace Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-neutral-200 dark:border-slate-800 bg-neutral-100 dark:bg-slate-900/60 p-1.5 backdrop-blur-md">
          <button
            type="button"
            onClick={() => {
              hapticLight()
              setActiveTab('isomorphic_mapping')
            }}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
              activeTab === 'isomorphic_mapping'
                ? 'bg-slate-800 text-white shadow-sm'
                : 'text-faint hover:text-strong'
            }`}
          >
            <GitCompare className="h-3.5 w-3.5 text-status-info-text" />
            <span>{t('s4m.chrome.isomorphicMapping')}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              hapticLight()
              setActiveTab('convergence_schema')
            }}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
              activeTab === 'convergence_schema'
                ? 'bg-slate-800 text-white shadow-sm'
                : 'text-faint hover:text-strong'
            }`}
          >
            <Layers className="h-3.5 w-3.5 text-indigo-400" />
            <span>{t('s4m.chrome.convergenceSchema')}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              hapticLight()
              setActiveTab('false_analogy_crucible')
            }}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
              activeTab === 'false_analogy_crucible'
                ? 'bg-slate-800 text-white shadow-sm'
                : 'text-faint hover:text-strong'
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5 text-danger-text" />
            <span>{t('s4m.chrome.falseAnalogyDecoy')}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              hapticLight()
              setActiveTab('fsrs_deck')
            }}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
              activeTab === 'fsrs_deck'
                ? 'bg-slate-800 text-white shadow-sm'
                : 'text-faint hover:text-strong'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 text-status-warning-text" />
            <span>{t('s4m.analogy.deck.tab', { count: fsrsCards.length })}</span>
          </button>
        </div>
      </div>

      {/* TAB 1: ISOMORPHIC MAPPING STAGE */}
      {activeTab === 'isomorphic_mapping' && currentSuite && currentBase && (
        <div className="flex flex-col gap-6">
          {/* Base Analog Selector Sub-Bar */}
          <div className="flex items-center justify-between rounded-xl border border-neutral-200 dark:border-slate-800 bg-neutral-50 dark:bg-slate-950/40 p-3">
            <div className="flex flex-wrap items-center gap-2 max-w-full">
              <span className="text-xs text-faint">{t('s4m.chrome.selectBaseDomainAnalog')}</span>
              <div className="flex gap-1.5">
                {currentSuite.baseAnalogs.map((base, idx) => (
                  <button
                    key={base.id}
                    type="button"
                    onClick={() => handleSelectBaseAnalog(idx)}
                    className={`rounded-lg px-3 py-1 text-xs font-bold transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
                      sessionState.selectedBaseAnalogIndex === idx
                        ? 'bg-sky-700 text-white'
                        : 'bg-neutral-100 dark:bg-slate-800 text-tertiary hover:bg-neutral-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {t('s4m.chrome.analogN', { n: idx + 1, domain: base.domainName })}
                  </button>
                ))}
              </div>
            </div>

            <Button
              onClick={handleReset}
              className="gap-1.5 bg-neutral-100 dark:bg-slate-800 hover:bg-neutral-200 dark:hover:bg-slate-700 text-secondary text-xs py-1"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{t('s4m.chrome.resetMappings')}</span>
            </Button>
          </div>

          {/* Side-by-Side Domain Panels */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Left Column: Source Base Domain */}
            <Panel className="p-6 border-sky-500/30 dark:border-sky-900/40">
              <div className="flex items-center justify-between border-b border-neutral-200 dark:border-slate-800 pb-3">
                <div>
                  <Badge tone="cyan" className="text-10">
                    {t('s4m.analogy.base.badge', { domain: currentBase.domainName })}
                  </Badge>
                  <h3 className="mt-1 text-base font-bold text-strong">
                    {currentBase.scenarioTitle}
                  </h3>
                </div>
              </div>

              <div className="mt-4 rounded-xl bg-neutral-50 dark:bg-slate-950/60 p-4 text-xs leading-relaxed text-secondary border border-neutral-200 dark:border-slate-800">
                {currentBase.narrativeDescription}
              </div>

              {/* Base Entities & Interactive Mapping Target Picker */}
              <div className="mt-5">
                <span className="text-xs font-bold uppercase tracking-wider text-faint">
                  {t('s4m.analogy.base.entities')}
                </span>
                <div className="mt-3 space-y-3">
                  {currentBase.entities.map((baseEnt) => {
                    const currentMapping = sessionState.activeEntityMappings[baseEnt.id] ?? ''
                    const isEvaluated = !!currentTelemetry
                    const expectedTarget = currentSuite.keyRelationalAlignments[baseEnt.id]
                    const isMatch = isEvaluated && currentMapping === expectedTarget

                    let cardBorder =
                      'border-neutral-200 dark:border-slate-800 bg-neutral-50 dark:bg-slate-950/40'
                    if (isEvaluated) {
                      cardBorder = isMatch
                        ? 'border-emerald-500 bg-emerald-500/10 dark:bg-emerald-950/20 text-status-success-text'
                        : 'border-rose-500 bg-rose-500/10 dark:bg-rose-950/20 text-danger-text'
                    }

                    return (
                      <div
                        key={baseEnt.id}
                        className={`rounded-xl border p-3.5 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${cardBorder}`}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="text-xs font-bold text-strong">{baseEnt.name}</span>
                            <span className="ml-2 text-10 text-status-info-text">
                              ({baseEnt.role})
                            </span>
                          </div>
                          {isEvaluated && (
                            <Badge tone={isMatch ? 'success' : 'danger'} className="text-10">
                              {isMatch ? 'Aligned' : 'Misaligned'}
                            </Badge>
                          )}
                        </div>

                        {/* Surface attributes */}
                        <div className="mt-1 flex flex-wrap gap-1">
                          {baseEnt.surfaceAttributes.map((attr) => (
                            <span
                              key={attr}
                              className="rounded bg-white dark:bg-slate-800/60 px-1.5 py-0.5 text-10 text-tertiary"
                            >
                              {attr}
                            </span>
                          ))}
                        </div>

                        {/* Target Entity Select Box */}
                        <div className="mt-3 flex items-center gap-2">
                          <label
                            htmlFor={`target-entity-select-${baseEnt.id}`}
                            className="text-xs text-faint"
                          >
                            {t('s4m.chrome.correspondsTo')}
                          </label>
                          <select
                            id={`target-entity-select-${baseEnt.id}`}
                            value={currentMapping}
                            onChange={(e) => handleSetEntityMapping(baseEnt.id, e.target.value)}
                            disabled={isEvaluated}
                            className="flex-1 rounded-lg border border-neutral-200 dark:border-slate-700 bg-white dark:bg-slate-800/90 px-2.5 py-1 text-xs font-semibold text-strong focus:outline-none focus:ring-1 focus:ring-sky-500"
                          >
                            <option value="">-- Select Target Entity --</option>
                            {currentSuite.targetProblem.entities.map((targetEnt) => (
                              <option key={targetEnt.id} value={targetEnt.id}>
                                {targetEnt.name} ({targetEnt.role})
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </Panel>

            {/* Right Column: Target Problem Domain */}
            <Panel className="p-6 border-indigo-500/30 dark:border-indigo-900/40">
              <div className="flex items-center justify-between border-b border-neutral-200 dark:border-slate-800 pb-3">
                <div>
                  <Badge tone="violet" className="text-10">
                    {t('s4m.analogy.target.badge', {
                      domain: currentSuite.targetProblem.domainName,
                    })}
                  </Badge>
                  <h3 className="mt-1 text-base font-bold text-strong">
                    {currentSuite.targetProblem.scenarioTitle}
                  </h3>
                </div>
              </div>

              <div className="mt-4 rounded-xl bg-neutral-50 dark:bg-slate-950/60 p-4 text-xs leading-relaxed text-secondary border border-neutral-200 dark:border-slate-800">
                {currentSuite.targetProblem.narrativeDescription}
              </div>

              {/* Target Entities Display */}
              <div className="mt-5">
                <span className="text-xs font-bold uppercase tracking-wider text-faint">
                  {t('s4m.analogy.target.entities')}
                </span>
                <div className="mt-3 space-y-3">
                  {currentSuite.targetProblem.entities.map((targetEnt) => (
                    <div
                      key={targetEnt.id}
                      className="rounded-xl border border-neutral-200 dark:border-slate-800 bg-neutral-50 dark:bg-slate-950/40 p-3.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-strong">{targetEnt.name}</span>
                        <span className="text-10 text-indigo-400">({targetEnt.role})</span>
                      </div>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {targetEnt.surfaceAttributes.map((attr) => (
                          <span
                            key={attr}
                            className="rounded bg-white dark:bg-slate-800/60 px-1.5 py-0.5 text-10 text-tertiary"
                          >
                            {attr}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </Panel>
          </div>

          {/* Relational Predicate Correspondence Mapping Bar */}
          <Panel className="p-6">
            <h4 className="text-sm font-bold text-strong uppercase tracking-wider flex items-center gap-2">
              <Network className="h-4 w-4 text-status-info-text" />
              <span>{t('s4m.chrome.gentnerPreservation')}</span>
            </h4>
            <p dir="auto" className="mt-1 text-xs text-faint">
              {t('s4m.analogy.predicates.body')}
            </p>

            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
              {currentBase.predicates.map((basePred) => {
                const mappedTargetPredId = sessionState.activePredicateMappings[basePred.id] ?? ''
                const isEvaluated = !!currentTelemetry
                const targetMatches = currentSuite.targetProblem.predicates.filter(
                  (tp) => tp.predicateType === basePred.predicateType,
                )

                return (
                  <div
                    key={basePred.id}
                    className="flex flex-col justify-between rounded-xl border border-neutral-200 dark:border-slate-800 bg-neutral-50 dark:bg-slate-950/40 p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <Badge tone="cyan" className="text-10">
                          {basePred.predicateType}
                        </Badge>
                        <span className="text-xs font-mono font-bold text-secondary">
                          {basePred.predicateName}
                        </span>
                      </div>
                      <p className="mt-2 text-xs text-faint leading-relaxed">
                        {basePred.higherOrderExplanation}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-neutral-200 dark:border-slate-800/80 flex items-center gap-2">
                      <label
                        htmlFor={`predicate-select-${basePred.id}`}
                        className="text-xs text-faint"
                      >
                        {t('s4m.chrome.targetPredicate')}
                      </label>
                      <select
                        id={`predicate-select-${basePred.id}`}
                        value={mappedTargetPredId}
                        onChange={(e) => handleSetPredicateMapping(basePred.id, e.target.value)}
                        disabled={isEvaluated}
                        className="flex-1 rounded-lg border border-neutral-200 dark:border-slate-700 bg-white dark:bg-slate-800/90 px-2.5 py-1 text-xs font-semibold text-strong focus:outline-none focus:ring-1 focus:ring-sky-500"
                      >
                        <option value="">-- Match Relational Predicate --</option>
                        {targetMatches.map((tp) => (
                          <option key={tp.id} value={tp.id}>
                            {tp.predicateName} ({tp.predicateType})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Abstract Convergence Schema Synthesis Input */}
            <div className="mt-6">
              <label className="block text-xs font-semibold text-secondary">
                {t('s4m.analogy.06')}
              </label>
              <textarea
                value={schemaText}
                onChange={(e) => setSchemaText(e.target.value)}
                disabled={!!currentTelemetry}
                placeholder={t('s4m.analogy.predicates.placeholder')}
                rows={3}
                className="mt-2 w-full rounded-xl border border-neutral-200 dark:border-slate-800 bg-neutral-50 dark:bg-slate-950/70 p-3 text-xs text-strong placeholder-slate-500 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
            </div>

            {/* Pre-evaluation confidence: asked before the score is revealed (APT-304). */}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-secondary">
                {t('s4m.analogy.confidence.prompt')}
              </span>
              {[1, 2, 3, 4, 5].map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => {
                    hapticLight()
                    session.setConfidence(level)
                    setSession(
                      Object.assign(Object.create(Object.getPrototypeOf(session)), session),
                    )
                  }}
                  disabled={!!currentTelemetry}
                  aria-pressed={sessionState.confidenceScore === level}
                  className={`h-7 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 w-7 rounded-lg border text-xs font-bold ${
                    sessionState.confidenceScore === level
                      ? 'border-sky-500 bg-sky-700 text-white'
                      : 'border-neutral-200 dark:border-slate-700 bg-white dark:bg-slate-800/90 text-secondary hover:border-slate-500'
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>

            {/* Action Button */}
            <div className="mt-5 flex justify-end">
              <Button
                onClick={handleEvaluate}
                disabled={
                  Object.keys(sessionState.activeEntityMappings).length === 0 ||
                  schemaText.trim().length === 0
                }
                className="gap-2 bg-sky-700 hover:bg-sky-800 text-white font-semibold py-2.5 px-6"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>{t('s4m.chrome.evaluateStructureMapping')}</span>
              </Button>
            </div>

            {/* Evaluation Result Feedback */}
            {currentTelemetry && (
              <div className="mt-5 rounded-xl border border-neutral-200 dark:border-slate-800 bg-neutral-50 dark:bg-slate-950/80 p-4 animate-fade-in">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-strong">
                    {t('s4m.analogy.evaluation.title')}
                  </span>
                  <Badge tone={currentTelemetry.passed ? 'success' : 'warning'}>
                    {t('s4m.analogy.evaluation.systematicity', {
                      score: currentTelemetry.systematicityScore,
                    })}
                  </Badge>
                </div>
                <p className="mt-2 text-xs text-secondary leading-relaxed">
                  {currentTelemetry.feedbackMessage}
                </p>
                <p className="mt-2 text-xs text-faint">
                  {t('s4m.analogy.evaluation.meta', {
                    confidence: currentTelemetry.confidenceScore,
                    gap: currentTelemetry.calibrationGap.toFixed(2),
                    seconds: Math.round(currentTelemetry.timeSpentMs / 1000),
                  })}
                </p>
                <div className="mt-3 pt-2.5 border-t border-neutral-200 dark:border-slate-800 text-xs text-faint">
                  <strong className="text-status-info-text">
                    {t('s4m.analogy.evaluation.canonical')}
                  </strong>{' '}
                  {currentSuite.targetProblem.solutionProcedure}
                </div>
              </div>
            )}
          </Panel>
        </div>
      )}

      {/* TAB 2: CONVERGENCE SCHEMA SYNTHESIZER */}
      {activeTab === 'convergence_schema' && currentSuite && (
        <Panel className="p-6">
          <div className="border-b border-neutral-200 dark:border-slate-800 pb-4">
            <h3 className="text-base font-bold text-strong flex items-center gap-2">
              <Layers className="h-4 w-4 text-indigo-400" />
              <span>{t('s4m.analogy.convergence.title')}</span>
            </h3>
            <p dir="auto" className="mt-1 text-xs text-faint leading-relaxed">
              {t('s4m.analogy.convergence.body')}
            </p>
          </div>

          {/* Triad Comparison Grid */}
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
            {/* Base 1 */}
            <div className="flex flex-col rounded-xl border border-neutral-200 dark:border-slate-800 bg-neutral-50 dark:bg-slate-950/50 p-4">
              <Badge tone="cyan" className="self-start text-10">
                {t('s4m.analogy.convergence.base1', {
                  domain: currentSuite.baseAnalogs[0]?.domainName,
                })}
              </Badge>
              <h4 className="mt-2 text-sm font-bold text-strong">
                {currentSuite.baseAnalogs[0]?.scenarioTitle}
              </h4>
              <p className="mt-2 flex-1 text-xs text-faint leading-relaxed">
                {currentSuite.baseAnalogs[0]?.narrativeDescription}
              </p>
              <div className="mt-3 pt-2 border-t border-neutral-200 dark:border-slate-800/80 text-11 font-semibold text-status-info-text">
                {t('s4m.analogy.convergence.procedure', {
                  procedure: currentSuite.baseAnalogs[0]?.solutionProcedure,
                })}
              </div>
            </div>

            {/* Base 2 */}
            <div className="flex flex-col rounded-xl border border-neutral-200 dark:border-slate-800 bg-neutral-50 dark:bg-slate-950/50 p-4">
              <Badge tone="violet" className="self-start text-10">
                {t('s4m.analogy.convergence.base2', {
                  domain: currentSuite.baseAnalogs[1]?.domainName ?? 'Disaster Control',
                })}
              </Badge>
              <h4 className="mt-2 text-sm font-bold text-strong">
                {currentSuite.baseAnalogs[1]?.scenarioTitle ?? 'Radial Water Streams'}
              </h4>
              <p className="mt-2 flex-1 text-xs text-faint leading-relaxed">
                {currentSuite.baseAnalogs[1]?.narrativeDescription ??
                  'Small water hoses deployed in a radial circle prevent soil collapse while delivering adequate extinguishing water.'}
              </p>
              <div className="mt-3 pt-2 border-t border-neutral-200 dark:border-slate-800/80 text-11 font-semibold text-ac-text dark:text-indigo-300">
                {t('s4m.analogy.convergence.procedure', {
                  procedure:
                    currentSuite.baseAnalogs[1]?.solutionProcedure ?? 'Converge radial streams.',
                })}
              </div>
            </div>

            {/* Target */}
            <div className="flex flex-col rounded-xl border border-emerald-500/30 bg-emerald-950/10 p-4">
              <Badge tone="success" className="self-start text-10">
                {t('s4m.analogy.convergence.target', {
                  domain: currentSuite.targetProblem.domainName,
                })}
              </Badge>
              <h4 className="mt-2 text-sm font-bold text-strong">
                {currentSuite.targetProblem.scenarioTitle}
              </h4>
              <p className="mt-2 flex-1 text-xs text-faint leading-relaxed">
                {currentSuite.targetProblem.narrativeDescription}
              </p>
              <div className="mt-3 pt-2 border-t border-emerald-900/40 text-11 font-semibold text-status-success-text">
                {t('s4m.analogy.convergence.procedure', {
                  procedure: currentSuite.targetProblem.solutionProcedure,
                })}
              </div>
            </div>
          </div>

          {/* Unified Abstract Schema Card */}
          <div className="mt-6 rounded-xl border border-neutral-200 dark:border-slate-700 bg-neutral-100 dark:bg-slate-900/90 p-5">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-status-warning-text" />
              <h4 className="text-sm font-bold text-strong">
                {currentSuite.convergenceSchema.schemaName}
              </h4>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
              <div className="rounded-lg bg-neutral-50 dark:bg-slate-950/60 p-3 border border-neutral-200 dark:border-slate-800">
                <span className="font-bold text-faint">{t('s4m.analogy.schema.goal')}</span>
                <p className="mt-1 text-secondary">{currentSuite.convergenceSchema.abstractGoal}</p>
              </div>

              <div className="rounded-lg bg-neutral-50 dark:bg-slate-950/60 p-3 border border-neutral-200 dark:border-slate-800">
                <span className="font-bold text-faint">{t('s4m.analogy.schema.obstacle')}</span>
                <p className="mt-1 text-secondary">
                  {currentSuite.convergenceSchema.abstractObstacle}
                </p>
              </div>

              <div className="rounded-lg bg-neutral-50 dark:bg-slate-950/60 p-3 border border-neutral-200 dark:border-slate-800">
                <span className="font-bold text-faint">{t('s4m.analogy.schema.solution')}</span>
                <p className="mt-1 text-secondary">
                  {currentSuite.convergenceSchema.abstractSolution}
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-lg bg-neutral-50 dark:bg-slate-950/70 p-3 border border-neutral-200 dark:border-slate-800 font-mono text-xs text-status-success-text">
              <strong>{t('s4m.analogy.schema.invariant')}</strong>{' '}
              {currentSuite.convergenceSchema.mathematicalOrAlgorithmicInvariant}
            </div>
          </div>
        </Panel>
      )}

      {/* TAB 3: FALSE ANALOGY CRUCIBLE */}
      {activeTab === 'false_analogy_crucible' && currentSuite && (
        <Panel className="p-6">
          <div className="border-b border-neutral-200 dark:border-slate-800 pb-4">
            <h3 className="text-base font-bold text-strong flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-danger-text" />
              <span>{t('s4m.analogy.decoy.title')}</span>
            </h3>
            <p dir="auto" className="mt-1 text-xs text-faint leading-relaxed">
              {t('s4m.analogy.decoy.body')}
            </p>
          </div>

          <div className="mt-6 flex flex-col rounded-xl border border-rose-900/40 bg-rose-950/10 p-5">
            <div className="flex items-center justify-between border-b border-rose-900/30 pb-3">
              <div>
                <Badge tone="danger" className="text-10">
                  {t('s4m.analogy.decoy.badge', {
                    domain: currentSuite.falseAnalogyDecoy.decoyDomain,
                  })}
                </Badge>
                <h4 className="mt-1 text-base font-bold text-strong">
                  {currentSuite.falseAnalogyDecoy.decoyTitle}
                </h4>
              </div>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-secondary">
              {currentSuite.falseAnalogyDecoy.narrative}
            </p>

            {/* Surface matching keywords that fool novices */}
            <div className="mt-4">
              <span className="text-xs font-semibold text-faint">
                {t('s4m.analogy.decoy.surface')}
              </span>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {currentSuite.falseAnalogyDecoy.surfaceMatchingEntities.map((kw) => (
                  <span
                    key={kw}
                    className="rounded bg-rose-950/40 border border-rose-800/40 px-2 py-0.5 text-xs text-danger-text"
                  >
                    {kw}
                  </span>
                ))}
              </div>
            </div>

            {/* Why the relational predicate fails */}
            <div className="mt-4 rounded-xl bg-neutral-100 dark:bg-slate-900/80 p-4 border border-neutral-200 dark:border-slate-800 text-xs text-secondary">
              <strong className="text-danger-text">{t('s4m.analogy.decoy.breaks')}</strong>
              <p className="mt-1 leading-relaxed">
                {currentSuite.falseAnalogyDecoy.brokenPredicateReason}
              </p>
              <div className="mt-2.5 pt-2 border-t border-neutral-200 dark:border-slate-800 text-faint">
                <strong>{t('s4m.analogy.decoy.trap')}</strong>{' '}
                {currentSuite.falseAnalogyDecoy.noviceTrapExplanation}
              </div>
            </div>
          </div>
        </Panel>
      )}

      {/* TAB 4: FSRS SCHEMA DECK */}
      {activeTab === 'fsrs_deck' && (
        <Panel className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 dark:border-slate-800 pb-4">
            <div>
              <h3 className="text-base font-bold text-strong flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-status-warning-text" />
                <span>{t('s4m.chrome.fsrsReviewDeck')}</span>
              </h3>
              <p dir="auto" className="mt-1 text-xs text-faint">
                {t('s4m.analogy.deck.body')}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 max-w-full">
              <Button
                onClick={handleCopyCards}
                disabled={fsrsCards.length === 0}
                className="gap-2 bg-neutral-100 dark:bg-slate-800 hover:bg-neutral-200 dark:hover:bg-slate-700 text-strong text-xs py-2"
              >
                <Copy className="h-3.5 w-3.5 text-faint" />
                <span>{t('s4m.chrome.copyJson')}</span>
              </Button>
              <Button
                onClick={handleExportDeck}
                disabled={fsrsCards.length === 0}
                className="gap-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs py-2"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{t('s4m.chrome.exportToReview')}</span>
              </Button>
            </div>
          </div>

          {copyStatus && (
            <div className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-950/30 p-3 text-xs text-status-success-text">
              {copyStatus}
            </div>
          )}

          {fsrsCards.length === 0 ? (
            <div className="mt-8 flex flex-col items-center justify-center p-8 text-center text-faint">
              <BookOpen className="h-10 w-10 text-slate-600 mb-3" />
              <p className="text-sm font-semibold text-secondary">{t('s4m.analogy.deck.empty')}</p>
              <p dir="auto" className="mt-1 text-xs text-tertiary max-w-sm">
                {t('s4m.analogy.deck.emptyBody')}
              </p>
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
              {fsrsCards.map((card) => (
                <div
                  key={card.id}
                  className="flex flex-col rounded-xl border border-neutral-200 dark:border-slate-800 bg-neutral-50 dark:bg-slate-950/50 p-4"
                >
                  <div className="flex items-center justify-between border-b border-neutral-200 dark:border-slate-800/60 pb-2.5">
                    <Badge tone="cyan" className="text-10">
                      {t('s4m.analogy.deck.stability', { days: card.suggestedStabilityDays })}
                    </Badge>
                    <span className="text-10 text-tertiary font-mono">{card.schemaCategory}</span>
                  </div>

                  <div className="mt-3 flex-1 text-xs">
                    <div className="font-semibold text-secondary mb-1">
                      {t('s4m.analogy.deck.front')}
                    </div>
                    <div className="rounded-lg bg-neutral-100 dark:bg-slate-900/60 p-2.5 text-secondary border border-neutral-200 dark:border-slate-800/60">
                      <Markdown>{card.front}</Markdown>
                    </div>

                    <div className="font-semibold text-secondary mt-3 mb-1">
                      {t('s4m.analogy.deck.back')}
                    </div>
                    <div className="rounded-lg bg-neutral-100 dark:bg-slate-900/60 p-2.5 text-secondary border border-neutral-200 dark:border-slate-800/60">
                      <Markdown>{card.back}</Markdown>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>
      )}
    </MotionSurface>
  )
}
