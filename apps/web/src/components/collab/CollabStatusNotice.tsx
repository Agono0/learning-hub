'use client'
import React from 'react'
import type {
  CollabErrorAction,
  CollabErrorSpec,
  MergeSummary,
} from '@learning-hub/core/collaborative'
import type { DivergenceReport } from '@learning-hub/core/collab-merge'
import type { Translate } from './PresenceStack'

const t0: Translate = (key) => key

const TONE: Record<'info' | 'warning', string> = {
  info: 'border-neutral-200/70 bg-white/70 text-neutral-700 dark:border-neutral-700/60 dark:bg-neutral-900/60 dark:text-neutral-200',
  warning:
    'border-amber-300/70 bg-amber-50 text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200',
}

/**
 * The co-editing status line: the merge notice (COL-007), the divergence a reconnect found
 * (COL-010 rule 7), and a collaboration error with its one recovery action (COL-018). It renders
 * nothing at all when there is none of them, so a quiet page shows no empty box claiming everything
 * is fine.
 *
 * The error sentence comes from core's `COLLAB_ERRORS`, which carries one English and one Arabic
 * sentence per code; `locale` picks between them. The action label comes from the lane catalog.
 */
export function CollabStatusNotice({
  merge = null,
  divergence = null,
  error = null,
  locale,
  onDismiss,
  onAction,
  t = t0,
}: {
  merge?: MergeSummary | null
  divergence?: DivergenceReport | null
  error?: CollabErrorSpec | null
  locale?: string
  onDismiss?: () => void
  onAction?: (action: CollabErrorAction) => void
  t?: Translate
}) {
  const showMerge = merge !== null && merge.show
  const showDivergence = divergence !== null && divergence.diverged
  if (!showMerge && !showDivergence && !error) return null
  const rtl = locale === 'ar'
  return (
    <section
      data-testid="collab-status"
      dir={rtl ? 'rtl' : undefined}
      aria-label={t('collab.status.dismiss')}
      className="mt-3 space-y-2"
    >
      {showMerge && merge ? (
        <div
          data-testid="collab-merge-notice"
          role="status"
          className={`flex items-start justify-between gap-3 rounded-xl border px-3 py-2 text-xs ${TONE[merge.variant]}`}
        >
          <p>
            {merge.variant === 'warning'
              ? t('collab.status.merge.warning', {
                  count: merge.mergedOps,
                  conflicts: merge.conflicts,
                })
              : t('collab.status.merge.info', { count: merge.mergedOps })}
          </p>
          {onDismiss ? (
            <button
              type="button"
              onClick={onDismiss}
              className="shrink-0 underline underline-offset-2"
            >
              {t('collab.status.dismiss')}
            </button>
          ) : null}
        </div>
      ) : null}
      {showDivergence && divergence ? (
        <div
          data-testid="collab-divergence"
          role="status"
          className={`rounded-xl border px-3 py-2 text-xs ${TONE.warning}`}
        >
          <p>{t('collab.status.divergence', { count: divergence.counter })}</p>
        </div>
      ) : null}
      {error ? (
        <div
          data-testid="collab-error-notice"
          role="alert"
          className="flex items-start justify-between gap-3 rounded-xl border border-red-300/70 bg-red-50 px-3 py-2 text-xs text-red-900 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-200"
        >
          <p>{rtl ? error.ar : error.en}</p>
          <button
            type="button"
            onClick={() => onAction?.(error.action)}
            className="shrink-0 underline underline-offset-2"
          >
            {t(`collab.status.action.${error.action}`)}
          </button>
        </div>
      ) : null}
    </section>
  )
}
