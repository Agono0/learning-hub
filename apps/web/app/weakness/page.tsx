'use client'

import React from 'react'

import { useId, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  GitFork,
  Layers,
  Sparkles,
  Split,
} from 'lucide-react'
import {
  type ConfusionPair,
  type TopicDecayForecast,
  type LeechDecomposition,
} from '@learning-hub/core/weakness'
import { apiGet, apiSend } from '@/lib/transport'
import {
  Button,
  Callout,
  EmptyState,
  PageHeader,
  Panel,
  ProgressBar,
  Skeleton,
  useToast,
} from '@/ui'
import { Tabs } from '@/ui/Tabs'
import Link from 'next/link'
import { GenerationPracticeModal } from '@/components/GenerationPracticeModal'
import { DualCodingCanvasStudio } from '@/components/DualCodingCanvasStudio'
import { WeaknessHistoryPanel } from '@/components/WeaknessHistoryPanel'
import { staggerDelay } from '@/lib/motion'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useGsapReveal } from '@/lib/useGsapReveal'
import { MotionSurface, MotionItem } from '@/motion'
import { FocusTrap } from '@/ui/FocusTrap'
import { useModalOverlay } from '@/lib/modal-overlay'
import { writeFailureText } from '@/lib/write-failure'

interface WeaknessV2Data {
  ok: boolean
  confusionPairs: ConfusionPair[]
  topicForecasts: TopicDecayForecast[]
  leechDecompositions: LeechDecomposition[]
  totalCards: number
  leechCount: number
}

/** One proposed atomic replacement card. */
function ReplacementCard({ cand }: { cand: LeechDecomposition['candidates'][number] }) {
  return (
    <div className="rounded-lg border border-indigo-100 bg-indigo-50/40 p-2.5 text-xs dark:border-indigo-950/60 dark:bg-indigo-950/20">
      <div dir="auto" className="font-semibold text-ac-text dark:text-indigo-300">
        {cand.front}
      </div>
      <div dir="auto" className="mt-1 text-secondary">
        {cand.back}
      </div>
      <div dir="auto" className="mt-1.5 text-xs italic text-faint">
        {cand.rationale}
      </div>
    </div>
  )
}

/**
 * GSAP moment for this page: the proposed atomic replacement cards rise in
 * with a capped stagger when a leech panel scrolls into view — the panel list
 * itself is the framer Stagger's owner, so this inner grid is a different
 * node (one animation owner per element).
 */
function ReplacementGrid({ candidates }: { candidates: LeechDecomposition['candidates'] }) {
  const revealRef = useGsapReveal<HTMLDivElement>()
  return (
    <div ref={revealRef} className="grid gap-2 sm:grid-cols-2">
      {candidates.map((cand, idx) => (
        <ReplacementCard key={idx} cand={cand} />
      ))}
    </div>
  )
}

export default function WeaknessRadarPage() {
  const tr = useAppTranslator().t
  const { toast } = useToast()
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState<'pairs' | 'forecast' | 'leeches'>('pairs')
  const [appliedCards, setAppliedCards] = useState<Set<number>>(new Set())
  const [generationTarget, setGenerationTarget] = useState<{
    concept: string
    explanation: string
    cardId?: number
  } | null>(null)
  const [dualCodingTarget, setDualCodingTarget] = useState<{
    concept: string
    explanation: string
    cardId?: number
  } | null>(null)
  // The studio overlay is a dialog, so it is named by the studio's own heading, trapped, and it
  // closes on Escape; the overlay hook keeps the page behind it out of reach of a screen reader.
  const dualCodingTitleId = useId()
  const dualCodingOverlayRef = useRef<HTMLDivElement | null>(null)
  useModalOverlay(dualCodingOverlayRef, dualCodingTarget !== null)

  const { data, isLoading, isError, refetch } = useQuery<WeaknessV2Data>({
    queryKey: ['curriculum', 'skills', 'weakness-v2'],
    queryFn: () => apiGet('/api/curriculum/skills/weakness-v2'),
  })

  const applyDecompMutation = useMutation({
    mutationFn: (variables: {
      cardId: number
      candidates: Array<{ front: string; back: string; format: 'basic' | 'cloze' }>
    }) =>
      apiSend<{ createdCount?: number; originalSuspended?: boolean }>(
        '/api/curriculum/skills/weakness-v2',
        'POST',
        {
          action: 'apply_decomposition',
          originalCardId: variables.cardId,
          candidates: variables.candidates,
        },
      ),
    onSuccess: (res, variables) => {
      // The route answers with what it did. When every candidate already existed nothing was created
      // and the leech was not suspended, so the card is not "decomposed" and keeps its button.
      if (!res.originalSuspended) {
        toast({ title: tr('a11.weakness.toast.nothingNew'), tone: 'neutral' })
        return
      }
      setAppliedCards((prev) => new Set([...prev, variables.cardId]))
      toast({
        title: tr('a11.weakness.toast.decomposedTitle'),
        description: tr('a11.weakness.toast.decomposedBody', {
          count: res.createdCount ?? variables.candidates.length,
        }),
        tone: 'success',
      })
      void queryClient.invalidateQueries({ queryKey: ['curriculum', 'skills', 'weakness-v2'] })
    },
    onError: (err) => {
      toast({
        title: tr('a11.weakness.toast.decomposeFailed'),
        description: writeFailureText(err, 'failure.what.change'),
        tone: 'danger',
      })
    },
  })

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <PageHeader title={tr('a11.weakness.title')} subtitle={tr('a11.weakness.subtitle.brief')} />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    )
  }

  if (isError || !data) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <PageHeader title={tr('a11.weakness.title')} subtitle={tr('a11.weakness.subtitle.brief')} />
        <Callout tone="danger" title={tr('a11.weakness.loadFailedTitle')}>
          <div className="mt-1 flex items-center gap-3">
            <span>{tr('a11.weakness.loadFailedBody')}</span>
            <Button onClick={() => void refetch()}>{tr('a11.weakness.retry')}</Button>
          </div>
        </Callout>
      </div>
    )
  }

  // Each tab reads one of these lists and the counts above read all three. A body that carries the
  // key without a list passes the "loaded" check and throws on the first count, so each list is
  // taken behind an array check.
  const confusionPairs = Array.isArray(data.confusionPairs) ? data.confusionPairs : []
  const topicForecasts = Array.isArray(data.topicForecasts) ? data.topicForecasts : []
  const leechDecompositions = Array.isArray(data.leechDecompositions)
    ? data.leechDecompositions
    : []

  return (
    // Entrance choreography: header and section controls rise + fade in on the
    // clay spring, 40ms apart (`staggerDelay`), total <300ms (motion law:
    // transform/opacity only, gated by `motionOK`). SSR renders the final
    // state; the animation is client-only, so hydration output is unchanged.
    // Loading skeleton and error EmptyState above stay instant — never
    // animated.
    <div className="mx-auto max-w-4xl space-y-6">
      <MotionSurface id="weakness.page">
        <PageHeader title={tr('a11.weakness.title')} subtitle={tr('a11.weakness.subtitle')} />
      </MotionSurface>

      {/* Top metric overview — the four stat panels cascade in (40ms steps,
          capped <300ms); StaggerItem is the grid cell so placement is intact. */}
      <MotionSurface id="weakness.page.list" className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <MotionItem index={0}>
          <Panel className="p-4 text-center">
            <div className="text-2xl font-bold text-status-warning-text">
              {confusionPairs.length}
            </div>
            <div className="text-xs text-tertiary">{tr('a11.weakness.stat.pairs')}</div>
          </Panel>
        </MotionItem>
        <MotionItem index={1}>
          <Panel className="p-4 text-center">
            <div className="text-2xl font-bold text-danger-text">{data.leechCount}</div>
            <div className="text-xs text-tertiary">{tr('a11.weakness.stat.leeches')}</div>
          </Panel>
        </MotionItem>
        <MotionItem index={2}>
          <Panel className="p-4 text-center">
            <div className="text-2xl font-bold text-ac-text">{topicForecasts.length}</div>
            <div className="text-xs text-tertiary">{tr('a11.weakness.stat.topics')}</div>
          </Panel>
        </MotionItem>
        <MotionItem index={3}>
          <Panel className="p-4 text-center">
            <div className="text-2xl font-bold text-status-success-text">{data.totalCards}</div>
            <div className="text-xs text-tertiary">{tr('a11.weakness.stat.cards')}</div>
          </Panel>
        </MotionItem>
      </MotionSurface>

      <MotionSurface id="weakness.page" delayS={staggerDelay(2)}>
        <Tabs
          label={tr('a11.weakness.tabs.label')}
          value={activeTab}
          onChange={(val) => setActiveTab(val)}
          items={[
            {
              key: 'pairs',
              label: tr('a11.weakness.tab.pairs', { count: confusionPairs.length }),
            },
            {
              key: 'forecast',
              label: tr('a11.weakness.tab.forecast', { count: topicForecasts.length }),
            },
            {
              key: 'leeches',
              label: tr('a11.weakness.tab.leeches', { count: leechDecompositions.length }),
            },
          ]}
        />
      </MotionSurface>

      {/* TAB 1: CONFUSION PAIRS */}
      {activeTab === 'pairs' && (
        <div className="space-y-4">
          <Callout tone="accent" title={tr('a11.weakness.pairs.calloutTitle')}>
            {tr('a11.weakness.pairs.calloutBody')}
          </Callout>

          {confusionPairs.length === 0 ? (
            <EmptyState title={tr('a11.weakness.pairs.emptyTitle')}>
              {tr('a11.weakness.pairs.emptyBody')}
            </EmptyState>
          ) : (
            /* Interference pair panels cascade in (40ms steps, capped <300ms);
               StaggerItem carries the list key and the space-y rhythm applies
               to it, Panel keeps its own classes. */
            <MotionSurface id="weakness.page.list" className="space-y-4">
              {confusionPairs.map((pair) => (
                <MotionItem key={`${pair.cardIdA}-${pair.cardIdB}`}>
                  <Panel className="p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 pb-2 dark:border-(--hub-border)">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 text-status-warning-text" />
                        <span className="text-xs font-semibold uppercase tracking-wider text-tertiary">
                          {tr('a11.weakness.pairs.lapses', { count: pair.failCoOccurrenceCount })}
                        </span>
                      </div>
                      <span className="text-xs font-medium text-status-warning-text dark:text-status-warning-text">
                        {tr('a11.weakness.pairs.probability', {
                          percent: Math.round(pair.interferenceProbability * 100),
                        })}
                      </span>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="rounded-lg bg-neutral-50 p-3 dark:bg-neutral-900/50">
                        <div className="text-xs font-medium text-faint">
                          {tr('a11.weakness.pairs.cardA', { id: pair.cardIdA })}
                        </div>
                        <div dir="auto" className="mt-1 text-sm font-medium">
                          {pair.previewA}
                        </div>
                      </div>
                      <div className="rounded-lg bg-neutral-50 p-3 dark:bg-neutral-900/50">
                        <div className="text-xs font-medium text-faint">
                          {tr('a11.weakness.pairs.cardB', { id: pair.cardIdB })}
                        </div>
                        <div dir="auto" className="mt-1 text-sm font-medium">
                          {pair.previewB}
                        </div>
                      </div>
                    </div>

                    <div className="rounded-lg bg-indigo-50/70 p-3 text-xs text-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-200">
                      <div className="flex items-center gap-1.5 font-semibold mb-1">
                        <Sparkles className="h-3.5 w-3.5 text-ac-text" />
                        {tr('a11.weakness.pairs.contrastCue')}
                      </div>
                      <div dir="auto">{pair.contrastPrompt}</div>
                    </div>
                  </Panel>
                </MotionItem>
              ))}
            </MotionSurface>
          )}
        </div>
      )}

      {/* TAB 2: RETENTION FORECAST */}
      {activeTab === 'forecast' && (
        <div className="space-y-4">
          <Callout tone="accent" title={tr('a11.weakness.forecast.calloutTitle')}>
            {tr('a11.weakness.forecast.calloutBody', { d7: 7, d14: 14, d30: 30 })}
          </Callout>

          {topicForecasts.length === 0 ? (
            <EmptyState title={tr('a11.weakness.forecast.emptyTitle')}>
              {tr('a11.weakness.forecast.emptyBody')}
            </EmptyState>
          ) : (
            /* Forecast panels cascade in (40ms steps, capped <300ms). */
            <MotionSurface id="weakness.page.list" className="space-y-4">
              {topicForecasts.map((topic) => {
                const cur = Math.round(topic.currentRetention * 100)
                const d7 = Math.round(topic.projectedRetention7d * 100)
                const d14 = Math.round(topic.projectedRetention14d * 100)
                const d30 = Math.round(topic.projectedRetention30d * 100)

                return (
                  <MotionItem key={topic.deckId}>
                    <Panel className="p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Layers className="h-4 w-4 text-ac-text" />
                          <span dir="auto" className="font-semibold">
                            {topic.deckName}
                          </span>
                        </div>
                        {topic.urgentCardsCount > 0 && (
                          <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-danger-text dark:bg-rose-950/60 dark:text-danger-text">
                            {tr('a11.weakness.forecast.dueNow', { count: topic.urgentCardsCount })}
                          </span>
                        )}
                      </div>

                      <div className="space-y-2 pt-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-tertiary">
                            {tr('a11.weakness.forecast.currentRetention')}
                          </span>
                          <span
                            className={`font-semibold ${cur >= 85 ? 'text-status-success-text' : cur >= 70 ? 'text-status-warning-text' : 'text-danger-text'}`}
                          >
                            {cur}%
                          </span>
                        </div>
                        <ProgressBar value={topic.currentRetention} className="h-2" />

                        <div className="grid grid-cols-3 gap-2 pt-2 text-center text-xs">
                          <div className="rounded bg-neutral-50 p-2 dark:bg-neutral-900/50">
                            <div className="text-xs text-faint">
                              {tr('a11.weakness.forecast.inDays', { days: 7 })}
                            </div>
                            <div
                              className={`font-semibold ${d7 >= 80 ? 'text-status-success-text' : 'text-status-warning-text'}`}
                            >
                              {d7}%
                            </div>
                          </div>
                          <div className="rounded bg-neutral-50 p-2 dark:bg-neutral-900/50">
                            <div className="text-xs text-faint">
                              {tr('a11.weakness.forecast.inDays', { days: 14 })}
                            </div>
                            <div
                              className={`font-semibold ${d14 >= 75 ? 'text-status-success-text' : 'text-status-warning-text'}`}
                            >
                              {d14}%
                            </div>
                          </div>
                          <div className="rounded bg-neutral-50 p-2 dark:bg-neutral-900/50">
                            <div className="text-xs text-faint">
                              {tr('a11.weakness.forecast.inDays', { days: 30 })}
                            </div>
                            <div
                              className={`font-semibold ${d30 >= 70 ? 'text-status-warning-text' : 'text-danger-text'}`}
                            >
                              {d30}%
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="flex justify-end pt-1">
                        <Link
                          href={`/review?deckId=${topic.deckId}`}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-ac-text hover:underline dark:text-indigo-400"
                        >
                          {tr('a11.weakness.forecast.reviewDeck')}{' '}
                          <ArrowRight className="h-3.5 w-3.5 rtl:-scale-x-100" />
                        </Link>
                      </div>
                    </Panel>
                  </MotionItem>
                )
              })}
            </MotionSurface>
          )}
        </div>
      )}

      {/* TAB 3: LEECH ATOMIC DECOMPOSER */}
      {activeTab === 'leeches' && (
        <div className="space-y-4">
          <Callout tone="accent" title={tr('a11.weakness.leeches.calloutTitle')}>
            {tr('a11.weakness.leeches.calloutBody')}
          </Callout>

          {leechDecompositions.length === 0 ? (
            <EmptyState title={tr('a11.weakness.leeches.emptyTitle')}>
              {tr('a11.weakness.leeches.emptyBody', { lapses: 5 })}
            </EmptyState>
          ) : (
            /* Leech panels cascade in (40ms steps, capped <300ms). */
            <MotionSurface id="weakness.page.list" className="space-y-4">
              {leechDecompositions.map((leech) => {
                const isDone = appliedCards.has(leech.cardId)
                return (
                  <MotionItem key={leech.cardId}>
                    <Panel className="p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 pb-2 dark:border-(--hub-border)">
                        <div className="flex items-center gap-2">
                          <Split className="h-4 w-4 text-danger-text" />
                          <span className="text-xs font-semibold text-danger-text dark:text-danger-text">
                            {tr('a11.weakness.leeches.card', {
                              id: leech.cardId,
                              lapses: leech.lapses,
                            })}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setGenerationTarget({
                                concept: leech.originalFront,
                                explanation: leech.originalBack,
                                cardId: leech.cardId,
                              })
                            }
                            className="px-2 py-1 text-xs rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-ac-text dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 transition h-6 [@media(pointer:coarse)]:min-h-11"
                            title={tr('a11.weakness.leeches.ladderTitle')}
                          >
                            <Sparkles className="h-3 w-3 inline me-1" />
                            {tr('a11.weakness.leeches.ladder')}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDualCodingTarget({
                                concept: leech.originalFront,
                                explanation: leech.originalBack,
                                cardId: leech.cardId,
                              })
                            }
                            className="px-2 py-1 text-xs rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-ac-text dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 transition h-6 [@media(pointer:coarse)]:min-h-11"
                            title={tr('a11.weakness.leeches.dualCodeTitle')}
                          >
                            <Layers className="h-3 w-3 inline me-1" />
                            {tr('a11.weakness.leeches.dualCode')}
                          </button>
                          {isDone ? (
                            <span className="flex items-center gap-1 text-xs text-status-success-text dark:text-status-success-text font-medium">
                              <CheckCircle2 className="h-3.5 w-3.5" />{' '}
                              {tr('a11.weakness.leeches.decomposed')}
                            </span>
                          ) : (
                            <Button
                              onClick={() =>
                                applyDecompMutation.mutate({
                                  cardId: leech.cardId,
                                  candidates: leech.candidates,
                                })
                              }
                              disabled={applyDecompMutation.isPending}
                            >
                              <GitFork className="h-3.5 w-3.5 me-1" />
                              {tr('a11.weakness.leeches.applySplit', {
                                count: leech.candidates.length,
                              })}
                            </Button>
                          )}
                        </div>
                      </div>

                      <div className="rounded-lg bg-neutral-50 p-3 text-xs dark:bg-neutral-900/50">
                        <div className="font-semibold text-faint mb-1">
                          {tr('a11.weakness.leeches.overloaded')}
                        </div>
                        <div dir="auto" className="text-sm font-medium text-body">
                          {leech.originalFront}
                        </div>
                        <div
                          dir="auto"
                          className="mt-1 border-t border-(--glass-border) pt-1 text-tertiary"
                        >
                          {leech.originalBack}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="text-xs font-semibold uppercase tracking-wider text-tertiary">
                          {tr('a11.weakness.leeches.proposed')}
                        </div>
                        <ReplacementGrid candidates={leech.candidates} />
                      </div>
                    </Panel>
                  </MotionItem>
                )
              })}
            </MotionSurface>
          )}
        </div>
      )}

      {/* History of the counts above, one row a day (spec 46.06 MTC-605). Reads and records only. */}
      <MotionSurface id="weakness.page" delayS={staggerDelay(2)}>
        <WeaknessHistoryPanel />
      </MotionSurface>

      {generationTarget && (
        <GenerationPracticeModal
          isOpen={true}
          onClose={() => setGenerationTarget(null)}
          initialConcept={generationTarget.concept}
          initialExplanation={generationTarget.explanation}
          cardId={generationTarget.cardId}
        />
      )}

      {dualCodingTarget && (
        <div
          ref={dualCodingOverlayRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={dualCodingTitleId}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
        >
          <FocusTrap
            onEscape={() => setDualCodingTarget(null)}
            className="w-full max-w-4xl max-h-[90vh] overflow-y-auto"
          >
            <DualCodingCanvasStudio
              isOpen={true}
              onClose={() => setDualCodingTarget(null)}
              initialConcept={dualCodingTarget.concept}
              initialVerbalText={dualCodingTarget.explanation}
              cardId={dualCodingTarget.cardId}
              headingId={dualCodingTitleId}
            />
          </FocusTrap>
        </div>
      )}
    </div>
  )
}
