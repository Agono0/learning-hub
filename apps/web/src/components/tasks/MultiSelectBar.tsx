'use client'

/**
 * MultiSelectBar (S3-20) — the bulk-action bar for selected tasks.
 *
 * Appears (fixed above the tab bar) only when a selection exists: count,
 * the two calm primaries (complete, won't-do), and clear. Everything else
 * (project/tag moves) stays in the detail panel — one primary action per
 * state, per the design law. Bulk ops go through `/api/tasks/bulk`, the
 * single batch path.
 */
import React, { useEffect, useRef } from 'react'
import { Ban, CheckCheck, X } from 'lucide-react'
import { Button } from '@/ui'
import { useAnnounce } from '@/ui/LiveAnnouncer'
import { useTasksText } from './use-tasks-text'

export interface MultiSelectBarProps {
  count: number
  busy: boolean
  onComplete: () => void
  onWontdo: () => void
  onClear: () => void
}

export function MultiSelectBar({
  count,
  busy,
  onComplete,
  onWontdo,
  onClear,
}: MultiSelectBarProps) {
  const { t } = useTasksText()
  // TRW-103 rule 4 / acceptance: the count change is announced once. The bar
  // itself unmounts at zero, so the announcement goes through the app-wide
  // polite live region rather than a region inside the bar.
  const announce = useAnnounce()
  const lastCount = useRef(count)
  useEffect(() => {
    if (lastCount.current === count) return
    lastCount.current = count
    if (count > 0) announce(t('taskspanels.multi-selected', { count }))
  }, [count, announce, t])

  if (count === 0) return null
  return (
    <div
      role="toolbar"
      aria-label={t('taskspanels.multi-aria', { count })}
      className="panel fixed inset-x-3 bottom-20 z-30 flex items-center gap-2 rounded-2xl px-3 py-2 shadow-lg md:bottom-4"
    >
      <span className="min-w-0 flex-1 truncate text-sm font-medium text-strong">
        {t('taskspanels.multi-selected', { count })}
      </span>
      <Button variant="secondary" onClick={onWontdo} disabled={busy} className="min-h-[44px]">
        <Ban className="size-4" aria-hidden />
        {t('taskspanels.multi-wontdo')}
      </Button>
      <Button onClick={onComplete} loading={busy} className="min-h-[44px]">
        <CheckCheck className="size-4" aria-hidden />
        {t('taskspanels.multi-complete')}
      </Button>
      <Button
        variant="ghost"
        onClick={onClear}
        disabled={busy}
        aria-label={t('taskspanels.multi-clear')}
      >
        <X className="size-4" aria-hidden />
      </Button>
    </div>
  )
}
