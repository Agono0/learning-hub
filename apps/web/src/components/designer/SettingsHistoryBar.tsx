'use client'

/**
 * The settings row in the designer's edit bar (DSG-607): the label of the last saved settings
 * change, undo and redo, and a polite announcement of what the last undo took back. The same keys
 * work from the keyboard shortcut the edit bar already binds.
 */
import React from 'react'
import { useStoredSetting } from '@/lib/settings-store'
import type { Announcement } from './use-designer-history'
import { useAppTranslator } from '@/lib/use-app-translator'
import './designer-lane-catalogs'
import type { MessageParams } from '@learning-hub/core/i18n/index'

export function SettingsHistoryBar({
  label,
  canUndo,
  canRedo,
  announcement,
  onUndo,
  onRedo,
}: {
  label: { key: string; params: MessageParams } | null
  canUndo: boolean
  canRedo: boolean
  announcement: Announcement | null
  onUndo: () => void
  onRedo: () => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)
  return (
    <div dir={dir} className="flex flex-wrap items-center gap-2">
      {label && (
        <span className="min-w-0 truncate text-xs text-secondary">
          {t(label.key, label.params)}
        </span>
      )}
      <span className="flex-1" />
      <button
        type="button"
        onClick={onUndo}
        aria-disabled={!canUndo}
        className="rounded-xl px-2.5 py-1 text-xs text-secondary hover:bg-neutral-900/5 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none disabled:text-tertiary dark:hover:bg-white/5"
      >
        {t('designer.history.undo')}
      </button>
      <button
        type="button"
        onClick={onRedo}
        aria-disabled={!canRedo}
        className="rounded-xl px-2.5 py-1 text-xs text-secondary hover:bg-neutral-900/5 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none disabled:text-tertiary dark:hover:bg-white/5"
      >
        {t('designer.history.redo')}
      </button>
      <span aria-live="polite" className="sr-only">
        {announcement ? t(announcement.key, announcement.params) : ''}
      </span>
    </div>
  )
}
