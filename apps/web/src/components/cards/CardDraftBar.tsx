'use client'

/**
 * The unsaved-work bar (spec 10.105 CEU-001).
 *
 * One line, the time the draft was taken, and two choices. It never applies itself: restoring is a
 * click, discarding is a click, and when the saved card moved since the draft was taken the bar says
 * so instead of offering a silent overwrite.
 */
import React, { useMemo } from 'react'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import './cards-lane-catalogs'

export function CardDraftBar({
  takenAt,
  conflict,
  onRestore,
  onDiscard,
}: {
  takenAt: string
  conflict: boolean
  onRestore: () => void
  onDiscard: () => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const t = useAppTranslator(locale)
  const time = useMemo(() => {
    const parsed = new Date(takenAt)
    return Number.isNaN(parsed.getTime()) ? takenAt : parsed.toLocaleString(locale)
  }, [takenAt, locale])

  return (
    <div className="mb-2 flex flex-wrap items-center gap-2 rounded-lg border border-(--glass-border) px-3 py-2 text-xs">
      <span className="text-strong">{t.t('l11b.draft.bar', { time })}</span>
      {conflict ? (
        <span className="text-status-warning-text">{t.t('l11b.draft.conflict')}</span>
      ) : null}
      <span className="ms-auto flex gap-2">
        <button
          type="button"
          onClick={onRestore}
          className="rounded-lg border border-(--ac-strong) px-2.5 py-1 text-strong"
        >
          {t.t('l11b.draft.restore')}
        </button>
        <button
          type="button"
          onClick={onDiscard}
          className="rounded-lg border border-(--glass-border) px-2.5 py-1 text-tertiary"
        >
          {t.t('l11b.draft.discard')}
        </button>
      </span>
    </div>
  )
}
