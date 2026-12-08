'use client'

/**
 * @file apps/web/src/components/CognitiveApprenticeshipStudio.tsx
 * @description Cognitive Apprenticeship & Expert Modeling Studio component.
 *
 * Grounded in:
 * - Allan Collins, John Seely Brown & Susan E. Newman (1989):
 *   Cognitive Apprenticeship methods: Modeling, Coaching, Scaffolding, Articulation, Reflection, Exploration.
 * - Jean Lave & Etienne Wenger (1991):
 *   Legitimate Peripheral Participation (LPP) across authentic practice communities.
 *
 * All engine evaluation goes through the hub transport (`/api/apprenticeship`,
 * GET for the suite corpus, POST `metrics`/`deck` actions); the bundled core
 * imports below are only the offline fallback so the studio keeps working with
 * the API unreachable (manual-mode guarantee, AGENTS.md rule 9). The API
 * computes byte-identical values, so the substitution is never visible.
 */

import { formatAppPercent } from '@/lib/format'
import React, { useEffect, useMemo, useState } from 'react'
import { loadAnalogyProgress, saveAnalogyProgress } from '@/lib/analogy-progress-api'
import {
  type ApprenticeshipMetrics,
  type ApprenticeshipStage,
  CALIBRATED_APPRENTICESHIP_SUITES,
  calculateFadingIndex,
  calculateTacitExtractionRate,
  type CognitiveApprenticeshipSuite,
  determineParticipationLevel,
  type FSRSTacitHeuristicCard,
} from '@learning-hub/core/apprenticeship'
import { Badge, Button, Panel } from '@/ui'
import { CognitiveApprenticeshipHUD } from '@/ui/CognitiveApprenticeshipHUD'
import { apiGet, apiSend } from '@/lib/transport'
import { playStudioTone } from '@/lib/studio-tone'
import { hapticHeavy, hapticLight, hapticMedium } from '../platform/haptics'
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Brain,
  CheckCircle2,
  Compass,
  Copy,
  Eye,
  Layers,
  RotateCcw,
  Sparkles,
  Users,
  Wrench,
} from 'lucide-react'
import { MotionSurface } from '@/motion'
import { useAppTranslator } from '@/lib/use-app-translator'

type StudioTab = 'traces' | 'articulation' | 'reflection' | 'deck'

/** GET /api/apprenticeship — the calibrated suite corpus served by the hub. */
interface SuitesResponse {
  ok: boolean
  suites: Record<string, CognitiveApprenticeshipSuite>
}
/** POST /api/apprenticeship `metrics` — engine telemetry for the session state. */
interface MetricsResponse {
  ok: boolean
  metrics: ApprenticeshipMetrics
}
/** POST /api/apprenticeship `deck` — engine-synthesized FSRS tacit-heuristic cards. */
interface DeckResponse {
  ok: boolean
  cards: readonly FSRSTacitHeuristicCard[]
}

export function CognitiveApprenticeshipStudio() {
  const { t } = useAppTranslator()
  const phaseLabel: Record<string, string> = {
    orientation: t('s4m.chrome.phase.orientation'),
    decomposition: t('s4m.chrome.phase.decomposition'),
    execution: t('s4m.chrome.phase.execution'),
    validation: t('s4m.chrome.phase.validation'),
    backtracking: t('s4m.chrome.phase.backtracking'),
  }
  const [selectedSuiteId, setSelectedSuiteId] = useState<string>('distributed_consensus_raft')
  const [activeTab, setActiveTab] = useState<StudioTab>('traces')
  const [currentStage, setCurrentStage] = useState<ApprenticeshipStage>('modeling')

  // Suite corpus via the hub API (GET, static content — one-shot fetch per
  // session); the bundled core constant is the initial state and the offline
  // fallback, so rendering is identical while the request is in flight or
  // when the API is unreachable (manual mode, rule 9). API-first effect
  // fetch: the bundled corpus paints synchronously (SSR included).
  const [suites, setSuites] = useState<Record<string, CognitiveApprenticeshipSuite>>(
    CALIBRATED_APPRENTICESHIP_SUITES,
  )
  useEffect(() => {
    let stale = false
    apiGet<SuitesResponse>('/api/apprenticeship')
      .then((res) => {
        if (!stale && res?.suites && Object.keys(res.suites).length > 0) setSuites(res.suites)
      })
      .catch(() => {
        // Manual mode: the bundled calibrated suite corpus remains.
      })
    return () => {
      stale = true
    }
  }, [])

  // Learning progress state
  const [observedTraceIds, setObservedTraceIds] = useState<Set<string>>(new Set())
  const [activeTraceIndex, setActiveTraceIndex] = useState<number>(0)
  const [articulationAnswers, setArticulationAnswers] = useState<
    Record<string, { optionId: string; score: number; principleId?: string }>
  >({})
  const [unlockedPrincipleIds, setUnlockedPrincipleIds] = useState<Set<string>>(new Set())
  const [completedReflectionIds, setCompletedReflectionIds] = useState<Set<string>>(new Set())
  const [openArticulationTexts, setOpenArticulationTexts] = useState<Record<string, string>>({})
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  const suite: CognitiveApprenticeshipSuite =
    suites[selectedSuiteId] ??
    suites.distributed_consensus_raft ??
    CALIBRATED_APPRENTICESHIP_SUITES.distributed_consensus_raft

  // Audio tone feedback
  const playTone = (type: 'success' | 'alert' | 'unlock') => {
    // Through the shared output chain, so the ceiling, the limiter and stopAllAudio apply (APT-809).
    if (type === 'success') {
      void playStudioTone({
        frequency: 523.25, // C5
        sweepToFrequency: 783.99, // G5
        gain: 0.12,
        durationSeconds: 0.3,
      })
    } else if (type === 'alert') {
      void playStudioTone({ frequency: 329.63, gain: 0.12, durationSeconds: 0.25 }) // E4, held
    } else {
      void playStudioTone({
        frequency: 440.0, // A4
        sweepToFrequency: 880.0, // A5
        gain: 0.15,
        durationSeconds: 0.35,
      })
    }
  }

  const triggerToast = (msg: string) => {
    setToastMessage(msg)
    setTimeout(() => setToastMessage(null), 3200)
  }

  // Calculated Apprenticeship Metrics — engine evaluation via the hub API
  // (POST `metrics`), with the pure core primitives as the offline fallback.
  // The request body doubles as the query key payload, so every state change
  // re-consults the API while the local value renders instantly meanwhile.
  const metricsRequest = useMemo(
    () => ({
      action: 'metrics' as const,
      suiteId: suite.id,
      stage: currentStage,
      observedTraceIds: [...observedTraceIds].sort(),
      extractedPrincipleIds: [...unlockedPrincipleIds].sort(),
      articulationScores: Object.values(articulationAnswers).map((a) => a.score),
      completedReflectionIds: [...completedReflectionIds].sort(),
    }),
    [
      suite,
      currentStage,
      observedTraceIds,
      articulationAnswers,
      unlockedPrincipleIds,
      completedReflectionIds,
    ],
  )

  // Offline fallback: the same computation chain the studio ran inline before
  // hub-ification (engine primitives over the local session state).
  const localMetrics = useMemo((): ApprenticeshipMetrics => {
    const scores = Object.values(articulationAnswers).map((a) => a.score)
    const tacitRate = calculateTacitExtractionRate(
      unlockedPrincipleIds.size,
      suite.principles.length,
      scores,
    )
    const fading = calculateFadingIndex(
      currentStage,
      Object.keys(articulationAnswers).length,
      suite.prompts.length,
    )
    const partLevel = determineParticipationLevel(fading, tacitRate)

    const meanScore =
      scores.length > 0
        ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 100) / 100
        : 0

    return {
      totalTracesObserved: observedTraceIds.size,
      totalArticulationsAttempted: Object.keys(articulationAnswers).length,
      meanArticulationScore: meanScore,
      extractedPrincipleCount: unlockedPrincipleIds.size,
      totalAvailablePrinciples: suite.principles.length,
      tacitExtractionRate: tacitRate,
      completedReflectionsCount: completedReflectionIds.size,
      fadingIndex: fading,
      participationLevel: partLevel,
      stageReadiness: {
        modeling: observedTraceIds.size > 0,
        coaching: observedTraceIds.size >= suite.traces.length,
        scaffolding: Object.keys(articulationAnswers).length > 0,
        articulation: Object.keys(articulationAnswers).length >= suite.prompts.length,
        reflection: completedReflectionIds.size > 0,
        exploration:
          fading >= 0.7 && completedReflectionIds.size >= suite.reflectionContrasts.length,
      },
    }
  }, [
    observedTraceIds.size,
    articulationAnswers,
    unlockedPrincipleIds.size,
    completedReflectionIds.size,
    currentStage,
    suite,
  ])

  // The metrics request is keyed on its serialized request body; a response
  // is applied only while its key still matches the current request, so a
  // stale in-flight response can never render for newer session state — the
  // identical offline engine computation covers the in-flight window.
  // APT-801 (spec 39 file 08): the snapshot the learner left in this suite.
  // Restore runs when the suite changes; save is debounced so a burst of
  // clicks is one write. Identity is the session cookie, never a prop.
  const STAGE_ORDER: ApprenticeshipStage[] = [
    'modeling',
    'coaching',
    'scaffolding',
    'articulation',
    'reflection',
    'exploration',
  ]
  const [progressRestored, setProgressRestored] = useState(false)
  useEffect(() => {
    let stale = false
    setProgressRestored(false)
    loadAnalogyProgress(selectedSuiteId)
      .then((row) => {
        if (stale) return
        if (!row || row.surface !== 'apprenticeship') {
          setProgressRestored(true)
          return
        }
        const stage = STAGE_ORDER[row.stage - 1]
        if (stage) setCurrentStage(stage)
        setUnlockedPrincipleIds(new Set(row.principleIds))
        const restored: Record<string, { optionId: string; score: number; principleId?: string }> =
          {}
        for (const [promptId, optionId] of Object.entries(row.answers)) {
          const prompt = suite.prompts.find((item) => item.id === promptId)
          const option = prompt?.options.find((item) => item.id === optionId)
          if (option) {
            restored[promptId] = {
              optionId,
              score: option.tacitAlignmentScore,
              principleId: option.principleId,
            }
          }
        }
        setArticulationAnswers(restored)
        setProgressRestored(true)
      })
      .catch(() => {
        // Manual mode: the studio works exactly as before, unsaved.
        if (!stale) setProgressRestored(true)
      })
    return () => {
      stale = true
    }
  }, [selectedSuiteId])

  useEffect(() => {
    if (!progressRestored) return
    const handle = window.setTimeout(() => {
      void saveAnalogyProgress({
        suiteId: selectedSuiteId,
        surface: 'apprenticeship',
        stage: STAGE_ORDER.indexOf(currentStage) + 1,
        traceId: suite.traces[activeTraceIndex]?.id ?? null,
        principleIds: [...unlockedPrincipleIds].sort(),
        answers: Object.fromEntries(
          Object.entries(articulationAnswers).map(([promptId, answer]) => [
            promptId,
            answer.optionId,
          ]),
        ),
        apprenticeshipScore: Math.round(localMetrics.tacitExtractionRate * 100),
      }).catch(() => {
        // Manual mode: nothing is stored, the studio is unaffected.
      })
    }, 800)
    return () => window.clearTimeout(handle)
  }, [
    progressRestored,
    selectedSuiteId,
    currentStage,
    activeTraceIndex,
    unlockedPrincipleIds,
    articulationAnswers,
    localMetrics.tacitExtractionRate,
    suite,
  ])

  const [apiMetrics, setApiMetrics] = useState<{
    key: string
    metrics: ApprenticeshipMetrics
  } | null>(null)
  const metricsKey = JSON.stringify(metricsRequest)
  useEffect(() => {
    let stale = false
    apiSend<MetricsResponse>('/api/apprenticeship', 'POST', metricsRequest)
      .then((res) => {
        if (!stale && res?.metrics) setApiMetrics({ key: metricsKey, metrics: res.metrics })
      })
      .catch(() => {
        // Manual mode: the offline engine computation already rendered.
      })
    return () => {
      stale = true
    }
  }, [metricsKey, metricsRequest])
  const metrics = apiMetrics?.key === metricsKey ? apiMetrics.metrics : localMetrics

  // Reset Session
  const handleReset = () => {
    hapticMedium()
    setObservedTraceIds(new Set())
    setActiveTraceIndex(0)
    setArticulationAnswers({})
    setUnlockedPrincipleIds(new Set())
    setCompletedReflectionIds(new Set())
    setOpenArticulationTexts({})
    setCurrentStage('modeling')
    triggerToast('Apprenticeship workbench reset. Ready to observe expert traces.')
  }

  // Observe active trace
  const handleObserveTrace = (traceId: string) => {
    if (!observedTraceIds.has(traceId)) {
      hapticLight()
      playTone('success')
      setObservedTraceIds((prev) => new Set(prev).add(traceId))
      triggerToast('Expert trace observed and stored in perceptual buffer!')
    }
  }

  // Answer articulation prompt
  const handleSelectArticulation = (promptId: string, optionId: string) => {
    const prompt = suite.prompts.find((p) => p.id === promptId)
    if (!prompt) return
    const opt = prompt.options.find((o) => o.id === optionId)
    if (!opt) return

    setArticulationAnswers((prev) => ({
      ...prev,
      [promptId]: { optionId, score: opt.tacitAlignmentScore, principleId: opt.principleId },
    }))

    if (opt.tacitAlignmentScore >= 0.8) {
      hapticMedium()
      if (opt.principleId && !unlockedPrincipleIds.has(opt.principleId)) {
        playTone('unlock')
        setUnlockedPrincipleIds((prev) => new Set(prev).add(opt.principleId!))
        triggerToast('Tacit Heuristic Unlocked! Principle added to mental model ledger.')
      } else {
        playTone('success')
        triggerToast('High-fidelity cognitive alignment! Articulation verified.')
      }
    } else {
      hapticHeavy()
      playTone('alert')
      triggerToast('Low tacit alignment. Inspect the expert diagnostic contrast.')
    }
  }

  // Toggle reflection completed
  const handleToggleReflection = (contrastId: string) => {
    hapticLight()
    playTone('success')
    setCompletedReflectionIds((prev) => {
      const next = new Set(prev)
      if (next.has(contrastId)) next.delete(contrastId)
      else next.add(contrastId)
      return next
    })
  }

  // Export FSRS flashcards — engine synthesis via the hub API (POST `deck`),
  // with the studio's own builder kept as the offline fallback (it mirrors the
  // engine's `CognitiveApprenticeshipSession.exportFSRSCards` exactly).
  const extractedPrincipleIdList = useMemo(
    () => [...unlockedPrincipleIds].sort(),
    [unlockedPrincipleIds],
  )

  const fallbackCards = useMemo<readonly FSRSTacitHeuristicCard[]>(() => {
    return suite.principles.map((pr) => {
      const isExtracted = unlockedPrincipleIds.has(pr.id)
      const matchingPrompt = suite.prompts.find((p) =>
        p.options.some((o) => o.principleId === pr.id),
      )
      const matchingTrace = matchingPrompt
        ? suite.traces.find((t) => t.id === matchingPrompt.traceStepId)
        : suite.traces[0]

      return {
        id: `fsrs_${suite.id}_${pr.id}`,
        suiteId: suite.id,
        principleId: pr.id,
        stage: currentStage,
        prompt: `[Cognitive Apprenticeship - ${suite.title}]\nHow does an expert model "${pr.name}"?\nCore Maxim: ${pr.coreFormulaOrMaxim}`,
        expertThinkAloudQuote: matchingTrace
          ? matchingTrace.tacitHeuristic
          : 'Expert Heuristic: Focus on invariant boundary conditions.',
        underlyingTacitHeuristic: pr.description,
        commonNoviceTrap: pr.noviceMisconception,
        collinsPedagogicalNote:
          'Collins, Brown & Newman (1989): Articulation makes tacit expert heuristics explicit, transforming fuzzy intuitions into durable mental models.',
        recommendedStabilityMultiplier: isExtracted ? 1.4 : 0.85,
      }
    })
  }, [suite, unlockedPrincipleIds, currentStage])

  // The deck request is keyed on suite | stage | extracted principles; a
  // response is applied only while its key still matches, so a stale
  // in-flight response can never render for a different deck — the offline
  // builder above (which mirrors the engine byte-for-byte) covers the
  // in-flight window and manual mode.
  const [apiDeck, setApiDeck] = useState<{
    key: string
    cards: readonly FSRSTacitHeuristicCard[]
  } | null>(null)
  const deckKey = `${suite.id}|${currentStage}|${extractedPrincipleIdList.join(',')}`
  useEffect(() => {
    let stale = false
    apiSend<DeckResponse>('/api/apprenticeship', 'POST', {
      action: 'deck',
      suiteId: suite.id,
      stage: currentStage,
      extractedPrincipleIds: extractedPrincipleIdList,
    })
      .then((res) => {
        if (!stale && res?.cards) setApiDeck({ key: deckKey, cards: res.cards })
      })
      .catch(() => {
        // Manual mode: the offline builder already rendered this deck.
      })
    return () => {
      stale = true
    }
  }, [deckKey, suite, currentStage, extractedPrincipleIdList])
  const exportedCards = apiDeck?.key === deckKey ? apiDeck.cards : fallbackCards

  const handleCopyDeck = () => {
    navigator.clipboard?.writeText(JSON.stringify(exportedCards, null, 2))
    triggerToast('Copied FSRS tacit heuristic cards to clipboard!')
  }

  const currentTrace = suite.traces[activeTraceIndex] || suite.traces[0]

  return (
    <div className="space-y-6">
      <MotionSurface id="studio.cognitive-apprenticeship" className="space-y-6">
        {/* Toast alert */}
        {toastMessage && (
          <div className="fixed bottom-5 end-5 z-50 rounded-lg bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 px-4 py-2.5 text-xs shadow-lg transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter]">
            {toastMessage}
          </div>
        )}

        {/* Header & Suite Selector */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-neutral-200/60 dark:border-(--hub-border)/60 pb-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-strong flex items-center gap-2">
              <Compass className="h-6 w-6 text-ac-text dark:text-indigo-400" />
              {t('s4m.apprenticeship.header.title')}
            </h2>
            <p className="text-xs text-tertiary mt-0.5">
              {t('s4m.apprenticeship.header.citations')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 max-w-full">
            <label htmlFor="suite-select" className="text-xs font-medium text-tertiary">
              {t('s4m.apprenticeship.03')}
            </label>
            <select
              id="suite-select"
              value={selectedSuiteId}
              onChange={(e) => {
                setSelectedSuiteId(e.target.value)
                handleReset()
              }}
              className="rounded-lg border border-neutral-200 dark:border-(--hub-border) bg-(--glass-bg) px-3 py-1.5 text-xs font-medium text-strong shadow-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              {Object.values(suites).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>

            <Button variant="ghost" onClick={handleReset} title={t('s4m.apprenticeship.reset')}>
              <RotateCcw className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Top HUD: Apprenticeship Status & Fading */}
        <CognitiveApprenticeshipHUD
          currentStage={currentStage}
          metrics={metrics}
          onSelectStage={(st) => setCurrentStage(st)}
        />

        {/* Domain Context Banner */}
        <div className="panel-inset p-3.5 sm:p-4 text-xs space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-strong flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-ac-text dark:text-indigo-400" />
              {t('s4m.apprenticeship.persona', { persona: suite.expertPersona })}
            </span>
            <Badge className="bg-indigo-500/10 text-ac-text dark:text-indigo-400 border-indigo-500/20 text-10">
              {suite.domain}
            </Badge>
          </div>
          <p className="text-tertiary">{suite.problemContext}</p>
          <p className="text-11 text-ac-text dark:text-indigo-400 font-medium">
            {t('s4m.apprenticeship.target', { outcome: suite.targetMasteryOutcome })}
          </p>
        </div>

        {/* Main Studio Tabs */}
        <div className="flex border-b border-neutral-200/60 dark:border-(--hub-border)/60 gap-2 overflow-x-auto text-xs font-medium">
          <button
            type="button"
            onClick={() => setActiveTab('traces')}
            className={`px-3.5 py-2 border-b-2 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] flex items-center gap-2 ${
              activeTab === 'traces'
                ? 'border-indigo-600 dark:border-indigo-400 text-ac-text dark:text-indigo-400 font-bold'
                : 'border-transparent text-tertiary hover:text-strong'
            }`}
          >
            <Eye className="h-4 w-4" />
            1. Expert Think-Aloud Traces
            <Badge className="ms-1 text-10 bg-neutral-100 dark:bg-(--hub-panel-2) text-secondary">
              {suite.traces.length}
            </Badge>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('articulation')}
            className={`px-3.5 py-2 border-b-2 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] flex items-center gap-2 ${
              activeTab === 'articulation'
                ? 'border-indigo-600 dark:border-indigo-400 text-ac-text dark:text-indigo-400 font-bold'
                : 'border-transparent text-tertiary hover:text-strong'
            }`}
          >
            <Brain className="h-4 w-4" />
            2. Articulation Crucible
            <Badge className="ms-1 text-10 bg-neutral-100 dark:bg-(--hub-panel-2) text-secondary">
              <bdi dir="ltr">
                {Object.keys(articulationAnswers).length}/{suite.prompts.length}
              </bdi>
            </Badge>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('reflection')}
            className={`px-3.5 py-2 border-b-2 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] flex items-center gap-2 ${
              activeTab === 'reflection'
                ? 'border-indigo-600 dark:border-indigo-400 text-ac-text dark:text-indigo-400 font-bold'
                : 'border-transparent text-tertiary hover:text-strong'
            }`}
          >
            <Compass className="h-4 w-4" />
            3. Comparative Reflection
            <Badge className="ms-1 text-10 bg-neutral-100 dark:bg-(--hub-panel-2) text-secondary">
              <bdi dir="ltr">
                {completedReflectionIds.size}/{suite.reflectionContrasts.length}
              </bdi>
            </Badge>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('deck')}
            className={`px-3.5 py-2 border-b-2 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] flex items-center gap-2 ${
              activeTab === 'deck'
                ? 'border-indigo-600 dark:border-indigo-400 text-ac-text dark:text-indigo-400 font-bold'
                : 'border-transparent text-tertiary hover:text-strong'
            }`}
          >
            <Layers className="h-4 w-4" />
            4. FSRS Tacit Deck &amp; Ledger
            <Badge className="ms-1 text-10 bg-neutral-100 dark:bg-(--hub-panel-2) text-secondary">
              {unlockedPrincipleIds.size} Maxims
            </Badge>
          </button>
        </div>

        {/* TAB 1: EXPERT THINK-ALOUD TRACES (MODELING) */}
        {activeTab === 'traces' && (
          <div className="space-y-6 animate-fade-in">
            {/* Step Selector Ribbon */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {suite.traces.map((trace, idx) => {
                const isSelected = activeTraceIndex === idx
                const isObserved = observedTraceIds.has(trace.id)
                return (
                  <button
                    key={trace.id}
                    type="button"
                    onClick={() => {
                      setActiveTraceIndex(idx)
                      handleObserveTrace(trace.id)
                    }}
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
                      isSelected
                        ? 'border-indigo-600 dark:border-indigo-400 bg-indigo-500/10 text-ac-text dark:text-indigo-400 ring-1 ring-indigo-500/40'
                        : isObserved
                          ? 'border-emerald-500/30 bg-(--glass-bg) text-strong hover:bg-neutral-100/40 dark:hover:bg-(--hub-panel-2)/40'
                          : 'border-neutral-200 dark:border-(--hub-border) bg-neutral-100/40 dark:bg-(--hub-panel-2)/40 text-tertiary hover:bg-white dark:hover:bg-(--hub-panel)'
                    }`}
                  >
                    <span className="font-bold">
                      {t('s4m.chrome.step', { n: trace.stepNumber })}
                    </span>
                    <span className="line-clamp-1">{phaseLabel[trace.phase] ?? trace.phase}</span>
                    {isObserved && (
                      <CheckCircle2 className="h-3.5 w-3.5 text-status-success-text shrink-0" />
                    )}
                  </button>
                )
              })}
            </div>

            {/* Active Trace Deep-Dive */}
            <Panel className="space-y-5 p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-neutral-200/60 dark:border-(--hub-border)/60 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-ac-text dark:text-indigo-400 uppercase tracking-wider">
                      {t('s4m.chrome.step', { n: currentTrace.stepNumber })} •{' '}
                      {phaseLabel[currentTrace.phase] ?? currentTrace.phase}
                    </span>
                    {observedTraceIds.has(currentTrace.id) ? (
                      <Badge className="bg-emerald-500/10 text-status-success-text border-emerald-500/30 text-10">
                        {t('s4m.apprenticeship.trace.observed')}
                      </Badge>
                    ) : (
                      <Badge className="bg-amber-500/10 text-status-warning-text border-amber-500/30 text-10">
                        {t('s4m.apprenticeship.trace.pending')}
                      </Badge>
                    )}
                  </div>
                  <h3 className="text-base font-bold text-strong mt-0.5">{currentTrace.title}</h3>
                </div>

                {!observedTraceIds.has(currentTrace.id) && (
                  <Button
                    variant="secondary"
                    onClick={() => handleObserveTrace(currentTrace.id)}
                    className="px-2.5 py-1 text-xs"
                  >
                    <Eye className="me-1.5 h-3.5 w-3.5" />
                    {t('s4m.apprenticeship.trace.mark')}
                  </Button>
                )}
              </div>

              {/* Split View: Observable Action vs Hidden Tacit Heuristic */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Observable External Action */}
                <div className="panel-inset p-4 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-strong">
                    <Eye className="h-4 w-4 text-status-info-text" />
                    {t('s4m.apprenticeship.trace.action')}
                  </div>
                  <p className="text-xs text-tertiary leading-relaxed">
                    {currentTrace.observableAction}
                  </p>
                </div>

                {/* Invisible Tacit Heuristic */}
                <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/5 p-4 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-ac-text dark:text-indigo-400">
                    <Brain className="h-4 w-4" />
                    {t('s4m.apprenticeship.trace.tacit')}
                  </div>
                  <p className="panel-inset text-xs text-strong leading-relaxed font-mono p-2.5 border-indigo-500/20">
                    {currentTrace.tacitHeuristic}
                  </p>
                </div>
              </div>

              {/* Tradeoffs Considered */}
              <div className="space-y-2">
                <span className="text-xs font-semibold text-strong flex items-center gap-1.5">
                  <Wrench className="h-3.5 w-3.5 text-status-warning-text" />
                  {t('s4m.apprenticeship.trace.tradeoffs')}
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {currentTrace.tradeoffsConsidered.map((t, i) => (
                    <div key={i} className="panel-inset p-2.5 text-tertiary flex items-start gap-2">
                      <ArrowRight className="h-3.5 w-3.5 text-ac-text dark:text-indigo-400 shrink-0 mt-0.5 rtl:-scale-x-100" />
                      <span>{t}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Rejected Alternatives */}
              {currentTrace.rejectedAlternatives.length > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-danger-text dark:text-danger-text flex items-center gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    {t('s4m.apprenticeship.trace.rejected')}
                  </span>
                  <div className="space-y-2 text-xs">
                    {currentTrace.rejectedAlternatives.map((rej, i) => (
                      <div
                        key={i}
                        className="rounded-lg border border-rose-500/20 bg-rose-50 dark:bg-rose-950/20 p-3 space-y-1 text-xs"
                      >
                        <div className="font-semibold text-danger-text dark:text-danger-text">
                          {t('s4m.apprenticeship.trace.alternative', {
                            alternative: rej.alternative,
                          })}
                        </div>
                        <div className="text-secondary leading-relaxed">
                          {t('s4m.apprenticeship.trace.fatal', { reason: rej.reason })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Metacognitive Self-Correction */}
              {currentTrace.metacognitiveSelfCorrection && (
                <div className="panel-inset p-3.5 space-y-1.5 text-xs">
                  <div className="font-semibold text-strong flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-status-warning-text" />
                    {t('s4m.apprenticeship.trace.correction')}
                  </div>
                  <p className="text-tertiary leading-relaxed italic">
                    {t('s4m.apprenticeship.trace.quoted', {
                      note: currentTrace.metacognitiveSelfCorrection,
                    })}
                  </p>
                </div>
              )}
            </Panel>
          </div>
        )}

        {/* TAB 2: ARTICULATION CRUCIBLE */}
        {activeTab === 'articulation' && (
          <div className="space-y-6 animate-fade-in">
            <div className="panel p-4 text-xs space-y-1">
              <span className="font-semibold text-strong flex items-center gap-1.5">
                <Brain className="h-4 w-4 text-ac-text dark:text-indigo-400" />
                {t('s4m.apprenticeship.articulation.title')}
              </span>
              <p dir="auto" className="text-tertiary">
                {t('s4m.apprenticeship.articulation.body')}
              </p>
            </div>

            <div className="space-y-5">
              {suite.prompts.map((p) => {
                const currentAnswer = articulationAnswers[p.id]

                return (
                  <Panel key={p.id} className="p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-neutral-200/60 dark:border-(--hub-border)/60 pb-2.5">
                      <div>
                        <span className="text-11 font-bold text-ac-text dark:text-indigo-400 uppercase tracking-wider">
                          {p.cognitiveSkillTested}
                        </span>
                        <h4 className="text-sm font-bold text-strong mt-0.5">{p.promptTitle}</h4>
                      </div>

                      {currentAnswer && (
                        <Badge
                          className={`text-10 ${
                            currentAnswer.score >= 0.8
                              ? 'bg-emerald-500/10 text-status-success-text border-emerald-500/30'
                              : 'bg-amber-500/10 text-status-warning-text border-amber-500/30'
                          }`}
                        >
                          {formatAppPercent(currentAnswer.score)} Alignment
                        </Badge>
                      )}
                    </div>

                    <p className="text-xs font-medium text-strong leading-relaxed">{p.question}</p>

                    {/* Options */}
                    <div className="space-y-2">
                      {p.options.map((opt) => {
                        const isSelected = currentAnswer?.optionId === opt.id

                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => handleSelectArticulation(p.id, opt.id)}
                            className={`w-full text-start rounded-lg p-3 border transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] text-xs ${
                              isSelected
                                ? opt.tacitAlignmentScore >= 0.8
                                  ? 'border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500/40 text-strong'
                                  : 'border-amber-500 bg-amber-500/10 ring-1 ring-amber-500/40 text-strong'
                                : 'border-neutral-200 dark:border-(--hub-border) bg-(--glass-bg) hover:bg-neutral-100/40 dark:hover:bg-(--hub-panel-2)/40 text-strong'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="leading-relaxed">{opt.text}</span>
                              {isSelected && (
                                <CheckCircle2
                                  className={`h-4 w-4 shrink-0 mt-0.5 ${
                                    opt.tacitAlignmentScore >= 0.8
                                      ? 'text-status-success-text'
                                      : 'text-status-warning-text'
                                  }`}
                                />
                              )}
                            </div>

                            {/* Diagnostic Feedback upon Selection */}
                            {isSelected && (
                              <div className="mt-2.5 pt-2 border-t border-neutral-200/60 dark:border-(--hub-border)/60 text-11 text-tertiary leading-relaxed">
                                <span className="font-semibold text-strong">
                                  Diagnostic Feedback:{' '}
                                </span>
                                {opt.diagnosticFeedback}
                              </div>
                            )}
                          </button>
                        )
                      })}
                    </div>

                    {/* Open Articulation Box */}
                    <div className="pt-2 space-y-1.5">
                      <label
                        htmlFor={`open-art-${p.id}`}
                        className="text-11 font-semibold text-tertiary flex items-center gap-1"
                      >
                        <BookOpen className="h-3 w-3 text-ac-text dark:text-indigo-400" />
                        {t('s4m.apprenticeship.articulation.scaffold')}
                      </label>
                      <textarea
                        id={`open-art-${p.id}`}
                        rows={2}
                        value={openArticulationTexts[p.id] || ''}
                        onChange={(e) =>
                          setOpenArticulationTexts((prev) => ({ ...prev, [p.id]: e.target.value }))
                        }
                        placeholder={p.openArticulationScaffold}
                        className="w-full rounded-lg border border-neutral-200 dark:border-(--hub-border) bg-(--glass-bg) p-2.5 text-xs text-strong placeholder:text-tertiary/60 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>
                  </Panel>
                )
              })}
            </div>
          </div>
        )}

        {/* TAB 3: COMPARATIVE REFLECTION */}
        {activeTab === 'reflection' && (
          <div className="space-y-6 animate-fade-in">
            <div className="panel-inset p-4 text-xs space-y-1">
              <span className="font-semibold text-strong flex items-center gap-1.5">
                <Compass className="h-4 w-4 text-ac-text dark:text-indigo-400" />
                {t('s4m.apprenticeship.reflection.title')}
              </span>
              <p dir="auto" className="text-secondary">
                {t('s4m.apprenticeship.reflection.body')}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5">
              {suite.reflectionContrasts.map((rc) => {
                const isDone = completedReflectionIds.has(rc.id)

                return (
                  <Panel key={rc.id} className="p-5 space-y-4">
                    <div className="flex items-center justify-between border-b border-neutral-200/80 dark:border-(--hub-border)/80 pb-2.5">
                      <h4 className="text-sm font-bold text-strong flex items-center gap-2">
                        <Sparkles className="h-4 w-4 text-status-warning-text" />
                        {t('s4m.apprenticeship.reflection.aspect', { aspect: rc.aspect })}
                      </h4>
                      <Button
                        variant={isDone ? 'secondary' : 'primary'}
                        onClick={() => handleToggleReflection(rc.id)}
                        className="px-2.5 py-1 text-xs"
                      >
                        {isDone
                          ? t('s4m.apprenticeship.reflection.completed')
                          : t('s4m.apprenticeship.reflection.mark')}
                      </Button>
                    </div>

                    {/* Novice vs Expert Contrast Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 space-y-1.5">
                        <span className="font-semibold text-status-warning-text flex items-center gap-1">
                          <Users className="h-3.5 w-3.5" />
                          {t('s4m.apprenticeship.reflection.novice')}
                        </span>
                        <p className="text-secondary leading-relaxed">{rc.noviceApproach}</p>
                      </div>

                      <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 space-y-1.5">
                        <span className="font-semibold text-status-success-text flex items-center gap-1">
                          <Brain className="h-3.5 w-3.5" />
                          {t('s4m.apprenticeship.reflection.expert')}
                        </span>
                        <p className="text-strong leading-relaxed font-medium">
                          {rc.expertApproach}
                        </p>
                      </div>
                    </div>

                    {/* Underlying Mental Model Shift */}
                    <div className="panel-inset p-3 text-xs space-y-1">
                      <span className="font-semibold text-strong">
                        {t('s4m.apprenticeship.reflection.shift')}
                      </span>
                      <p className="text-secondary">{rc.underlyingMentalModel}</p>
                    </div>

                    {/* Golden Insight */}
                    <div className="rounded-lg border border-indigo-500/30 bg-indigo-500/5 p-3 text-xs space-y-1">
                      <span className="font-bold text-ac-text dark:text-indigo-400 flex items-center gap-1">
                        <Sparkles className="h-3.5 w-3.5" />
                        {t('s4m.apprenticeship.reflection.golden')}
                      </span>
                      <p className="text-strong font-mono">{rc.goldenInsight}</p>
                    </div>
                  </Panel>
                )
              })}
            </div>
          </div>
        )}

        {/* TAB 4: FSRS TACIT DECK & LEDGER */}
        {activeTab === 'deck' && (
          <div className="space-y-6 animate-fade-in">
            {/* Unlocked Principles Ledger */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-strong flex items-center gap-1.5">
                  <Brain className="h-4 w-4 text-ac-text dark:text-indigo-400" />
                  {t('s4m.apprenticeship.deck.ledger')}
                </span>
                <span className="text-tertiary">
                  {t('s4m.apprenticeship.deck.unlocked', {
                    unlocked: unlockedPrincipleIds.size,
                    total: suite.principles.length,
                  })}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {suite.principles.map((pr) => {
                  const isUnlocked = unlockedPrincipleIds.has(pr.id)

                  return (
                    <div
                      key={pr.id}
                      className={`rounded-xl border p-3.5 space-y-1.5 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
                        isUnlocked
                          ? 'border-emerald-500/40 bg-(--glass-bg) shadow-sm'
                          : 'border-neutral-200/60 dark:border-(--hub-border)/60 bg-neutral-50 dark:bg-(--hub-panel-2) opacity-75'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-strong">{pr.name}</span>
                        {isUnlocked ? (
                          <Badge className="bg-emerald-500/10 text-status-success-text border-emerald-500/30 text-10">
                            {t('s4m.apprenticeship.deck.unlockedBadge')}
                          </Badge>
                        ) : (
                          <Badge className="bg-neutral-100 dark:bg-neutral-800 text-tertiary border-neutral-200 dark:border-(--hub-border) text-10">
                            {t('s4m.apprenticeship.deck.lockedBadge')}
                          </Badge>
                        )}
                      </div>
                      <p className="font-mono text-11 text-ac-text dark:text-indigo-400">
                        {pr.coreFormulaOrMaxim}
                      </p>
                      <p className="text-secondary text-11 line-clamp-2">{pr.description}</p>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* FSRS Flashcards Header & Export */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-neutral-200/80 dark:border-(--hub-border)/80 pt-4">
              <div>
                <h3 className="text-sm font-bold text-strong flex items-center gap-1.5">
                  <Layers className="h-4 w-4 text-ac-text dark:text-indigo-400" />
                  {t('s4m.apprenticeship.deck.title', { count: exportedCards.length })}
                </h3>
                <p dir="auto" className="text-xs text-secondary">
                  {t('s4m.apprenticeship.deck.body')}
                </p>
              </div>

              <Button variant="secondary" onClick={handleCopyDeck} className="px-2.5 py-1 text-xs">
                <Copy className="me-1.5 h-3.5 w-3.5" />
                {t('s4m.apprenticeship.deck.copy')}
              </Button>
            </div>

            {/* Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {exportedCards.map((card) => (
                <Panel key={card.id} className="p-4 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between text-10 text-tertiary border-b border-neutral-200/80 dark:border-(--hub-border)/80 pb-1.5">
                    <span className="font-mono">{card.id}</span>
                    <Badge className="bg-indigo-500/10 text-ac-text dark:text-indigo-400 border-indigo-500/20 text-10">
                      {t('s4m.apprenticeship.deck.multiplier', {
                        factor: card.recommendedStabilityMultiplier,
                      })}
                    </Badge>
                  </div>

                  <div className="space-y-1">
                    <span className="font-semibold text-strong">
                      {t('s4m.apprenticeship.deck.front')}
                    </span>
                    <p className="panel-inset text-secondary p-2 whitespace-pre-line font-mono text-11">
                      {card.prompt}
                    </p>
                  </div>

                  <div className="space-y-1">
                    <span className="font-semibold text-ac-text dark:text-indigo-400">
                      {t('s4m.apprenticeship.deck.quote')}
                    </span>
                    <p className="text-strong italic bg-indigo-500/5 p-2 rounded border border-indigo-500/20">
                      {t('s4m.apprenticeship.deck.quoted', { quote: card.expertThinkAloudQuote })}
                    </p>
                  </div>

                  <div className="space-y-1">
                    <span className="font-semibold text-danger-text dark:text-danger-text">
                      {t('s4m.apprenticeship.deck.trap')}
                    </span>
                    <p className="text-secondary text-11">{card.commonNoviceTrap}</p>
                  </div>
                </Panel>
              ))}
            </div>
          </div>
        )}
      </MotionSurface>
    </div>
  )
}
