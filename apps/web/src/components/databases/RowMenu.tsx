'use client'
import React, { useEffect, useRef, useState } from 'react'
import {
  rowMenuActions,
  type RowMenuAction,
  type RowMenuContext,
} from '@learning-hub/core/databases/row-page'
import { useAppTranslator } from '@/lib/use-app-translator'
import './databases-lane-catalogs'

/**
 * The row action menu (DBS-352). One component for the grid, the panel and the
 * page (rule 2); actions the caller may not use are absent, not disabled (rule 4).
 */
export function RowMenu({
  context,
  onAction,
  locale,
}: {
  context: RowMenuContext
  onAction: (action: RowMenuAction) => void
  locale?: string
}) {
  const { t } = useAppTranslator(locale)
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    if (!open) return
    const close = (event: MouseEvent) => {
      if (root.current && !root.current.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])
  const actions = rowMenuActions(context)
  return (
    <div ref={root} className="relative">
      <button
        type="button"
        className="min-h-11 rounded-lg focus-visible:ring-2 focus-visible:ring-(--ac-strong) px-2 py-1 text-sm hover:bg-neutral-100 dark:hover:bg-neutral-800"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t('database.row.menu')}
        onClick={() => setOpen((value) => !value)}
      >
        ⋯
      </button>
      {open && (
        <div
          role="menu"
          className="absolute z-20 mt-1 min-w-48 rounded-lg border border-neutral-200 bg-white p-1 shadow-lg dark:border-neutral-700 dark:bg-neutral-900"
        >
          {actions.map((action) => (
            <button
              key={action}
              role="menuitem"
              type="button"
              className="block w-full rounded-md px-3 py-2 text-start text-sm hover:bg-neutral-100 dark:hover:bg-neutral-800"
              onClick={() => {
                setOpen(false)
                onAction(action)
              }}
            >
              {t(`database.row.action.${action}`)}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
