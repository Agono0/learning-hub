'use client'

/**
 * The ten seconds after a page goes (DSG-9001 rule 2). The bar offers undo until its time runs
 * out and then goes away on its own; pressing it brings the page and its blocks back.
 */
import React, { useEffect, useRef, useState } from 'react'
import { DELETE_UNDO_MS, undoShareLeft } from '@learning-hub/core/pages/delete-page'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../pages-lane-catalogs'
import { GlassPanel } from '@/components/ui/glass-panel'

export function DeletePageUndo({
  onUndo,
  onExpire,
}: {
  onUndo: () => void
  onExpire?: () => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)
  const start = useRef(Date.now())
  const [left, setLeft] = useState(1)
  useEffect(() => {
    const timer = window.setInterval(() => {
      const share = undoShareLeft(Date.now() - start.current)
      setLeft(share)
      if (share === 0) {
        window.clearInterval(timer)
        onExpire?.()
      }
    }, 250)
    return () => window.clearInterval(timer)
  }, [onExpire])
  return (
    <div className="fixed inset-x-0 bottom-4 z-50 flex justify-center px-4" dir={dir}>
      <GlassPanel
        radius={16}
        role="status"
        aria-live="polite"
        className="flex max-w-sm items-center gap-3 px-3 py-2"
      >
        <span className="text-sm text-body">{t('designer.delete.undo')}</span>
        <button
          type="button"
          onClick={onUndo}
          className="rounded-xl px-3 py-1.5 text-sm font-semibold text-strong transition-colors duration-200 hover:bg-neutral-900/5 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:hover:bg-white/5"
        >
          {t('designer.delete.undoAction')}
        </button>
        <span
          aria-hidden
          className="h-1 flex-1 overflow-hidden rounded-full bg-neutral-900/25 dark:bg-white/25"
        >
          <span
            className="block h-full rounded-full bg-(--ac-strong) transition-[width] duration-200 ease-linear"
            style={{ width: `${Math.round(left * 100)}%` }}
          />
        </span>
        <span className="sr-only">{String(Math.ceil((DELETE_UNDO_MS * left) / 1000))}</span>
      </GlassPanel>
    </div>
  )
}
