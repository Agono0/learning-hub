/**
 * What an empty inbox says (spec 17.14, ITG-007).
 *
 * Four endings, each with its own sentence: a first visit explains what the inbox is for, a cleared
 * inbox names what was cleared today and what is deferred, an empty filtered view offers to clear the
 * filters, and an inbox with only deferrals left says nothing new. The rules live in
 * `core/capture/inbox-empty`, so the wording here has no arithmetic in it and the arithmetic has no
 * wording in it.
 */
import React from 'react'
import { INBOX_CAPTURE_PATHS, type InboxEmptyState } from '@learning-hub/core/capture/inbox-empty'

export interface InboxEmptyProps {
  state: InboxEmptyState
  /** Only used by the filtered ending (rule 4); the page passes it when it has filters. */
  onClearFilters?: () => void
  className?: string
}

export function InboxEmpty({ state, onClearFilters, className }: InboxEmptyProps) {
  if (!state.show) return null

  const paths = `${INBOX_CAPTURE_PATHS.slice(0, -1).join(', ')} and ${INBOX_CAPTURE_PATHS.at(-1)}`

  if (state.kind === 'filtered') {
    return (
      <div className={className} aria-live="polite">
        <p className="text-sm">Nothing matches these filters.</p>
        <p className="mt-1 text-xs text-tertiary">The inbox is not empty; this view of it is.</p>
        {onClearFilters ? (
          <button
            type="button"
            className="mt-2 rounded-lg border border-neutral-300 px-2 py-1 text-xs dark:border-(--hub-border)"
            onClick={onClearFilters}
          >
            Clear filters
          </button>
        ) : null}
      </div>
    )
  }

  if (state.kind === 'first') {
    return (
      <div className={className} aria-live="polite">
        <p className="text-sm">This is your inbox.</p>
        <p className="mt-1 text-xs text-tertiary">
          Captures wait here until you file them. They arrive from {paths}.
        </p>
      </div>
    )
  }

  return (
    <div className={className} aria-live="polite">
      <p className="text-sm">
        {state.kind === 'cleared'
          ? `Cleared ${state.clearedToday} today.`
          : 'Nothing new in the inbox.'}
      </p>
      <p className="mt-1 text-xs text-tertiary">
        {state.deferred === 0
          ? 'Nothing is deferred.'
          : `${state.deferred} deferred${state.nextDeferred ? '' : ' and waiting'}.`}
      </p>
      {state.nextDeferred ? (
        <p className="mt-1 text-xs text-tertiary">
          Next: {state.nextDeferred.title} on {state.nextDeferred.date}.
        </p>
      ) : null}
      <p className="mt-2 text-xs text-tertiary">Add one from {paths}.</p>
    </div>
  )
}
