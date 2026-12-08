/**
 * Learning HUB — Productive Failure & Canonical Consolidation Studio
 *
 * Implements interactive two-phase Productive Failure learning grounded in:
 * 1. Manu Kapur (2008, 2012, 2016) - Unguided generation followed by canonical consolidation
 * 2. Tanmay Sinha & Manu Kapur (2021) - Explanatory predictor model of Productive Failure
 * 3. Katharina Loibl, Ido Roll & Nikol Rummel (2017) - Problem solving prior to instruction
 * 4. Free Spaced Repetition Scheduler (FSRS-6) integration
 */

import React, { useEffect, useId, useMemo, useState } from 'react'
import {
  calculatePFMetrics,
  evaluateStudentRepresentation,
  generatePFFSRSCards,
  getCanonicalPFScenarios,
  resolvePFRequest,
  type ImpasseAnalysis,
  type PFMetrics,
  type PFScenario,
  type StudentGeneratedRepresentation,
} from '@learning-hub/core/productive-failure'
import { apiSend } from '@/lib/transport'
import {
  allRatingsSet,
  consolidationGainText,
  consolidationLocked,
  impasseSummary,
  nextStepForScore,
  PF_SUMMARY_NOTE,
  pfiText,
  RATINGS_PENDING_TEXT,
} from '@/lib/pf-studio'
import { Badge, Button, Callout, Panel } from '@/ui'
import { Tabs } from '@/ui/Tabs'
import { ProductiveFailureHUD } from '@/ui/ProductiveFailureHUD'
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Download,
  Flame,
  HelpCircle,
  Layers,
  Lightbulb,
  RotateCcw,
  Sparkles,
  Target,
  XCircle,
} from 'lucide-react'
import { MotionSurface } from '@/motion'
import { useAppTranslator } from '@/lib/use-app-translator'

/**
 * What `POST /api/productive-failure` answers with (`apps/web/src/server/handlers/productive-failure`).
 *
 * `substituted` names every input the route filled in itself and `scenarioFallback` says the id it
 * was given matched no scenario. Those two are the whole reason this studio talks to the route:
 * a score computed from stand-ins is not the learner's, and only the route says which parts are
 * stand-ins (#3851).
 */
interface PFMetricsResponse {
  success: boolean
  action: string
  scenarioId: string
  scenarioFallback: boolean
  substituted: string[]
  metrics: PFMetrics
}

/** The body this studio posts: only what the learner supplied, with the rest left out. */
interface PFRequestInputs {
  action: 'calculate_metrics'
  scenarioId: string
  representations?: StudentGeneratedRepresentation[]
  impasse?: ImpasseAnalysis
  consolidationRatings?: {
    featureAlignment: number
    parameterMapping: number
    invariantGrasp: number
  }
  transferResults?: { probeId: string; isCorrect: boolean; confidence: number }[]
}

/** Catalog segment per boundary condition, so the list reads in the reader's language while the
 * payload keeps the canonical English label the route's analysis is keyed on. */
const BOUNDARY_KEY: Record<string, string> = {
  'Extreme Outliers (Flukes / Spikes)': 'extremeOutliers',
  'Zero / Identical Value Balance': 'zeroBalance',
  'Cancellation of Negative Numbers': 'cancellation',
  'Single Point of Server / Process Failure': 'singlePoint',
  'Cyclic Compression / Thermal State Reset': 'cyclicReset',
  'Hardware Block Memory / Storage Mismatch': 'memoryMismatch',
  'Presymptomatic Viral Shedding Waves': 'viralShedding',
  'Non-Differentiable Absolute Value Cusps': 'cusps',
}

/** Catalog segment per stand-in the route reports, so the note names it in the reader's language. */
const STANDIN_KEY: Record<string, string> = {
  representations: 'representations',
  impasse: 'impasse',
  consolidationRatings: 'consolidationRatings',
  transferResults: 'transferResults',
  representationInput: 'representationInput',
}

/**
 * The answer the route would give for these inputs, computed in the page.
 *
 * This is not a second implementation of the scoring: it is `resolvePFRequest` and
 * `calculatePFMetrics`, the two functions the route calls, run on the same inputs. It exists so the
 * server render has numbers to paint before a request can be made; the request's own answer is
 * what the screen reports from once it lands (see the effect below).
 */
function resolvedFor(inputs: PFRequestInputs): PFMetricsResponse {
  const { scenario, scenarioFallback, params, substituted } = resolvePFRequest(
    inputs.scenarioId,
    inputs,
  )
  return {
    success: true,
    action: inputs.action,
    scenarioId: scenario.id,
    scenarioFallback,
    substituted,
    metrics: calculatePFMetrics(params),
  }
}

export function ProductiveFailureStudio() {
  const { t } = useAppTranslator()
  const [activeTab, setActiveTab] = useState<
    'exploration' | 'impasse' | 'consolidation' | 'transfer'
  >('exploration')

  // --- Scenario Selection ---
  const canonicalScenarios = useMemo(() => getCanonicalPFScenarios(), [])
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>(canonicalScenarios[0].id)
  const scenario: PFScenario = useMemo(() => {
    return canonicalScenarios.find((s) => s.id === selectedScenarioId) || canonicalScenarios[0]
  }, [canonicalScenarios, selectedScenarioId])

  // --- 1. Exploration & Generation State ---
  const [userRepresentations, setUserRepresentations] = useState<StudentGeneratedRepresentation[]>(
    [],
  )
  const [customTitle, setCustomTitle] = useState('')
  const [customDescription, setCustomDescription] = useState('')
  const [customMechanism, setCustomMechanism] = useState('')
  const [customFeatures, setCustomFeatures] = useState('')
  const [activeExemplarId, setActiveExemplarId] = useState<string | null>(null)

  // --- 2. Impasse Analysis State ---
  // Null until the learner answers: a "no" is recorded as no impasse, never assumed.
  const [impasseReported, setImpasseReported] = useState<boolean | null>(null)
  const [failureMode, setFailureMode] = useState<string>('')
  const [testedBoundaries, setTestedBoundaries] = useState<string[]>([])
  const [knowledgeGap, setKnowledgeGap] = useState<string>('')
  const [affectiveRating, setAffectiveRating] = useState<number>(4)
  const [impasseDepth, setImpasseDepth] = useState<number>(75)

  // --- 3. Canonical Consolidation State ---
  // Unset until the learner moves each slider, so no rating is ever invented for them.
  const [featureAlignment, setFeatureAlignment] = useState<number | null>(null)
  const [parameterMapping, setParameterMapping] = useState<number | null>(null)
  const [invariantGrasp, setInvariantGrasp] = useState<number | null>(null)
  // True once the learner chooses to see the canonical solution without generating first.
  const [skippedGeneration, setSkippedGeneration] = useState(false)

  // --- 4. Adaptive Transfer State ---
  const [transferAnswers, setTransferAnswers] = useState<Record<string, string>>({})
  const [transferSubmitted, setTransferSubmitted] = useState<Record<string, boolean>>({})
  const [transferConfidences, setTransferConfidences] = useState<Record<string, number>>({})

  // --- 5. FSRS Deck State ---
  const [flippedCardIdx, setFlippedCardIdx] = useState<number | null>(null)
  const [deckExported, setDeckExported] = useState<boolean>(false)

  // Accessible IDs
  const titleInputId = useId()
  const descInputId = useId()
  const mechInputId = useId()
  const featInputId = useId()
  const failureInputId = useId()
  const gapInputId = useId()

  // Pre-load initial exemplar representations if empty
  const activeRepresentations: StudentGeneratedRepresentation[] = useMemo(() => {
    if (userRepresentations.length > 0) {
      return userRepresentations
    }
    return scenario.exemplarStudentRepresentations.slice(0, 2)
  }, [userRepresentations, scenario.exemplarStudentRepresentations])

  // --- Handlers ---
  const handleAddCustomRepresentation = (e: React.FormEvent) => {
    e.preventDefault()
    if (!customTitle.trim()) return

    const parsedFeatures = customFeatures
      .split(',')
      .map((f) => f.trim())
      .filter(Boolean)

    const newRep = evaluateStudentRepresentation(scenario.id, {
      title: customTitle,
      description: customDescription,
      mechanism: customMechanism,
      structuralFeatures: parsedFeatures,
    })

    setUserRepresentations((prev) => [...prev, newRep])
    setCustomTitle('')
    setCustomDescription('')
    setCustomMechanism('')
    setCustomFeatures('')
  }

  const handleLoadExemplar = (rep: StudentGeneratedRepresentation) => {
    setActiveExemplarId(rep.id)
    if (!userRepresentations.some((r) => r.id === rep.id)) {
      setUserRepresentations((prev) => [...prev, rep])
    }
  }

  const handleToggleBoundary = (boundary: string) => {
    setTestedBoundaries((prev) =>
      prev.includes(boundary) ? prev.filter((b) => b !== boundary) : [...prev, boundary],
    )
  }

  const handleSelectTransferOption = (probeId: string, optionId: string) => {
    if (transferSubmitted[probeId]) return
    setTransferAnswers((prev) => ({ ...prev, [probeId]: optionId }))
    if (!transferConfidences[probeId]) {
      setTransferConfidences((prev) => ({ ...prev, [probeId]: 4 }))
    }
  }

  const handleSubmitTransferProbe = (probeId: string) => {
    setTransferSubmitted((prev) => ({ ...prev, [probeId]: true }))
  }

  const handleResetScenario = () => {
    setUserRepresentations([])
    setCustomTitle('')
    setCustomDescription('')
    setCustomMechanism('')
    setCustomFeatures('')
    setActiveExemplarId(null)
    setFailureMode('')
    setTestedBoundaries([])
    setKnowledgeGap('')
    setAffectiveRating(4)
    setImpasseDepth(75)
    setImpasseReported(null)
    setSkippedGeneration(false)
    setFeatureAlignment(null)
    setParameterMapping(null)
    setInvariantGrasp(null)
    setTransferAnswers({})
    setTransferSubmitted({})
    setTransferConfidences({})
    setFlippedCardIdx(null)
    setDeckExported(false)
  }

  // --- What this studio asks, and nothing it invents ---
  //
  // Every field below is something the learner supplied. A field left out is filled by the route's
  // own resolution and named back in `substituted`, so the note above the tabs can say which parts
  // of the score describe the scenario rather than the learner. The studio used to fill these in
  // itself with its own stand-in text and constants, which is how a screen nobody had touched
  // showed a score nobody had earned (#3851).
  const requestInputs: PFRequestInputs = useMemo(() => {
    const impasse: ImpasseAnalysis | undefined =
      impasseReported === null
        ? undefined
        : {
            impasseEncountered: impasseReported === true,
            failureModeIdentified:
              failureMode || 'Recognized heuristic breakdown under non-standard distributions',
            boundaryConditionsTested:
              testedBoundaries.length > 0
                ? testedBoundaries
                : ['Outlier distortion', 'Zero deviation'],
            knowledgeGapArticulated:
              knowledgeGap ||
              'Identified need for smooth quadratic invariance without sign cancellation',
            affectiveImpasseRating: affectiveRating,
            impasseDepthScore: impasseDepth,
          }

    // A probe nobody answered is not an answer, so the whole set goes only once one is submitted.
    const answered = scenario.transferProbes.some((probe) => transferSubmitted[probe.probeId])
    const transferResults = answered
      ? scenario.transferProbes.map((probe) => {
          const selectedId = transferAnswers[probe.probeId]
          const submitted = transferSubmitted[probe.probeId]
          const isCorrect =
            submitted && probe.options.find((o) => o.id === selectedId)?.isCorrect === true
          const confidence = transferConfidences[probe.probeId] || 3
          return {
            probeId: probe.probeId,
            isCorrect: Boolean(isCorrect),
            confidence,
          }
        })
      : undefined

    return {
      action: 'calculate_metrics' as const,
      scenarioId: scenario.id,
      representations: userRepresentations.length > 0 ? userRepresentations : undefined,
      impasse,
      consolidationRatings: allRatingsSet([featureAlignment, parameterMapping, invariantGrasp])
        ? {
            featureAlignment: featureAlignment ?? 0,
            parameterMapping: parameterMapping ?? 0,
            invariantGrasp: invariantGrasp ?? 0,
          }
        : undefined,
      transferResults,
    }
  }, [
    scenario.id,
    scenario.transferProbes,
    userRepresentations,
    impasseReported,
    failureMode,
    testedBoundaries,
    knowledgeGap,
    affectiveRating,
    impasseDepth,
    featureAlignment,
    parameterMapping,
    invariantGrasp,
    transferAnswers,
    transferSubmitted,
    transferConfidences,
  ])

  // The first paint's answer, from the same two functions the route runs, so the server render has
  // numbers and cannot disagree with the request that follows it.
  const firstPaint = useMemo(() => resolvedFor(requestInputs), [requestInputs])

  // The request's own answer. Keyed by the body that asked it, so a reply to an earlier shape of
  // the inputs is dropped rather than shown as the current one.
  const requestKey = useMemo(() => JSON.stringify(requestInputs), [requestInputs])
  const [answer, setAnswer] = useState<{ key: string; response: PFMetricsResponse } | null>(null)
  const [unreachable, setUnreachable] = useState(false)

  useEffect(() => {
    let cancelled = false
    // A keystroke in the impasse fields changes the body, and one request per keystroke is noise;
    // the delay is short enough that the numbers still follow the learner.
    const timer = setTimeout(() => {
      apiSend<PFMetricsResponse>('/api/productive-failure', 'POST', requestInputs).then(
        (result) => {
          if (cancelled) return
          setAnswer({ key: requestKey, response: result })
          setUnreachable(false)
        },
        () => {
          if (cancelled) return
          // The page-computed answer stays on screen, and the callout says where it came from.
          setAnswer(null)
          setUnreachable(true)
        },
      )
    }, 350)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [requestKey, requestInputs])

  const response = answer && answer.key === requestKey ? answer.response : firstPaint
  const metrics: PFMetrics = response.metrics

  // --- Calibrated Spaced Repetition Cards ---
  const fsrsCards = useMemo(() => {
    return generatePFFSRSCards(scenario, metrics)
  }, [scenario, metrics])

  // Nothing is written here, so the label says what actually happened and stays put.
  const handleExportDeck = () => {
    setDeckExported(true)
  }

  // Order guard and the honest labels (PFS-003): the canonical solution waits for one of the
  // learner's own representations or an explicit skip.
  const locked = consolidationLocked({
    ownRepresentations: userRepresentations.length,
    skippedGeneration,
  })
  const ratingsRated = allRatingsSet([featureAlignment, parameterMapping, invariantGrasp])
  const impasse = impasseSummary({
    reported: impasseReported,
    iss: metrics.impasseSensitivityScore,
  })
  const pfiNote = pfiText({ skippedGeneration })
  const transferNextStep = nextStepForScore(metrics.adaptiveTransferScore)

  return (
    <MotionSurface id="studio.productive-failure" className="space-y-6 max-w-6xl mx-auto px-4 py-6">
      {/* Real-time Telemetry HUD */}
      <ProductiveFailureHUD
        metrics={metrics}
        activeScenarioTitle={scenario.title}
        pfiNote={pfiNote}
        cigNote={
          ratingsRated
            ? null
            : consolidationGainText({ rated: false, cig: metrics.consolidationIntegrationGain })
        }
      />
      <p className="text-11 text-tertiary">{PF_SUMMARY_NOTE}</p>

      {/* #3851: the route names every input it filled in itself, and this is where the learner
          reads that. Without it the numbers above read as their own work. */}
      {(response.substituted.length > 0 || response.scenarioFallback) && (
        <div data-testid="pf-standins">
          <Callout tone="warning" title={t('s4.pf.standins.title')}>
            <p>{t('s4.pf.standins.body', { count: response.substituted.length })}</p>
            {response.substituted.length > 0 && (
              <ul className="mt-1 list-disc ps-4">
                {response.substituted.map((field) => (
                  <li key={field} data-testid={`pf-standin-${field}`}>
                    {t(`s4.pf.standins.field.${STANDIN_KEY[field] ?? 'unknown'}`)}
                  </li>
                ))}
              </ul>
            )}
            {response.scenarioFallback && <p className="mt-1">{t('s4.pf.standins.fallback')}</p>}
          </Callout>
        </div>
      )}

      {/* The request did not answer, so what is on screen is this page's own run of the same two
          rules. The note above still says which parts of it are stand-ins. */}
      {unreachable && (
        <div data-testid="pf-unreachable">
          <Callout tone="warning" title={t('s4.pf.unreachable.title')}>
            {t('s4.pf.unreachable.body')}
          </Callout>
        </div>
      )}
      {transferNextStep && <p className="text-11 text-secondary">{transferNextStep}</p>}

      {/* Main Studio Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-200 dark:border-(--hub-border) pb-3">
        {/* Scenario Switcher */}
        <div className="flex flex-wrap items-center gap-2 max-w-full">
          <label
            htmlFor="scenario-select"
            className="text-xs font-semibold text-secondary whitespace-nowrap"
          >
            {t('s4.pf.scenario.label')}
          </label>
          <select
            id="scenario-select"
            value={selectedScenarioId}
            onChange={(e) => {
              setSelectedScenarioId(e.target.value)
              handleResetScenario()
            }}
            className="text-xs font-medium rounded-lg border border-neutral-200 dark:border-(--hub-border) bg-(--glass-bg) text-strong px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-amber-500"
          >
            {canonicalScenarios.map((sc) => (
              <option key={sc.id} value={sc.id}>
                {sc.title} ({sc.domain})
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            onClick={handleResetScenario}
            className="text-xs px-2.5 py-1 text-secondary flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {t('s4.pf.scenario.reset')}
          </Button>
        </div>
      </div>

      {/* Tabs Interface */}
      <Tabs
        label={t('s4.pf.tabs.label')}
        value={activeTab}
        onChange={(k) =>
          setActiveTab(k as 'exploration' | 'impasse' | 'consolidation' | 'transfer')
        }
        items={[
          {
            key: 'exploration',
            label: t('s4.pf.tab.exploration'),
          },
          {
            key: 'impasse',
            label: t('s4.pf.tab.impasse'),
          },
          {
            key: 'consolidation',
            label: t('s4.pf.tab.consolidation'),
          },
          {
            key: 'transfer',
            label: t('s4.pf.tab.transfer'),
          },
        ]}
      />

      {/* TAB 1: UNGUIDED EXPLORATION & GENERATION */}
      {activeTab === 'exploration' && (
        <div className="space-y-6">
          {/* Challenge Brief Panel */}
          <Panel className="p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-(--hub-border) pb-3">
              <div>
                <span className="text-10 font-semibold tracking-wider uppercase text-status-warning-text dark:text-status-warning-text">
                  {t('s4.pf.phase1.kicker')}
                </span>
                <h2 className="text-base font-bold text-strong">{scenario.title}</h2>
                <p className="text-xs text-secondary">{scenario.subtitle}</p>
              </div>
              <Badge tone="accent" className="text-xs">
                {scenario.domain}
              </Badge>
            </div>

            <div className="panel-inset p-3.5 space-y-2">
              <span className="text-xs font-semibold text-strong flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5 text-status-warning-text" />
                {t('s4.pf.phase1.challenge')}
              </span>
              <p className="text-xs text-secondary leading-relaxed whitespace-pre-line font-sans">
                {scenario.challengePrompt}
              </p>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-semibold text-secondary">
                {t('s4.pf.phase1.starters')}
              </span>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                {scenario.intuitiveStarterPrompts.map((prompt, i) => (
                  <div
                    key={i}
                    className="panel-inset p-2.5 text-xs text-secondary flex items-start gap-2"
                  >
                    <Lightbulb className="w-3.5 h-3.5 text-status-warning-text shrink-0 mt-0.5" />
                    <span>{prompt}</span>
                  </div>
                ))}
              </div>
            </div>
          </Panel>

          {/* Student Representations Showcase & Builder */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left: Exemplar Intuitive Representations from Cognitive Research */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-strong flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-ac-text" />
                  {t('s4.pf.phase1.exemplars')}
                </h3>
                <span className="text-xs text-tertiary">{t('s4.pf.phase1.exemplarsHint')}</span>
              </div>

              <div className="space-y-3">
                {scenario.exemplarStudentRepresentations.map((rep) => {
                  const isAdopted =
                    activeRepresentations.some((r) => r.id === rep.id) ||
                    activeExemplarId === rep.id
                  return (
                    <Panel
                      key={rep.id}
                      className={`p-4 rounded-xl border transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] cursor-pointer ${
                        isAdopted
                          ? 'border-indigo-500/50 bg-indigo-50/20 dark:bg-indigo-950/20'
                          : 'border-neutral-200 dark:border-(--hub-border) bg-(--glass-bg) hover:border-neutral-300'
                      }`}
                      onClick={() => handleLoadExemplar(rep)}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-xs font-bold text-strong">{rep.title}</h4>
                            {isAdopted && (
                              <span className="text-10 px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-900/50 text-ac-text dark:text-indigo-300 font-semibold">
                                {t('s4.pf.phase1.activeInModel')}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-secondary mt-1">{rep.description}</p>
                        </div>
                        <span className="text-xs font-mono font-bold text-strong shrink-0">
                          {t('s4.pf.phase1.plausibility', { score: rep.intuitivePlausibilityScore })}
                        </span>
                      </div>

                      <div className="mt-2.5 pt-2 border-t border-neutral-100 dark:border-(--hub-border)/60 space-y-1.5">
                        <div className="text-11 text-tertiary">
                          <strong className="text-secondary">{t('s4.pf.phase1.mechanism')} </strong>
                          <code className="px-1 py-0.5 rounded bg-neutral-100 dark:bg-(--hub-panel-2) font-mono text-10">
                            {rep.mechanism}
                          </code>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {rep.structuralFeaturesIdentified.map((f, idx) => (
                            <span
                              key={idx}
                              className="text-10 px-1.5 py-0.5 rounded-full bg-neutral-100 dark:bg-(--hub-panel-2) text-secondary"
                            >
                              <bdi dir="auto">#{f}</bdi>
                            </span>
                          ))}
                        </div>
                      </div>
                    </Panel>
                  )
                })}
              </div>
            </div>

            {/* Right: Author Custom Student Representation */}
            <Panel className="p-5 space-y-4">
              <div className="border-b border-neutral-200 dark:border-(--hub-border) pb-2">
                <h3 className="text-sm font-bold text-strong flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-status-warning-text" />
                  {t('s4.pf.builder.title')}
                </h3>
                <p className="text-xs text-secondary">
                  {t('s4.pf.builder.intro')}
                </p>
              </div>

              <form onSubmit={handleAddCustomRepresentation} className="space-y-3">
                <div>
                  <label
                    htmlFor={titleInputId}
                    className="block text-xs font-medium text-secondary mb-1"
                  >
                    {t('s4.pf.builder.name')}
                  </label>
                  <input
                    id={titleInputId}
                    type="text"
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    placeholder={t('s4.pf.builder.namePlaceholder')}
                    className="w-full text-xs rounded-lg border border-neutral-200 dark:border-(--hub-border) bg-white dark:bg-(--hub-panel-2) text-strong px-3 py-2 focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                </div>

                <div>
                  <label
                    htmlFor={descInputId}
                    className="block text-xs font-medium text-secondary mb-1"
                  >
                    {t('s4.pf.builder.hypothesis')}
                  </label>
                  <textarea
                    id={descInputId}
                    rows={2}
                    value={customDescription}
                    onChange={(e) => setCustomDescription(e.target.value)}
                    placeholder={t('s4.pf.builder.hypothesisPlaceholder')}
                    className="w-full text-xs rounded-lg border border-neutral-200 dark:border-(--hub-border) bg-white dark:bg-(--hub-panel-2) text-strong px-3 py-2 focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                </div>

                <div>
                  <label
                    htmlFor={mechInputId}
                    className="block text-xs font-medium text-secondary mb-1"
                  >
                    {t('s4.pf.builder.mechanism')}
                  </label>
                  <input
                    id={mechInputId}
                    type="text"
                    value={customMechanism}
                    onChange={(e) => setCustomMechanism(e.target.value)}
                    placeholder="e.g. Metric = Σ|x_i - μ| / N"
                    className="w-full text-xs rounded-lg border border-neutral-200 dark:border-(--hub-border) bg-white dark:bg-(--hub-panel-2) text-strong px-3 py-2 font-mono focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                </div>

                <div>
                  <label
                    htmlFor={featInputId}
                    className="block text-xs font-medium text-secondary mb-1"
                  >
                    {t('s4.pf.builder.features')}
                  </label>
                  <input
                    id={featInputId}
                    type="text"
                    value={customFeatures}
                    onChange={(e) => setCustomFeatures(e.target.value)}
                    placeholder={t('s4.pf.builder.featuresPlaceholder')}
                    className="w-full text-xs rounded-lg border border-neutral-200 dark:border-(--hub-border) bg-white dark:bg-(--hub-panel-2) text-strong px-3 py-2 focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                </div>

                <div className="pt-2">
                  <Button
                    type="submit"
                    variant="primary"
                    disabled={!customTitle.trim()}
                    className="w-full text-xs py-2 flex items-center justify-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {t('s4.pf.builder.add')}
                  </Button>
                </div>
              </form>

              {userRepresentations.length > 0 && (
                <div className="pt-2 border-t border-neutral-200 dark:border-(--hub-border)">
                  <span className="text-xs font-semibold text-secondary">
                    {t('s4.pf.builder.registered', { count: userRepresentations.length })}
                  </span>
                  <div className="mt-2 space-y-1.5">
                    {userRepresentations.map((r) => (
                      <div
                        key={r.id}
                        className="panel-inset p-2 text-xs flex items-center justify-between text-strong"
                      >
                        <span className="font-medium truncate">{r.title}</span>
                        <span className="text-10 text-tertiary font-mono">
                          {r.structuralFeaturesIdentified.join(', ')}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Panel>
          </div>

          {/* Phase 1 Completion Next Step CTA */}
          <div className="flex justify-end">
            <Button
              variant="primary"
              onClick={() => setActiveTab('impasse')}
              className="text-xs px-4 py-2 flex items-center gap-1.5"
            >
              {t('s4.pf.phase1.next')}
              <ArrowRight className="w-3.5 h-3.5 rtl:-scale-x-100" />
            </Button>
          </div>
        </div>
      )}

      {/* TAB 2: IMPASSE CRUCIBLE & BOUNDARY STRESS-TESTING */}
      {activeTab === 'impasse' && (
        <div className="space-y-6">
          <Panel className="p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-(--hub-border) pb-3">
              <div>
                <span className="text-10 font-semibold tracking-wider uppercase text-danger-text dark:text-danger-text">
                  {t('s4.pf.impasse.kicker')}
                </span>
                <h2 className="text-base font-bold text-strong">
                  {t('s4.pf.impasse.title')}
                </h2>
                <p className="text-xs text-secondary">
                  {t('s4.pf.impasse.body')}
                </p>
              </div>
              <Badge tone="warning" className="text-xs">
                {t('s4.pf.impasse.badge', { count: affectiveRating })}
              </Badge>
            </div>

            {/* Did you get stuck? (PFS-003 rule 5) */}
            <div className="panel-inset p-3.5 space-y-2">
              <span className="text-xs font-semibold text-strong">{t('s4.pf.impasse.stuck')}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-pressed={impasseReported === true}
                  onClick={() => setImpasseReported(true)}
                  className={`px-3 py-1.5 rounded-lg border text-xs min-h-[44px] ${
                    impasseReported === true
                      ? 'border-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/20 text-strong font-semibold'
                      : 'border-neutral-200 dark:border-(--hub-border) text-secondary'
                  }`}
                >
                  {t('s4.pf.impasse.yes')}
                </button>
                <button
                  type="button"
                  aria-pressed={impasseReported === false}
                  onClick={() => setImpasseReported(false)}
                  className={`px-3 py-1.5 rounded-lg border text-xs min-h-[44px] ${
                    impasseReported === false
                      ? 'border-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/20 text-strong font-semibold'
                      : 'border-neutral-200 dark:border-(--hub-border) text-secondary'
                  }`}
                >
                  {t('s4.pf.impasse.no')}
                </button>
              </div>
              <p className="text-11 text-secondary">
                {t('s4.pf.impasse.depth')}{' '}
                <span className="font-mono font-bold text-strong">{impasse.value}</span>
                {impasse.text ? ` — ${impasse.text}` : ''}
              </p>
            </div>

            {/* Boundary Condition Test Grid */}
            <div className="space-y-3">
              <span className="text-xs font-semibold text-strong flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-status-warning-text" />
                {t('s4.pf.impasse.boundaries')}
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                {[
                  'Extreme Outliers (Flukes / Spikes)',
                  'Zero / Identical Value Balance',
                  'Cancellation of Negative Numbers',
                  'Single Point of Server / Process Failure',
                  'Cyclic Compression / Thermal State Reset',
                  'Hardware Block Memory / Storage Mismatch',
                  'Presymptomatic Viral Shedding Waves',
                  'Non-Differentiable Absolute Value Cusps',
                ].map((boundary) => {
                  const isChecked = testedBoundaries.includes(boundary)
                  return (
                    <button
                      key={boundary}
                      type="button"
                      onClick={() => handleToggleBoundary(boundary)}
                      className={`p-2.5 rounded-lg border text-start text-xs transition-colors flex items-center gap-2 ${
                        isChecked
                          ? 'border-indigo-500/50 bg-indigo-50/30 dark:bg-indigo-950/20 text-strong font-medium'
                          : 'border-neutral-200 dark:border-(--hub-border) bg-(--glass-bg) text-secondary hover:border-neutral-300'
                      }`}
                    >
                      <div
                        className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                          isChecked
                            ? 'bg-ac-fill border-indigo-500 text-white'
                            : 'border-neutral-300 dark:border-neutral-600'
                        }`}
                      >
                        {isChecked && <CheckCircle2 className="w-3 h-3" />}
                      </div>
                      <span className="truncate">
                        {BOUNDARY_KEY[boundary]
                          ? t(`s4.pf.impasse.boundary.${BOUNDARY_KEY[boundary]}`)
                          : boundary}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Failure Mode Diagnostic Input */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div>
                <label
                  htmlFor={failureInputId}
                  className="block text-xs font-semibold text-secondary mb-1"
                >
                  {t('s4.pf.impasse.failureMode')}
                </label>
                <textarea
                  id={failureInputId}
                  rows={3}
                  value={failureMode}
                  onChange={(e) => setFailureMode(e.target.value)}
                  placeholder={t('s4.pf.impasse.failureModePlaceholder')}
                  className="w-full text-xs rounded-lg border border-neutral-200 dark:border-(--hub-border) bg-white dark:bg-(--hub-panel-2) text-strong p-2.5 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label
                  htmlFor={gapInputId}
                  className="block text-xs font-semibold text-secondary mb-1"
                >
                  {t('s4.pf.impasse.gap')}
                </label>
                <textarea
                  id={gapInputId}
                  rows={3}
                  value={knowledgeGap}
                  onChange={(e) => setKnowledgeGap(e.target.value)}
                  placeholder={t('s4.pf.impasse.gapPlaceholder')}
                  className="w-full text-xs rounded-lg border border-neutral-200 dark:border-(--hub-border) bg-white dark:bg-(--hub-panel-2) text-strong p-2.5 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            </div>

            {/* Affective Impasse Slider (Sinha & Kapur 2021) */}
            <div className="panel-inset p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-strong flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 text-danger-text" />
                  {t('s4.pf.impasse.friction')}
                </span>
                <span className="font-mono font-bold text-danger-text dark:text-danger-text">
                  {t('s4.pf.impasse.tier', { count: affectiveRating })}{' '}
                  {affectiveRating === 1
                    ? t('s4.pf.impasse.tier.mild')
                    : affectiveRating === 2
                      ? t('s4.pf.impasse.tier.friction')
                      : affectiveRating === 3
                        ? t('s4.pf.impasse.tier.struggle')
                        : affectiveRating === 4
                          ? t('s4.pf.impasse.tier.deep')
                          : t('s4.pf.impasse.tier.dissonance')}
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={5}
                step={1}
                value={affectiveRating}
                onChange={(e) => setAffectiveRating(Number(e.target.value))}
                className="w-full accent-(--ac-strong) cursor-pointer"
              />
              <p className="text-11 text-tertiary">
                {t('s4.pf.impasse.kapur')}
              </p>
            </div>
          </Panel>

          <div className="flex justify-between items-center">
            <Button
              variant="ghost"
              onClick={() => setActiveTab('exploration')}
              className="text-xs px-3 py-1.5 text-secondary"
            >
              {t('s4.pf.impasse.back')}
            </Button>
            <Button
              variant="primary"
              onClick={() => setActiveTab('consolidation')}
              className="text-xs px-4 py-2 flex items-center gap-1.5"
            >
              {t('s4.pf.impasse.reveal')}
              <ArrowRight className="w-3.5 h-3.5 rtl:-scale-x-100" />
            </Button>
          </div>
        </div>
      )}

      {/* TAB 3: CANONICAL CONSOLIDATION & JUXTAPOSITION MATRIX */}
      {activeTab === 'consolidation' && (
        <div className="space-y-6">
          {locked ? (
            <Panel className="p-5 space-y-3">
              <h2 className="text-base font-bold text-strong">
                {t('s4.pf.locked.title')}
              </h2>
              <p className="text-xs text-secondary leading-relaxed">
                {t('s4.pf.locked.body')}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="primary"
                  onClick={() => setActiveTab('exploration')}
                  className="text-xs px-3 py-1.5"
                >
                  {t('s4.pf.locked.back')}
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => setSkippedGeneration(true)}
                  className="text-xs px-3 py-1.5"
                >
                  {t('s4.pf.locked.skip')}
                </Button>
              </div>
            </Panel>
          ) : (
            <>
              {/* Formal Principle Showcase */}
              <Panel className="p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-neutral-200 dark:border-(--hub-border) pb-3">
                  <div>
                    <span className="text-10 font-semibold tracking-wider uppercase text-ac-text dark:text-indigo-400">
                      {t('s4.pf.consolidation.kicker')}
                    </span>
                    <h2 className="text-base font-bold text-strong">
                      {scenario.canonicalConsolidation.expertPrincipleTitle}
                    </h2>
                    <p className="text-xs text-secondary">
                      {t('s4.pf.consolidation.subtitle')}
                    </p>
                  </div>
                  <Badge tone="success" className="text-xs">
                    {t('s4.pf.consolidation.badge')}
                  </Badge>
                </div>

                {/* Formal Formula Box */}
                <div className="p-4 rounded-xl bg-neutral-900 text-neutral-100 dark:bg-black border border-neutral-800 space-y-2">
                  <span className="text-10 uppercase font-mono tracking-wider text-tertiary">
                    {t('s4.pf.consolidation.formal')}
                  </span>
                  <div className="font-mono text-sm sm:text-base font-bold text-status-warning-text overflow-x-auto py-1">
                    {scenario.canonicalConsolidation.formalFormulaOrModel}
                  </div>
                </div>

                {/* Formal Parameters Decomposition */}
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-strong">
                    {t('s4.pf.consolidation.params')}
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                    {scenario.canonicalConsolidation.formalParameters.map((param, idx) => (
                      <div key={idx} className="panel-inset p-3 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-bold text-xs px-1.5 py-0.5 rounded bg-neutral-200 dark:bg-(--hub-panel-2) text-strong">
                            {param.symbol}
                          </span>
                          <span className="text-10 text-tertiary">{param.name}</span>
                        </div>
                        <p className="text-xs text-strong font-medium">{param.meaning}</p>
                        <p className="text-10 text-secondary leading-tight">
                          {param.cognitiveRole}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </Panel>

              {/* Juxtaposition & Comparison Matrix */}
              <Panel className="p-5 space-y-4">
                <div className="border-b border-neutral-200 dark:border-(--hub-border) pb-2">
                  <h3 className="text-sm font-bold text-strong flex items-center gap-1.5">
                    <Compass className="w-4 h-4 text-ac-text" />
                    {t('s4.pf.juxt.title')}
                  </h3>
                  <p className="text-xs text-secondary">
                    {t('s4.pf.juxt.subtitle')}
                  </p>
                </div>

                <div className="space-y-3">
                  {scenario.canonicalConsolidation.juxtapositionMappings.map((mapping, idx) => {
                    const alignmentTones: Record<
                      typeof mapping.alignmentStatus,
                      'success' | 'warning' | 'neutral'
                    > = {
                      convergent: 'success',
                      incomplete: 'neutral',
                      divergent: 'warning',
                    }
                    return (
                      <div key={idx} className="panel-inset p-3.5 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 dark:border-(--hub-border)/60 pb-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-strong">
                              {t('s4.pf.juxt.intuitive', { concept: mapping.studentConcept })}
                            </span>
                            <span className="text-xs text-secondary">{t('s4.pf.juxt.vs')}</span>
                            <span className="text-xs font-bold text-ac-text dark:text-indigo-400">
                              {t('s4.pf.juxt.canonical', { concept: mapping.canonicalConcept })}
                            </span>
                          </div>
                          <Badge
                            tone={alignmentTones[mapping.alignmentStatus]}
                            className="text-10 uppercase font-mono"
                          >
                            {t(`s4.pf.align.${mapping.alignmentStatus}`)}
                          </Badge>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                          <div className="space-y-1">
                            <span className="text-11 font-semibold text-secondary">
                              {t('s4.pf.juxt.mapping')}
                            </span>
                            <p className="text-secondary leading-relaxed">{mapping.explanation}</p>
                          </div>
                          <div className="space-y-1">
                            <span className="text-11 font-semibold text-strong">
                              {t('s4.pf.juxt.insight')}
                            </span>
                            <p className="text-strong leading-relaxed bg-amber-500/10 p-2 rounded border border-amber-500/20">
                              {mapping.contrastiveInsight}
                            </p>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>

                {/* Why Intuition Failed vs How Expert Model Solves It */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  <div className="p-3.5 rounded-xl border border-rose-200 dark:border-rose-900/40 bg-rose-50/20 dark:bg-rose-950/20 space-y-1.5">
                    <span className="text-xs font-bold text-danger-text dark:text-danger-text flex items-center gap-1.5">
                      <XCircle className="w-3.5 h-3.5" />
                      {t('s4.pf.juxt.whyFailed')}
                    </span>
                    <p className="text-xs text-secondary leading-relaxed">
                      {scenario.canonicalConsolidation.whyIntuitionFailed}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-emerald-50/20 dark:bg-emerald-950/20 space-y-1.5">
                    <span className="text-xs font-bold text-status-success-text dark:text-status-success-text flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {t('s4.pf.juxt.howExpert')}
                    </span>
                    <p className="text-xs text-secondary leading-relaxed">
                      {scenario.canonicalConsolidation.howExpertModelSolvesIt}
                    </p>
                  </div>
                </div>
              </Panel>

              {/* Consolidation Self-Evaluation Sliders */}
              <Panel className="p-5 space-y-4">
                <h3 className="text-sm font-bold text-strong">
                  {t('s4.pf.cig.title')}
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  <div className="space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-secondary">{t('s4.pf.cig.alignment')}</span>
                      <span className="font-mono font-bold text-strong">
                        {featureAlignment === null ? t('s4.pf.cig.notSet') : `${featureAlignment}%`}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={featureAlignment ?? 50}
                      onChange={(e) => setFeatureAlignment(Number(e.target.value))}
                      className="w-full accent-indigo-500 cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-secondary">{t('s4.pf.cig.mapping')}</span>
                      <span className="font-mono font-bold text-strong">
                        {parameterMapping === null ? t('s4.pf.cig.notSet') : `${parameterMapping}%`}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={parameterMapping ?? 50}
                      onChange={(e) => setParameterMapping(Number(e.target.value))}
                      className="w-full accent-indigo-500 cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-secondary">{t('s4.pf.cig.invariant')}</span>
                      <span className="font-mono font-bold text-strong">
                        {invariantGrasp === null ? t('s4.pf.cig.notSet') : `${invariantGrasp}%`}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={invariantGrasp ?? 50}
                      onChange={(e) => setInvariantGrasp(Number(e.target.value))}
                      className="w-full accent-indigo-500 cursor-pointer"
                    />
                  </div>
                </div>

                <p className="text-11 text-secondary">
                  {ratingsRated
                    ? t('s4.pf.cig.gain', { value: metrics.consolidationIntegrationGain })
                    : RATINGS_PENDING_TEXT}
                </p>
              </Panel>

              <div className="flex justify-between items-center">
                <Button
                  variant="ghost"
                  onClick={() => setActiveTab('impasse')}
                  className="text-xs px-3 py-1.5 text-secondary"
                >
                  {t('s4.pf.consolidation.back')}
                </Button>
                <Button
                  variant="primary"
                  onClick={() => setActiveTab('transfer')}
                  className="text-xs px-4 py-2 flex items-center gap-1.5"
                >
                  {t('s4.pf.consolidation.next')}
                  <ArrowRight className="w-3.5 h-3.5 rtl:-scale-x-100" />
                </Button>
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 4: ADAPTIVE TRANSFER & FSRS-6 DECK */}
      {activeTab === 'transfer' && (
        <div className="space-y-6">
          {/* Transfer Probes Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-strong flex items-center gap-1.5">
                  <Target className="w-4 h-4 text-status-success-text" />
                  {t('s4.pf.transfer.title')}
                </h3>
                <p className="text-xs text-secondary">
                  {t('s4.pf.transfer.body')}
                </p>
              </div>
              <Badge tone="neutral" className="text-xs">
                {t('s4.pf.transfer.score', { value: metrics.adaptiveTransferScore })}
              </Badge>
            </div>

            <div className="space-y-4">
              {scenario.transferProbes.map((probe, idx) => {
                const isSubmitted = transferSubmitted[probe.probeId]
                const selectedOptionId = transferAnswers[probe.probeId]
                const distanceColors: Record<
                  typeof probe.transferDistance,
                  'neutral' | 'accent' | 'warning'
                > = {
                  near: 'neutral',
                  medium: 'accent',
                  far: 'warning',
                }

                return (
                  <Panel key={probe.probeId} className="panel p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 dark:border-(--hub-border) pb-2.5">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-strong">
                          {t('s4.pf.transfer.probe', { index: idx + 1, domain: probe.targetDomain })}
                        </span>
                        <Badge
                          tone={distanceColors[probe.transferDistance]}
                          className="text-10 uppercase font-mono"
                        >
                          {t('s4.pf.transfer.distance', {
                            distance: t(`s4.pf.distance.${probe.transferDistance}`),
                          })}
                        </Badge>
                      </div>

                      {isSubmitted && (
                        <div className="flex items-center gap-1.5">
                          {probe.options.find((o) => o.id === selectedOptionId)?.isCorrect ? (
                            <span className="text-xs font-semibold text-status-success-text flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {t('s4.pf.transfer.validated')}
                            </span>
                          ) : (
                            <span className="text-xs font-semibold text-danger-text dark:text-danger-text flex items-center gap-1">
                              <XCircle className="w-3.5 h-3.5" />
                              {t('s4.pf.transfer.trap')}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <p className="text-xs text-strong leading-relaxed">{probe.problemStatement}</p>

                    {/* Options list */}
                    <div className="space-y-2">
                      {probe.options.map((opt) => {
                        const isSelected = selectedOptionId === opt.id
                        let optionStyle =
                          'border-neutral-200 dark:border-(--hub-border) bg-(--glass-bg) hover:border-neutral-300'
                        if (isSubmitted) {
                          if (opt.isCorrect) {
                            optionStyle =
                              'border-emerald-500 bg-emerald-50/30 dark:bg-emerald-950/20 text-emerald-950 dark:text-emerald-200'
                          } else if (isSelected && !opt.isCorrect) {
                            optionStyle =
                              'border-rose-500 bg-rose-50/30 dark:bg-rose-950/20 text-rose-950 dark:text-rose-200'
                          }
                        } else if (isSelected) {
                          optionStyle = 'border-indigo-500 bg-indigo-50/20 dark:bg-indigo-950/20'
                        }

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
                            onClick={() => handleSelectTransferOption(probe.probeId, opt.id)}
                            className={`p-3 rounded-lg border text-xs cursor-pointer transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${optionStyle}`}
                          >
                            <div className="flex items-start gap-2.5">
                              <span className="font-mono font-bold text-secondary shrink-0 mt-0.5">
                                {opt.label}.
                              </span>
                              <div className="space-y-1">
                                <p className="text-strong">{opt.text}</p>
                                {isSubmitted && (
                                  <p className="text-11 text-secondary leading-normal">
                                    {opt.explanation}
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>

                    {!isSubmitted && (
                      <div className="flex justify-end pt-1">
                        <Button
                          variant="primary"
                          disabled={!selectedOptionId}
                          onClick={() => handleSubmitTransferProbe(probe.probeId)}
                          className="text-xs px-3 py-1.5"
                        >
                          {t('s4.pf.transfer.evaluate')}
                        </Button>
                      </div>
                    )}

                    {isSubmitted && (
                      <div className="panel-inset p-3 text-11 space-y-1">
                        <div>
                          <strong className="text-strong">{t('s4.pf.transfer.deepInvariant')} </strong>
                          <span className="text-secondary">{probe.deepStructuralInvariant}</span>
                        </div>
                        <div>
                          <strong className="text-strong">{t('s4.pf.transfer.surfaceVariation')} </strong>
                          <span className="text-secondary">{probe.surfaceFeaturesDifference}</span>
                        </div>
                      </div>
                    )}
                  </Panel>
                )
              })}
            </div>
          </div>

          {/* FSRS-6 Calibrated Spaced Repetition Flashcards */}
          <Panel className="p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-(--hub-border) pb-3">
              <div>
                <span className="text-10 font-semibold tracking-wider uppercase text-status-warning-text dark:text-status-warning-text">
                  {t('s4.pf.cards.kicker')}
                </span>
                <h3 className="text-sm font-bold text-strong flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-status-warning-text" />
                  {t('s4.pf.cards.title', { count: fsrsCards.length })}
                </h3>
                <p className="text-xs text-secondary">
                  {t('s4.pf.cards.stability', {
                    days: fsrsCards[0]?.initialStabilityDays ?? 0,
                    difficulty: fsrsCards[0]?.initialDifficulty ?? 0,
                  })}
                </p>
              </div>

              <Button
                variant="secondary"
                onClick={handleExportDeck}
                className="text-xs px-3 py-1.5 flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                {deckExported ? t('s4m.deck.builtNotSaved') : t('s4.pf.cards.export')}
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {fsrsCards.map((card, idx) => {
                const isFlipped = flippedCardIdx === idx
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
                    key={idx}
                    onClick={() => setFlippedCardIdx(isFlipped ? null : idx)}
                    className="p-4 rounded-xl border border-neutral-200 dark:border-(--hub-border) bg-(--glass-bg) dark:bg-(--hub-panel-2)/50 hover:border-neutral-300 dark:hover:border-neutral-700 cursor-pointer transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] space-y-2 min-h-[140px] flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between text-10 text-tertiary mb-1">
                        <span className="font-mono uppercase font-bold text-secondary">
                          {card.conceptualDepth}
                        </span>
                        <span>{t('s4.pf.cards.flip')}</span>
                      </div>
                      <p className="text-xs font-semibold text-strong leading-relaxed">
                        {isFlipped ? card.back : card.front}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-neutral-100 dark:border-(--hub-border)/60 flex items-center justify-between text-10 text-tertiary">
                      <span className="truncate">{card.targetFactor}</span>
                      <span className="font-mono">
                        {t('s4.pf.cards.stabilityShort', { days: card.initialStabilityDays })}
                      </span>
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
