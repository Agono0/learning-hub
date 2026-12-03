'use client'
import React from 'react'
import { aggregateHints, type EditHint } from '@learning-hub/core/collaborative'
import type { Translate } from './PresenceStack'
import type { RemoteCursor } from './useRemoteCursors'

/**
 * The hints the editor should show, from the cursors it already polls (COL-006 rule 8).
 *
 * A cursor is the liveness signal here: the server stops returning one seconds after a person
 * leaves a block, so a cursor in this list is a participant whose focus is fresh. Names are the
 * handles the presence snapshot carries; the chip puts them in its tooltip and translates the
 * count. This is the producer `aggregateHints` never had.
 */
export function editHintsForCursors(
  cursors: readonly RemoteCursor[],
  self: string,
  now: number,
): Map<string, EditHint> {
  const hints = aggregateHints(
    cursors.map((cursor) => ({
      userId: cursor.userId,
      name: cursor.userId,
      blockId: cursor.blockId,
      lastRefreshAt: now,
      canEdit: true,
    })),
    { now, selfUserId: self },
  )
  return new Map(hints.map((hint) => [hint.blockId, hint]))
}

const t0: Translate = (key) => key

/**
 * The soft edit hint for one block (COL-006 UI). It sits at the block's inline-end edge, names the
 * people editing in its tooltip, and becomes a margin dot when the block is collapsed. Advisory
 * only: it renders a hint and never blocks input.
 */
export function EditHintChip({
  hint,
  collapsed = false,
  t = t0,
}: {
  hint: EditHint | null
  collapsed?: boolean
  t?: Translate
}) {
  if (!hint) return null
  const names = hint.names.join(', ')
  const label = hint.overlap
    ? hint.plural
      ? t('collab.hint.overlap-plural', { count: hint.names.length })
      : t('collab.hint.overlap-one', { name: hint.names[0] ?? '' })
    : hint.plural
      ? t('collab.hint.plural', { count: hint.names.length })
      : t('collab.hint.one', { name: hint.names[0] ?? '' })
  if (collapsed) {
    return (
      <span
        data-testid="edit-hint-dot"
        role="img"
        aria-label={t('collab.hint.dot-label', { count: hint.names.length })}
        title={names}
        className="ms-1 inline-block h-2 w-2 rounded-full bg-amber-500"
      />
    )
  }
  return (
    <span
      data-testid="edit-hint"
      data-overlap={hint.overlap ? 'true' : 'false'}
      title={names}
      className="ms-2 inline-flex items-center rounded-full border border-amber-300/70 bg-amber-50 px-2 py-0.5 text-xs text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200"
    >
      <span dir="auto">{label}</span>
    </span>
  )
}
