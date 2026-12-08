'use client'

/**
 * 60-second micro-review widget for the dashboard — wires the previously-
 * orphaned `/api/hud/quick-review` endpoint (top due cards for desktop HUD
 * micro-review) into a zero-navigation grading loop: see 3 cards, grade,
 * done. Full sessions stay on /review; this is the "one spare minute" path.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, Timer, XCircle } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { backOf, elapsedMs, pickCurrent, progressOf } from './quick-review-model'
import type { Grade } from '@learning-hub/core/types'
import { apiGet, apiSend } from '@/lib/transport'
import { cx } from '@/ui/cx'
import { MathText } from '@/ui/MathText'
import { queryKeys } from '@/lib/query-keys'
import { reportWriteFailure } from '@/lib/write-failure'
import { bucketCount, bucketSeconds } from '@learning-hub/core/telemetry'
import { useDashCopy } from '@/lib/dashboard-copy'
import { trackEvent } from '@/lib/analytics'
import Link from 'next/link'

export interface QuickReviewWidgetProps {
  className?: string
}

interface QuickCard {
  /** The /api/hud/quick-review rows are keyed `id` (same as QuickHudModal); /api/review takes it as cardId. */
  id: number
  front?: string
  prompt?: string
  deckName?: string
  back?: string
  type?: string
  content?: unknown
}

interface QuickReviewResponse {
  ok: boolean
  cards: QuickCard[]
}

/** Best-effort front text from whatever the audio repo returns per card. */
function frontOf(card: QuickCard, cardLabel: (id: number) => string): string {
  if (typeof card.front === 'string') return card.front
  if (typeof card.prompt === 'string') return card.prompt
  if (card.content && typeof card.content === 'object') {
    const c = card.content as Record<string, unknown>
    if (c.basic && typeof c.basic === 'object') {
      const b = c.basic as Record<string, unknown>
      if (typeof b.front === 'string') return b.front
    }
    if (typeof c.front === 'string') return c.front
  }
  return cardLabel(card.id)
}

/** The length the widget names in its title. */
const QUICK_REVIEW_SECONDS = 60

/**
 * Dashboard micro-review. Grades go through the SAME `/api/review` pipeline
 * as the full session (one grading path — AGENTS.md rule 7), with a 0/1
 * confidence preset to "uncertain" because a 6-second glance is not a
 * calibrated JOL.
 */
export function QuickReviewWidget({ className }: QuickReviewWidgetProps) {
  const { c } = useDashCopy()
  const qc = useQueryClient()
  const [gradedIds, setGradedIds] = useState<ReadonlySet<number>>(() => new Set())
  const shownAt = useRef(Date.now())
  const [revealed, setRevealed] = useState(false)
  const [done, setDone] = useState(0)

  const q = useQuery({
    queryKey: ['hud-quick-review'],
    queryFn: () => apiGet<QuickReviewResponse>('/api/hud/quick-review?limit=3'),
    staleTime: 60_000,
  })

  const cards = q.data?.cards ?? []

  /** When the first card in this queue was graded, so the session's length is its own span. */
  const firstGradeAt = useRef<number | null>(null)
  /** How many this queue has graded, and how big it is: the callback reads refs, not a stale render. */
  const gradedCount = useRef(0)
  const queueSize = useRef(0)
  queueSize.current = cards.length

  const gradeMutation = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.review'),
    mutationFn: (input: { cardId: number; grade: Grade; timeMs: number }) =>
      apiSend('/api/review', 'POST', {
        cardId: input.cardId,
        grade: input.grade,
        confidence: 0,
        timeMs: input.timeMs,
        tzOffset: new Date().getTimezoneOffset(),
      }),
    onSuccess: (_data, input) => {
      setDone((d) => d + 1)
      // The queue is what a session is here, so the event fires when its last card is graded, with
      // a count and a duration band: the per-card detail already lives in the database. The refs
      // are what make that reliable, because this callback outlives the render that made it.
      const started = firstGradeAt.current ?? Date.now()
      firstGradeAt.current = started
      gradedCount.current += 1
      if (gradedCount.current >= queueSize.current) {
        void trackEvent('review.session.ended', '/dashboard', {
          cards: bucketCount(gradedCount.current),
          durationS: bucketSeconds(Math.round((Date.now() - started) / 1000)),
        })
        gradedCount.current = 0
        firstGradeAt.current = null
      }
      setRevealed(false)
      setGradedIds((prev) => new Set(prev).add(input.cardId))
      void qc.invalidateQueries({ queryKey: ['hud-quick-review'] })
      void qc.invalidateQueries({ queryKey: queryKeys.decks })
      // Quick grades feed the same FSRS/XP pipeline as full sessions, so the
      // dashboard aggregate (due count, XP, streak) and the activity timeline
      // must refetch too. `['timeline', 7]` matches the ActivityTimelineWidget
      // query key in apps/web/src/components/dashboard/widgets.tsx.
      void qc.invalidateQueries({ queryKey: queryKeys.dashboard })
      void qc.invalidateQueries({ queryKey: ['timeline', 7] })
    },
  })

  const card = pickCurrent(cards, gradedIds)
  const progress = progressOf(cards, gradedIds)
  const cardId = card?.id

  // The timer starts when a card appears, not when the widget mounts.
  useEffect(() => {
    shownAt.current = Date.now()
  }, [cardId])

  return (
    <div className={cx('panel space-y-3', className)} data-testid="quick-review-widget">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-neutral-800 dark:text-neutral-100">
          <Timer className="h-4 w-4 text-ac-text" />
          {c('dash.quick.title', `${QUICK_REVIEW_SECONDS}-second review`, {
            seconds: QUICK_REVIEW_SECONDS,
          })}
        </h3>
        {done > 0 && (
          <span className="text-xs font-bold text-status-success-text dark:text-status-success-text">
            {c('dash.quick.graded', `${done} graded`, { count: done })}
          </span>
        )}
      </div>

      {q.isLoading ? (
        <div className="h-20 animate-pulse rounded-lg bg-neutral-200 dark:bg-neutral-800" />
      ) : q.isError ? (
        <p role="alert" className="text-xs text-danger-text dark:text-danger-text">
          {c('dash.quick.error', 'Could not load due cards.')}
        </p>
      ) : cards.length === 0 || !card ? (
        <div className="space-y-2">
          <p className="text-xs text-tertiary dark:text-faint">
            {done > 0
              ? c(
                  'dash.quick.allDone',
                  'All done for this minute. Check back after your next session.',
                )
              : c(
                  'dash.quick.clear',
                  'Nothing due — the queue is clear. Check back after your next session.',
                )}
          </p>
          {/* The empty strip gives a next step, not only a status line. */}
          <Link href="/decks" className="text-xs font-semibold underline underline-offset-2">
            {c('dash.quick.addDeck', 'Add a deck or import cards to start reviewing.')}
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-sm font-semibold text-neutral-800 dark:text-neutral-100">
            <bdi>
              <MathText
                text={frontOf(card, (id) => c('dash.quick.cardN', `Card #${id}`, { id }))}
              />
            </bdi>
          </p>
          {revealed ? (
            <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-2 text-xs text-neutral-600 dark:text-secondary">
              <p className="font-medium text-neutral-800 dark:text-neutral-100">
                {backOf(card) ? (
                  <bdi>
                    <MathText text={backOf(card) ?? ''} />
                  </bdi>
                ) : (
                  c(
                    'dash.quick.noAnswer',
                    'No answer text on this card. Open it in the full review to see it.',
                  )
                )}
              </p>
              <p className="mt-1">
                {c(
                  'dash.quick.gradeHonest',
                  'Grade honestly — this feeds the same FSRS pipeline as a full session.',
                )}
              </p>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setRevealed(true)}
              className="inline-flex min-h-[36px] items-center [@media(pointer:coarse)]:min-h-11 gap-1.5 rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-semibold text-tertiary hover:border-indigo-400 dark:border-(--hub-border) dark:text-secondary"
            >
              <Timer className="h-3.5 w-3.5" /> {c('dash.quick.reveal', 'Try recall, then reveal')}
            </button>
          )}
          {revealed && (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  gradeMutation.mutate({
                    cardId: card.id,
                    grade: 1,
                    timeMs: elapsedMs(shownAt.current, Date.now()),
                  })
                }
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-3 py-2 text-xs font-bold text-white hover:bg-rose-500 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11"
              >
                <XCircle className="h-4 w-4" /> {c('dash.quick.missed', 'Missed')}
              </button>
              <button
                type="button"
                onClick={() =>
                  gradeMutation.mutate({
                    cardId: card.id,
                    grade: 3,
                    timeMs: elapsedMs(shownAt.current, Date.now()),
                  })
                }
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-800 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11"
              >
                <CheckCircle2 className="h-4 w-4" /> {c('dash.quick.recalled', 'Recalled')}
              </button>
            </div>
          )}
          <p className="text-11 text-faint">
            {c(
              'dash.quick.position',
              `card ${progress.position} of ${progress.total} · grades run the standard review pipeline`,
              { position: progress.position, total: progress.total },
            )}
          </p>
        </div>
      )}
    </div>
  )
}
