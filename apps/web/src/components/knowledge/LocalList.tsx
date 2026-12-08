'use client'

/**
 * List toggle of the local graph (spec 05.47 KNW-603 rule 16): the same
 * neighbourhood as a list. Degrees annotate the rows (KNW-601 rule 5) and
 * a note switch keeps the current layout settings (KNW-601 rule 6).
 */
import React from 'react'
import './knowledge-lane-catalogs'

export interface LocalListNode {
  id: string
  title: string
  degree: number
  pinned?: boolean
}

export interface LocalListProps {
  t: (key: string, vars?: Record<string, string | number>) => string
  nodes: LocalListNode[]
  focusId: string | null
  dimmed: (id: string) => boolean
  onOpen: (id: string) => void
}

export function LocalList({ t, nodes, focusId, dimmed, onOpen }: LocalListProps) {
  return (
    <ul className="divide-y divide-neutral-200 dark:divide-neutral-800" data-testid="local-graph-list">
      {nodes.map((n) => (
        <li key={n.id}>
          <button
            type="button"
            onClick={() => onOpen(n.id)}
            className="flex w-full items-center justify-between gap-2 px-2 py-1.5 text-start text-sm hover:bg-neutral-50 dark:hover:bg-neutral-900"
            style={{ opacity: dimmed(n.id) ? 0.2 : 1 }}
            aria-current={n.id === focusId ? 'true' : undefined}
          >
            <span className="truncate">
              {n.title}
              {n.pinned ? ` ${t('graph.local.pinned')}` : ''}
            </span>
            <span className="text-xs text-neutral-500">
              {t('graph.local.degree', { count: n.degree })}
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}
