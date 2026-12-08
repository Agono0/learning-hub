'use client'
import { useStoredSetting } from '@/lib/settings-store'
/**
 * Learning HUB — Multi-Representational Fluency & Representational Competence Studio
 *
 * Grounded in:
 * - Shaaron Ainsworth (1999, 2006): DeFT (Design, Functions, Tasks) framework for Multiple External Representations (MERs).
 * - Richard Lesh, Thomas Post, & Merlyn Behr (1987): Lesh Translation Model across 5 mathematical modes.
 * - Robert L. Goldstone & Ji Y. Son (2005): Concreteness fading and grounded conceptual transfer.
 */

import React, { useEffect, useMemo, useState } from 'react'
import {
  CALIBRATED_REPRESENTATIONAL_PROBLEMS,
  CANONICAL_MODALITY_CATALOG,
  type CrossModalMappingChallenge,
  type RepresentationModality,
  type RepresentationalProblem,
  type RepresentationalSessionMetrics,
  calculateCrossModalCoherenceScore,
  calculateRepresentationalCoordinationGap,
  calculateRepresentationalFluencyIndex,
  generateFSRSTranslationDeck,
} from '@learning-hub/core/representation'
import { Badge, Button, Panel } from '@/ui'
import { RepresentationalFluencyHUD } from '@/ui/RepresentationalFluencyHUD'
import { getSharedAudioContext } from '@/lib/audio-graph'
import { apiSend } from '@/lib/transport'
import { hapticHeavy, hapticLight, hapticMedium } from '../platform/haptics'
import { ArrowRight, Check, ChevronRight, Copy, Lightbulb, X } from 'lucide-react'
import { MotionSurface } from '@/motion'
import '@/ui/lane-catalogs/subsets/src-components--s4-ar-studios'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l10c-studios'

type StudioView = 'multimodal_explorer' | 'translation_crucible' | 'fsrs_deck'

export function RepresentationalFluencyStudio() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)

  const [selectedProblemId, setSelectedProblemId] = useState<string>('shannon_information_entropy')
  const [view, setView] = useState<StudioView>('multimodal_explorer')
  const [primaryModality, setPrimaryModality] = useState<RepresentationModality>('symbolic_formal')
  const [secondaryModality, setSecondaryModality] =
    useState<RepresentationModality>('concrete_physical')
  const [isDualCompareActive, setIsDualCompareActive] = useState<boolean>(true)

  // Problem definition
  const problem: RepresentationalProblem = useMemo(() => {
    return (
      CALIBRATED_REPRESENTATIONAL_PROBLEMS.find((p) => p.id === selectedProblemId) ??
      CALIBRATED_REPRESENTATIONAL_PROBLEMS[0]
    )
  }, [selectedProblemId])

  // Session telemetry tracking
  const [exploredModalities, setExploredModalities] = useState<RepresentationModality[]>([
    'symbolic_formal',
    'concrete_physical',
  ])
  const [completedChallengeIds, setCompletedChallengeIds] = useState<string[]>([])
  const [correctChallengeIds, setCorrectChallengeIds] = useState<string[]>([])
  const [selectedOptionByChallenge, setSelectedOptionByChallenge] = useState<
    Record<string, string>
  >({})
  const [translationStartMs, setTranslationStartMs] = useState<number>(Date.now())
  const [latencyHistoryMs, setLatencyHistoryMs] = useState<number[]>([4200])

  // Clipboard copy state
  const [isDeckCopied, setIsDeckCopied] = useState<boolean>(false)
  const [deckSaveState, setDeckSaveState] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle')

  // Reset when problem changes
  useEffect(() => {
    setView('multimodal_explorer')
    setPrimaryModality('symbolic_formal')
    setSecondaryModality('concrete_physical')
    setIsDualCompareActive(true)
    setExploredModalities(['symbolic_formal', 'concrete_physical'])
    setCompletedChallengeIds([])
    setCorrectChallengeIds([])
    setSelectedOptionByChallenge({})
    setTranslationStartMs(Date.now())
    setLatencyHistoryMs([4200])
    setIsDeckCopied(false)
  }, [selectedProblemId])

  // Tone generation helper
  const playTone = (freq: number, type: OscillatorType = 'sine', duration: number = 0.15) => {
    void getSharedAudioContext()
      .then((ctx) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = type
        osc.frequency.setValueAtTime(freq, ctx.currentTime)
        gain.gain.setValueAtTime(0.08, ctx.currentTime)
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration)
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start()
        osc.stop(ctx.currentTime + duration)
      })
      .catch(() => {})
  }

  // Handle modality exploration tracking
  const handleSelectPrimaryModality = (mod: RepresentationModality) => {
    setPrimaryModality(mod)
    if (!exploredModalities.includes(mod)) {
      setExploredModalities((prev) => [...prev, mod])
    }
    hapticLight()
    playTone(493.88, 'sine', 0.1)
  }

  const handleSelectSecondaryModality = (mod: RepresentationModality) => {
    setSecondaryModality(mod)
    if (!exploredModalities.includes(mod)) {
      setExploredModalities((prev) => [...prev, mod])
    }
    hapticLight()
    playTone(554.37, 'sine', 0.1)
  }

  // Average translation latency
  const avgLatency = useMemo(() => {
    if (latencyHistoryMs.length === 0) return 4000
    const sum = latencyHistoryMs.reduce((acc, v) => acc + v, 0)
    return Math.round(sum / latencyHistoryMs.length)
  }, [latencyHistoryMs])

  // Compute live metrics
  const metrics: RepresentationalSessionMetrics = useMemo(() => {
    const gap = calculateRepresentationalCoordinationGap({
      totalChallenges: problem.translationChallenges.length,
      correctChallenges: correctChallengeIds.length,
      exploredModalitiesCount: exploredModalities.length,
    })

    const coherence = calculateCrossModalCoherenceScore({
      totalChallenges: problem.translationChallenges.length,
      correctChallenges: correctChallengeIds.length,
      averageTranslationLatencyMs: avgLatency,
    })

    const fluencyIndex = calculateRepresentationalFluencyIndex({
      totalChallenges: problem.translationChallenges.length,
      correctChallenges: correctChallengeIds.length,
      exploredModalitiesCount: exploredModalities.length,
      crossModalCoherenceScore: coherence,
      representationalCoordinationGap: gap,
    })

    return {
      problemId: problem.id,
      exploredModalities,
      completedChallengeIds,
      correctChallengeIds,
      averageTranslationLatencyMs: avgLatency,
      representationalCoordinationGap: gap,
      crossModalCoherenceScore: coherence,
      representationalFluencyIndex: fluencyIndex,
    }
  }, [problem, correctChallengeIds, exploredModalities, completedChallengeIds, avgLatency])

  // Generated FSRS Deck
  const translationDeck = useMemo(() => {
    return generateFSRSTranslationDeck(problem)
  }, [problem])

  // Save the generated cards into the review deck (idempotent on the server)
  const handleAddToDeck = async () => {
    setDeckSaveState('saving')
    try {
      await apiSend('/api/representations/translation-deck', 'POST', { problemId: problem.id })
      setDeckSaveState('saved')
    } catch {
      setDeckSaveState('failed')
    }
  }

  // Handle translation answer submission
  const handleAnswerChallenge = (challenge: CrossModalMappingChallenge, option: string) => {
    if (completedChallengeIds.includes(challenge.id)) return

    const latency = Math.max(1200, Date.now() - translationStartMs)
    setLatencyHistoryMs((prev) => [...prev, latency])
    setCompletedChallengeIds((prev) => [...prev, challenge.id])
    setSelectedOptionByChallenge((prev) => ({ ...prev, [challenge.id]: option }))

    const isCorrect = option === challenge.correctTargetElement
    if (isCorrect) {
      setCorrectChallengeIds((prev) => [...prev, challenge.id])
      playTone(659.25, 'sine', 0.25)
      hapticMedium()
    } else {
      playTone(293.66, 'sawtooth', 0.2)
      hapticHeavy()
    }

    setTranslationStartMs(Date.now())
  }

  // Handle Copy Deck
  const handleCopyDeck = () => {
    const text = translationDeck
      .map(
        (c, i) =>
          `Card ${i + 1} [${c.sourceModality} ➔ ${c.targetModality} (${c.deftFunction})]:\n${c.prompt}\n\n${c.answer}\n\nRule: ${c.isomorphismRule}\n`,
      )
      .join('\n---\n\n')

    navigator.clipboard
      ?.writeText(text)
      .then(() => {
        setIsDeckCopied(true)
        hapticLight()
        setTimeout(() => setIsDeckCopied(false), 2500)
      })
      .catch(() => {})
  }

  const primaryArtifact = problem.artifacts[primaryModality]
  const secondaryArtifact = problem.artifacts[secondaryModality]

  return (
    <MotionSurface
      id="studio.representational-fluency"
      className="space-y-6 max-w-6xl mx-auto pb-12"
    >
      {/* Header & Problem Selector */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span dir="auto" className="text-xs font-bold uppercase tracking-wider text-secondary">
              {t('studios.repr.multi_representational_fluency_studio')}
            </span>
            <Badge tone="accent">{t('studios.repr.ainsworth_deft_lesh_5')}</Badge>
          </div>
          <h1 dir="auto" className="text-2xl font-bold text-strong tracking-tight">
            {t('studios.repr.cross_modal_representational_competence')}
          </h1>
          <p dir="auto" className="text-sm text-secondary mt-1">
            {t('studios.repr.bridge_abstract_formalisms_with')}
          </p>
        </div>

        {/* Problem Selector Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
          {CALIBRATED_REPRESENTATIONAL_PROBLEMS.map((pr) => (
            <button
              key={pr.id}
              type="button"
              onClick={() => setSelectedProblemId(pr.id)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] border ${
                pr.id === selectedProblemId
                  ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40 text-status-info-text dark:text-status-info-text shadow-xs'
                  : 'border-neutral-200 dark:border-(--hub-border) bg-(--glass-bg) text-secondary hover:text-strong'
              }`}
            >
              {pr.domain === 'information_theory' && 'Shannon Entropy'}
              {pr.domain === 'state_estimation' && 'Kalman Filter'}
              {pr.domain === 'signal_processing' && 'Fourier Transform'}
              {pr.domain === 'deep_learning' && 'Backpropagation'}
            </button>
          ))}
        </div>
      </div>

      {/* Real-Time Representational Fluency HUD */}
      <RepresentationalFluencyHUD
        activeModality={primaryModality}
        metrics={metrics}
        problemTitle={problem.title}
        onModalitySelect={(mod) => handleSelectPrimaryModality(mod)}
      />

      {/* Studio View Navigation Tabs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => setView('multimodal_explorer')}
          className={`p-3 rounded-xl border text-start transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
            view === 'multimodal_explorer'
              ? 'border-sky-500 bg-sky-50/40 dark:bg-sky-950/20 ring-1 ring-sky-500/40'
              : 'border-neutral-200 dark:border-(--hub-border) bg-(--glass-bg)'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-bold text-strong mb-1">
            <span dir="auto">{t('studios.repr.1_multi_modal_explorer')}</span>
            <span dir="auto" className="text-10 text-status-info-text dark:text-status-info-text">
              {exploredModalities.length}/5 Explored
            </span>
          </div>
          <p dir="auto" className="text-11 text-secondary">
            {t('studios.repr.ainsworth_complementary_views')}
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setView('translation_crucible')
            setTranslationStartMs(Date.now())
          }}
          className={`p-3 rounded-xl border text-start transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
            view === 'translation_crucible'
              ? 'border-violet-500 bg-violet-50/40 dark:bg-violet-950/20 ring-1 ring-violet-500/40'
              : 'border-neutral-200 dark:border-(--hub-border) bg-(--glass-bg)'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-bold text-strong mb-1">
            <span dir="auto">{t('studios.repr.2_translation_crucible')}</span>
            <span dir="auto" className="text-10 text-ac-text dark:text-ac-text">
              <bdi dir="ltr">
                {correctChallengeIds.length}/{problem.translationChallenges.length}
              </bdi>{' '}
              Solved
            </span>
          </div>
          <p dir="auto" className="text-11 text-secondary">
            {t('studios.repr.lesh_cross_modal_isomorphisms')}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setView('fsrs_deck')}
          className={`p-3 rounded-xl border text-start transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
            view === 'fsrs_deck'
              ? 'border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/20 ring-1 ring-emerald-500/40'
              : 'border-neutral-200 dark:border-(--hub-border) bg-(--glass-bg)'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-bold text-strong mb-1">
            <span dir="auto">{t('studios.repr.3_fsrs_translation_deck')}</span>
            <Badge tone="success">
              {t('studios.repr.cardsCount', { count: translationDeck.length })}
            </Badge>
          </div>
          <p dir="auto" className="text-11 text-secondary">
            {t('studios.repr.spaced_isomorphism_practice')}
          </p>
        </button>
      </div>

      {/* View 1: Multi-Modal Explorer */}
      {view === 'multimodal_explorer' && (
        <Panel className="p-5 sm:p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-200 dark:border-(--hub-border) pb-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Badge tone="accent">{t('studios.repr.shaaron_ainsworth_2006')}</Badge>
                <span dir="auto" className="text-xs text-secondary">
                  {t('studios.repr.deft_cognitive_coordination')}
                </span>
              </div>
              <h2 dir="auto" className="text-lg font-bold text-strong">
                {problem.title}
              </h2>
              <p dir="auto" className="text-xs text-secondary mt-1 max-w-2xl">
                {t('studios.repr.coreInvariant')}{' '}
                <strong dir="auto" className="text-strong">
                  {problem.coreInvariancePrinciple}
                </strong>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 max-w-full">
              <Button
                variant="secondary"
                onClick={() => setIsDualCompareActive(!isDualCompareActive)}
              >
                {isDualCompareActive ? t('studios.repr.action_9') : t('studios.repr.action_10')}
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  setView('translation_crucible')
                  setTranslationStartMs(Date.now())
                }}
              >
                {t('studios.repr.action_1')}
                <ChevronRight className="w-4 h-4 ms-1 inline rtl:-scale-x-100" />
              </Button>
            </div>
          </div>

          {/* Primary & Secondary Modality Switchers */}
          <div className="panel-inset flex flex-wrap items-center justify-between gap-4 p-3">
            <div className="flex flex-wrap items-center gap-2 max-w-full">
              <span dir="auto" className="text-xs font-semibold text-secondary">
                {t('studios.repr.primary_modality')}
              </span>
              <div className="flex flex-wrap items-center gap-1 max-w-full">
                {(Object.keys(CANONICAL_MODALITY_CATALOG) as RepresentationModality[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => handleSelectPrimaryModality(m)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
                      primaryModality === m
                        ? 'bg-sky-700 text-white shadow-xs'
                        : 'bg-(--glass-bg) text-secondary hover:text-strong border border-neutral-200 dark:border-(--hub-border)'
                    }`}
                  >
                    {CANONICAL_MODALITY_CATALOG[m].leshEquivalent}
                  </button>
                ))}
              </div>
            </div>

            {isDualCompareActive && (
              <div className="flex flex-wrap items-center gap-2 max-w-full">
                <span dir="auto" className="text-xs font-semibold text-secondary">
                  {t('studios.repr.contrast_with')}
                </span>
                <div className="flex flex-wrap items-center gap-1 max-w-full">
                  {(Object.keys(CANONICAL_MODALITY_CATALOG) as RepresentationModality[]).map(
                    (m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => handleSelectSecondaryModality(m)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
                          secondaryModality === m
                            ? 'bg-violet-600 text-white shadow-xs'
                            : 'bg-(--glass-bg) text-secondary hover:text-strong border border-neutral-200 dark:border-(--hub-border)'
                        }`}
                      >
                        {CANONICAL_MODALITY_CATALOG[m].leshEquivalent}
                      </button>
                    ),
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Side-by-Side Modality Artifact Presentation */}
          <div
            className={`grid gap-5 ${
              isDualCompareActive ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
            }`}
          >
            {/* Primary Modality Artifact */}
            <div className="panel p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-neutral-200 dark:border-(--hub-border) pb-3">
                <div className="flex items-center gap-2">
                  <Badge tone="accent">
                    {t('s4m.reprfluency.primary', {
                      label: CANONICAL_MODALITY_CATALOG[primaryModality].label,
                    })}
                  </Badge>
                </div>
                <span dir="auto" className="text-11 text-tertiary">
                  {t('s4m.reprfluency.lesh', {
                    mode: CANONICAL_MODALITY_CATALOG[primaryModality].leshEquivalent,
                  })}
                </span>
              </div>

              <div>
                <h3 dir="auto" className="text-sm font-bold text-strong mb-2">
                  {primaryArtifact.title}
                </h3>
                <div className="panel-inset p-3.5 font-mono text-xs whitespace-pre-wrap leading-relaxed text-strong overflow-x-auto">
                  {primaryArtifact.content}
                </div>
              </div>

              {/* Key Elements & Affordance Breakdown */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-strong">
                  {t('studios.repr.constituent_invariants')}
                </div>
                <div className="space-y-1">
                  {primaryArtifact.keyElements.map((elem, idx) => (
                    <div key={idx} className="text-xs text-secondary flex items-start gap-1.5">
                      <span dir="auto" className="text-status-info-text font-bold">
                        •
                      </span>
                      <span dir="auto">{elem}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 text-xs">
                <div className="p-2.5 rounded-lg bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/30">
                  <div className="font-bold text-emerald-800 dark:text-status-success-text mb-0.5">
                    {t('studios.repr.cognitive_affordance')}
                  </div>
                  <div className="text-secondary">{primaryArtifact.cognitiveAffordance}</div>
                </div>

                <div className="p-2.5 rounded-lg bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/30">
                  <div className="font-bold text-rose-800 dark:text-danger-text mb-0.5">
                    {t('studios.repr.cognitive_limitation')}
                  </div>
                  <div className="text-secondary">{primaryArtifact.cognitiveLimitation}</div>
                </div>
              </div>
            </div>

            {/* Secondary Modality Artifact (If Dual Mode Active) */}
            {isDualCompareActive && (
              <div className="panel p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-neutral-200 dark:border-(--hub-border) pb-3">
                  <div className="flex items-center gap-2">
                    <Badge tone="violet">
                      {t('s4m.reprfluency.contrast', {
                        label: CANONICAL_MODALITY_CATALOG[secondaryModality].label,
                      })}
                    </Badge>
                  </div>
                  <span dir="auto" className="text-11 text-tertiary">
                    {t('s4m.reprfluency.lesh', {
                      mode: CANONICAL_MODALITY_CATALOG[secondaryModality].leshEquivalent,
                    })}
                  </span>
                </div>

                <div>
                  <h3 dir="auto" className="text-sm font-bold text-strong mb-2">
                    {secondaryArtifact.title}
                  </h3>
                  <div className="panel-inset p-3.5 font-mono text-xs whitespace-pre-wrap leading-relaxed text-strong overflow-x-auto">
                    {secondaryArtifact.content}
                  </div>
                </div>

                {/* Key Elements & Affordance Breakdown */}
                <div className="space-y-2">
                  <div className="text-xs font-bold text-strong">
                    {t('studios.repr.constituent_invariants')}
                  </div>
                  <div className="space-y-1">
                    {secondaryArtifact.keyElements.map((elem, idx) => (
                      <div key={idx} className="text-xs text-secondary flex items-start gap-1.5">
                        <span dir="auto" className="text-ac-text font-bold">
                          •
                        </span>
                        <span dir="auto">{elem}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 text-xs">
                  <div className="p-2.5 rounded-lg bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/30">
                    <div className="font-bold text-emerald-800 dark:text-status-success-text mb-0.5">
                      {t('studios.repr.cognitive_affordance')}
                    </div>
                    <div className="text-secondary">{secondaryArtifact.cognitiveAffordance}</div>
                  </div>

                  <div className="p-2.5 rounded-lg bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/30">
                    <div className="font-bold text-rose-800 dark:text-danger-text mb-0.5">
                      {t('studios.repr.cognitive_limitation')}
                    </div>
                    <div className="text-secondary">{secondaryArtifact.cognitiveLimitation}</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </Panel>
      )}

      {/* View 2: Translation Crucible */}
      {view === 'translation_crucible' && (
        <Panel className="p-5 sm:p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-200 dark:border-(--hub-border) pb-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Badge tone="violet">{t('studios.repr.richard_lesh_1987')}</Badge>
                <span dir="auto" className="text-xs text-secondary">
                  {t('s4m.reprfluency.challenges.title', {
                    done: correctChallengeIds.length,
                    total: problem.translationChallenges.length,
                  })}
                </span>
              </div>
              <h2 dir="auto" className="text-lg font-bold text-strong">
                {t('studios.repr.representational_translation_crucible')}
              </h2>
              <p dir="auto" className="text-xs text-secondary mt-1">
                {t('studios.repr.map_structural_components_between')}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 max-w-full">
              <Button variant="secondary" onClick={() => setView('multimodal_explorer')}>
                {t('studios.repr.back_to_explorer')}
              </Button>
              <Button variant="primary" onClick={() => setView('fsrs_deck')}>
                {t('studios.repr.view_translation_deck')}
                <ChevronRight className="w-4 h-4 ms-1 inline rtl:-scale-x-100" />
              </Button>
            </div>
          </div>

          <div className="space-y-5">
            {problem.translationChallenges.map((challenge, idx) => {
              const isCompleted = completedChallengeIds.includes(challenge.id)
              const selectedOpt = selectedOptionByChallenge[challenge.id]
              const isCorrect = selectedOpt === challenge.correctTargetElement
              const src = CANONICAL_MODALITY_CATALOG[challenge.sourceModality]
              const tgt = CANONICAL_MODALITY_CATALOG[challenge.targetModality]

              return (
                <div
                  key={challenge.id}
                  className={`p-5 rounded-2xl border transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
                    isCompleted
                      ? isCorrect
                        ? 'border-emerald-500/50 bg-emerald-50/20 dark:bg-emerald-950/10'
                        : 'border-rose-500/50 bg-rose-50/20 dark:bg-rose-950/10'
                      : 'border-neutral-200 dark:border-(--hub-border) bg-neutral-50 dark:bg-(--hub-panel-2)'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      <span dir="auto" className="text-xs font-bold text-strong">
                        {t('s4m.reprfluency.challenge.number', { number: idx + 1 })}
                      </span>
                      <Badge tone="accent">
                        {src.label} ➔ {tgt.label}
                      </Badge>
                      <Badge tone="neutral">
                        {t('s4m.reprfluency.challenge.deft', { mode: challenge.deftFunction })}
                      </Badge>
                    </div>

                    <span dir="auto" className="text-11 text-tertiary">
                      {t('studios.repr.concretenessStep')}{' '}
                      <strong dir="auto">{challenge.goldstoneFadingStep.replace(/_/g, ' ')}</strong>
                    </span>
                  </div>

                  <p dir="auto" className="text-xs font-semibold text-strong mb-3 leading-relaxed">
                    {challenge.prompt}
                  </p>

                  <div className="panel-inset p-3 mb-4 text-xs">
                    <strong dir="auto" className="text-secondary font-medium">
                      {t('studios.repr.sourceElement')}{' '}
                    </strong>
                    <span dir="auto" className="text-strong font-semibold">
                      {challenge.sourceElement}
                    </span>
                  </div>

                  {/* Multiple Choice Target Options */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {challenge.targetElementOptions.map((opt, optIdx) => {
                      const isThisSelected = selectedOpt === opt
                      return (
                        <button
                          key={optIdx}
                          type="button"
                          disabled={isCompleted}
                          onClick={() => handleAnswerChallenge(challenge, opt)}
                          className={`p-3 rounded-xl border text-start text-xs font-medium transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
                            isCompleted
                              ? opt === challenge.correctTargetElement
                                ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-bold'
                                : isThisSelected
                                  ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200'
                                  : 'border-neutral-200 dark:border-(--hub-border) bg-(--glass-bg) text-tertiary opacity-50'
                              : 'border-neutral-200 dark:border-(--hub-border) bg-(--glass-bg) text-secondary hover:border-sky-500 hover:text-strong'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span dir="auto">{opt}</span>
                            {isCompleted && opt === challenge.correctTargetElement && (
                              <Check className="w-4 h-4 text-status-success-text shrink-0" />
                            )}
                            {isCompleted && isThisSelected && !isCorrect && (
                              <X className="w-4 h-4 text-danger-text shrink-0" />
                            )}
                          </div>
                        </button>
                      )
                    })}
                  </div>

                  {/* Structural Explanation & Isomorphism Rule Reveal */}
                  {isCompleted && (
                    <div className="panel-inset mt-4 p-4 text-xs space-y-1.5">
                      <div className="flex items-center gap-1.5 font-bold text-strong">
                        <Lightbulb className="w-4 h-4 text-status-info-text" />
                        {t('studios.repr.ainsworth_structural_translation_isomorphism')}
                      </div>
                      <p dir="auto" className="text-secondary leading-relaxed">
                        {challenge.structuralMappingExplanation}
                      </p>
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          {/* Deep Synthesis Banner */}
          <div className="p-4 rounded-xl bg-sky-50/50 dark:bg-sky-950/20 border border-sky-200 dark:border-sky-900/30 text-xs text-secondary leading-relaxed space-y-1">
            <div className="font-bold text-strong text-sky-900 dark:text-status-info-text">
              {t('studios.repr.goldstone_son_2005_concreteness')}
            </div>
            <p dir="auto">{problem.deepSynthesisSynthesis}</p>
          </div>
        </Panel>
      )}

      {/* View 3: FSRS Translation Deck */}
      {view === 'fsrs_deck' && (
        <Panel className="p-5 sm:p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-200 dark:border-(--hub-border) pb-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Badge tone="success">{t('studios.repr.fsrs_6_cross_modal')}</Badge>
                <span dir="auto" className="text-xs text-secondary">
                  {t('s4m.reprfluency.deck.title', { count: translationDeck.length })}
                </span>
              </div>
              <h2 dir="auto" className="text-lg font-bold text-strong">
                {t('studios.repr.multi_representational_translation_flashcards')}
              </h2>
              <p dir="auto" className="text-xs text-secondary mt-1">
                {t('studios.repr.retain_isomorphic_mappings_and')}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 max-w-full">
              <Button variant="secondary" onClick={handleCopyDeck}>
                <Copy className="w-3.5 h-3.5 me-1.5 inline" />
                {isDeckCopied ? t('studios.repr.action_3') : t('studios.repr.action_4')}
              </Button>
              <Button
                variant="secondary"
                onClick={handleAddToDeck}
                disabled={deckSaveState === 'saving'}
                aria-busy={deckSaveState === 'saving'}
              >
                {deckSaveState === 'saving'
                  ? t('studios.repr.action_8')
                  : deckSaveState === 'saved'
                    ? t('studios.repr.action_5')
                    : deckSaveState === 'failed'
                      ? t('studios.repr.action_6')
                      : t('studios.repr.action_7')}
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  setView('multimodal_explorer')
                  setSelectedProblemId(
                    selectedProblemId === 'shannon_information_entropy'
                      ? 'kalman_filter_state_estimation'
                      : 'shannon_information_entropy',
                  )
                }}
              >
                {t('studios.repr.action_2')}
                <ArrowRight className="w-4 h-4 ms-1 inline rtl:-scale-x-100" />
              </Button>
            </div>
          </div>

          {deckSaveState !== 'idle' && (
            <p
              data-testid="representation-save"
              dir="auto"
              role={deckSaveState === 'failed' ? 'alert' : 'status'}
              className="panel-inset rounded-xl p-3 text-sm"
            >
              {deckSaveState === 'saving'
                ? t('studios.repr.action_8')
                : deckSaveState === 'failed'
                  ? t('studios.repr.saveFailed')
                  : t('studios.repr.action_5')}
            </p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {translationDeck.map((card, idx) => (
              <div key={card.id} className="panel-inset p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <Badge tone="accent">
                    {card.sourceModality.replace(/_/g, ' ')} ➔{' '}
                    {card.targetModality.replace(/_/g, ' ')}
                  </Badge>
                  <span dir="auto" className="text-11 text-tertiary">
                    {t('s4m.reprfluency.card.number', { number: idx + 1 })}
                  </span>
                </div>

                <div className="space-y-1">
                  <div className="text-xs font-bold text-strong">
                    {t('studios.repr.translation_query')}
                  </div>
                  <p
                    dir="auto"
                    className="text-xs text-secondary font-medium leading-relaxed whitespace-pre-wrap"
                  >
                    {card.prompt}
                  </p>
                </div>

                <div className="panel-inset p-3 space-y-2">
                  <div className="text-11 font-bold text-strong">
                    {t('studios.repr.isomorphic_target')}
                  </div>
                  <p
                    dir="auto"
                    className="text-xs text-secondary whitespace-pre-line leading-relaxed"
                  >
                    {card.answer}
                  </p>
                  <div className="text-10 text-tertiary pt-1 border-t border-neutral-200 dark:border-(--hub-border)">
                    {t('studios.repr.deft_rule')} <em dir="auto">{card.isomorphismRule}</em>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      )}
    </MotionSurface>
  )
}
