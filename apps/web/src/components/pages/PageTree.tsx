'use client'
import React from 'react'
import type { Page } from '@learning-hub/core/pages/index'
import { pageChildren } from '@learning-hub/core/pages/index'

/** Ordinary navigation list, not a partial ARIA tree with missing keyboard rules. */
export function PageTree({
  pages,
  workspaceId,
  selectedId,
  onOpen,
}: {
  pages: Page[]
  workspaceId: string
  selectedId?: string
  onOpen: (id: string) => void
}) {
  const map = new Map(pages.map((p) => [p.id, p]))
  const seen = new Set<string>()
  function level(parentId: string | null, depth: number): React.ReactNode {
    if (depth > 12) return null
    return (
      <ul className="space-y-1" style={{ paddingInlineStart: depth ? 16 : 0 }}>
        {pageChildren(map, workspaceId, parentId).map((p) => {
          if (seen.has(p.id)) return null
          seen.add(p.id)
          return (
            <li key={p.id}>
              <button
                type="button"
                aria-current={p.id === selectedId ? 'page' : undefined}
                className="min-h-11 w-full rounded-lg px-3 py-2 text-start text-sm hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-2 dark:hover:bg-white/10 aria-[current=page]:bg-black/10 dark:aria-[current=page]:bg-white/10"
                onClick={() => onOpen(p.id)}
              >
                <span dir="auto">{p.title || 'Untitled page'}</span>
                {p.locked && <span className="ms-2 text-xs">(locked)</span>}
              </button>
              {level(p.id, depth + 1)}
            </li>
          )
        })}
      </ul>
    )
  }
  return (
    <nav aria-label="Workspace pages">
      {level(null, 0)}
      {pages.length === 0 && (
        <p className="px-3 py-6 text-sm opacity-70">No pages yet. Create one to begin.</p>
      )}
    </nav>
  )
}
