'use client'

/**
 * @file DesirableDifficultyStudio.tsx
 * @description Desirable Difficulties & Multi-Ladder Retrieval Generation Studio.
 *
 * Implements:
 * - Bjork & Bjork (1992, 2011) Storage Strength vs Retrieval Strength 2D phase-space.
 * - Slamecka & Graf (1978) 4-Rung Generation Ladder (Stem Completion, Anagram, Reverse Inquiry, Analogy).
 * - Roediger & Karpicke (2006) Empirical Testing Effect Crucible.
 * - FSRS Spaced Repetition Generative Stability Scaling.
 */

import { formatAppPercent } from '@/lib/format'
import React, { useMemo, useState } from 'react'
import {
  CALIBRATED_GENERATION_CHALLENGES,
  calculateRetrievalStrengthDecay,
  calculateStorageHalfLifeHours,
  DesirableDifficultySession,
  exportGenerativeChallengesToFSRSCards,
  FSRSGenerativeCard,
  GenerativeChallengeItem,
} from '@learning-hub/core/generation'
import { GenerationTier } from '@learning-hub/core/generation'
import { Badge, Button, Panel, ProgressBar } from '@/ui'
import { DesirableDifficultyHUD } from '@/ui/DesirableDifficultyHUD'
import { Markdown } from '@/ui/Markdown'
import { getSharedAudioContext } from '@/lib/audio-graph'
import { hapticHeavy, hapticLight, hapticMedium } from '../platform/haptics'
import {
  Activity,
  ArrowRight,
  Award,
  BookOpen,
  Brain,
  CheckCircle2,
  ChevronRight,
  Clock,
  Compass,
  Copy,
  Download,
  Flame,
  HelpCircle,
  RotateCcw,
  Sparkles,
  XCircle,
  Zap,
} from 'lucide-react'
import { MotionSurface } from '@/motion'
import { useAppTranslator } from '@/lib/use-app-translator'
import { writeClipboardText } from '@/lib/clipboard'
import '@/ui/lane-catalogs/m1-state-messages'

export interface DesirableDifficultyStudioProps {
  initialChallenges?: Record<string, GenerativeChallengeItem>
  onExportCards?: (cards: FSRSGenerativeCard[]) => void
}

type StudioTab = 'generative_ladder' | 'bjork_phase_space' | 'testing_crucible' | 'fsrs_cards'

const TIER_ORDER: GenerationTier[] = [
  'stem_completion',
  'semantic_anagram',
  'reverse_query',
  'analogy_synthesis',
]

const TIER_META: Record<
  GenerationTier,
  { level: number; label: string; multiplier: string; description: string }
> = {
  stem_completion: {
    level: 1,
    label: 'Stem Completion',
    multiplier: '1.25x',
    description: 'Phonemic initial & final anchors with masked vowels. Low friction cueing.',
  },
  semantic_anagram: {
    level: 2,
    label: 'Semantic Anagram',
    multiplier: '1.60x',
    description: 'Syntactic reordering of scrambled concept fragments into coherent thesis.',
  },
  reverse_query: {
    level: 3,
    label: 'Reverse Inquiry',
    multiplier: '2.00x',
    description: 'Socratic inversion: Given the answer, formulate the precise core question.',
  },
  analogy_synthesis: {
    level: 4,
    label: 'Analogy Synthesis',
    multiplier: '2.50x',
    description: 'Cross-domain structural isomorphism: Translate mechanism to physical metaphor.',
  },
}

function playStudioAudio(freq: number, duration = 0.15, type: OscillatorType = 'sine') {
  void getSharedAudioContext()
    .then((ctx) => {
      if (!ctx) return
      const now = ctx.currentTime
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = type
      osc.frequency.setValueAtTime(freq, now)
      gain.gain.setValueAtTime(0.08, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + duration)
    })
    .catch(() => {
      // Audio failure fallback
    })
}

export function DesirableDifficultyStudio({
  initialChallenges = CALIBRATED_GENERATION_CHALLENGES,
  onExportCards,
}: DesirableDifficultyStudioProps) {
  const { t } = useAppTranslator()
  const [session, setSession] = useState(() => new DesirableDifficultySession(initialChallenges))
  const [activeTab, setActiveTab] = useState<StudioTab>('generative_ladder')

  // User input & latency state
  const [userAttempt, setUserAttempt] = useState<string>('')
  const [selectedTokens, setSelectedTokens] = useState<string[]>([])
  const [startTime] = useState<number>(() => Date.now())
  const [copyStatus, setCopyStatus] = useState<string | null>(null)

  // Phase-space simulator state: simulated elapsed hours (0 to 720 hrs = 30 days)
  const [simulatedElapsedHours, setSimulatedElapsedHours] = useState<number>(0)

  // Testing crucible state: comparison retention interval (5min, 2days, 7days, 30days)
  const [crucibleIntervalDays, setCrucibleIntervalDays] = useState<number>(7)

  const sessionState = session.getState()
  const currentChallenge = session.getCurrentChallenge()
  const currentMemory = currentChallenge ? sessionState.memoryStates[currentChallenge.id] : null
  const currentRung = currentChallenge ? currentChallenge.rungs[sessionState.currentTier] : null

  // Generated FSRS cards memo
  const fsrsCards = useMemo(() => {
    return exportGenerativeChallengesToFSRSCards(session)
  }, [session, sessionState.history.length])

  // Handle token chip click for Tier 2 Semantic Anagram
  const handleTokenClick = (token: string) => {
    hapticLight()
    const nextTokens = [...selectedTokens, token]
    setSelectedTokens(nextTokens)
    const combined = nextTokens.join(' ')
    setUserAttempt(combined)
    session.setUserAttempt(combined)
  }

  const handleResetTokens = () => {
    hapticLight()
    setSelectedTokens([])
    setUserAttempt('')
    session.setUserAttempt('')
  }

  // Handle tier change
  const handleTierSelect = (tier: GenerationTier) => {
    hapticLight()
    session.setTier(tier)
    setSelectedTokens([])
    setUserAttempt('')
    setSession(new DesirableDifficultySession(initialChallenges))
    // Keep challenge and memory states
    session.setTier(tier)
    setSession(Object.assign(Object.create(Object.getPrototypeOf(session)), session))
  }

  // Handle challenge change
  const handleChallengeSelect = (id: string) => {
    hapticLight()
    session.selectChallenge(id)
    setSelectedTokens([])
    setUserAttempt('')
    setSession(Object.assign(Object.create(Object.getPrototypeOf(session)), session))
  }

  // Evaluate generation attempt
  const handleEvaluateAttempt = () => {
    if (!userAttempt.trim()) return

    const latencyMs = Math.max(1000, Date.now() - startTime)
    session.setUserAttempt(userAttempt.trim())
    const telemetry = session.evaluateAttempt(latencyMs)

    if (telemetry.isCorrect) {
      if (telemetry.isDesirablyDifficult) {
        hapticHeavy()
        playStudioAudio(880, 0.3, 'triangle') // High resonance for desirable difficulty
      } else {
        hapticMedium()
        playStudioAudio(659.25, 0.2, 'sine') // E5 chime
      }
    } else {
      hapticLight()
      playStudioAudio(330, 0.2, 'sawtooth')
    }

    setSession(Object.assign(Object.create(Object.getPrototypeOf(session)), session))
  }

  // Advance to next rung
  const handleAdvanceTier = () => {
    const currentIndex = TIER_ORDER.indexOf(sessionState.currentTier)
    if (currentIndex < TIER_ORDER.length - 1) {
      const nextTier = TIER_ORDER[currentIndex + 1]!
      handleTierSelect(nextTier)
      playStudioAudio(784, 0.25, 'sine')
    }
  }

  // Copy FSRS cards JSON
  const handleCopyCardsJSON = async () => {
    hapticMedium()
    const ok = await writeClipboardText(JSON.stringify(fsrsCards, null, 2))
    if (!ok) {
      setCopyStatus(t('common.copy.failed'))
      setTimeout(() => setCopyStatus(null), 3000)
      return
    }
    setCopyStatus('Copied JSON to clipboard!')
    setTimeout(() => setCopyStatus(null), 3000)
  }

  // Export cards callback
  const handleExportToDeck = () => {
    hapticHeavy()
    if (onExportCards) {
      onExportCards(fsrsCards)
    }
    setCopyStatus(`Exported ${fsrsCards.length} generative cards to review deck!`)
    setTimeout(() => setCopyStatus(null), 3500)
  }

  return (
    <MotionSurface id="studio.desirable-difficulty" className="flex flex-col gap-6">
      {/* Top HUD Telemetry */}
      {currentMemory && (
        <DesirableDifficultyHUD
          memoryState={currentMemory}
          lastTelemetry={sessionState.lastTelemetry}
          activeTier={sessionState.currentTier}
        />
      )}

      {/* Main Studio Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200/50 dark:border-(--hub-border)/50 pb-2">
        <div className="flex flex-wrap gap-1.5">
          <Button
            variant={activeTab === 'generative_ladder' ? 'primary' : 'ghost'}
            onClick={() => {
              hapticLight()
              setActiveTab('generative_ladder')
            }}
          >
            <Flame className="me-1.5 h-4 w-4 text-status-warning-text" />{' '}
            {t('s4m.desirabledifficulty.01')}
          </Button>

          <Button
            variant={activeTab === 'bjork_phase_space' ? 'primary' : 'ghost'}
            onClick={() => {
              hapticLight()
              setActiveTab('bjork_phase_space')
            }}
          >
            <Compass className="me-1.5 h-4 w-4 text-status-info-text" />{' '}
            {t('s4m.desirabledifficulty.02')}
          </Button>

          <Button
            variant={activeTab === 'testing_crucible' ? 'primary' : 'ghost'}
            onClick={() => {
              hapticLight()
              setActiveTab('testing_crucible')
            }}
          >
            <Activity className="me-1.5 h-4 w-4 text-status-success-text" />{' '}
            {t('s4m.desirabledifficulty.03')}
          </Button>

          <Button
            variant={activeTab === 'fsrs_cards' ? 'primary' : 'ghost'}
            onClick={() => {
              hapticLight()
              setActiveTab('fsrs_cards')
            }}
          >
            <Sparkles className="me-1.5 h-4 w-4 text-ac-text" />{' '}
            {t('s4q.dd.deck', { n: fsrsCards.length })}
          </Button>
        </div>

        {/* Challenge Selection Dropdown */}
        <div className="flex flex-wrap items-center gap-2 max-w-full">
          <span className="text-xs text-tertiary font-medium">
            {t('s4m.desirabledifficulty.04')}
          </span>
          <select
            className="rounded-lg border border-neutral-200/80 dark:border-(--hub-border)/80 bg-(--glass-bg) px-2.5 py-1 text-xs font-medium text-strong focus:outline-hidden focus:ring-1 focus:ring-(--ac-strong)"
            value={sessionState.currentChallengeId}
            onChange={(e) => handleChallengeSelect(e.target.value)}
          >
            {sessionState.challengeIds.map((id) => (
              <option key={id} value={id}>
                {initialChallenges[id]?.title ?? id}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* WORKSPACE 1: ACTIVE GENERATIVE LADDER */}
      {activeTab === 'generative_ladder' && currentChallenge && currentRung && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Column: Challenge Prompt & Tier Stepper (7 cols) */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            {/* Tier Selector Buttons */}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {TIER_ORDER.map((tier) => {
                const meta = TIER_META[tier]
                const isCurrent = tier === sessionState.currentTier
                return (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => handleTierSelect(tier)}
                    className={`flex flex-col items-center justify-center rounded-xl border p-2.5 text-center transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
                      isCurrent
                        ? 'border-(--ac-strong) bg-indigo-600/10 shadow-sm ring-1 ring-(--ac-strong)/40'
                        : 'border-neutral-200/60 dark:border-(--hub-border)/60 bg-(--glass-bg) bg-neutral-100/40 dark:bg-(--hub-panel-2)/40'
                    }`}
                  >
                    <span className="text-10 font-bold uppercase tracking-wider text-tertiary">
                      {t('s4n.tier.n', { n: meta.level })}
                    </span>
                    <span className="text-xs font-semibold text-strong">
                      {t(`s4n.tier.${tier}.label`)}
                    </span>
                    <span className="mt-0.5 text-10 font-mono font-bold text-ac-text">
                      {meta.multiplier}
                    </span>
                  </button>
                )
              })}
            </div>

            {/* Main Challenge Card */}
            <Panel className="p-5">
              <div className="flex items-center justify-between border-b border-neutral-200/40 dark:border-(--hub-border)/40 pb-3">
                <div className="flex items-center gap-2">
                  <Badge tone="violet">
                    {t('s4n.tier.n', { n: TIER_META[sessionState.currentTier].level })}
                  </Badge>
                  <span className="text-xs font-medium text-tertiary">
                    {t(`s4n.tier.${sessionState.currentTier}.label`)}
                  </span>
                </div>
                <Badge tone="neutral">{currentChallenge.domain.replace('_', ' ')}</Badge>
              </div>

              {/* Challenge Prompt */}
              <div className="mt-4 space-y-2">
                <h4 className="text-sm font-semibold text-strong">{currentRung.challengePrompt}</h4>
                <div className="panel-inset p-2.5 text-xs text-tertiary flex items-center gap-2">
                  <HelpCircle className="h-4 w-4 shrink-0 text-ac-text" />
                  <span>{currentRung.cue}</span>
                </div>
              </div>

              {/* Tier 1 Stem Mask View */}
              {sessionState.currentTier === 'stem_completion' && (
                <div className="mt-4 rounded-xl border border-dashed border-(--ac-strong)/40 bg-indigo-600/5 p-4">
                  <div className="text-10 font-bold uppercase text-ac-text tracking-wider mb-1">
                    {t('s4m.desirabledifficulty.05')}
                  </div>
                  <p className="font-mono text-sm tracking-wide text-strong font-medium select-none">
                    {currentRung.targetExpected
                      .split(' ')
                      .map((word) =>
                        word.length > 3 ? `${word[0]}_${word[word.length - 1]}` : word,
                      )
                      .join(' ')}
                  </p>
                </div>
              )}

              {/* Tier 2 Semantic Anagram Fragment Chips */}
              {sessionState.currentTier === 'semantic_anagram' &&
                currentRung.scrambledFragments && (
                  <div className="mt-4 space-y-2">
                    <div className="flex items-center justify-between text-xs text-tertiary">
                      <span>{t('s4m.desirabledifficulty.06')}</span>
                      {selectedTokens.length > 0 && (
                        <button
                          type="button"
                          onClick={handleResetTokens}
                          className="flex items-center gap-1 text-11 text-ac-text hover:underline"
                        >
                          <RotateCcw className="h-3 w-3" /> {t('s4m.desirabledifficulty.07')}
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {currentRung.scrambledFragments.map((frag, idx) => {
                        const isChosen = selectedTokens.includes(frag)
                        return (
                          <button
                            key={idx}
                            type="button"
                            disabled={isChosen}
                            onClick={() => handleTokenClick(frag)}
                            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
                              isChosen
                                ? 'opacity-30 border-neutral-200/40 dark:border-(--hub-border)/40 bg-neutral-100 dark:bg-(--hub-panel-2) cursor-not-allowed line-through'
                                : 'border-neutral-200/80 dark:border-(--hub-border)/80 bg-(--glass-bg) hover:border-(--ac-strong) hover:bg-indigo-600/5 shadow-2xs'
                            }`}
                          >
                            {frag}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}

              {/* User Synthesis Input */}
              <div className="mt-5 space-y-2">
                <label className="text-xs font-semibold text-strong flex items-center justify-between">
                  <span>{t('s4m.desirabledifficulty.08')}</span>
                  <span className="text-10 font-mono text-tertiary">
                    {t('s4q.chars', { n: userAttempt.length })}
                  </span>
                </label>
                <textarea
                  rows={4}
                  className="w-full rounded-xl border border-neutral-200/80 dark:border-(--hub-border)/80 bg-(--glass-bg) p-3 text-xs leading-relaxed text-strong placeholder:text-faint focus:border-(--ac-strong) focus:outline-hidden focus:ring-1 focus:ring-(--ac-strong)"
                  placeholder={
                    sessionState.currentTier === 'analogy_synthesis'
                      ? 'Synthesize a physical or organizational metaphor, then describe where it breaks...'
                      : 'Type or construct your generative solution from memory...'
                  }
                  value={userAttempt}
                  onChange={(e) => {
                    setUserAttempt(e.target.value)
                    session.setUserAttempt(e.target.value)
                  }}
                />
              </div>

              {/* Actions */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <Button
                  variant="ghost"
                  onClick={() => {
                    handleResetTokens()
                    session.setTier(sessionState.currentTier)
                    setSession(
                      Object.assign(Object.create(Object.getPrototypeOf(session)), session),
                    )
                  }}
                >
                  <RotateCcw className="me-1.5 h-3.5 w-3.5" /> {t('s4m.desirabledifficulty.09')}
                </Button>

                <Button
                  variant="primary"
                  disabled={!userAttempt.trim()}
                  onClick={handleEvaluateAttempt}
                >
                  <Zap className="me-1.5 h-4 w-4" /> {t('s4m.desirabledifficulty.10')}
                </Button>
              </div>
            </Panel>
          </div>

          {/* Right Column: Telemetry Feedback & Canon Solution (5 cols) */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            {/* Feedback / Evaluation Panel */}
            {sessionState.isEvaluated && sessionState.lastTelemetry ? (
              <Panel className="p-5 border-s-4 border-s-primary space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {sessionState.lastTelemetry.isCorrect ? (
                      <CheckCircle2 className="h-5 w-5 text-status-success-text" />
                    ) : (
                      <XCircle className="h-5 w-5 text-status-warning-text" />
                    )}
                    <span className="text-sm font-semibold text-strong">
                      {sessionState.lastTelemetry.isCorrect
                        ? 'Generative Target Achieved'
                        : 'Partial Retrieval'}
                    </span>
                  </div>
                  <Badge tone={sessionState.lastTelemetry.isCorrect ? 'success' : 'warning'}>
                    {formatAppPercent(sessionState.lastTelemetry.similarityScore)} Match
                  </Badge>
                </div>

                {/* Feedback message */}
                <p className="text-xs text-body leading-relaxed">
                  {sessionState.lastTelemetry.feedbackMessage}
                </p>

                {/* Telemetry Chips */}
                <div className="panel-inset grid grid-cols-2 gap-2 p-3 text-xs">
                  <div>
                    <span className="text-10 text-tertiary block">
                      {t('s4m.desirabledifficulty.11')}
                    </span>
                    <span className="font-mono font-bold text-status-success-text dark:text-status-success-text">
                      +{sessionState.lastTelemetry.storageDelta} SS
                    </span>
                  </div>
                  <div>
                    <span className="text-10 text-tertiary block">
                      {t('s4m.desirabledifficulty.12')}
                    </span>
                    <span className="font-mono font-bold text-ac-text">
                      {sessionState.lastTelemetry.retentionMultiplier}x
                    </span>
                  </div>
                  <div>
                    <span className="text-10 text-tertiary block">
                      {t('s4m.desirabledifficulty.13')}
                    </span>
                    <span className="font-mono font-semibold text-strong">
                      {sessionState.lastTelemetry.cognitiveEffortIndex} / 100
                    </span>
                  </div>
                  <div>
                    <span className="text-10 text-tertiary block">
                      {t('s4m.desirabledifficulty.14')}
                    </span>
                    <span className="font-semibold text-strong">
                      {sessionState.lastTelemetry.isDesirablyDifficult
                        ? t('s4q.desir.017')
                        : t('s4q.desir.018')}
                    </span>
                  </div>
                </div>

                {/* Reference Solution Comparison */}
                <div className="space-y-1.5 pt-2 border-t border-neutral-200/40 dark:border-(--hub-border)/40">
                  <span className="text-10 font-bold uppercase text-tertiary tracking-wider">
                    {t('s4m.desirabledifficulty.15')}
                  </span>
                  <div className="panel-inset p-2.5 text-xs text-body">
                    <Markdown>{currentRung.referenceSolution}</Markdown>
                  </div>
                </div>

                {/* Advance Button */}
                {sessionState.lastTelemetry.isCorrect && (
                  <Button variant="primary" className="w-full mt-2" onClick={handleAdvanceTier}>
                    Advance to Next Rung{' '}
                    <ChevronRight className="ms-1.5 h-4 w-4 rtl:-scale-x-100" />
                  </Button>
                )}
              </Panel>
            ) : (
              <Panel className="p-5 flex flex-col items-center justify-center text-center space-y-3 min-h-[220px]">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-600/10 text-ac-text">
                  <Brain className="h-6 w-6" />
                </div>
                <h4 className="text-sm font-semibold text-strong">
                  {t('s4m.desirabledifficulty.16')}
                </h4>
                <p className="text-xs text-tertiary max-w-xs">{t('s4m.desirabledifficulty.17')}</p>
              </Panel>
            )}

            {/* Concept Overview Card */}
            <Panel className="p-4 space-y-2">
              <span className="text-10 font-bold uppercase text-tertiary tracking-wider">
                {t('s4m.desirabledifficulty.18')}
              </span>
              <p className="text-xs text-body leading-relaxed">
                {currentChallenge.canonicalDefinition}
              </p>
              <div className="pt-2 flex items-center justify-between text-11 text-tertiary">
                <span>{t('s4m.desirabledifficulty.19')}</span>
                <span className="font-semibold text-strong">{currentChallenge.analogyDomain}</span>
              </div>
            </Panel>
          </div>
        </div>
      )}

      {/* WORKSPACE 2: BJORK PHASE-SPACE ANALYZER */}
      {activeTab === 'bjork_phase_space' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Column: 2D Interactive Scatter Map (7 cols) */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            <Panel className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-semibold text-strong">
                    {t('s4m.desirabledifficulty.20')}
                  </h4>
                  <p className="text-xs text-tertiary">{t('s4m.desirabledifficulty.21')}</p>
                </div>
                <Badge tone="cyan">{sessionState.challengeIds.length} Concepts Tracked</Badge>
              </div>

              {/* 2D Grid with all concepts plotted */}
              <div className="space-y-1">
                {/* Axis labels sit outside the plot so they never overprint the corner labels */}
                <div className="text-10 font-bold uppercase text-faint tracking-wider">
                  {t('s4m.desirabledifficulty.22')}
                </div>
                <div className="relative aspect-video w-full rounded-xl border border-neutral-200/80 dark:border-(--hub-border)/80 bg-white/60 dark:bg-(--hub-panel)/60 p-3 overflow-hidden shadow-inner">
                  {/* Quadrant Lines */}
                  <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-neutral-200/50 dark:border-(--hub-border)/50" />
                  <div className="absolute inset-y-0 start-1/2 border-s border-dashed border-neutral-200/50 dark:border-(--hub-border)/50" />

                  {/* Quadrant Backdrops */}
                  <div className="absolute top-2 start-3 text-9 font-semibold text-status-success-text/70 dark:text-status-success-text/70">
                    {t('s4m.desirabledifficulty.23')}
                    <br />
                    {t('s4q.dd.q1')}
                  </div>
                  <div className="absolute top-2 end-3 text-end text-9 font-semibold text-status-info-text/70 dark:text-status-info-text/70">
                    {t('s4m.desirabledifficulty.24')}
                    <br />
                    {t('s4q.dd.q2')}
                  </div>
                  <div className="absolute bottom-4 start-3 text-9 font-semibold text-faint">
                    {t('s4m.desirabledifficulty.25')}
                    <br />
                    {t('s4q.dd.q3')}
                  </div>
                  <div className="absolute bottom-4 end-3 text-end text-9 font-semibold text-status-warning-text/70 dark:text-status-warning-text/70">
                    {t('s4m.desirabledifficulty.26')}
                    <br />
                    {t('s4q.dd.q4')}
                  </div>

                  {/* Render Dots for each Concept in Library */}
                  {sessionState.challengeIds.map((id) => {
                    const item = initialChallenges[id]!
                    const mem = sessionState.memoryStates[id]!

                    // Calculate decayed RS based on simulated hours
                    const decayedRS = calculateRetrievalStrengthDecay(
                      mem.retrievalStrength,
                      mem.storageStrength,
                      simulatedElapsedHours,
                    )

                    const isCurrent = id === sessionState.currentChallengeId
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
                        key={id}
                        role="button"
                        tabIndex={0}
                        aria-label={`${item.title} (SS: ${mem.storageStrength}, RS: ${(decayedRS * 100).toFixed(0)}%)`}
                        className="absolute -translate-x-1/2 translate-y-1/2 cursor-pointer transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] duration-500 ease-out"
                        style={{
                          left: `${Math.max(6, Math.min(94, decayedRS * 100))}%`,
                          bottom: `${Math.max(6, Math.min(94, mem.storageStrength))}%`,
                        }}
                        onClick={() => handleChallengeSelect(id)}
                        onKeyDown={(e) => {
                          if (e.key !== 'Enter' && e.key !== ' ') return
                          e.preventDefault()
                          handleChallengeSelect(id)
                        }}
                        title={`${item.title} (SS: ${mem.storageStrength}, RS: ${(decayedRS * 100).toFixed(0)}%)`}
                      >
                        <div className="group relative flex items-center justify-center">
                          <span
                            className={`h-4 w-4 rounded-full border-2 border-white dark:border-(--hub-panel) shadow-md transition-transform group-hover:scale-150 ${
                              isCurrent
                                ? 'bg-indigo-600 ring-2 ring-(--ac-strong)/40'
                                : 'bg-neutral-400 dark:bg-neutral-500'
                            }`}
                          />
                          <span className="absolute bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-neutral-900 px-1.5 py-0.5 text-9 font-medium text-neutral-50 dark:bg-neutral-100 dark:text-neutral-900 opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                            {item.title}
                          </span>
                        </div>
                      </div>
                    )
                  })}
                </div>
                <div className="text-end text-10 font-bold uppercase text-faint tracking-wider">
                  {t('s4m.desirabledifficulty.27')}
                </div>
              </div>

              {/* Time Decay Simulation Slider */}
              <div className="panel p-4 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-strong flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-status-info-text" />{' '}
                    {t('s4m.desirabledifficulty.28')}
                  </span>
                  <span className="font-mono font-bold text-strong">
                    {simulatedElapsedHours} hours ({(simulatedElapsedHours / 24).toFixed(1)} days)
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={720}
                  step={12}
                  className="w-full accent-primary cursor-pointer"
                  value={simulatedElapsedHours}
                  onChange={(e) => setSimulatedElapsedHours(Number(e.target.value))}
                />
                <div className="flex justify-between text-10 text-tertiary">
                  <span>{t('s4m.desirabledifficulty.29')}</span>
                  <span>{t('s4m.desirabledifficulty.30')}</span>
                  <span>{t('s4m.desirabledifficulty.31')}</span>
                  <span>{t('s4m.desirabledifficulty.32')}</span>
                </div>
                <p className="text-11 text-tertiary mt-1">
                  {t('s4m.desirabledifficulty.33')} <em>{t('s4m.desirabledifficulty.34')}</em>{' '}
                  {t('s4m.desirabledifficulty.35')} <em>{t('s4m.desirabledifficulty.36')}</em>{' '}
                  remains durable. This decay creates the{' '}
                  <strong>{t('s4m.desirabledifficulty.37')}</strong> opportunity for high-yield
                  retrieval practice!
                </p>
              </div>
            </Panel>
          </div>

          {/* Right Column: Mathematical Formulations & Concept Inspector (5 cols) */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            <Panel className="p-4 space-y-3">
              <h4 className="text-sm font-semibold text-strong flex items-center gap-2">
                <Award className="h-4 w-4 text-ac-text" /> {t('s4m.desirabledifficulty.38')}
              </h4>
              <div className="space-y-2 text-xs text-body">
                <div className="rounded-md border border-neutral-200/40 dark:border-(--hub-border)/40 bg-neutral-100/20 dark:bg-(--hub-panel-2)/20 p-2.5">
                  <div className="font-mono font-semibold text-ac-text text-11">
                    {t('s4m.desirabledifficulty.39')}
                  </div>
                  <div className="text-10 text-tertiary mt-1">
                    {t('s4m.desirabledifficulty.40')}
                  </div>
                </div>

                <div className="rounded-md border border-neutral-200/40 dark:border-(--hub-border)/40 bg-neutral-100/20 dark:bg-(--hub-panel-2)/20 p-2.5">
                  <div className="font-mono font-semibold text-status-success-text dark:text-status-success-text text-11">
                    {t('s4m.desirabledifficulty.41')}
                  </div>
                  <div className="text-10 text-tertiary mt-1">
                    {t('s4m.desirabledifficulty.42')}
                  </div>
                </div>
              </div>
            </Panel>

            {/* Selected Concept Deep Dive */}
            {currentMemory && currentChallenge && (
              <Panel className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold text-strong uppercase tracking-wider">
                    {t('s4m.desirabledifficulty.43')}
                  </h4>
                  <Badge tone="cyan">{currentMemory.quadrant.replace(/_/g, ' ')}</Badge>
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-tertiary">{t('s4m.desirabledifficulty.44')}</span>
                    <span className="font-medium text-strong">{currentChallenge.title}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-tertiary">{t('s4m.desirabledifficulty.45')}</span>
                    <span className="font-mono font-bold text-strong">
                      {currentMemory.storageStrength} / 100
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-tertiary">{t('s4m.desirabledifficulty.46')}</span>
                    <span className="font-mono text-strong">
                      {formatAppPercent(currentMemory.retrievalStrength)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-tertiary">{t('s4m.desirabledifficulty.47')}</span>
                    <span className="font-mono font-semibold text-ac-text">
                      {(
                        calculateRetrievalStrengthDecay(
                          currentMemory.retrievalStrength,
                          currentMemory.storageStrength,
                          simulatedElapsedHours,
                        ) * 100
                      ).toFixed(0)}
                      %
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-tertiary">{t('s4m.desirabledifficulty.48')}</span>
                    <span className="font-mono text-strong">
                      {calculateStorageHalfLifeHours(currentMemory.storageStrength)} hrs
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-tertiary">{t('s4m.desirabledifficulty.49')}</span>
                    <span className="font-mono font-bold text-status-success-text dark:text-status-success-text">
                      +{currentMemory.projectedStorageDelta} SS
                    </span>
                  </div>
                </div>
              </Panel>
            )}
          </div>
        </div>
      )}

      {/* WORKSPACE 3: ROEDIGER & KARPICKE TESTING CRUCIBLE */}
      {activeTab === 'testing_crucible' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Column: Empirical Comparison & Retention Curve (7 cols) */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            <Panel className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-semibold text-strong">
                    {t('s4m.desirabledifficulty.50')}
                  </h4>
                  <p className="text-xs text-tertiary">{t('s4m.desirabledifficulty.51')}</p>
                </div>
                <Badge tone="violet">{t('s4m.desirabledifficulty.52')}</Badge>
              </div>

              {/* Interval Buttons */}
              <div className="flex gap-2">
                {[
                  { days: 0.003, label: '5 Minutes' },
                  { days: 2, label: '2 Days' },
                  { days: 7, label: '1 Week' },
                  { days: 30, label: '1 Month' },
                ].map((item) => {
                  const isSelected = crucibleIntervalDays === item.days
                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => {
                        hapticLight()
                        setCrucibleIntervalDays(item.days)
                      }}
                      className={`flex-1 rounded-lg border py-2 text-center text-xs font-semibold transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
                        isSelected
                          ? 'border-(--ac-strong) bg-indigo-600/10 text-ac-text shadow-xs'
                          : 'border-neutral-200/60 dark:border-(--hub-border)/60 bg-(--glass-bg) text-tertiary bg-neutral-100/30 dark:bg-(--hub-panel-2)/30'
                      }`}
                    >
                      {item.label}
                    </button>
                  )
                })}
              </div>

              {/* Retention Bars Comparison */}
              <div className="space-y-4 pt-2">
                {/* Passive Restudy (SS) */}
                <div className="panel p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-tertiary">
                      {t('s4m.desirabledifficulty.53')}
                    </span>
                    <span className="font-mono font-bold text-strong">
                      {crucibleIntervalDays < 0.1
                        ? '82%'
                        : crucibleIntervalDays <= 2
                          ? '54%'
                          : crucibleIntervalDays <= 7
                            ? '42%'
                            : '21%'}{' '}
                      Retention
                    </span>
                  </div>
                  <ProgressBar
                    value={
                      crucibleIntervalDays < 0.1
                        ? 0.82
                        : crucibleIntervalDays <= 2
                          ? 0.54
                          : crucibleIntervalDays <= 7
                            ? 0.42
                            : 0.21
                    }
                  />
                  <p className="text-11 text-tertiary">
                    {crucibleIntervalDays < 0.1
                      ? 'Deceptive short-term peak! High perceptual fluency creates illusion of mastery.'
                      : 'Rapid catastrophic forgetting due to lack of effortful retrieval consolidation.'}
                  </p>
                </div>

                {/* Generative Retrieval (ST) */}
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-status-success-text dark:text-status-success-text flex items-center gap-1.5">
                      <Sparkles className="h-4 w-4" /> {t('s4m.desirabledifficulty.54')}
                    </span>
                    <span className="font-mono font-bold text-status-success-text dark:text-status-success-text">
                      {crucibleIntervalDays < 0.1
                        ? '76%'
                        : crucibleIntervalDays <= 2
                          ? '68%'
                          : crucibleIntervalDays <= 7
                            ? '61%'
                            : '49%'}{' '}
                      Retention
                    </span>
                  </div>
                  <ProgressBar
                    value={
                      crucibleIntervalDays < 0.1
                        ? 0.76
                        : crucibleIntervalDays <= 2
                          ? 0.68
                          : crucibleIntervalDays <= 7
                            ? 0.61
                            : 0.49
                    }
                  />
                  <p className="text-11 text-body">
                    {crucibleIntervalDays < 0.1
                      ? 'Initially feels harder, but generates durable inter-associative structural nodes.'
                      : 'Robust synaptic consolidation protects against forgetting over long delay intervals.'}
                  </p>
                </div>
              </div>
            </Panel>
          </div>

          {/* Right Column: Research Insights & Rung Multipliers (5 cols) */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            <Panel className="p-5 space-y-3">
              <h4 className="text-sm font-semibold text-strong flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-ac-text" /> {t('s4m.desirabledifficulty.55')}
              </h4>
              <div className="space-y-2 text-xs text-tertiary leading-relaxed">
                <p>
                  <strong>{t('s4m.desirabledifficulty.56')}</strong>{' '}
                  {t('s4m.desirabledifficulty.57')} <strong>~50%</strong>.
                </p>
                <p>
                  <strong>{t('s4m.desirabledifficulty.58')}</strong>{' '}
                  {t('s4m.desirabledifficulty.59')}
                </p>
                <p>
                  <strong>{t('s4m.desirabledifficulty.60')}</strong>{' '}
                  {t('s4m.desirabledifficulty.61')}
                </p>
              </div>
            </Panel>

            <Panel className="p-4 space-y-2">
              <span className="text-10 font-bold uppercase text-tertiary tracking-wider">
                {t('s4m.desirabledifficulty.62')}
              </span>
              <div className="space-y-1.5 text-xs">
                {TIER_ORDER.map((tier) => {
                  const meta = TIER_META[tier]
                  return (
                    <div
                      key={tier}
                      className="flex items-center justify-between border-b border-neutral-200/30 dark:border-(--hub-border)/30 pb-1"
                    >
                      <span className="text-strong">{t(`s4n.tier.${tier}.label`)}</span>
                      <span className="font-mono font-bold text-ac-text">{meta.multiplier}</span>
                    </div>
                  )
                })}
              </div>
            </Panel>
          </div>
        </div>
      )}

      {/* WORKSPACE 4: FSRS GENERATIVE CARDS & EXPORTER */}
      {activeTab === 'fsrs_cards' && (
        <div className="flex flex-col gap-4">
          <Panel className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200/40 dark:border-(--hub-border)/40 pb-4">
              <div>
                <h4 className="text-sm font-semibold text-strong">
                  {t('s4m.desirabledifficulty.63')}
                </h4>
                <p className="text-xs text-tertiary">{t('s4m.desirabledifficulty.64')}</p>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  onClick={handleCopyCardsJSON}
                  disabled={fsrsCards.length === 0}
                >
                  <Copy className="me-1.5 h-3.5 w-3.5" /> {t('s4m.desirabledifficulty.65')}
                </Button>
                <Button
                  variant="primary"
                  onClick={handleExportToDeck}
                  disabled={fsrsCards.length === 0}
                >
                  <Download className="me-1.5 h-3.5 w-3.5" /> {t('s4m.desirabledifficulty.66')}
                </Button>
              </div>
            </div>

            {copyStatus && (
              <div className="mt-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 p-2 text-xs font-semibold text-status-success-text dark:text-status-success-text">
                {copyStatus}
              </div>
            )}

            {/* Cards List */}
            {fsrsCards.length === 0 ? (
              <div className="py-12 flex flex-col items-center justify-center text-center space-y-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-neutral-100 dark:bg-(--hub-panel-2) text-tertiary">
                  <Sparkles className="h-6 w-6" />
                </div>
                <h5 className="text-sm font-semibold text-strong">
                  {t('s4m.desirabledifficulty.67')}
                </h5>
                <p className="text-xs text-tertiary max-w-sm">{t('s4m.desirabledifficulty.68')}</p>
                <Button
                  variant="primary"
                  onClick={() => {
                    hapticLight()
                    setActiveTab('generative_ladder')
                  }}
                >
                  {t('s4q.dd.start')} <ArrowRight className="ms-1.5 h-4 w-4 rtl:-scale-x-100" />
                </Button>
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                {fsrsCards.map((card) => (
                  <div
                    key={card.id}
                    className="flex flex-col justify-between rounded-xl border border-neutral-200/70 dark:border-(--hub-border)/70 bg-(--glass-bg) p-4 shadow-2xs hover:border-(--ac-strong)/50 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter]"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between border-b border-neutral-200/40 dark:border-(--hub-border)/40 pb-2">
                        <Badge tone="violet">
                          Tier {card.metadata.tier.replace('_', ' ').toUpperCase()}
                        </Badge>
                        <span className="font-mono text-xs font-bold text-status-success-text dark:text-status-success-text">
                          Initial S: {card.suggestedInitialStability}d
                        </span>
                      </div>

                      <div className="space-y-1">
                        <div className="text-10 font-bold uppercase text-tertiary tracking-wider">
                          {t('s4m.desirabledifficulty.69')}
                        </div>
                        <div className="text-xs text-body font-medium">
                          <Markdown>{card.front}</Markdown>
                        </div>
                      </div>

                      <div className="space-y-1 pt-2 border-t border-neutral-200/30 dark:border-(--hub-border)/30">
                        <div className="text-10 font-bold uppercase text-tertiary tracking-wider">
                          {t('s4m.desirabledifficulty.70')}
                        </div>
                        <div className="text-xs text-body">
                          <Markdown>{card.back}</Markdown>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-neutral-200/40 dark:border-(--hub-border)/40 text-10 text-tertiary">
                      <div className="flex flex-wrap gap-1">
                        {card.tags.map((t) => (
                          <span
                            key={t}
                            className="rounded bg-neutral-100 dark:bg-(--hub-panel-2) px-1.5 py-0.5 font-mono"
                          >
                            <bdi dir="auto">#{t}</bdi>
                          </span>
                        ))}
                      </div>
                      <span className="font-mono text-ac-text font-bold">
                        {card.metadata.retentionMultiplier}x Boost
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Panel>
        </div>
      )}
    </MotionSurface>
  )
}
