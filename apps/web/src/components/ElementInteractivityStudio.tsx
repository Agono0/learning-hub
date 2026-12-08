/**
 * Learning HUB — Cognitive Load & Element Interactivity Studio
 *
 * Implements John Sweller's Cognitive Load Theory (Sweller 1988, 2011),
 * Pollock, Chandler & Sweller (2002) Isolated-Elements Effect scaffold,
 * and Fred Paas's (1992) 2D Instructional Efficiency Diagnostic Crucible.
 */

'use client'

import { formatAppPercent } from '@/lib/format'
import React, { useMemo, useState } from 'react'
import {
  analyzeElementInteractivity,
  calculateInstructionalEfficiency,
  CALIBRATED_INTERACTIVITY_SUITES,
  type ElementInteractivitySuite,
  type FSRSElementCard,
  type ScaffoldPhase,
} from '@learning-hub/core/interactivity'
import { ElementInteractivityHUD } from '@/ui/ElementInteractivityHUD'
import { Badge, Button, Panel } from '@/ui'
import { getSharedAudioContext } from '@/lib/audio-graph'
import { useAppTranslator } from '@/lib/use-app-translator'
import { writeClipboardText } from '@/lib/clipboard'
import '@/ui/lane-catalogs/m1-state-messages'
import { hapticHeavy, hapticLight, hapticMedium } from '../platform/haptics'
import {
  Activity,
  Brain,
  Copy,
  Gauge,
  HelpCircle,
  Layers,
  Network,
  RotateCcw,
  Zap,
} from 'lucide-react'
import { MotionSurface } from '@/motion'

type StudioTab = 'topology' | 'scaffold' | 'efficiency' | 'deck'

/** Catalog segment per scaffold phase, so the label reads in the reader's language while the
 * phase value the suite is keyed on stays the canonical one. */
const PHASE_KEY: Record<string, string> = {
  isolated_elements: 'isolated',
  pairwise_coupling: 'pairwise',
  systemic_synthesis: 'systemic',
}

/** Catalog segment per efficiency classification, for the same reason as {@link PHASE_KEY}. */
const CLASS_KEY: Record<string, string> = {
  optimal_automation: 'optimal',
  cognitive_overload: 'overload',
  under_engaged: 'underEngaged',
  effortful_mastery: 'effortful',
  efficient_learning: 'efficient',
}

export function ElementInteractivityStudio() {
  const { t } = useAppTranslator()
  const [selectedSuiteId, setSelectedSuiteId] = useState<string>('raft_consensus_protocol')
  const [activeTab, setActiveTab] = useState<StudioTab>('topology')
  const [currentPhase, setCurrentPhase] = useState<ScaffoldPhase>('isolated_elements')

  // Scaffold session state
  const [isolatedAnswers, setIsolatedAnswers] = useState<Record<string, boolean>>({})
  const [pairwiseAnswers, setPairwiseAnswers] = useState<Record<string, boolean>>({})
  const [systemicAnswers, setSystemicAnswers] = useState<Record<string, boolean>>({})
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null)
  const [selectedEdgeKey, setSelectedEdgeKey] = useState<string | null>(null)
  const [activePerturbationId, setActivePerturbationId] = useState<string | null>(null)

  // Paas Diagnostic state
  const [mentalEffortScore, setMentalEffortScore] = useState<number>(5)
  const [performanceScore, setPerformanceScore] = useState<number>(75)
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  const suite: ElementInteractivitySuite =
    CALIBRATED_INTERACTIVITY_SUITES[selectedSuiteId] ??
    CALIBRATED_INTERACTIVITY_SUITES.raft_consensus_protocol

  // Topological and cognitive load analysis
  const analysis = useMemo(() => analyzeElementInteractivity(suite, 1.0), [suite])

  // Paas Instructional Efficiency calculation
  const efficiency = useMemo(
    () => calculateInstructionalEfficiency(mentalEffortScore, performanceScore),
    [mentalEffortScore, performanceScore],
  )

  // Chunking score computation
  const chunkingProgress = useMemo(() => {
    const isoTotal = suite.elements.length
    const pairTotal = suite.edges.length
    const sysTotal = suite.cascadeScenarios.length

    const isoPassed = Object.values(isolatedAnswers).filter(Boolean).length
    const pairPassed = Object.values(pairwiseAnswers).filter(Boolean).length
    const sysPassed = Object.values(systemicAnswers).filter(Boolean).length

    const isoScore = isoTotal > 0 ? isoPassed / isoTotal : 0
    const pairScore = pairTotal > 0 ? pairPassed / pairTotal : 0
    const sysScore = sysTotal > 0 ? sysPassed / sysTotal : 0

    const score = Math.round((isoScore * 0.25 + pairScore * 0.35 + sysScore * 0.4) * 100) / 100
    const isFullyChunked = score >= 0.9

    return {
      isoScore,
      pairScore,
      sysScore,
      score,
      isFullyChunked,
    }
  }, [suite, isolatedAnswers, pairwiseAnswers, systemicAnswers])

  // Play audio tones
  const playTone = (type: 'success' | 'alert' | 'step') => {
    void getSharedAudioContext()
      .then((ctx) => {
        if (!ctx) return
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.connect(gain)
        gain.connect(ctx.destination)

        const now = ctx.currentTime
        if (type === 'success') {
          osc.frequency.setValueAtTime(523.25, now) // C5
          osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.1) // E5
          osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.2) // G5
          gain.gain.setValueAtTime(0.15, now)
          gain.gain.exponentialRampToValueAtTime(0.01, now + 0.35)
          osc.start(now)
          osc.stop(now + 0.35)
        } else if (type === 'alert') {
          osc.frequency.setValueAtTime(329.63, now) // E4
          osc.frequency.setValueAtTime(293.66, now + 0.1) // D4
          gain.gain.setValueAtTime(0.12, now)
          gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25)
          osc.start(now)
          osc.stop(now + 0.25)
        } else {
          osc.frequency.setValueAtTime(440, now) // A4
          gain.gain.setValueAtTime(0.1, now)
          gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15)
          osc.start(now)
          osc.stop(now + 0.15)
        }
      })
      .catch(() => {})
  }

  const triggerToast = (msg: string) => {
    setToastMessage(msg)
    setTimeout(() => setToastMessage(null), 3200)
  }

  // Answer handler for Phase 1 Isolated Elements
  const handleIsolatedAnswer = (elementId: string, isCorrect: boolean) => {
    setIsolatedAnswers((prev) => ({ ...prev, [elementId]: isCorrect }))
    if (isCorrect) {
      hapticLight()
      playTone('success')
      triggerToast(t('m1.interactivity.toast.mastered'))
    } else {
      hapticMedium()
      playTone('alert')
      triggerToast(t('m1.interactivity.toast.incorrect'))
    }
  }

  // Answer handler for Phase 2 Pairwise Coupling
  const handlePairwiseAnswer = (key: string, isCorrect: boolean) => {
    setPairwiseAnswers((prev) => ({ ...prev, [key]: isCorrect }))
    if (isCorrect) {
      hapticMedium()
      playTone('success')
      triggerToast(t('m1.interactivity.toast.coupled'))
    } else {
      hapticHeavy()
      playTone('alert')
      triggerToast(t('m1.interactivity.toast.misconception'))
    }
  }

  // Answer handler for Phase 3 Systemic Synthesis
  const handleSystemicAnswer = (scenarioId: string, isCorrect: boolean) => {
    setSystemicAnswers((prev) => ({ ...prev, [scenarioId]: isCorrect }))
    if (isCorrect) {
      hapticHeavy()
      playTone('success')
      triggerToast(t('m1.interactivity.toast.synthesized'))
    } else {
      playTone('alert')
      triggerToast(t('m1.interactivity.toast.predictFailed'))
    }
  }

  // Reset progress
  const handleReset = () => {
    setIsolatedAnswers({})
    setPairwiseAnswers({})
    setSystemicAnswers({})
    setSelectedElementId(null)
    setSelectedEdgeKey(null)
    setActivePerturbationId(null)
    setCurrentPhase('isolated_elements')
    playTone('step')
    triggerToast(t('m1.interactivity.toast.reset'))
  }

  // Export FSRS Cards
  const exportedCards = useMemo(() => {
    const cards: FSRSElementCard[] = []
    for (const el of suite.elements) {
      const isMastered = isolatedAnswers[el.id] ?? false
      cards.push({
        id: `fsrs_${suite.id}_iso_${el.id}`,
        suiteId: suite.id,
        cardType: 'isolated_element',
        prompt: `[${suite.title} - Atomic Element]\n${el.testPrompt}`,
        solution: `${el.correctSolution}\n\nIsolated Definition: ${el.isolatedDefinition}`,
        interactivityTier: 'low',
        recommendedStabilityMultiplier: isMastered ? 1.15 : 0.85,
        theoreticalCitation: 'Pollock, Chandler & Sweller (2002) Isolated-Elements Effect Phase 1',
      })
    }
    for (const edge of suite.edges) {
      const key = `${edge.sourceElementId}->${edge.targetElementId}`
      const isMastered = pairwiseAnswers[key] ?? false
      cards.push({
        id: `fsrs_${suite.id}_pair_${edge.sourceElementId}_${edge.targetElementId}`,
        suiteId: suite.id,
        cardType: 'pairwise_coupling',
        prompt: `[${suite.title} - Binary Coupling]\n${edge.diagnosticQuestion}`,
        solution: `${edge.correctCouplingAnswer}\n\nCoupling Mechanism: ${edge.causalDescription}`,
        interactivityTier: 'moderate',
        recommendedStabilityMultiplier: isMastered ? 1.25 : 0.8,
        theoreticalCitation:
          'Sweller (2011) Cognitive Load Theory: Relational Subsystem Integration',
      })
    }
    for (const scen of suite.cascadeScenarios) {
      const isMastered = systemicAnswers[scen.id] ?? false
      const correctOpt = scen.options.find((o) => o.isCorrect)?.text ?? ''
      cards.push({
        id: `fsrs_${suite.id}_sys_${scen.id}`,
        suiteId: suite.id,
        cardType: 'systemic_synthesis',
        prompt: `[${suite.title} - Systemic Invariance]\nPerturbation: ${scen.perturbationDescription}\n\nChallenge: ${scen.synthesisChallenge}`,
        solution: `${correctOpt}\n\nSystem Cascade: ${scen.expectedCascadeEffects.map((e) => `• ${e.affectedElementId} [${e.direction}]: ${e.explanation}`).join('\n')}`,
        interactivityTier: 'extreme',
        recommendedStabilityMultiplier: isMastered ? 1.4 : 0.75,
        theoreticalCitation:
          'Pollock et al. (2002) & Cowan (2001) Schema Chunking in Working Memory',
      })
    }
    return cards
  }, [suite, isolatedAnswers, pairwiseAnswers, systemicAnswers])

  // Copy FSRS cards to clipboard
  const handleCopyDeck = async () => {
    const ok = await writeClipboardText(JSON.stringify(exportedCards, null, 2))
    if (!ok) {
      triggerToast(t('common.copy.failed'))
      return
    }
    triggerToast(t('m1.interactivity.toast.copied'))
  }

  // Node position helper for SVG rendering
  const getNodePosition = (index: number, total: number) => {
    const angle = (index / total) * 2 * Math.PI - Math.PI / 2
    const radius = 120
    const cx = 175 + radius * Math.cos(angle)
    const cy = 160 + radius * Math.sin(angle)
    return { cx, cy }
  }

  return (
    <MotionSurface id="studio.element-interactivity" className="space-y-6">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed bottom-5 end-5 z-50 rounded-lg bg-neutral-900 px-4 py-2.5 text-xs text-neutral-50 shadow-lg dark:bg-neutral-100 dark:text-neutral-900">
          {toastMessage}
        </div>
      )}

      {/* Suite Selector & Quick Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-neutral-200/60 dark:border-(--hub-border)/60 pb-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-strong flex items-center gap-2">
            <CpuIcon className="h-6 w-6 text-ac-text" />
            {t('m1.interactivity.title')}
          </h2>
          <p className="text-xs text-tertiary mt-0.5">
            {t('m1.interactivity.credit')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 max-w-full">
          <label htmlFor="suite-select" className="text-xs font-medium text-tertiary">
            {t('m1.interactivity.domainSuite')}
          </label>
          <select
            id="suite-select"
            value={selectedSuiteId}
            onChange={(e) => {
              setSelectedSuiteId(e.target.value)
              handleReset()
            }}
            className="rounded-lg border border-neutral-200 dark:border-(--hub-border) bg-(--glass-bg) px-3 py-1.5 text-xs font-medium text-strong shadow-sm focus:outline-none focus:ring-1 focus:ring-(--ac-strong)"
          >
            {Object.values(CALIBRATED_INTERACTIVITY_SUITES).map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>

          <Button variant="ghost" onClick={handleReset} title={t('m1.interactivity.resetProgress')}>
            <RotateCcw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Top HUD: Stacked Cognitive Load & Paas 2D Efficiency */}
      <ElementInteractivityHUD
        loadBreakdown={analysis.estimatedNoviceLoad}
        efficiency={efficiency}
        currentPhase={currentPhase}
        chunkingScore={chunkingProgress.score}
        isFullyChunked={chunkingProgress.isFullyChunked}
        onPhaseSelect={(p) => setCurrentPhase(p)}
      />

      {/* Navigation Tabs */}
      <div className="flex border-b border-neutral-200/80 dark:border-(--hub-border)/80 text-sm font-medium overflow-x-auto [&>button]:shrink-0 [&>button]:whitespace-nowrap">
        <button
          type="button"
          onClick={() => setActiveTab('topology')}
          className={`flex items-center gap-2 px-4 py-2.5 border-b-2 transition-colors [@media(pointer:coarse)]:min-h-11 ${
            activeTab === 'topology'
              ? 'border-(--ac-strong) text-ac-text font-semibold'
              : 'border-transparent text-tertiary hover:text-strong'
          }`}
        >
          <Network className="h-4 w-4" />
          {t('m1.interactivity.tab.topology')}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('scaffold')}
          className={`flex items-center gap-2 px-4 py-2.5 border-b-2 transition-colors [@media(pointer:coarse)]:min-h-11 ${
            activeTab === 'scaffold'
              ? 'border-(--ac-strong) text-ac-text font-semibold'
              : 'border-transparent text-tertiary hover:text-strong'
          }`}
        >
          <Layers className="h-4 w-4" />
          {t('m1.interactivity.tab.scaffold')}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('efficiency')}
          className={`flex items-center gap-2 px-4 py-2.5 border-b-2 transition-colors [@media(pointer:coarse)]:min-h-11 ${
            activeTab === 'efficiency'
              ? 'border-(--ac-strong) text-ac-text font-semibold'
              : 'border-transparent text-tertiary hover:text-strong'
          }`}
        >
          <Gauge className="h-4 w-4" />
          {t('m1.interactivity.tab.efficiency')}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('deck')}
          className={`flex items-center gap-2 px-4 py-2.5 border-b-2 transition-colors [@media(pointer:coarse)]:min-h-11 ${
            activeTab === 'deck'
              ? 'border-(--ac-strong) text-ac-text font-semibold'
              : 'border-transparent text-tertiary hover:text-strong'
          }`}
        >
          <Brain className="h-4 w-4" />
          {t('m1.interactivity.tab.deck', { count: exportedCards.length })}
        </button>
      </div>

      {/* TAB 1: Interaction Topology & Working Memory Load */}
      {activeTab === 'topology' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left 2 Cols: Interactive Graph Canvas */}
          <div className="panel-inset lg:col-span-2 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-strong">
                  {t('m1.interactivity.graph.title')}
                </h3>
                <p className="text-xs text-tertiary">
                  {t('m1.interactivity.graph.body')}
                </p>
              </div>
              <Badge tone="cyan">
                {t('m1.interactivity.graph.density', {
                  value: formatAppPercent(analysis.couplingDensity),
                })}
              </Badge>
            </div>

            {/* SVG Graph View */}
            <div className="relative w-full h-80 rounded-lg bg-neutral-100/20 dark:bg-(--hub-panel-2)/20 border border-neutral-200/40 dark:border-(--hub-border)/40 overflow-hidden flex items-center justify-center select-none">
              <svg viewBox="0 0 350 320" className="w-full h-full">
                <defs>
                  <marker
                    id="arrow"
                    viewBox="0 0 10 10"
                    refX="18"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 0 L 10 5 L 0 10 z" fill="currentColor" className="text-faint" />
                  </marker>
                </defs>

                {/* Draw Edges */}
                {suite.edges.map((edge) => {
                  const sIdx = suite.elements.findIndex((e) => e.id === edge.sourceElementId)
                  const tIdx = suite.elements.findIndex((e) => e.id === edge.targetElementId)
                  if (sIdx === -1 || tIdx === -1) return null

                  const sPos = getNodePosition(sIdx, suite.elements.length)
                  const tPos = getNodePosition(tIdx, suite.elements.length)
                  const key = `${edge.sourceElementId}->${edge.targetElementId}`
                  const isSelected = selectedEdgeKey === key
                  const isPairMastered = pairwiseAnswers[key] ?? false

                  return (
                    <g key={key} onClick={() => setSelectedEdgeKey(key)} className="cursor-pointer">
                      <line
                        x1={sPos.cx}
                        y1={sPos.cy}
                        x2={tPos.cx}
                        y2={tPos.cy}
                        stroke={
                          isSelected
                            ? 'var(--status-info-text)'
                            : isPairMastered
                              ? 'var(--status-success-text)'
                              : 'var(--text-tertiary)'
                        }
                        strokeWidth={isSelected ? 3 : Math.max(1.5, edge.couplingStrength * 2.5)}
                        strokeDasharray={
                          edge.interactionType === 'feedback_loop' ? '4 3' : undefined
                        }
                        markerEnd="url(#arrow)"
                        className="transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] hover:stroke-(--ac-text)"
                      />
                    </g>
                  )
                })}

                {/* Draw Nodes */}
                {suite.elements.map((el, idx) => {
                  const pos = getNodePosition(idx, suite.elements.length)
                  const isSelected = selectedElementId === el.id
                  const isIsoMastered = isolatedAnswers[el.id] ?? false
                  const isPerturbed = activePerturbationId === el.id

                  return (
                    <g
                      key={el.id}
                      onClick={() => {
                        setSelectedElementId(el.id)
                        setSelectedEdgeKey(null)
                      }}
                      className="cursor-pointer group"
                    >
                      {/* Pulse circle for perturbation */}
                      {isPerturbed && (
                        <circle
                          cx={pos.cx}
                          cy={pos.cy}
                          r="28"
                          className="fill-indigo-500/20 animate-ping"
                        />
                      )}

                      <circle
                        cx={pos.cx}
                        cy={pos.cy}
                        r="20"
                        className={`transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] duration-200 stroke-2 ${
                          isSelected
                            ? 'fill-sky-500/20 stroke-sky-500'
                            : isIsoMastered
                              ? 'fill-emerald-500/20 stroke-emerald-500'
                              : 'fill-white stroke-neutral-200 hover:stroke-(--ac-text) dark:fill-(--hub-panel) dark:stroke-(--hub-border) dark:hover:stroke-(--ac-text)'
                        }`}
                      />
                      <text
                        x={pos.cx}
                        y={pos.cy + 4}
                        textAnchor="middle"
                        className="text-9 font-bold fill-strong pointer-events-none"
                      >
                        {idx + 1}
                      </text>
                      <text
                        x={pos.cx}
                        y={pos.cy + 32}
                        textAnchor="middle"
                        className="text-8 font-medium fill-tertiary pointer-events-none stroke-white dark:stroke-(--hub-panel)"
                        strokeWidth={3}
                        strokeLinejoin="round"
                        paintOrder="stroke"
                      >
                        {el.label.length > 16 ? `${el.label.slice(0, 15)}…` : el.label}
                      </text>
                    </g>
                  )
                })}
              </svg>
            </div>

            {/* Perturbation Trigger Bar */}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-neutral-200/60 dark:border-(--hub-border)/60">
              <span className="text-xs font-medium text-tertiary flex items-center gap-1">
                <Zap className="h-3.5 w-3.5 text-status-warning-text" />
                {t('m1.interactivity.perturb.inject')}
              </span>
              {suite.cascadeScenarios.map((scen) => (
                <button
                  key={scen.id}
                  type="button"
                  onClick={() => {
                    setActivePerturbationId(scen.perturbationElementId)
                    playTone('step')
                    triggerToast(
                      t('m1.interactivity.toast.perturbed', {
                        element: scen.perturbationElementId,
                      }),
                    )
                  }}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    activePerturbationId === scen.perturbationElementId
                      ? 'bg-indigo-500/20 text-danger-text border border-indigo-500/40'
                      : 'bg-neutral-100/60 dark:bg-(--hub-panel-2)/60 text-tertiary hover:text-strong'
                  }`}
                >
                  {scen.id.replace('scenario_', '').replace(/_/g, ' ')}
                </button>
              ))}
            </div>
          </div>

          {/* Right Col: Element / Edge Inspector */}
          <div className="panel-inset p-5 space-y-4">
            <h3 className="text-base font-semibold text-strong flex items-center gap-2">
              <HelpCircle className="h-4 w-4 text-ac-text" />
              {t('m1.interactivity.inspector.title')}
            </h3>

            {selectedElementId ? (
              (() => {
                const el = suite.elements.find((e) => e.id === selectedElementId)!
                const isMastered = isolatedAnswers[el.id] ?? false
                return (
                  <div className="space-y-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-strong">{el.label}</span>
                      <Badge tone={isMastered ? 'success' : 'neutral'}>
                        {isMastered
                          ? t('m1.interactivity.mastered')
                          : t('m1.interactivity.unmastered')}
                      </Badge>
                    </div>
                    <p className="text-tertiary">{el.description}</p>
                    <div className="panel-inset p-3 space-y-1">
                      <span className="font-medium text-strong block">
                        {t('m1.interactivity.inspector.definition')}
                      </span>
                      <p className="text-tertiary">{el.isolatedDefinition}</p>
                    </div>
                    <div className="flex items-center justify-between text-tertiary pt-1">
                      <span>{t('m1.interactivity.inspector.complexity')}</span>
                      <span className="font-semibold text-strong">
                        {el.intrinsicComplexity} / 5
                      </span>
                    </div>
                  </div>
                )
              })()
            ) : selectedEdgeKey ? (
              (() => {
                const edge = suite.edges.find(
                  (e) => `${e.sourceElementId}->${e.targetElementId}` === selectedEdgeKey,
                )!
                const isMastered = pairwiseAnswers[selectedEdgeKey] ?? false
                return (
                  <div className="space-y-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-strong">
                        {edge.sourceElementId} → {edge.targetElementId}
                      </span>
                      <Badge tone={isMastered ? 'success' : 'neutral'}>
                        {isMastered
                          ? t('m1.interactivity.coupled')
                          : t('m1.interactivity.pending')}
                      </Badge>
                    </div>
                    <Badge tone="cyan">{edge.interactionType.replace('_', ' ')}</Badge>
                    <p className="text-tertiary">{edge.causalDescription}</p>
                    <div className="flex items-center justify-between text-tertiary pt-1">
                      <span>{t('m1.interactivity.inspector.coupling')}</span>
                      <span className="font-semibold text-strong">
                        {edge.couplingStrength * 100}%
                      </span>
                    </div>
                  </div>
                )
              })()
            ) : (
              <div className="text-xs text-tertiary py-10 text-center space-y-2">
                <Brain className="h-8 w-8 mx-auto text-faint" />
                <p>
                  {t('m1.interactivity.inspector.empty')}
                </p>
              </div>
            )}

            {/* Cognitive Load Comparison */}
            <div className="border-t border-neutral-200/60 dark:border-(--hub-border)/60 pt-4 space-y-2 text-xs">
              <span className="font-semibold text-strong block">
                {t('m1.interactivity.compare.title')}
              </span>
              <div className="grid grid-cols-2 gap-2 text-11">
                <div className="rounded-lg bg-rose-500/10 p-2.5 border border-rose-500/20">
                  <span className="font-medium text-danger-text block">
                    {t('m1.interactivity.compare.novice')}
                  </span>
                  <span className="text-tertiary">
                    {t('m1.interactivity.compare.load', {
                      count: analysis.estimatedNoviceLoad.totalLoad,
                    })}
                  </span>
                  <span className="block text-danger-text font-semibold mt-1">
                    {t('m1.interactivity.compare.overloadYes')}
                  </span>
                </div>
                <div className="rounded-lg bg-emerald-500/10 p-2.5 border border-emerald-500/20">
                  <span className="font-medium text-status-success-text block">
                    {t('m1.interactivity.compare.expert')}
                  </span>
                  <span className="text-tertiary">
                    {t('m1.interactivity.compare.load', {
                      count: analysis.estimatedExpertChunkedLoad.totalLoad,
                    })}
                  </span>
                  <span className="block text-status-success-text font-semibold mt-1">
                    {t('m1.interactivity.compare.overloadNo')}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Isolated-Elements Scaffold Crucible */}
      {activeTab === 'scaffold' && (
        <div className="space-y-6">
          <Panel className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-strong">
                  {t('m1.interactivity.scaffold.title')}
                </h3>
                <p className="text-xs text-tertiary">
                  {t('m1.interactivity.scaffold.body')}
                </p>
              </div>
              <Badge tone="accent">
                {t('m1.interactivity.scaffold.current', {
                  phase: t(`m1.interactivity.phase.${PHASE_KEY[currentPhase]}`),
                })}
              </Badge>
            </div>

            {/* Phase 1: Isolated Elements */}
            {currentPhase === 'isolated_elements' && (
              <div className="space-y-4">
                <div className="rounded-lg bg-sky-500/10 border border-sky-500/20 p-3 text-xs text-status-info-text dark:text-status-info-text">
                  <strong>{t('m1.interactivity.phase1.goal')}</strong> {t('m1.interactivity.phase1.body')}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {suite.elements.map((el) => {
                    const isAnswered = isolatedAnswers[el.id] !== undefined
                    const isCorrect = isolatedAnswers[el.id] ?? false
                    const options = [el.correctSolution, ...el.distractorSolutions].sort()

                    return (
                      <div key={el.id} className="panel-inset p-4 space-y-3 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-strong">{el.label}</span>
                          {isAnswered && (
                            <Badge tone={isCorrect ? 'success' : 'danger'}>
                              {isCorrect
                                ? t('m1.interactivity.mastered')
                                : t('m1.interactivity.needsReview')}
                            </Badge>
                          )}
                        </div>

                        <p className="text-tertiary">{el.testPrompt}</p>

                        <div className="space-y-1.5 pt-1">
                          {options.map((opt, oIdx) => (
                            <button
                              key={oIdx}
                              type="button"
                              onClick={() =>
                                handleIsolatedAnswer(el.id, opt === el.correctSolution)
                              }
                              className={`w-full text-start rounded-md px-3 py-2 text-xs transition-colors border ${
                                isAnswered && opt === el.correctSolution
                                  ? 'bg-emerald-500/15 border-emerald-500/40 text-status-success-text dark:text-status-success-text font-medium'
                                  : 'bg-neutral-100/40 dark:bg-(--hub-panel-2)/40 border-neutral-200/60 dark:border-(--hub-border)/60 text-tertiary hover:text-strong bg-neutral-100/80 dark:bg-(--hub-panel-2)/80'
                              }`}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Phase 2: Pairwise Coupling */}
            {currentPhase === 'pairwise_coupling' && (
              <div className="space-y-4">
                <div className="rounded-lg bg-amber-500/10 border border-amber-500/20 p-3 text-xs text-status-warning-text dark:text-status-warning-text">
                  <strong>{t('m1.interactivity.phase2.goal')}</strong> {t('m1.interactivity.phase2.body')}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {suite.edges.map((edge) => {
                    const key = `${edge.sourceElementId}->${edge.targetElementId}`
                    const isAnswered = pairwiseAnswers[key] !== undefined
                    const isCorrect = pairwiseAnswers[key] ?? false
                    const options = [edge.correctCouplingAnswer, ...edge.distractorAnswers].sort()

                    return (
                      <div key={key} className="panel-inset p-4 space-y-3 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-strong">
                            {edge.sourceElementId} ↔ {edge.targetElementId}
                          </span>
                          {isAnswered && (
                            <Badge tone={isCorrect ? 'success' : 'danger'}>
                              {isCorrect
                                ? t('m1.interactivity.coupled')
                                : t('m1.interactivity.review')}
                            </Badge>
                          )}
                        </div>

                        <p className="text-tertiary">{edge.diagnosticQuestion}</p>

                        <div className="space-y-1.5 pt-1">
                          {options.map((opt, oIdx) => (
                            <button
                              key={oIdx}
                              type="button"
                              onClick={() =>
                                handlePairwiseAnswer(key, opt === edge.correctCouplingAnswer)
                              }
                              className={`w-full text-start rounded-md px-3 py-2 text-xs transition-colors border ${
                                isAnswered && opt === edge.correctCouplingAnswer
                                  ? 'bg-emerald-500/15 border-emerald-500/40 text-status-success-text dark:text-status-success-text font-medium'
                                  : 'bg-neutral-100/40 dark:bg-(--hub-panel-2)/40 border-neutral-200/60 dark:border-(--hub-border)/60 text-tertiary hover:text-strong bg-neutral-100/80 dark:bg-(--hub-panel-2)/80'
                              }`}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Phase 3: Systemic Synthesis */}
            {currentPhase === 'systemic_synthesis' && (
              <div className="space-y-4">
                <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/20 p-3 text-xs text-status-success-text dark:text-status-success-text">
                  <strong>{t('m1.interactivity.phase3.goal')}</strong> {t('m1.interactivity.phase3.body')}
                </div>

                <div className="space-y-4">
                  {suite.cascadeScenarios.map((scen) => {
                    const isAnswered = systemicAnswers[scen.id] !== undefined
                    const isCorrect = systemicAnswers[scen.id] ?? false

                    return (
                      <div key={scen.id} className="panel-inset p-5 space-y-4 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-strong text-sm">
                            {t('m1.interactivity.challenge', {
                              name: scen.id.replace('scenario_', '').replace(/_/g, ' '),
                            })}
                          </span>
                          {isAnswered && (
                            <Badge tone={isCorrect ? 'success' : 'danger'}>
                              {isCorrect
                                ? t('m1.interactivity.synthesized')
                                : t('m1.interactivity.needsAnalysis')}
                            </Badge>
                          )}
                        </div>

                        <div className="rounded-md bg-neutral-100/40 dark:bg-(--hub-panel-2)/40 p-3 space-y-1.5">
                          <span className="font-medium text-strong block">
                            {t('m1.interactivity.context')}
                          </span>
                          <p className="text-tertiary">{scen.perturbationDescription}</p>
                          <span className="font-medium text-strong block pt-1">
                            {scen.synthesisChallenge}
                          </span>
                        </div>

                        <div className="space-y-2">
                          {scen.options.map((opt, oIdx) => (
                            <button
                              key={oIdx}
                              type="button"
                              onClick={() => handleSystemicAnswer(scen.id, opt.isCorrect)}
                              className={`w-full text-start rounded-md px-3.5 py-2.5 text-xs transition-colors border ${
                                isAnswered && opt.isCorrect
                                  ? 'bg-emerald-500/15 border-emerald-500/40 text-status-success-text dark:text-status-success-text font-medium'
                                  : 'bg-neutral-100/40 dark:bg-(--hub-panel-2)/40 border-neutral-200/60 dark:border-(--hub-border)/60 text-tertiary hover:text-strong bg-neutral-100/80 dark:bg-(--hub-panel-2)/80'
                              }`}
                            >
                              {opt.text}
                            </button>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </Panel>
        </div>
      )}

      {/* TAB 3: Paas (1992) Instructional Efficiency Diagnostic */}
      {activeTab === 'efficiency' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Panel className="p-5 space-y-5">
            <div>
              <h3 className="text-base font-semibold text-strong">
                {t('m1.interactivity.eff.title')}
              </h3>
              <p className="text-xs text-tertiary">
                {t('m1.interactivity.eff.body')}
              </p>
            </div>

            {/* Mental Effort Slider */}
            <div className="space-y-2 text-xs">
              <div className="flex justify-between font-medium">
                <span className="text-strong">{t('m1.interactivity.eff.effort')}</span>
                <span className="text-ac-text font-bold">{mentalEffortScore} / 9</span>
              </div>
              <input
                type="range"
                min="1"
                max="9"
                step="1"
                value={mentalEffortScore}
                onChange={(e) => setMentalEffortScore(Number(e.target.value))}
                className="w-full accent-primary cursor-pointer"
              />
              <div className="flex justify-between text-10 text-tertiary">
                <span>{t('m1.interactivity.eff.effort1')}</span>
                <span>{t('m1.interactivity.eff.effort5')}</span>
                <span>{t('m1.interactivity.eff.effort9')}</span>
              </div>
            </div>

            {/* Performance Slider */}
            <div className="space-y-2 text-xs">
              <div className="flex justify-between font-medium">
                <span className="text-strong">{t('m1.interactivity.eff.performance')}</span>
                <span className="text-status-success-text font-bold">{performanceScore}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                value={performanceScore}
                onChange={(e) => setPerformanceScore(Number(e.target.value))}
                className="w-full accent-(--ac-strong) cursor-pointer"
              />
              <div className="flex justify-between text-10 text-tertiary">
                <span>{t('m1.interactivity.eff.perf0')}</span>
                <span>{t('m1.interactivity.eff.perf50')}</span>
                <span>{t('m1.interactivity.eff.perf100')}</span>
              </div>
            </div>

            {/* Calculated Values */}
            <div className="panel-inset p-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-tertiary">{t('m1.interactivity.eff.zEffort')}</span>
                <span className="font-semibold text-strong">{efficiency.zEffort}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-tertiary">{t('m1.interactivity.eff.zPerformance')}</span>
                <span className="font-semibold text-strong">{efficiency.zPerformance}</span>
              </div>
              <div className="flex justify-between border-t border-neutral-200/60 dark:border-(--hub-border)/60 pt-2 font-bold">
                <span className="text-strong">{t('m1.interactivity.eff.efficiency')}</span>
                <span
                  className={
                    efficiency.efficiency >= 0.5 ? 'text-status-success-text' : 'text-danger-text'
                  }
                >
                  <bdi dir="ltr">
                    {efficiency.efficiency > 0
                      ? `+${efficiency.efficiency.toFixed(2)}`
                      : efficiency.efficiency.toFixed(2)}
                  </bdi>
                </span>
              </div>
            </div>
          </Panel>

          {/* Diagnostic Guidance Panel */}
          <Panel className="p-5 space-y-4">
            <h3 className="text-base font-semibold text-strong flex items-center gap-2">
              <Activity className="h-4 w-4 text-ac-text" />
              {t('m1.interactivity.diag.title')}
            </h3>

            <div className="panel-inset p-4 space-y-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-tertiary">{t('m1.interactivity.diag.state')}</span>
                <Badge
                  tone={
                    efficiency.classification === 'optimal_automation'
                      ? 'success'
                      : efficiency.classification === 'cognitive_overload'
                        ? 'danger'
                        : 'accent'
                  }
                >
                  {t(`m1.interactivity.class.${CLASS_KEY[efficiency.classification]}`)}
                </Badge>
              </div>

              {efficiency.classification === 'optimal_automation' && (
                <p className="text-tertiary">
                  <strong>{t('m1.interactivity.diag.optimal.label')}</strong>{' '}
                  {t('m1.interactivity.diag.optimal.body')}
                </p>
              )}
              {efficiency.classification === 'cognitive_overload' && (
                <p className="text-danger-text">
                  <strong>{t('m1.interactivity.diag.overload.label')}</strong>{' '}
                  {t('m1.interactivity.diag.overload.head')}{' '}
                  <strong>{t('m1.interactivity.diag.overload.phase')}</strong>{' '}
                  {t('m1.interactivity.diag.overload.tail')}
                </p>
              )}
              {efficiency.classification === 'under_engaged' && (
                <p className="text-status-warning-text">
                  <strong>{t('m1.interactivity.diag.under.label')}</strong>{' '}
                  {t('m1.interactivity.diag.under.body')}
                </p>
              )}
              {efficiency.classification === 'effortful_mastery' && (
                <p className="text-status-info-text">
                  <strong>{t('m1.interactivity.diag.effortful.label')}</strong>{' '}
                  {t('m1.interactivity.diag.effortful.body')}
                </p>
              )}
              {efficiency.classification === 'efficient_learning' && (
                <p className="text-tertiary">
                  <strong>{t('m1.interactivity.diag.efficient.label')}</strong>{' '}
                  {t('m1.interactivity.diag.efficient.body')}
                </p>
              )}
            </div>

            <div className="border-t border-neutral-200/60 dark:border-(--hub-border)/60 pt-3 text-xs text-tertiary space-y-1">
              <span className="font-semibold text-strong block">
                {t('m1.interactivity.diag.reference')}
              </span>
              <p>
                Paas, F. G. (1992). Training strategies for attaining transfer of problem-solving
                skill in statistics: A cognitive-load approach.{' '}
                <em>Journal of Educational Psychology</em>, 84(4), 429.
              </p>
            </div>
          </Panel>
        </div>
      )}

      {/* TAB 4: FSRS Decomposed Cards Deck */}
      {activeTab === 'deck' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-strong">
                {t('m1.interactivity.deck.title', { count: exportedCards.length })}
              </h3>
              <p className="text-xs text-tertiary">
                {t('m1.interactivity.deck.body')}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Button variant="ghost" onClick={handleCopyDeck}>
                <Copy className="h-4 w-4 me-1.5" />
                {t('m1.interactivity.deck.copy')}
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {exportedCards.map((card) => (
              <div
                key={card.id}
                className="panel-inset p-4 space-y-3 text-xs flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Badge
                      tone={
                        card.cardType === 'isolated_element'
                          ? 'neutral'
                          : card.cardType === 'pairwise_coupling'
                            ? 'accent'
                            : 'success'
                      }
                    >
                      {card.cardType.replace('_', ' ')}
                    </Badge>
                    <span className="font-bold text-strong">
                      S₀ ×{card.recommendedStabilityMultiplier.toFixed(2)}
                    </span>
                  </div>

                  <p className="font-medium text-strong whitespace-pre-line">{card.prompt}</p>
                </div>

                <div className="pt-2 border-t border-neutral-200/40 dark:border-(--hub-border)/40 text-tertiary space-y-1">
                  <span className="font-semibold text-strong block">
                    {t('m1.interactivity.deck.solution')}
                  </span>
                  <p className="whitespace-pre-line text-11">{card.solution}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </MotionSurface>
  )
}

function CpuIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect width="16" height="16" x="4" y="4" rx="2" />
      <rect width="6" height="6" x="9" y="9" rx="1" />
      <path d="M15 2v2" />
      <path d="M15 20v2" />
      <path d="M2 15h2" />
      <path d="M2 9h2" />
      <path d="M20 15h2" />
      <path d="M20 9h2" />
      <path d="M9 2v2" />
      <path d="M9 20v2" />
    </svg>
  )
}
