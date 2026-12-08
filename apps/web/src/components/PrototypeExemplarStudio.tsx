'use client'

/**
 * Prototype & Exemplar Categorization Studio
 *
 * A 4-phase macro-script grounded in Rosch (1975), Rosch & Mervis (1975),
 * Posner & Keele (1968/1970), Medin & Schaffer (1978), Nosofsky (1986) and
 * Ashby & Gott (1988):
 *   Phase 1 — Study: exemplars of both categories with their features.
 *   Phase 2 — Rate: typicality ratings on Rosch's 1-7 scale (TSC).
 *   Phase 3 — Classify: old + never-seen transfer items (CTS).
 *   Phase 4 — Insight: formal model comparison, diagnostic trials, FSRS deck.
 *
 * No AI dependency: every computation is the pure core engine, computed by the
 * runtime-neutral handler and mirrored by an in-browser fallback so the
 * studio works with the API unreachable (manual-mode guarantee, AGENTS.md
 * rule 9). All transport goes through `@/lib/transport` only.
 */

import { useAppTranslator } from '@/lib/use-app-translator'
import { formatAppNumber } from '@/lib/format'
import React, { useMemo, useState } from 'react'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CANONICAL_CATEGORIZATION_SETS } from '@learning-hub/core/prototype-exemplar/content'
import {
  buildCategorizationDiagnostics,
  buildCategorizationMap,
  type CategorizationDiagnostics,
  type CategorizationMap,
} from '@learning-hub/core/categorization/studio-diagnostics'
import {
  evaluateCategorizationSession,
  generateCategorizationDeck,
  planDiscriminatingBlock,
  type CategorizationDeck,
  type CategorizationEvaluation,
  type CategorizationSubmissionInput,
  type Category,
  type CategorySet,
  type DiscriminatingTrialPlan,
} from '@learning-hub/core/prototype-exemplar/prototype-exemplar-engine'
import { planCategorizationStudy } from '@learning-hub/core/prototype-exemplar/study-plan'
import { type StudyPlan } from '@learning-hub/core/prototype-exemplar'
import type { StoredPrototypeExemplarSession } from '@learning-hub/db/repos/prototype-exemplar'
import { scheduleBlockLabel } from './prototype-exemplar-schedule-label'
import { apiGet, apiSend } from '@/lib/transport'
import { Badge, Button, Callout, EmptyState, Panel, Skeleton } from '@/ui'
import { Tabs } from '@/ui/Tabs'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { PrototypeExemplarHud } from '../ui/PrototypeExemplarHud'
import { reportWriteFailure } from '@/lib/write-failure'
import {
  BookOpen,
  CheckCircle2,
  ChevronRight,
  CalendarDays,
  Download,
  History as HistoryIcon,
  Layers,
  Scale,
  Shapes,
  Sparkles,
  Target,
} from 'lucide-react'
import { MathText } from '@/ui/MathText'

type PhaseKey = 'study' | 'rate' | 'classify' | 'insight'

interface EvaluateResponse {
  ok: boolean
  evaluation: CategorizationEvaluation
  diagnostics?: CategorizationDiagnostics
}
interface MapResponse {
  ok: boolean
  map: CategorizationMap
}
interface PlanResponse {
  ok: boolean
  plan: DiscriminatingTrialPlan
  schedule: StudyPlan | null
}
interface DeckResponse {
  ok: boolean
  deck: CategorizationDeck
}
interface ListSessionsResponse {
  ok: boolean
  sessions: StoredPrototypeExemplarSession[]
  total: number
}
interface ExportSessionsResponse {
  ok: boolean
  count: number
  sessions: StoredPrototypeExemplarSession[]
}

/** Dated JSON name for the exported session ledger (CAT-909). */
export function sessionExportFileName(now: Date = new Date()): string {
  return `categorization-sessions-${now.toISOString().slice(0, 10)}.json`
}
interface SaveSessionResponse {
  ok: boolean
  session: StoredPrototypeExemplarSession
}

type StudioT = ReturnType<typeof useAppTranslator>['t']

/** Study length the schedule asks for and the panel title names, one number for both. */
export const SCHEDULE_HORIZON_DAYS = 7

/** Enum-to-words maps. Each key is a literal so the key-usage guard can see it. */
function maturityBandLabel(t: StudioT, band: string): string {
  const labels: Record<string, string> = {
    featural_guesser: t('s4m.categorization.band.featural_guesser'),
    typicality_sensate: t('s4m.categorization.band.typicality_sensate'),
    boundary_tracer: t('s4m.categorization.band.boundary_tracer'),
    dual_model_theorist: t('s4m.categorization.band.dual_model_theorist'),
  }
  return labels[band] ?? band
}

function fuzzinessBandLabel(t: StudioT, band: string): string {
  const labels: Record<string, string> = {
    crisp: t('s4m.categorization.band.crisp'),
    low_fuzziness: t('s4m.categorization.band.low_fuzziness'),
    moderate_fuzziness: t('s4m.categorization.band.moderate_fuzziness'),
    high_fuzziness: t('s4m.categorization.band.high_fuzziness'),
    maximally_ambiguous: t('s4m.categorization.band.maximally_ambiguous'),
  }
  return labels[band] ?? band
}

function systemLabel(t: StudioT, system: string): string {
  const labels: Record<string, string> = {
    verbal: t('s4m.categorization.system.verbal'),
    procedural: t('s4m.categorization.system.procedural'),
    dual_system: t('s4m.categorization.system.dual_system'),
  }
  return labels[system] ?? system
}

function modelLabel(t: StudioT, model: string): string {
  const labels: Record<string, string> = {
    prototype: t('s4m.categorization.model.prototype'),
    exemplar: t('s4m.categorization.model.exemplar'),
    undifferentiated: t('s4m.categorization.model.undifferentiated'),
  }
  return labels[model] ?? model
}

function stressLabel(t: StudioT, band: string): string {
  const labels: Record<string, string> = {
    perfect: t('s4m.categorization.stress.perfect'),
    excellent: t('s4m.categorization.stress.excellent'),
    good: t('s4m.categorization.stress.good'),
    fair: t('s4m.categorization.stress.fair'),
    poor: t('s4m.categorization.stress.poor'),
  }
  return labels[band] ?? band
}

function cardTypeLabel(t: StudioT, cardType: string): string {
  const labels: Record<string, string> = {
    prototype_abstraction: t('s4m.categorization.card.prototype_abstraction'),
    exemplar_exception: t('s4m.categorization.card.exemplar_exception'),
    typicality_gradient: t('s4m.categorization.card.typicality_gradient'),
    attention_strategy: t('s4m.categorization.card.attention_strategy'),
    boundary_fuzziness: t('s4m.categorization.card.boundary_fuzziness'),
    dual_system_arbitration: t('s4m.categorization.card.dual_system_arbitration'),
  }
  return labels[cardType] ?? cardType.replace(/_/g, ' ')
}

function structureKindLabel(t: StudioT, kind: string): string {
  const labels: Record<string, string> = {
    natural_typicality: t('s4m.categorization.kind.natural_typicality'),
    artificial_dimensional: t('s4m.categorization.kind.artificial_dimensional'),
    binary_structure: t('s4m.categorization.kind.binary_structure'),
    rule_boundary: t('s4m.categorization.kind.rule_boundary'),
  }
  return labels[kind] ?? kind.replace(/_/g, ' ')
}

function ratingLabel(t: StudioT, rating: number): string {
  const labels: Record<number, string> = {
    1: t('s4m.categorization.rating.1'),
    2: t('s4m.categorization.rating.2'),
    3: t('s4m.categorization.rating.3'),
    4: t('s4m.categorization.rating.4'),
    5: t('s4m.categorization.rating.5'),
    6: t('s4m.categorization.rating.6'),
    7: t('s4m.categorization.rating.7'),
  }
  return labels[rating] ?? String(rating)
}

// The fewest typicality ratings the studio treats as enough; the badge tone and the help copy read the same number.
const MIN_RATED_ITEMS = 3

export function PrototypeExemplarStudio() {
  const { t } = useAppTranslator()
  const diffLabel: Record<string, string> = {
    introductory: t('s4m.chrome.difficulty.introductory'),
    intermediate: t('s4m.chrome.difficulty.intermediate'),
    advanced: t('s4m.chrome.difficulty.advanced'),
  }
  // The GET call picks up server-side scenario data when available. It used to catch its own
  // error and hand back the canonical sets, so a failed read drew the bundled sets as the
  // person's own: the studio said "these are your example sets" about content nobody chose.
  // The error propagates now, and a failed read draws the shared notice with a retry.
  const setsQuery = useQuery({
    queryKey: ['prototype-exemplar', 'sets'],
    queryFn: async (): Promise<CategorySet[]> => {
      const res = await apiGet<{ ok: boolean; scenarios: CategorySet[] }>('/api/prototype-exemplar')
      return res.scenarios ?? CANONICAL_CATEGORIZATION_SETS
    },
  })
  // A successful read with no scenarios configured falls back to the canonical sets, which is a
  // real answer; only a read that did not arrive may not.
  const fetched = setsQuery.data ?? []
  const sets = fetched.length > 0 ? fetched : CANONICAL_CATEGORIZATION_SETS

  const [selectedSetId, setSelectedSetId] = useState<string>(CANONICAL_CATEGORIZATION_SETS[0]!.id)
  const [activePhase, setActivePhase] = useState<PhaseKey>('study')
  const [typicalityRatings, setTypicalityRatings] = useState<Record<string, number>>({})
  const [classifications, setClassifications] = useState<Record<string, Category>>({})
  const [evaluation, setEvaluation] = useState<CategorizationEvaluation | null>(null)
  const [trialPlan, setTrialPlan] = useState<DiscriminatingTrialPlan | null>(null)
  const [deck, setDeck] = useState<CategorizationDeck | null>(null)
  const [diagnostics, setDiagnostics] = useState<CategorizationDiagnostics | null>(null)
  const [map, setMap] = useState<CategorizationMap | null>(null)
  const [schedule, setSchedule] = useState<StudyPlan | null>(null)

  const activeSet: CategorySet = useMemo(
    () => sets.find((s) => s.id === selectedSetId) ?? sets[0]!,
    [sets, selectedSetId],
  )
  const ratedCount = Object.keys(typicalityRatings).length
  const classifiedCount = Object.keys(classifications).length
  const hasSubmission = ratedCount > 0 || classifiedCount > 0

  const selectSet = (set: CategorySet) => {
    setSelectedSetId(set.id)
    setActivePhase('study')
    setTypicalityRatings({})
    setClassifications({})
    setEvaluation(null)
    setTrialPlan(null)
    setDeck(null)
    setSchedule(null)
    setDiagnostics(null)
    setMap(null)
  }

  // The engine takes both maps as required, so the builder fills them rather
  // than handing every call site an optional value (TS2345 on the fallbacks).
  type CompleteSubmission = CategorizationSubmissionInput & {
    typicalityRatings: NonNullable<CategorizationSubmissionInput['typicalityRatings']>
    classifications: NonNullable<CategorizationSubmissionInput['classifications']>
  }
  const buildSubmission = (): CompleteSubmission => ({
    setId: activeSet.id,
    typicalityRatings: typicalityRatings ?? {},
    classifications: classifications ?? {},
  })

  // Evaluate — API first, pure-engine fallback (works with provider `none`).
  const evaluateMutation = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.prototype'),
    mutationFn: async (): Promise<{
      evaluation: CategorizationEvaluation
      diagnostics: CategorizationDiagnostics | null
    }> => {
      try {
        const res = await apiSend<EvaluateResponse>('/api/prototype-exemplar', 'POST', {
          action: 'evaluate',
          submission: buildSubmission(),
        })
        if (res?.evaluation) {
          return {
            evaluation: res.evaluation,
            diagnostics:
              res.diagnostics ?? buildCategorizationDiagnostics(activeSet, buildSubmission()),
          }
        }
      } catch {
        // fall through to local computation
      }
      return {
        evaluation: evaluateCategorizationSession(activeSet, buildSubmission()),
        diagnostics: buildCategorizationDiagnostics(activeSet, buildSubmission()),
      }
    },
    onSuccess: ({ evaluation: result, diagnostics: built }) => {
      setEvaluation(result)
      setDiagnostics(built)
      setActivePhase('insight')
      // Persist the completed session (fire-and-forget; the History panel
      // surfaces whether the ledger accepted it).
      saveMutation.mutate(buildSubmission())
    },
  })

  // Diagnostic trial plan — same API-first/fallback contract.
  const planMutation = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.prototype'),
    mutationFn: async (): Promise<DiscriminatingTrialPlan> => {
      try {
        const res = await apiSend<PlanResponse>('/api/prototype-exemplar', 'POST', {
          action: 'plan',
          setId: activeSet.id,
          maxTrials: 6,
        })
        if (res?.plan) return res.plan
      } catch {
        // fall through to local computation
      }
      return planDiscriminatingBlock(activeSet, 6)
    },
    onSuccess: (plan) => setTrialPlan(plan),
  })

  // FSRS deck synthesis — same API-first/fallback contract.
  const deckMutation = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.prototype'),
    mutationFn: async (): Promise<CategorizationDeck> => {
      const currentEvaluation =
        evaluation ?? evaluateCategorizationSession(activeSet, buildSubmission())
      try {
        const res = await apiSend<DeckResponse>('/api/prototype-exemplar', 'POST', {
          action: 'deck',
          setId: activeSet.id,
          criBaseline: currentEvaluation.cri,
        })
        if (res?.deck) return res.deck
      } catch {
        // fall through to local computation
      }
      return generateCategorizationDeck(activeSet, currentEvaluation)
    },
    onSuccess: (result) => setDeck(result),
  })

  // CAT-707: the map. Positions come from the item features; the learner's own
  // classifications and ratings ride along as point attributes. Same
  // API-first/fallback contract as every other action.
  const mapMutation = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.prototype'),
    mutationFn: async (): Promise<CategorizationMap> => {
      try {
        const res = await apiSend<MapResponse>('/api/prototype-exemplar', 'POST', {
          action: 'map',
          submission: buildSubmission(),
        })
        if (res?.map) return res.map
      } catch {
        // fall through to local computation
      }
      return buildCategorizationMap(activeSet, buildSubmission())
    },
    onSuccess: (result) => setMap(result),
  })

  // Persistence: a completed evaluation is appended to the append-only ledger
  // (server-side re-evaluation — stored metrics are always the engine's own).
  const queryClient = useQueryClient()
  const saveMutation = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.prototype'),
    mutationFn: async (submission: CategorizationSubmissionInput) => {
      const res = await apiSend<SaveSessionResponse>('/api/prototype-exemplar', 'POST', {
        action: 'saveSession',
        submission,
      })
      return res.session
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['prototype-exemplar', 'history'] })
    },
  })

  // Multi-day study schedule: the handler sequences expanding refresh blocks
  // (Landauer & Bjork 1978) around the daily frontier block (Kang 2016) from
  // the recorded session history; the pure planner is the local fallback.
  const scheduleMutation = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.prototype'),
    mutationFn: async (): Promise<StudyPlan> => {
      type PlannerSession = {
        setId: string
        completedAt: string
        accuracy: number
        transferAccuracy: number
        tsc: number
        cri: number
        maturityBand: CategorizationEvaluation['maturityBand']
      }
      let history: PlannerSession[] = []
      try {
        const res = await apiSend<ListSessionsResponse>('/api/prototype-exemplar', 'POST', {
          action: 'listSessions',
          limit: 50,
        })
        history = (res.sessions ?? []).map((s) => ({
          setId: s.setId,
          completedAt: s.createdAt,
          accuracy: s.metrics.overallAccuracy,
          transferAccuracy: s.metrics.transferAccuracy,
          tsc: s.metrics.tsc,
          cri: s.metrics.cri,
          maturityBand: s.metrics.maturityBand,
        }))
        const planned = await apiSend<PlanResponse>('/api/prototype-exemplar', 'POST', {
          action: 'plan',
          setId: activeSet.id,
          maxTrials: 6,
          sessions: history,
          scheduleOptions: { horizonDays: SCHEDULE_HORIZON_DAYS },
        })
        if (planned?.schedule) return planned.schedule
      } catch {
        // fall through to local planning
      }
      return planCategorizationStudy(history, {
        now: new Date().toISOString(),
        horizonDays: SCHEDULE_HORIZON_DAYS,
      })
    },
    onSuccess: (result) => setSchedule(result),
  })

  const setRating = (stimulusId: string, rating: number) => {
    setTypicalityRatings((prev) => ({ ...prev, [stimulusId]: rating }))
  }
  const setClassification = (stimulusId: string, category: Category) => {
    setClassifications((prev) => ({ ...prev, [stimulusId]: category }))
  }

  if (setsQuery.isPending) {
    return (
      <Panel className="space-y-3">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </Panel>
    )
  }

  if (setsQuery.isError) {
    return (
      <Panel className="space-y-3">
        <LocalizedLoadFailure
          error={setsQuery.error}
          what={t('failure.what.exemplarSets')}
          onRetry={() => void setsQuery.refetch()}
        />
      </Panel>
    )
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <Panel className="space-y-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Badge tone="accent">{t('s4m.categorization.authors')}</Badge>
              <span className="text-xs text-tertiary">{t('s4m.categorization.02')}</span>
            </div>
            <h1 className="mt-1 text-lg font-bold text-strong sm:text-xl">
              {t('s4m.categorization.01')}
            </h1>
          </div>
          <Button
            variant="primary"
            onClick={() => evaluateMutation.mutate()}
            disabled={evaluateMutation.isPending || !hasSubmission}
          >
            {evaluateMutation.isPending
              ? t('s4m.chrome.analyzing')
              : t('s4m.chrome.evaluateSession')}
          </Button>
        </div>
        <p dir="auto" className="text-xs leading-relaxed text-secondary">
          {t('s4m.categorization.intro')}
        </p>
        {!hasSubmission && <Callout tone="accent">{t('studios.proto.empty')}</Callout>}
        {evaluateMutation.isError && (
          <Callout tone="danger">{t('studios.proto.evaluateFailed')}</Callout>
        )}
      </Panel>

      {/* Scenario selector */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
        {sets.map((set) => {
          const isSelected = set.id === activeSet.id
          return (
            <button
              key={set.id}
              type="button"
              onClick={() => selectSet(set)}
              aria-pressed={isSelected}
              className={`min-h-11 rounded-lg border p-3 text-start transition-colors ${
                isSelected
                  ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/30'
                  : 'border-neutral-200 hover:bg-neutral-50 dark:border-(--hub-border) dark:hover:bg-(--hub-panel-2)'
              }`}
            >
              <span className="flex items-center justify-between text-11 font-medium text-tertiary">
                <span className="uppercase">{diffLabel[set.difficulty] ?? set.difficulty}</span>
                <span>{structureKindLabel(t, set.structureKind)}</span>
              </span>
              <span className="mt-1 block text-xs font-bold text-strong">{set.title}</span>
            </button>
          )
        })}
      </div>

      {/* Phase tabs */}
      <Tabs<PhaseKey>
        label={t('studios.proto.phasesLabel')}
        value={activePhase}
        onChange={setActivePhase}
        items={[
          {
            key: 'study',
            label: t('s4m.categorization.phase.study', { phase: 1 }),
            icon: <BookOpen className="h-3.5 w-3.5" />,
          },
          {
            key: 'rate',
            label: t('s4m.categorization.phase.rate', { phase: 2 }),
            icon: <Sparkles className="h-3.5 w-3.5" />,
          },
          {
            key: 'classify',
            label: t('s4m.categorization.phase.classify', { phase: 3 }),
            icon: <Target className="h-3.5 w-3.5" />,
          },
          {
            key: 'insight',
            label: t('s4m.categorization.phase.insight', { phase: 4 }),
            icon: <Scale className="h-3.5 w-3.5" />,
          },
        ]}
      />

      {/* PHASE 1 — Study */}
      {activePhase === 'study' && (
        <div className="space-y-4">
          <Panel
            title={t('s4m.categorization.exemplarStudy', { title: activeSet.title })}
            className="space-y-3"
          >
            <p className="text-xs leading-relaxed text-secondary">{activeSet.pedagogicalFraming}</p>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {(['A', 'B'] as const).map((category) => (
                <div
                  key={category}
                  className="rounded-lg border border-neutral-200 p-3 dark:border-(--hub-border)"
                >
                  <Badge tone={category === 'A' ? 'accent' : 'neutral'}>
                    {activeSet.categoryLabels[category]}
                  </Badge>
                  <div className="mt-2 space-y-2">
                    {activeSet.studyItems
                      .filter((s) => s.category === category)
                      .map((stimulus) => (
                        <div
                          key={stimulus.id}
                          className="rounded border border-neutral-200 p-2 text-xs dark:border-(--hub-border)"
                        >
                          <span className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-strong">{stimulus.label}</span>
                            {stimulus.normativeTypicality !== undefined && (
                              <span className="text-tertiary">
                                {t('s4m.categorization.roschNorm', {
                                  value: formatAppNumber(stimulus.normativeTypicality, {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                  }),
                                })}
                              </span>
                            )}
                          </span>
                          <FeatureRow set={activeSet} features={stimulus.features} />
                        </div>
                      ))}
                  </div>
                </div>
              ))}
            </div>
            <div className="flex justify-end">
              <Button variant="primary" onClick={() => setActivePhase('rate')}>
                {t('s4m.categorization.03')}{' '}
                <ChevronRight className="ms-1 h-3.5 w-3.5 rtl:-scale-x-100" />
              </Button>
            </div>
          </Panel>
        </div>
      )}

      {/* PHASE 2 — Rate typicality */}
      {activePhase === 'rate' && (
        <Panel
          title={t('studios.proto.rateTitle')}
          actions={
            <Badge tone={ratedCount >= MIN_RATED_ITEMS ? 'success' : 'warning'}>
              {t('s4m.categorization.rate.count', { count: ratedCount })}
            </Badge>
          }
          className="space-y-3"
        >
          <p dir="auto" className="text-xs leading-relaxed text-secondary">
            {t('s4m.categorization.rate.help', { min: MIN_RATED_ITEMS })}
          </p>
          <div className="space-y-2">
            {activeSet.testItems.map((stimulus) => (
              <div
                key={stimulus.id}
                className="rounded-lg border border-neutral-200 p-2.5 dark:border-(--hub-border)"
              >
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <span className="text-xs font-semibold text-strong">{stimulus.label}</span>
                  <span className="text-11 text-tertiary">
                    {activeSet.categoryLabels[stimulus.category]}
                    {stimulus.isTransfer ? t('s4m.categorization.neverStudied') : ''}
                  </span>
                </div>
                <div
                  className="mt-2 flex flex-wrap gap-1.5"
                  role="group"
                  aria-label={t('s4m.categorization.rateAria', { label: stimulus.label })}
                >
                  {[1, 2, 3, 4, 5, 6, 7].map((rating) => {
                    const selected = typicalityRatings[stimulus.id] === rating
                    return (
                      <button
                        key={rating}
                        type="button"
                        onClick={() => setRating(stimulus.id, rating)}
                        aria-pressed={selected}
                        title={`${rating} — ${ratingLabel(t, rating)}`}
                        className={`h-11 w-11 rounded-lg border text-xs font-semibold transition-colors ${
                          selected
                            ? 'border-indigo-500 bg-ac-fill text-white'
                            : 'border-neutral-200 text-secondary hover:bg-neutral-50 dark:border-(--hub-border) dark:hover:bg-(--hub-panel-2)'
                        }`}
                      >
                        {rating}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
          <div className="flex justify-end">
            <Button variant="primary" onClick={() => setActivePhase('classify')}>
              {t('s4m.categorization.nextClassify')}{' '}
              <ChevronRight className="ms-1 h-3.5 w-3.5 rtl:-scale-x-100" />
            </Button>
          </div>
        </Panel>
      )}

      {/* PHASE 3 — Classify */}
      {activePhase === 'classify' && (
        <Panel
          title={t('studios.proto.classifyTitle')}
          actions={
            <Badge tone={classifiedCount > 0 ? 'success' : 'warning'}>
              {t('s4m.categorization.classify.count', { count: classifiedCount })}
            </Badge>
          }
          className="space-y-3"
        >
          <p dir="auto" className="text-xs leading-relaxed text-secondary">
            {t('s4m.categorization.classify.help')}
          </p>
          {setsQuery.isPending && (
            <div className="space-y-2">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          )}
          <div className="space-y-2">
            {activeSet.testItems.map((stimulus) => {
              const chosen = classifications[stimulus.id]
              return (
                <div
                  key={stimulus.id}
                  className="rounded-lg border border-neutral-200 p-2.5 dark:border-(--hub-border)"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className="text-xs font-semibold text-strong">{stimulus.label}</span>
                    <span className="text-11 text-tertiary">
                      {stimulus.isTransfer
                        ? t('s4m.categorization.transferItem')
                        : t('s4m.categorization.oldItem')}
                    </span>
                  </div>
                  <FeatureRow set={activeSet} features={stimulus.features} />
                  <div
                    className="mt-2 flex gap-2"
                    role="group"
                    aria-label={t('s4m.categorization.classifyAria', { label: stimulus.label })}
                  >
                    {(['A', 'B'] as const).map((category) => {
                      const selected = chosen === category
                      return (
                        <button
                          key={category}
                          type="button"
                          onClick={() => setClassification(stimulus.id, category)}
                          aria-pressed={selected}
                          className={`min-h-11 flex-1 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                            selected
                              ? 'border-indigo-500 bg-ac-fill text-white'
                              : 'border-neutral-200 text-secondary hover:bg-neutral-50 dark:border-(--hub-border) dark:hover:bg-(--hub-panel-2)'
                          }`}
                        >
                          {activeSet.categoryLabels[category]}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
          <div className="flex justify-end">
            <Button
              variant="primary"
              onClick={() => evaluateMutation.mutate()}
              disabled={evaluateMutation.isPending || classifiedCount === 0}
            >
              {evaluateMutation.isPending
                ? t('studios.proto.analyzing')
                : t('studios.proto.submitAnalyze')}
              <ChevronRight className="ms-1 h-3.5 w-3.5 rtl:-scale-x-100" />
            </Button>
          </div>
        </Panel>
      )}

      {/* PHASE 4 — Insight & deck */}
      {activePhase === 'insight' && (
        <div className="space-y-4">
          {evaluation ? (
            <PrototypeExemplarHud evaluation={evaluation} setTitle={activeSet.title} />
          ) : (
            <Callout tone="accent">{t('studios.proto.insightLocked')}</Callout>
          )}

          <Panel
            title={t('studios.proto.mapTitle')}
            actions={
              <Button
                variant="secondary"
                onClick={() => mapMutation.mutate()}
                disabled={mapMutation.isPending}
              >
                {mapMutation.isPending ? t('studios.proto.scaling') : t('studios.proto.buildMap')}
              </Button>
            }
            className="space-y-3"
          >
            <p dir="auto" className="text-xs leading-relaxed text-secondary">
              {t('s4m.categorization.map.help')}
            </p>
            {mapMutation.isPending && <Skeleton className="h-40 w-full" />}
            {mapMutation.isError && <Callout tone="danger">{t('studios.proto.mapFailed')}</Callout>}
            {map && <CategoryMapChart map={map} />}
          </Panel>

          <CategorizationDiagnosticsPanel diagnostics={diagnostics} />

          <Panel
            title={t('studios.proto.planTitle')}
            actions={
              <Button
                variant="secondary"
                onClick={() => planMutation.mutate()}
                disabled={planMutation.isPending}
              >
                {planMutation.isPending ? t('studios.proto.planning') : t('studios.proto.planSix')}
              </Button>
            }
            className="space-y-3"
          >
            <p dir="auto" className="text-xs leading-relaxed text-secondary">
              {t('s4m.categorization.planner.help')}
            </p>
            {planMutation.isPending && <Skeleton className="h-10 w-full" />}
            {planMutation.isError && (
              <Callout tone="danger">{t('studios.proto.planFailed')}</Callout>
            )}
            {trialPlan && (
              <div className="space-y-2">
                <p className="text-11 text-tertiary">{trialPlan.note}</p>
                {trialPlan.trials.map((trial, idx) => (
                  <div
                    key={trial.stimulusId}
                    className="rounded-lg border border-neutral-200 p-2.5 text-xs dark:border-(--hub-border)"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <span className="font-semibold text-strong">
                        {idx + 1}. {trial.label}
                      </span>
                      <Badge tone={trial.isTransfer ? 'warning' : 'neutral'}>
                        {trial.isTransfer ? 'transfer' : 'old'} · split{' '}
                        {formatAppNumber(trial.divergence, {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </Badge>
                    </div>
                    <p className="mt-1 text-11 leading-relaxed text-tertiary">{trial.rationale}</p>
                  </div>
                ))}
              </div>
            )}
          </Panel>

          <Panel
            title={t('s4m.categorization.schedule.title', { count: SCHEDULE_HORIZON_DAYS })}
            actions={
              <Button
                variant="secondary"
                onClick={() => scheduleMutation.mutate()}
                disabled={scheduleMutation.isPending}
              >
                <CalendarDays className="me-1 h-3.5 w-3.5" aria-hidden />
                {scheduleMutation.isPending
                  ? t('studios.proto.planning')
                  : t('studios.proto.planSchedule')}
              </Button>
            }
            className="space-y-3"
          >
            <p dir="auto" className="text-xs leading-relaxed text-secondary">
              {t('s4m.categorization.schedule.help')}
            </p>
            {scheduleMutation.isPending && <Skeleton className="h-10 w-full" />}
            {scheduleMutation.isError && (
              <Callout tone="danger">{t('studios.proto.scheduleFailed')}</Callout>
            )}
            {schedule && (
              <div className="space-y-2">
                {schedule.days.map((day) => (
                  <div
                    key={day.day}
                    className="rounded-lg border border-neutral-200 p-2.5 text-xs dark:border-(--hub-border)"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <span className="font-semibold text-strong">
                        {day.dayIndex === 0
                          ? t('s4m.categorization.schedule.today')
                          : t('s4m.categorization.schedule.dayPlus', { offset: day.dayIndex })}{' '}
                        · {day.day}
                      </span>
                      <Badge tone={day.blocks.length === 0 ? 'neutral' : 'accent'}>
                        {day.blocks.length === 0
                          ? t('s4m.categorization.schedule.rest')
                          : t('s4m.categorization.schedule.blocks', { count: day.blocks.length })}
                      </Badge>
                    </div>
                    {day.blocks.length === 0 ? (
                      <p dir="auto" className="mt-1 text-11 text-tertiary">
                        {t('s4m.categorization.schedule.restNote')}
                      </p>
                    ) : (
                      <ul className="mt-1 space-y-1">
                        {day.blocks.map((block, blockIdx) => (
                          <li
                            key={`${block.kind}-${block.setId}-${blockIdx}`}
                            className="flex flex-wrap items-center gap-1.5 text-secondary"
                          >
                            <Badge tone={block.kind === 'frontier' ? 'accent' : 'cyan'}>
                              {(() => {
                                const label = scheduleBlockLabel(block)
                                return label.key === 's4m.categorization.schedule.refreshNumbered'
                                  ? t(label.key, { ordinal: label.ordinal })
                                  : t(label.key)
                              })()}
                            </Badge>
                            <span className="min-w-0 flex-1 truncate">{block.setTitle}</span>
                            <span className="text-tertiary">
                              {t('s4m.categorization.schedule.trials', {
                                count: block.trials.length,
                              })}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
                {schedule.notes.map((note) => (
                  <p key={note} className="text-11 text-tertiary">
                    {note}
                  </p>
                ))}
              </div>
            )}
          </Panel>

          <Panel
            title={t('studios.proto.deckTitle')}
            actions={
              <Button
                variant="secondary"
                onClick={() => deckMutation.mutate()}
                disabled={deckMutation.isPending}
              >
                {deckMutation.isPending
                  ? t('s4m.categorization.deck.generating')
                  : t('s4m.categorization.deck.generate')}
              </Button>
            }
            className="space-y-3"
          >
            <p dir="auto" className="text-xs leading-relaxed text-secondary">
              {t('studios.proto.cardsIntro')}
            </p>
            {deckMutation.isPending && <Skeleton className="h-10 w-full" />}
            {deckMutation.isError && (
              <Callout tone="danger">{t('studios.proto.cardsFailed')}</Callout>
            )}
            {deck && (
              <div className="space-y-2">
                <p className="flex items-center gap-1.5 text-11 text-tertiary">
                  <Layers className="h-3.5 w-3.5" aria-hidden />
                  {t('s4m.categorization.deck.summary', {
                    cards: t('s4m.categorization.deck.cards', { count: deck.cards.length }),
                    baseline: deck.criBaseline,
                  })}
                </p>
                {deck.cards.map((card) => (
                  <div
                    key={card.id}
                    className="rounded-lg border border-neutral-200 p-2.5 text-xs dark:border-(--hub-border)"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <span className="font-semibold text-strong">
                        {cardTypeLabel(t, card.cardType)}
                      </span>
                      <span className="text-tertiary">
                        {t('s4m.categorization.deck.fsrs', {
                          stability: card.fsrsParameters.stability,
                          difficulty: card.fsrsParameters.difficulty,
                        })}
                      </span>
                    </div>
                    <p className="mt-1 whitespace-pre-line text-secondary">
                      <MathText text={card.front} />
                    </p>
                    <p className="mt-1 whitespace-pre-line border-t border-neutral-200 pt-1 text-tertiary dark:border-(--hub-border)">
                      <MathText text={card.back} />
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Panel>

          {evaluation && (
            <div className="flex justify-end">
              <Button variant="secondary" onClick={() => selectSet(activeSet)}>
                <CheckCircle2 className="me-1 h-3.5 w-3.5" aria-hidden />{' '}
                {t('s4m.categorization.resetScenario')}
              </Button>
            </div>
          )}
        </div>
      )}

      {/* History — completed sessions, append-only (a session is an event, not a resume-able draft) */}
      <PrototypeExemplarHistory saveState={saveMutation.status} />

      {/* Research footer — one quiet line, not a citation wall */}
      <p className="flex items-center gap-1.5 pb-2 text-11 text-tertiary">
        <Shapes className="h-3.5 w-3.5 shrink-0" aria-hidden />
        {t('s4m.categorization.footer')}
      </p>
    </div>
  )
}

/**
 * CAT-209, CAT-510, CAT-605: the three comparisons, one panel. Extracted so the
 * studio and its tests render exactly the same component.
 */
export function CategorizationDiagnosticsPanel({
  diagnostics,
}: {
  diagnostics: CategorizationDiagnostics | null
}) {
  const { t } = useAppTranslator()
  return (
    <Panel title={t('studios.proto.diagnosticsTitle')} className="space-y-3">
      <p dir="auto" className="text-xs leading-relaxed text-secondary">
        {t('studios.proto.diagnosticsIntro')}
      </p>
      {!diagnostics ? (
        <p dir="auto" className="text-xs text-tertiary">
          {t('studios.proto.diagnosticsEmpty')}
        </p>
      ) : (
        <>
          <div className="space-y-2">
            <p dir="auto" className="text-11 font-semibold text-tertiary">
              {t('s4m.categorization.diag.fuzzHeading')}
            </p>
            {diagnostics.fuzziness.slice(0, 8).map((row) => (
              <div
                key={row.stimulusId}
                className="flex flex-wrap items-center justify-between gap-1 rounded-lg border border-neutral-200 p-2 text-xs dark:border-(--hub-border)"
              >
                <span className="font-medium text-strong">{row.label}</span>
                <span className="text-tertiary">
                  {t('s4m.categorization.diag.fuzzRow', {
                    band: fuzzinessBandLabel(t, row.fuzzinessBand),
                    predicted: row.predictedRatingRosch,
                  })}
                  {row.learnerRating === null || row.ratingGap === null
                    ? t('s4m.categorization.diag.notRated')
                    : t('s4m.categorization.diag.youRated', {
                        rating: row.learnerRating,
                        gap: row.ratingGap,
                      })}
                </span>
              </div>
            ))}
          </div>

          <div className="rounded-lg border border-neutral-200 p-2.5 text-xs dark:border-(--hub-border)">
            <p dir="auto" className="font-semibold text-strong">
              {t('studios.proto.prototypeVsExemplar')}
            </p>
            {diagnostics.modelEvidence ? (
              <p className="mt-1 text-secondary">
                {t('s4m.categorization.diag.aicBody', {
                  model: modelLabel(t, diagnostics.modelEvidence.preferredModel),
                  ratio: formatAppNumber(diagnostics.modelEvidence.evidenceRatio, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  }),
                  delta: formatAppNumber(diagnostics.modelEvidence.deltaAic, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  }),
                  summary: diagnostics.modelEvidence.subsystemSummary,
                })}
              </p>
            ) : (
              <p dir="auto" className="mt-1 text-tertiary">
                {t('studios.proto.classifyToCompare')}
              </p>
            )}
          </div>

          <div className="rounded-lg border border-neutral-200 p-2.5 text-xs dark:border-(--hub-border)">
            <p dir="auto" className="font-semibold text-strong">
              {t('studios.proto.verbalVsProcedural')}
            </p>
            {diagnostics.dualSystem ? (
              <p className="mt-1 text-secondary">
                {t('s4m.categorization.diag.sysBody', {
                  verbal: Math.round(diagnostics.dualSystem.verbalAccuracy * 100),
                  procedural: Math.round(diagnostics.dualSystem.proceduralAccuracy * 100),
                  conflicts: t('s4m.categorization.diag.conflicts', {
                    count: diagnostics.dualSystem.conflictTrialCount,
                  }),
                  best: systemLabel(t, diagnostics.dualSystem.bestFittingSystem),
                  insight: diagnostics.dualSystem.neurocognitiveInsight,
                })}
              </p>
            ) : (
              <p dir="auto" className="mt-1 text-tertiary">
                {t('studios.proto.classifyToEvaluate')}
              </p>
            )}
          </div>
        </>
      )}
    </Panel>
  )
}

/**
 * CAT-707: the map itself. Positions are the scaled item features; the colour is
 * the item's own category and an amber ring marks an item the learner classified
 * against it. Relative position only — the axes carry no meaning.
 */
export function CategoryMapChart({ map }: { map: CategorizationMap }) {
  const { t } = useAppTranslator()
  if (map.points.length === 0) {
    return (
      <p dir="auto" className="text-xs text-tertiary">
        {t('studios.proto.mapNoTestItems')}
      </p>
    )
  }

  const xs = map.points.map((point) => point.x)
  const ys = map.points.map((point) => point.y)
  const minX = Math.min(...xs)
  const maxX = Math.max(...xs)
  const minY = Math.min(...ys)
  const maxY = Math.max(...ys)
  const spanX = maxX - minX || 1
  const spanY = maxY - minY || 1
  const place = (point: CategorizationMap['points'][number]) => ({
    cx: 24 + ((point.x - minX) / spanX) * 272,
    cy: 196 - ((point.y - minY) / spanY) * 172,
  })

  return (
    <div className="space-y-2">
      <svg
        viewBox="0 0 320 220"
        role="img"
        aria-label={t('s4m.categorization.map.aria', {
          setId: map.setId,
          items: t('s4m.categorization.map.items', { count: map.points.length }),
        })}
        className="h-56 w-full rounded-lg border border-neutral-200 bg-(--glass-bg) dark:border-(--hub-border)"
      >
        <line
          x1="24"
          y1="196"
          x2="296"
          y2="196"
          className="stroke-neutral-300 dark:stroke-neutral-700"
        />
        <line
          x1="24"
          y1="24"
          x2="24"
          y2="196"
          className="stroke-neutral-300 dark:stroke-neutral-700"
        />
        {map.points.map((point) => {
          const { cx, cy } = place(point)
          const wrong = point.correct === false
          return (
            <g key={point.stimulusId}>
              <circle
                cx={cx}
                cy={cy}
                r={wrong ? 6 : 4.5}
                className={point.category === 'A' ? 'fill-sky-500' : 'fill-indigo-500'}
                fillOpacity={0.85}
                stroke={wrong ? 'var(--status-warning-text)' : 'transparent'}
                strokeWidth={wrong ? 2 : 0}
              />
              <title>
                {`${t('s4m.categorization.map.point', { label: point.label, category: point.category })}${
                  point.correct === null
                    ? ''
                    : point.correct
                      ? t('s4m.categorization.map.right')
                      : t('s4m.categorization.map.wrong')
                }${point.rating === null ? '' : t('s4m.categorization.map.rated', { rating: point.rating })}`}
              </title>
            </g>
          )
        })}
      </svg>
      <p className="text-11 text-tertiary">
        {t('s4m.categorization.map.stats', {
          stress: map.stress,
          band: stressLabel(t, map.stressCategory),
          variance: Math.round(map.totalVarianceExplained * 100),
          items: t('s4m.categorization.map.items', { count: map.points.length }),
          dims: map.dimensionLabels.join(' / '),
        })}
      </p>
      <p className="flex flex-wrap items-center gap-3 text-11 text-tertiary">
        <span className="flex items-center gap-1">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-sky-500" />{' '}
          {t('s4m.categorization.map.legendCategory', { category: map.points[0]?.category ?? 'A' })}
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-indigo-500" />{' '}
          {t('s4m.categorization.map.legendOther')}
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-2.5 w-2.5 rounded-full border-2 border-amber-500" />{' '}
          {t('s4m.categorization.map.legendWrong')}
        </span>
      </p>
    </div>
  )
}

/** One save state chip for the History header (honest: saved / not saved). */
function SaveStateBadge({ state }: { state: 'idle' | 'pending' | 'success' | 'error' }) {
  const { t } = useAppTranslator()
  if (state === 'pending') return <Badge tone="warning">{t('studios.proto.saveSaving')}</Badge>
  if (state === 'success')
    return (
      <Badge tone="success" dot>
        {t('studios.proto.saveSaved')}
      </Badge>
    )
  if (state === 'error') return <Badge tone="danger">{t('studios.proto.saveNotSaved')}</Badge>
  return null
}

/**
 * History section — the append-only session ledger as the learner sees it.
 * Each row is a COMPLETED session (per-session metrics: CRI, accuracy, maturity
 * band); there is no resume: "start new" (the header's Evaluate button) is the
 * only primary action, so the record stays an honest log of what happened.
 */
function PrototypeExemplarHistory({
  saveState,
}: {
  saveState: 'idle' | 'pending' | 'success' | 'error'
}) {
  const { t } = useAppTranslator()
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState(false)
  const historyQuery = useQuery({
    queryKey: ['prototype-exemplar', 'history'],
    queryFn: async (): Promise<ListSessionsResponse> => {
      const res = await apiSend<ListSessionsResponse>('/api/prototype-exemplar', 'POST', {
        action: 'listSessions',
        limit: 10,
      })
      return { ok: true, sessions: res.sessions ?? [], total: res.total ?? 0 }
    },
    staleTime: 15_000,
  })
  const sessions = historyQuery.data?.sessions ?? []
  const total = historyQuery.data?.total ?? 0

  /** Download the full signed ledger (every session, trials + metrics) as JSON. */
  async function exportSessionsFile(): Promise<void> {
    setExporting(true)
    setExportError(false)
    try {
      const res = await apiSend<ExportSessionsResponse>('/api/prototype-exemplar', 'POST', {
        action: 'exportSessions',
      })
      const blob = new Blob([JSON.stringify(res.sessions ?? [], null, 2)], {
        type: 'application/json',
      })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = sessionExportFileName()
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      setExportError(true)
    } finally {
      setExporting(false)
    }
  }

  return (
    <Panel
      title={t('s4m.chrome.history')}
      actions={
        <span className="flex items-center gap-2">
          <SaveStateBadge state={saveState} />
          <Badge tone="neutral">{t('s4m.categorization.history.count', { count: total })}</Badge>
          <Button
            variant="ghost"
            data-testid="prototype-exemplar-export"
            disabled={exporting || total === 0}
            onClick={() => void exportSessionsFile()}
          >
            <Download className="me-1.5 h-3.5 w-3.5" aria-hidden />
            {exporting ? t('s4m.chrome.exporting') : t('s4m.chrome.export')}
          </Button>
        </span>
      }
      className="space-y-3"
    >
      {exportError && (
        <Callout tone="danger">{t('s4m.categorization.history.exportFailed')}</Callout>
      )}
      {historyQuery.isPending && (
        <div className="space-y-2">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      )}
      {historyQuery.isError && (
        <Callout tone="danger">{t('studios.proto.historyLoadFailed')}</Callout>
      )}
      {!historyQuery.isPending && !historyQuery.isError && sessions.length === 0 && (
        <EmptyState
          icon={<HistoryIcon className="h-5 w-5" aria-hidden />}
          title={t('studios.proto.historyEmptyTitle')}
        >
          {t('studios.proto.historyEmpty')}
        </EmptyState>
      )}
      {sessions.length > 0 && (
        <ul className="space-y-2">
          {sessions.map((session) => (
            <li
              key={session.id}
              className="rounded-lg border border-neutral-200 p-2.5 text-xs dark:border-(--hub-border)"
            >
              <div className="flex flex-wrap items-center justify-between gap-1">
                <span className="font-semibold text-strong">
                  {CANONICAL_CATEGORIZATION_SETS.find((s) => s.id === session.setId)?.title ??
                    session.setId}
                </span>
                <span className="text-tertiary">
                  {formatMoment(session.createdAt, currentAppLocale(), 'date', {
                    format: {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                      year: undefined,
                    },
                  }) ?? ''}
                </span>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <Badge tone="accent">CRI {session.metrics.cri}</Badge>
                <Badge tone={session.accuracy >= 80 ? 'success' : 'warning'}>
                  {t('s4m.categorization.history.accuracy', { accuracy: session.accuracy })}
                </Badge>
                <Badge tone="cyan">TSC {session.metrics.tsc}</Badge>
                <Badge tone="neutral">{maturityBandLabel(t, session.metrics.maturityBand)}</Badge>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

/** Compact feature readout: attribute pills for binary sets, labeled values otherwise. */
function FeatureRow({ set, features }: { set: CategorySet; features: number[] }) {
  const isBinary = features.every((v) => v === 0 || v === 1)
  if (!isBinary) {
    return (
      <div className="scroll-x mt-1 flex gap-2 text-11 text-tertiary">
        {features.map((value, dim) => (
          <span key={dim} className="shrink-0 whitespace-nowrap">
            {set.dimensionLabels[dim]?.split(' (')[0] ?? `dim ${dim + 1}`}:{' '}
            {formatAppNumber(value, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
        ))}
      </div>
    )
  }
  return (
    <div className="mt-1 flex flex-wrap gap-1">
      {features.map((value, dim) => {
        const label = set.dimensionLabels[dim] ?? `dim ${dim + 1}`
        return (
          <span
            key={dim}
            className={`rounded px-1.5 py-0.5 text-10 ${
              value >= 0.5
                ? 'bg-indigo-600/15 text-ac-text dark:text-indigo-300'
                : 'bg-neutral-100 text-neutral-500 dark:bg-(--hub-panel-2) dark:text-neutral-400'
            }`}
          >
            {value >= 0.5 ? '+' : '−'} {label}
          </span>
        )
      })}
    </div>
  )
}
