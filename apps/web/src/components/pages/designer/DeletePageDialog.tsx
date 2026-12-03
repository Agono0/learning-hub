'use client'

/**
 * Deleting a page asks once (DSG-9001). The question names the page, the answer is a pair of
 * buttons rather than a typed word, and Escape keeps the page: no delete happens without it.
 *
 * The dialog is the app's ConfirmDialog, so this file owns the words and nothing else: focus starts
 * on Keep, a backdrop click does nothing, and the confirm button is the destructive one.
 */
import React, { useMemo } from 'react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { useStoredSetting } from '@/lib/settings-store'
import { ConfirmDialog } from '@/ui/ConfirmDialog'

export function DeletePageDialog({
  pageName,
  onConfirm,
  onCancel,
}: {
  pageName: string
  onConfirm: () => void
  onCancel: () => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useMemo(() => createTranslator(locale), [locale])
  return (
    <ConfirmDialog
      open
      title={t('designer.delete.title', { name: pageName })}
      description={t('designer.delete.body')}
      confirmLabel={t('designer.delete.confirm')}
      cancelLabel={t('designer.delete.cancel')}
      destructive
      dir={dir}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  )
}
