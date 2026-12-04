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
import React, { useCallback, useEffect, useMemo, useState } from 'react'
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
  return (
    <MotionSurface id="reading.resurface" className={className}>
      <section
        className="rounded-2xl border border-neutral-200 bg-white/70 p-3 dark:border-(--hub-border) dark:bg-(--hub-panel)/60"
        aria-label={t('l6.resurface.title')}
      >
        <h2 className="text-sm font-medium">Worth another look</h2>
        <p className="mt-1 text-xs text-tertiary">
          A few highlights from your reading, strongest first. Keep the ones that still say
          something; let the rest go.
        </p>
        {error ? (
          <p className="mt-2 text-xs text-danger-text" role="alert">
            {error}
          </p>
        ) : null}
        {notice ? <p className="mt-2 text-xs text-tertiary">{notice}</p> : null}
        {items.length === 0 ? (
          <p className="mt-2 text-xs text-tertiary">
            {quietUntil
              ? `Quiet hours until ${quietUntil}. Nothing comes back before then.`
              : deferredForLoad
                ? `You already have ${deferredForLoad} reviews due. Highlights stay out of the way today.`
                : 'Nothing to revisit today. Highlights come back as they fade.'}
          </p>
        ) : (
          <ul className="mt-3 space-y-3">
            {items.map((item) => (
              <li
                key={item.id}
                className="rounded-xl border border-neutral-200 p-3 dark:border-(--hub-border)"
              >
                <blockquote className="text-sm">{item.text}</blockquote>
                <p className="mt-1 text-xs text-tertiary">
                  {item.sourceTitle ? `${item.sourceTitle} · ` : ''}
                  {item.ageLabel}
                </p>
                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    className="rounded-lg border border-neutral-300 px-2 py-1 text-xs dark:border-(--hub-border)"
                    onClick={() => onSeen(item.id)}
                  >
                    Still worth it
                  </button>
                  <button
                    type="button"
                    className="rounded-lg border border-neutral-300 px-2 py-1 text-xs dark:border-(--hub-border)"
                    onClick={() => onDiscard(item.id)}
                  >
                    Let it go
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {discard.length > 0 ? (
          <div className="mt-3 border-t border-neutral-200 pt-2 dark:border-(--hub-border)">
            <h3 className="text-xs font-medium">Letting these go would be honest</h3>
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
      setError('Could not load today’s highlights.')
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
        const w = await apiGet<{ overdueCount?: number }>('/api/workload', { days: 1 })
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
      setError('Could not record that.')
      return
    }
    setNotice('Marked as worth keeping. It will fade more slowly now.')
    setRows((prev) => (prev ?? []).filter((row) => row.id !== id))
  }, [])

  const discard = useCallback(async (id: number) => {
    try {
      await apiSend('/api/reading/highlights', 'PATCH', { id, action: 'discard' })
    } catch {
      setError('Could not discard that highlight.')
      return
    }
    setNotice('Discarded.')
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
