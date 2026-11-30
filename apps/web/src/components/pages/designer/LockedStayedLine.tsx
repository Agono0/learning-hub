'use client'

/**
 * The one line a bulk delete may leave (DSG-15401.4): a locked block in the selection stayed. It
 * shows nothing at all when no locked block stayed, and nothing else follows a delete.
 */
import React, { useMemo } from 'react'
import { createTranslator } from '@learning-hub/core/i18n/index'

export function LockedStayedLine({
  noticeKey,
  locale,
}: {
  noticeKey: string | null
  locale: string
}) {
  const { t, dir } = useMemo(() => createTranslator(locale), [locale])
  if (!noticeKey) return null
  return (
    <p
      dir={dir}
      role="status"
      data-locked-stayed
      className="rounded-xl bg-white/70 px-3 py-1.5 text-xs text-secondary backdrop-blur-sm dark:bg-neutral-900/70"
    >
      {t(noticeKey)}
    </p>
  )
}
