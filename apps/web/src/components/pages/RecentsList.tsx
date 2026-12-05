'use client'
import React, { useEffect, useRef, useState } from 'react'
import { RECENT_UNDO_MS, removeRecentPage, type RecentPage } from '@/lib/page-navigation'

interface Props {
  recents: readonly RecentPage[]
  pages: readonly { id: string; title: string }[]
  classes: string
  /** The list after a remove, a clear or an undo; the parent stores it. */
  onChange: (next: RecentPage[]) => void
  onOpen: (id: string) => void | Promise<void>
  tr: (key: string, params?: Record<string, string | number>) => string
}

/**
 * The recent pages section of the sidebar (spec 04 PGS-271). One entry can be removed, and clear
 * is one action that stays undoable for 10 seconds. Only pages the person can still see are listed.
 */
export function RecentsList({ recents, pages, classes, onChange, onOpen, tr }: Props) {
  const [undo, setUndo] = useState<RecentPage[] | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )
  const rows = recents.flatMap((r) => {
    const page = pages.find((p) => p.id === r.id)
    return page ? [{ id: r.id, title: page.title }] : []
  })
  function clearAll() {
    if (timer.current) clearTimeout(timer.current)
    setUndo([...recents])
    onChange([])
    timer.current = setTimeout(() => setUndo(null), RECENT_UNDO_MS)
  }
  function undoClear() {
    if (!undo) return
    if (timer.current) clearTimeout(timer.current)
    onChange(undo)
    setUndo(null)
  }
  if (rows.length === 0 && !undo) return null
  return (
    <details className="mt-4 border-t pt-3" open={undo !== null || undefined}>
      <summary className="min-h-11 cursor-pointer py-2 text-sm">{tr('pagesWs.recent')}</summary>
      {rows.map((row) => (
        <div key={row.id} className="mt-1 flex items-center gap-1">
          <button
            className={`${classes} min-w-0 flex-1 truncate text-start`}
            onClick={() => void onOpen(row.id)}
          >
            <span dir="auto">{row.title || tr('pagesWs.untitledPage')}</span>
          </button>
          <button
            className="min-h-11 min-w-11 text-sm"
            aria-label={tr('pagesWs.recents.remove', {
              title: row.title || tr('pagesWs.untitledPage'),
            })}
            onClick={() => onChange(removeRecentPage(recents, row.id))}
          >
            ×
          </button>
        </div>
      ))}
      {rows.length > 0 && (
        <button className="min-h-11 text-sm underline" onClick={clearAll}>
          {tr('pagesWs.recents.clear')}
        </button>
      )}
      {undo && (
        <p role="status" className="text-sm">
          {tr('pagesWs.recents.cleared')}
          <button className="ms-2 min-h-11 underline" onClick={undoClear}>
            {tr('pagesWs.recents.undo')}
          </button>
        </p>
      )}
    </details>
  )
}
