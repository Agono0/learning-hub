'use client'
import React from 'react'
import type { ConflictEntry, UndoEntry } from '@learning-hub/core/collaborative'
import { ConflictLog } from './ConflictLog'
import { UndoGroups } from './UndoGroups'
import type { Translate } from './PresenceStack'

export interface CollabReviewFacts {
  conflicts: ConflictEntry[]
  undo: UndoEntry[]
}

const t0: Translate = (key) => key

/**
 * The review surface for co-editing (COL-010, COL-011 UI): the conflicts a merge kept, and the local
 * undo groups, in the page panel. The host supplies the facts. Until the conflict store and the undo
 * stack are wired to a page, both sections say plainly that there is nothing to review.
 */
export function CollabReviewPanel({
  facts,
  t = t0,
}: {
  facts?: CollabReviewFacts | null
  t?: Translate
}) {
  const conflicts = facts?.conflicts ?? []
  const undo = facts?.undo ?? []
  return (
    <section
      data-testid="collab-review"
      aria-label={t('collab.review.title')}
      className="mt-6 rounded-2xl border border-neutral-200/70 bg-white/60 p-4 backdrop-blur dark:border-neutral-700/60 dark:bg-neutral-900/50"
    >
      <h2 className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
        {t('collab.review.title')}
      </h2>
      <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
        {t('collab.review.hint')}
      </p>
      <div className="mt-3">
        <ConflictLog conflicts={conflicts} t={t} />
      </div>
      <div className="mt-3">
        <UndoGroups entries={undo} t={t} />
      </div>
    </section>
  )
}
