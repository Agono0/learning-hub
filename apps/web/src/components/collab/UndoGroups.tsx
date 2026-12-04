'use client'
import React from 'react'
import type { UndoEntry } from '@learning-hub/core/collaborative'
import type { Translate } from './PresenceStack'
import './collab-lane-catalogs'

const t0: Translate = (key) => key

export interface UndoGroup {
  blockId: string
  entries: UndoEntry[]
  newestAt: number
}

/** Newest group first, one group per block, each keeping its own newest-first order. */
export function groupUndoEntries(entries: readonly UndoEntry[]): UndoGroup[] {
  const byBlock = new Map<string, UndoEntry[]>()
  for (const e of entries) {
    const list = byBlock.get(e.blockId) ?? []
    list.push(e)
    byBlock.set(e.blockId, list)
  }
  return [...byBlock.entries()]
    .map(([blockId, list]) => {
      const sorted = [...list].sort((a, b) => b.at - a.at)
      return { blockId, entries: sorted, newestAt: sorted[0]?.at ?? 0 }
    })
    .sort((a, b) => b.newestAt - a.newestAt)
}

/**
 * Undo grouped by block (COL-010 UI). Remote operations never enter this list, so every group is
 * something the person wrote. One button per group, and the newest local edit in each is named so
 * two groups on the same block are told apart.
 */
export function UndoGroups({
  entries,
  onUndo,
  t = t0,
}: {
  entries: readonly UndoEntry[]
  onUndo?: (blockId: string) => void
  t?: Translate
}) {
  if (entries.length === 0) {
    return (
      <p data-testid="undo-groups-empty" className="text-sm text-neutral-500 dark:text-neutral-400">
        {t('collab.undo.empty')}
      </p>
    )
  }
  const groups = groupUndoEntries(entries)
  return (
    <section
      data-testid="undo-groups"
      aria-label={t('collab.undo.title')}
      className="rounded-xl border border-neutral-200/70 p-3 dark:border-neutral-700/60"
    >
      <h3 className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
        {t('collab.undo.title')}
      </h3>
      <ul className="mt-2 space-y-2">
        {groups.map((g) => (
          <li
            key={g.blockId}
            data-testid={`undo-group-${g.blockId}`}
            className="flex flex-wrap items-center gap-2 rounded-lg bg-neutral-900/[0.03] p-2 text-sm dark:bg-white/5"
          >
            <span dir="auto" className="font-medium text-neutral-800 dark:text-neutral-200">
              {g.blockId}
            </span>
            <span className="text-neutral-600 dark:text-neutral-300">
              {t('collab.undo.group', { count: g.entries.length })}
            </span>
            <span className="text-xs text-neutral-500 dark:text-neutral-400">
              {t('collab.undo.latest', { text: g.entries[0]?.after ?? '' })}
            </span>
            {onUndo ? (
              <button
                type="button"
                onClick={() => onUndo(g.blockId)}
                className="ms-auto rounded-lg border border-neutral-300 px-2 py-1 text-xs dark:border-neutral-600"
              >
                {t('collab.undo.undo')}
              </button>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  )
}
