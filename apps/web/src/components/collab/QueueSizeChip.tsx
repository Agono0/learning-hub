'use client'
import React from 'react'
import type { ReadOnlyReason } from '@learning-hub/core/collaborative'
import type { Translate } from './PresenceStack'
import './collab-lane-catalogs'

/**
 * What the offline queue is holding, as one status chip (COL-014 UI). It reads a snapshot and never
 * owns the queue: the editor writes to the queue, this says what is waiting, what is too old to
 * replay on its own, and why the page went read-only when the queue is full.
 */
export interface QueueFacts {
  queued: number
  bytes: number
  staleHeld: number
  dropped: number
  readOnly: ReadOnlyReason | null
}

const t0: Translate = (key) => key

const TONE: Record<'ok' | 'waiting' | 'blocked', string> = {
  ok: 'border-neutral-200/70 bg-neutral-900/[0.03] text-neutral-600 dark:border-neutral-700/60 dark:bg-white/5 dark:text-neutral-300',
  waiting:
    'border-amber-300/70 bg-amber-50 text-status-warning-text dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200',
  blocked:
    'border-rose-300/70 bg-rose-50 text-danger-text dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-200',
}

export function QueueSizeChip({ facts, t = t0 }: { facts: QueueFacts | null; t?: Translate }) {
  if (!facts) return null
  const tone = facts.readOnly ? 'blocked' : facts.queued > 0 ? 'waiting' : 'ok'
  const label = facts.readOnly
    ? t(
        facts.readOnly === 'queue_full_ops'
          ? 'collab.queue.readonly-ops'
          : 'collab.queue.readonly-bytes',
      )
    : facts.queued > 0
      ? t('collab.queue.chip', { count: facts.queued })
      : t('collab.queue.empty')
  return (
    <span
      data-testid="collab-queue-chip"
      data-tone={tone}
      role="status"
      aria-live="polite"
      title={t('collab.queue.title')}
      className={`inline-flex max-w-full flex-wrap items-center gap-2 rounded-full border px-2.5 py-1 text-xs ${TONE[tone]}`}
    >
      <span>{label}</span>
      {facts.staleHeld > 0 ? (
        <span data-testid="collab-queue-stale" className="font-medium">
          {t('collab.queue.stale', { count: facts.staleHeld })}
        </span>
      ) : null}
      {facts.dropped > 0 ? (
        <span data-testid="collab-queue-dropped" className="font-medium">
          {t('collab.queue.dropped', { count: facts.dropped })}
        </span>
      ) : null}
    </span>
  )
}
