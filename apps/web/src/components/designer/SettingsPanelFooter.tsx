'use client'

/**
 * The footer of a settings panel (DSG-603): Save, Cancel and Reset, with the "Unsaved changes"
 * marker the panel shows while the draft differs from what is stored. Reset asks once and is a
 * single step, so the footer also offers taking that reset back.
 */
import React, { useMemo, useState } from 'react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { useStoredSetting } from '@/lib/settings-store'
import { cx } from '@/ui/cx'

export function SettingsPanelFooter({
  dirty,
  canUndo,
  blockedCount,
  onSave,
  onCancel,
  onReset,
  onUndo,
}: {
  dirty: boolean
  canUndo: boolean
  blockedCount: number
  onSave: () => void
  onCancel: () => void
  onReset: () => void
  onUndo?: () => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useMemo(() => createTranslator(locale), [locale])
  const [asking, setAsking] = useState(false)
  const blocked = blockedCount > 0

  return (
    <div dir={dir} className="mt-3 border-t border-neutral-900/5 pt-3 dark:border-white/10">
      <span
        aria-live="polite"
        className={cx('block text-xs', dirty ? 'text-secondary' : 'text-tertiary')}
      >
        {dirty ? t('designer.settings.unsaved') : t('designer.settings.saved')}
      </span>
      <div className="mt-2 flex flex-wrap items-center justify-end gap-2">
        {asking ? (
          <span className="flex items-center gap-2">
            <span className="text-xs text-secondary">{t('designer.settings.resetConfirm')}</span>
            <button
              type="button"
              onClick={() => {
                onReset()
                setAsking(false)
              }}
              className="rounded-xl bg-danger-soft px-2.5 py-1 text-xs font-medium text-danger-text hover:brightness-105 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none"
            >
              {t('designer.settings.resetYes')}
            </button>
            <button
              type="button"
              onClick={() => setAsking(false)}
              className="rounded-xl px-2.5 py-1 text-xs text-secondary hover:bg-neutral-900/5 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:hover:bg-white/5"
            >
              {t('designer.settings.resetNo')}
            </button>
          </span>
        ) : (
          <button
            type="button"
            onClick={() => setAsking(true)}
            className="rounded-xl px-2.5 py-1 text-xs text-secondary hover:bg-neutral-900/5 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:hover:bg-white/5"
          >
            {t('designer.settings.resetAll')}
          </button>
        )}
        {canUndo && onUndo && (
          <button
            type="button"
            onClick={onUndo}
            className="rounded-xl px-2.5 py-1 text-xs text-secondary underline decoration-dotted underline-offset-2 hover:bg-neutral-900/5 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:hover:bg-white/5"
          >
            {t('designer.settings.undoReset')}
          </button>
        )}
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl px-2.5 py-1 text-xs text-secondary hover:bg-neutral-900/5 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:hover:bg-white/5"
        >
          {t('designer.settings.cancel')}
        </button>
        <button
          type="button"
          onClick={onSave}
          aria-disabled={blocked}
          className={cx(
            'rounded-xl px-3 py-1.5 text-xs font-medium',
            blocked
              ? 'cursor-not-allowed bg-neutral-900/5 text-tertiary dark:bg-white/10'
              : 'bg-(--ac-mid) text-white hover:brightness-105',
          )}
        >
          {t('designer.settings.save')}
        </button>
      </div>
    </div>
  )
}
