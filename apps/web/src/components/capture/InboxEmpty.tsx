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
import { isolateLtr, type InboxEmptyState } from '@learning-hub/core/capture/inbox-empty'
import type { Translator } from '@learning-hub/core/i18n/index'
import './capture-lane-catalogs'

export interface InboxEmptyProps {
  state: InboxEmptyState
  /** The translator, so the four sentences exist in both languages and no copy lives in this file. */
  t: Translator['t']
  /** Only used by the filtered ending (rule 4); the page passes it when it has filters. */
  onClearFilters?: () => void
  className?: string
}

export function InboxEmpty({ state, t, onClearFilters, className }: InboxEmptyProps) {
  if (!state.show) return null

  const paths = t('l6.inboxEmpty.join', {
    first: `${t('l6.inboxEmpty.path.hud')}, ${t('l6.inboxEmpty.path.extension')}`,
    last: t('l6.inboxEmpty.path.cli'),
  })

  if (state.kind === 'filtered') {
    return (
      <div className={className} aria-live="polite">
        <p className="text-sm">{t('l6.inboxEmpty.filtered.title')}</p>
        <p className="mt-1 text-xs text-tertiary">{t('l6.inboxEmpty.filtered.body')}</p>
        {onClearFilters ? (
          <button
            type="button"
            className="mt-2 rounded-lg border border-neutral-300 px-2 py-1 text-xs dark:border-(--hub-border)"
            onClick={onClearFilters}
          >
            {t('l6.inboxEmpty.filtered.clear')}
          </button>
        ) : null}
      </div>
    )
  }

  if (state.kind === 'first') {
    return (
      <div className={className} aria-live="polite">
        <p className="text-sm">{t('l6.inboxEmpty.first.title')}</p>
        <p className="mt-1 text-xs text-tertiary">{t('l6.inboxEmpty.first.body', { paths })}</p>
      </div>
    )
  }

  return (
    <div className={className} aria-live="polite">
      <p className="text-sm">
        {state.kind === 'cleared'
          ? t('l6.inboxEmpty.cleared.title', { count: state.clearedToday })
          : t('l6.inboxEmpty.nothing.title')}
      </p>
      <p className="mt-1 text-xs text-tertiary">
        {state.deferred === 0
          ? t('l6.inboxEmpty.deferred.none')
          : t(
              state.nextDeferred
                ? 'l6.inboxEmpty.deferred.count'
                : 'l6.inboxEmpty.deferred.waiting',
              { count: state.deferred },
            )}
      </p>
      {state.nextDeferred ? (
        <p className="mt-1 text-xs text-tertiary">
          {t('l6.inboxEmpty.next', {
            // Isolated, or an ISO date reads as 05-12-2026 inside an Arabic sentence.
            title: isolateLtr(state.nextDeferred.title),
            date: isolateLtr(state.nextDeferred.date),
          })}
        </p>
      ) : null}
      <p className="mt-2 text-xs text-tertiary">{t('l6.inboxEmpty.add', { paths })}</p>
    </div>
  )
}
