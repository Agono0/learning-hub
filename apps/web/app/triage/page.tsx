'use client'

/**
 * /triage — decide on new highlights one at a time (spec 18.03, ANN-006).
 *
 * The highlights page is a list: good for finding something, bad for deciding fifty somethings. This
 * screen shows one highlight, offers keep, discard or skip, and keeps the keyboard as the main path — k,
 * d, s, and backspace to step back. The rules live in `@learning-hub/core/reading/triage-queue`; this page
 * only moves an index and sends what the person decided.
 *
 * A decision is sent one highlight at a time through the existing bulk endpoint, so a failed request costs
 * one decision rather than the sitting, and the progress count comes from what the server accepted.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { Check, SkipForward, Trash2 } from 'lucide-react'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import { Button, EmptyState, PageHeader, Skeleton, useToast } from '@/ui'
import { LoadFailure } from '@/ui/LoadFailure'
import {
  applyDecision,
  buildTriageQueue,
  currentItem,
  isFinished,
  keyToAction,
  stepBack,
  triageProgress,
  type TriageDecision,
  type TriageQueueItem,
} from '@learning-hub/core/reading/triage-queue'

interface HighlightRow {
  id: number
  text: string
  sourceTitle?: string | null
}

export default function HighlightTriagePage() {
  const { t } = useAppTranslator()
  const { toast } = useToast()
  const [queue, setQueue] = useState<TriageQueueItem[]>([])
  const [index, setIndex] = useState(0)
  const [decided, setDecided] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<unknown>(null)
  const busy = useRef(false)
  // A decision pressed while one is still saving. Held rather than dropped: the reader
  // pressed it, so it is applied as soon as the save in flight settles.
  const pending = useRef<TriageDecision | null>(null)
  const [settled, setSettled] = useState(0)

  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    // retry counter: bumping it re-runs this effect
    void attempt
    let alive = true
    setLoading(true)
    void (async () => {
      try {
        const r = await apiGet<{ highlights: HighlightRow[] }>('/api/highlights', { states: 'new' })
        if (!alive) return
        setQueue(buildTriageQueue(r.highlights ?? []))
        setLoadError(null)
      } catch (e) {
        if (alive) setLoadError(e)
      } finally {
        if (alive) setLoading(false)
      }
    })()
    return () => {
      alive = false
    }
  }, [attempt])

  const decide = useCallback(
    async (action: TriageDecision) => {
      const item = currentItem(queue, index)
      if (!item) return
      if (busy.current) {
        pending.current = action
        return
      }
      if (action === 'skip') {
        const step = applyDecision(queue, index, decided, 'skip')
        setIndex(step.index)
        return
      }
      busy.current = true
      try {
        await apiSend('/api/highlights/bulk', 'POST', { action, ids: [item.id] })
        const step = applyDecision(queue, index, decided, action)
        setIndex(step.index)
        setDecided(step.decided)
      } catch (e) {
        // The highlight stays in front of the person, because the server did not take the decision.
        toast({
          title: t('s4.el.triage.toastFailed'),
          tone: 'danger',
        })
      } finally {
        busy.current = false
        setSettled((n) => n + 1)
      }
    },
    [decided, index, queue, t, toast],
  )

  // Drain the held decision once the save in flight has settled and the index has moved.
  // The effect, not the request's `finally`, is what applies it: `decide` closes over the
  // queue and the index, and those only change on the next render.
  useEffect(() => {
    // `settled` is the trigger, not a value this reads: the drain runs after a save comes back,
    // and the counter is how this render knows one did.
    void settled
    if (busy.current) return
    const next = pending.current
    if (next === null) return
    pending.current = null
    void decide(next)
  }, [settled, decide])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // Typing into anything is not a decision.
      const target = event.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
      const action = keyToAction(event.key)
      if (!action) return
      event.preventDefault()
      if (action === 'back') setIndex((i) => stepBack(queue, i))
      else void decide(action)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [decide, queue])

  const progress = useMemo(() => triageProgress(queue, index, decided), [queue, index, decided])
  const item = currentItem(queue, index)

  return (
    <div className="mx-auto max-w-2xl px-4 pt-8 pb-28 sm:px-6">
      <p className="mb-2 text-sm">
        <Link href="/reading/highlights" className="underline">
          {t('s4.el.triage.highlights')}
        </Link>
      </p>
      <PageHeader
        title={t('s4.page.triage.title')}
        subtitle={t('s4.page.triage.subtitle')}
      />

      {loading ? (
        <Skeleton className="mt-4 h-40" />
      ) : loadError ? (
        <div className="mt-4">
          <LoadFailure
            error={loadError}
            what="failure.what.highlights"
            onRetry={() => setAttempt((n) => n + 1)}
          />
        </div>
      ) : isFinished(queue, index) || !item ? (
        <EmptyState
          icon={<Check className="h-6 w-6" aria-hidden />}
          title={t('s4.el.triage.emptyTitle')}
        >
          {decided > 0
            ? t('s4.el.triage.emptyDecided', { count: decided })
            : t('s4.el.triage.empty')}
        </EmptyState>
      ) : (
        <div className="mt-4 space-y-4">
          <div className="flex items-center justify-between text-xs text-tertiary">
            <span>
              {t('s4.el.triage.position', { current: progress.position, total: progress.total })}
              {progress.remaining > 0
                ? t('s4.el.triage.remaining', { count: progress.remaining })
                : ''}
            </span>
            <span>{t('s4.el.triage.percentDecided', { percent: progress.percent })}</span>
          </div>
          <div
            className="h-1 rounded-full bg-neutral-200 dark:bg-(--hub-panel-2)"
            role="progressbar"
            aria-valuenow={progress.percent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-1 rounded-full bg-indigo-500"
              style={{ width: `${progress.percent}%` }}
            />
          </div>

          <article className="card p-5">
            <p dir="auto" className="whitespace-pre-wrap break-words text-base">
              {item.text}
            </p>
            {item.sourceTitle && <p className="mt-2 text-xs text-tertiary">{item.sourceTitle}</p>}
          </article>

          <div className="flex flex-wrap gap-2">
            <Button onClick={() => void decide('keep')}>
              <Check className="h-4 w-4" /> {t('s4.el.triage.action.keep')}{' '}
              <span className="text-xs opacity-70">(k)</span>
            </Button>
            <Button variant="secondary" onClick={() => void decide('skip')}>
              <SkipForward className="h-4 w-4" /> {t('s4.el.triage.action.skip')}{' '}
              <span className="text-xs opacity-70">(s)</span>
            </Button>
            <Button variant="ghost" onClick={() => void decide('discard')}>
              <Trash2 className="h-4 w-4" /> {t('s4.el.triage.action.discard')}{' '}
              <span className="text-xs opacity-70">(d)</span>
            </Button>
            {index > 0 && (
              <Button variant="ghost" onClick={() => setIndex((i) => stepBack(queue, i))}>
                {t('s4.el.triage.action.back')}{' '}
                <span className="text-xs opacity-70">(backspace)</span>
              </Button>
            )}
          </div>
          <p className="text-xs text-tertiary">{t('s4.el.triage.discardNote')}</p>
        </div>
      )}
    </div>
  )
}
