'use client'
/**
 * Today's resurfacing card (spec 18.03, ANN-007).
 *
 * A few kept highlights come back each day so a person meets their own notes again instead of leaving
 * them in a list. The panel is the visible half of `planResurfacing` in core: it fetches the resurface
 * queue, lets the rules module decide what today's card holds (cap, promoted highlights removed), and
 * renders one card per highlight with the two decisions that matter — still worth keeping, or let it go.
 *
 * `ResurfaceCards` is split out as presentational so the card renders in a test without a fetch, a store
 * or a clock. The age line ("reviewed 30 days ago") comes from `resurfaceAgeLabel`, not from the
 * component, so the wording is testable where the dates are.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { MotionSurface } from '@/motion/MotionSurface'
import { apiGet, apiSend } from '@/lib/transport'
import {
  discardSuggestion,
  planResurfacing,
  resurfaceAgeLabel,
  type QuietWindow,
  type ResurfaceCandidate,
} from '@learning-hub/core/reading/resurface-plan'
import { extractTimeHHMM } from '@learning-hub/core/reminders'
import { useReadingTranslator } from '@/components/reading/reading-locale'

/** One row as the resurface endpoint returns it: the highlight, its weight inputs, and its source title. */
export interface ResurfaceRow extends ResurfaceCandidate {
  sourceTitle?: string | null
  /** The linked card, when the highlight already became one (rule 2: it then stops resurfacing). */
  cardId?: number | null
}

export interface ResurfaceItem {
  id: number
  text: string
  sourceTitle: string | null
  ageLabel: string
}

export interface ResurfaceCardsProps {
  items: readonly ResurfaceItem[]
  /** Offered for discard rather than shown: shown too often without a decision. */
  discard: readonly (ResurfaceItem & { suggestion: string })[]
  onSeen: (id: number) => void
  onDiscard: (id: number) => void
  notice?: string | null
  error?: string | null
  /** Set while the reader's quiet hours are on, so the card explains the silence instead of looking empty. */
  quietUntil?: string | null
  /** Set when the reader's day is already full of reviews, with how many are waiting. */
  deferredForLoad?: number | null
  className?: string
}

/** The presentational card: quotes, their age, and the two decisions. */
export function ResurfaceCards({
  items,
  discard,
  onSeen,
  onDiscard,
  notice,
  error,
  quietUntil,
  deferredForLoad,
  className,
}: ResurfaceCardsProps) {
  const { t } = useReadingTranslator()
  // The callbacks below are stable on purpose (the load effect depends on `load`), so they read the
  // current translator through a ref instead of listing it as a dependency.
  const tRef = useRef(t)
  tRef.current = t
  return (
    <MotionSurface id="reading.resurface" className={className}>
      <section
        className="rounded-2xl border border-neutral-200 bg-white/70 p-3 dark:border-(--hub-border) dark:bg-(--hub-panel)/60"
        aria-label={t('l6.resurface.title')}
      >
        <h2 className="text-sm font-medium">{t('s5rv5y.res.title')}</h2>
        <p className="mt-1 text-xs text-tertiary">{t('l6.resurface.intro')}</p>
        {error ? (
          <p dir="auto" className="mt-2 text-xs text-danger-text" role="alert">
            {error}
          </p>
        ) : null}
        {notice ? <p className="mt-2 text-xs text-tertiary">{notice}</p> : null}
        {items.length === 0 ? (
          <p className="mt-2 text-xs text-tertiary">
            {quietUntil
              ? t('l6.rcopy.resQuiet', { time: quietUntil })
              : deferredForLoad
                ? t('l6.rcopy.resBusy', { count: deferredForLoad })
                : t('l6.rcopy.resNone')}
          </p>
        ) : (
          <ul className="mt-3 space-y-3">
            {items.map((item) => (
              <li
                key={item.id}
                className="rounded-xl border border-neutral-200 p-3 dark:border-(--hub-border)"
              >
                <blockquote dir="auto" className="text-sm">
                  {item.text}
                </blockquote>
                <p className="mt-1 text-xs text-tertiary">
                  {item.sourceTitle ? `${item.sourceTitle} · ` : ''}
                  {item.ageLabel}
                </p>
                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    className="min-h-11 rounded-lg border border-neutral-300 px-3 py-1 text-xs dark:border-(--hub-border)"
                    onClick={() => onSeen(item.id)}
                  >
                    {t('l6.resurface.keep')}
                  </button>
                  <button
                    type="button"
                    className="min-h-11 rounded-lg border border-neutral-300 px-3 py-1 text-xs dark:border-(--hub-border)"
                    onClick={() => onDiscard(item.id)}
                  >
                    {t('l6.resurface.drop')}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {discard.length > 0 ? (
          <div className="mt-3 border-t border-neutral-200 pt-2 dark:border-(--hub-border)">
            <h3 className="text-xs font-medium">{t('s5rv5y.res.discardTitle')}</h3>
            <ul className="mt-1 space-y-1">
              {discard.map((item) => (
                <li key={item.id} className="text-xs text-tertiary">
                  {item.text} — {item.suggestion}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>
    </MotionSurface>
  )
}

const toItem = (row: ResurfaceRow, now: Date): ResurfaceItem => ({
  id: row.id,
  text: row.text,
  sourceTitle: row.sourceTitle ?? null,
  ageLabel: resurfaceAgeLabel(row.lastReviewedAt, now),
})

/** Fetch today's resurface queue and render it. */
export function ResurfacePanel({ className }: { className?: string }) {
  const { t } = useReadingTranslator()
  // `load` is keyed on nothing, so it reads the current translator through a ref instead of being
  // rebuilt (and refetching) whenever the translator changes.
  const tRef = useRef(t)
  tRef.current = t
  const [rows, setRows] = useState<ResurfaceRow[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [quiet, setQuiet] = useState<QuietWindow | null>(null)
  const [dueNow, setDueNow] = useState<number | null>(null)

  const load = useCallback(async () => {
    try {
      const body = await apiGet<{ resurface?: ResurfaceRow[] }>('/api/reading/highlights', {
        mode: 'resurface',
        limit: 10,
      })
      setRows(body.resurface ?? [])
      setError(null)
    } catch {
      setError(tRef.current('l6.rcopy.resLoadFail'))
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  // Rule 5: the reader's own quiet hours, from the same prefs the notification centre edits. A failure
  // here is silence about quiet hours, not a failed card: the card still shows.
  useEffect(() => {
    let alive = true
    void (async () => {
      try {
        const prefs = await apiGet<{
          quietHours?: { enabled: boolean; start: string; end: string }
        }>('/api/notifications/prefs')
        const q = prefs.quietHours
        if (alive && q) setQuiet({ ...q, nowHHMM: extractTimeHHMM(new Date()) })
      } catch {
        if (alive) setQuiet(null)
      }
    })()
    return () => {
      alive = false
    }
  }, [])

  // Rule 5, the load half: how many cards are already due. A failed read is "no load known", which
  // never hides the card — silence about reviews must not look like a quiet day.
  useEffect(() => {
    let alive = true
    void (async () => {
      try {
        // The horizon here is not the question: `overdueCount` counts every card already due, and
        // the handler computes it from the full candidate list whatever `days` says
        // (handlers/workload/route.ts:74). It does have to be a horizon the schema accepts - the
        // floor is 7 (handlers/workload/route.ts:23), so `days: 1` was refused with a 400 and the
        // load figure was always unknown (#2947).
        const w = await apiGet<{ overdueCount?: number }>('/api/workload', { days: 7 })
        if (alive) setDueNow(typeof w.overdueCount === 'number' ? w.overdueCount : null)
      } catch {
        if (alive) setDueNow(null)
      }
    })()
    return () => {
      alive = false
    }
  }, [])

  const now = useMemo(() => new Date(), [rows])
  const plan = useMemo(
    () =>
      planResurfacing(rows ?? [], now, { quiet, reviewLoad: dueNow === null ? null : { dueNow } }),
    [rows, now, quiet, dueNow],
  )

  const seen = useCallback(async (id: number) => {
    try {
      await apiSend('/api/reading/highlights', 'POST', { seenIds: [id] })
    } catch {
      setError(tRef.current('l6.rcopy.resRecordFail'))
      return
    }
    setNotice(tRef.current('l6.rcopy.resKept'))
    setRows((prev) => (prev ?? []).filter((row) => row.id !== id))
  }, [])

  const discard = useCallback(async (id: number) => {
    try {
      await apiSend('/api/reading/highlights', 'PATCH', { id, action: 'discard' })
    } catch {
      setError(tRef.current('l6.rcopy.resDiscardFail'))
      return
    }
    setNotice(tRef.current('l6.rcopy.resDiscarded'))
    setRows((prev) => (prev ?? []).filter((row) => row.id !== id))
  }, [])

  return (
    <ResurfaceCards
      className={className}
      items={plan.show.map((row) => toItem(row as ResurfaceRow, now))}
      discard={plan.offerDiscard.flatMap((row) => {
        // The wording is the rules module's, not a second copy here: when the seen counter lands on the
        // row, the surface already says what the module says about it.
        const suggestion = discardSuggestion(row.seenCount ?? 0)
        return suggestion ? [{ ...toItem(row as ResurfaceRow, now), suggestion }] : []
      })}
      onSeen={(id) => void seen(id)}
      onDiscard={(id) => void discard(id)}
      notice={notice}
      error={error}
      quietUntil={plan.quiet ? (quiet?.end ?? null) : null}
      deferredForLoad={plan.deferredForLoad ? dueNow : null}
    />
  )
}
