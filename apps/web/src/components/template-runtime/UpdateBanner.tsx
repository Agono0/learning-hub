import React from 'react'
import type { UpdateBannerState } from '@learning-hub/core/template-package'
import { STALE_AFTER_DAYS } from '@learning-hub/core/template-package/update-check'
import './template-runtime-lane-catalogs'

type T = (key: string, values?: Record<string, string | number>) => string

const shell =
  'flex flex-wrap items-center gap-3 rounded-xl border border-neutral-200 bg-(--glass-bg) px-4 py-3 text-sm text-strong dark:border-(--hub-border) dark:bg-(--hub-sunken)'
const primary =
  'rounded-lg bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white dark:bg-neutral-100 dark:text-neutral-900'
const secondary =
  'rounded-lg border border-neutral-300 px-3 py-1.5 text-sm font-medium dark:border-(--hub-border)'

/**
 * The update banner (VTB-520 rule 4). It shows the version, the level, the change note, whether the
 * change touches the learner's data and what the update costs to download, and it never applies a
 * major update or an update while the template is open (rules 5 and 6) - the state it renders comes
 * from `updateBannerState`, so the banner and the sheet cannot disagree.
 */
export function UpdateBanner({
  state,
  note,
  size,
  t,
  onApply,
  onLater,
  onOpenHistory,
}: {
  state: UpdateBannerState
  note?: string | null
  size?: string
  t: T
  onApply?: () => void
  onLater?: () => void
  onOpenHistory?: () => void
}) {
  if (state.state === 'none') return null

  if (state.state === 'checking') {
    return (
      <div className={shell} role="status" aria-live="polite">
        <span>{t('template.update.checking')}</span>
      </div>
    )
  }

  if (state.state === 'paused') {
    return (
      <div className={shell} role="status">
        <span>{t('template.update.paused')}</span>
      </div>
    )
  }

  if (state.state === 'stale') {
    return (
      <div className={shell} role="status">
        <span>{t('template.update.stale', { days: STALE_AFTER_DAYS })}</span>
      </div>
    )
  }

  const level = state.level ?? 'patch'
  const levelLabel = t(`template.update.level.${level}`)
  const deferred = state.deferredWhileOpen
  return (
    <div className={shell} role="status" aria-live="polite">
      <div className="flex min-w-0 flex-col">
        <span className="font-medium">{t('template.update.available.title')}</span>
        <span className="text-neutral-600 dark:text-neutral-300">
          {t('template.update.available.body', { version: state.version ?? '' })} · {levelLabel}
          {size ? ` · ${t('template.update.size', { size })}` : ''}
        </span>
        {(note ?? state.note) && (
          <span className="mt-1 text-neutral-600 dark:text-neutral-300">{note ?? state.note}</span>
        )}
        {state.touchesLearnerData && (
          <span className="mt-1 text-amber-700 dark:text-amber-400">
            {t('template.update.touchesData')}
          </span>
        )}
        {deferred && (
          <span className="mt-1 text-neutral-600 dark:text-neutral-300">
            {t('template.update.waitingOpen')}
          </span>
        )}
      </div>
      <div className="ms-auto flex items-center gap-2">
        {onOpenHistory && (
          <button type="button" className={secondary} onClick={onOpenHistory}>
            {t('template.update.history.title')}
          </button>
        )}
        {onLater && (
          <button type="button" className={secondary} onClick={onLater}>
            {t('template.update.later')}
          </button>
        )}
        {onApply && (
          <button
            type="button"
            className={primary}
            onClick={onApply}
            disabled={deferred}
            aria-disabled={deferred}
          >
            {t('template.update.apply')}
          </button>
        )}
      </div>
    </div>
  )
}
