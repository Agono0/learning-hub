'use client'
import React from 'react'
import { ConflictLog } from './ConflictLog'
import { UndoGroups } from './UndoGroups'
import type { Translate } from './PresenceStack'
import type { CollabReviewFacts } from './collab-review-store'
import './collab-lane-catalogs'

// The facts are the store's type, not a second copy of it: the page hands the panel what
// `useCollabReview` returned, and two structurally identical declarations read as two types the
// moment one of them is readonly.
export type { CollabReviewFacts }

const t0: Translate = (key) => key

/**
 * The review surface for co-editing (COL-010, COL-011 UI): the conflicts a merge kept, and the local
 * undo groups, in the page panel. The host supplies the facts.
 *
 * The undo groups come from the page's own session today. The conflicts section has no page
 * producer yet: its producer is the database row merge (`mergeField`, COL-011), so the section is
 * left out of the layout until that path has something to put in it. An always-empty Conflicts box
 * reads to a person as a broken feature, which it is not.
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
      {conflicts.length > 0 ? (
        <div className="mt-3">
          <ConflictLog conflicts={conflicts} t={t} />
        </div>
      ) : null}
      <div className="mt-3">
        <UndoGroups entries={undo} t={t} />
      </div>
    </section>
  )
}
