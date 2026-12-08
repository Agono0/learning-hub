'use client'

/**
 * Orphaned comment threads on /comments (spec PGS-311).
 *
 * A thread whose anchored block an edit removed keeps its quote and waits here. The reader sees the
 * page it belongs to, the text it was written on, and the places that text still appears, and picks
 * one to put the thread back. Nothing is guessed on their behalf: the old offsets stopped pointing
 * at anything, which is why the thread is in this list.
 */
import React, { useState } from 'react'
import Link from 'next/link'
import type { OrphanView, ReanchorCandidate } from '@learning-hub/core/comments/index'
import { Button, EmptyState, Panel } from '@/ui'
import './comments-lane-catalogs'
import { useAppTranslator } from '@/lib/use-app-translator'

export interface OrphanPanelRow {
  threadId: string
  pageId: string
  pageTitle: string
  view: OrphanView
  /** Ranges the page still has the quote in, from GET /api/comments/orphans/candidates. */
  candidates: readonly ReanchorCandidate[]
  selected: ReanchorCandidate | null
}

export interface OrphanReviewPanelProps {
  orphans: readonly OrphanPanelRow[]
  onPick: (threadId: string, candidate: ReanchorCandidate) => void
  onReanchor: (threadId: string) => void
  onDelete: (threadId: string) => void
  busyThreadId?: string | null
}

export function OrphanReviewPanel({
  orphans,
  onPick,
  onReanchor,
  onDelete,
  busyThreadId = null,
}: OrphanReviewPanelProps) {
  const { t } = useAppTranslator()
  // A thread whose anchor an edit removed is the only copy of something a
  // person wrote, and `DELETE /api/comments/:id` does not give it back. The
  // button asks first, in the same two steps the forms builder uses for a
  // field: the first press names what will happen, the second does it.
  const [confirming, setConfirming] = useState<string | null>(null)

  if (orphans.length === 0)
    return (
      <EmptyState
        title="No orphaned comments"
        description="A thread lands here when an edit removes the text it was written on. It is never deleted on its own."
      />
    )

  return (
    <div className="flex flex-col gap-3">
      {orphans.map((orphan) => {
        const busy = busyThreadId === orphan.threadId
        const canReanchor = orphan.selected !== null && !busy
        return (
          <Panel key={orphan.threadId} className="flex flex-col gap-3 p-4">
            <div className="flex items-center justify-between gap-2">
              <Link
                href={`/pages/${orphan.pageId}`}
                className="truncate text-sm font-medium hover:underline"
              >
                {orphan.pageTitle}
              </Link>
              <span className="text-xs text-tertiary">text removed by an edit</span>
            </div>
            <blockquote className="border-s-2 border-amber-400 ps-3 text-sm italic text-secondary">
              {orphan.view.quote}
            </blockquote>
            {orphan.candidates.length === 0 ? (
              <p className="text-sm text-tertiary">
                That text is not on the page any more. Delete the thread, or leave it here.
              </p>
            ) : (
              <div
                className="flex flex-col gap-2"
                role="radiogroup"
                aria-label={t('collab.orphan.where')}
              >
                {orphan.candidates.map((candidate) => {
                  const picked =
                    orphan.selected !== null &&
                    orphan.selected.startOffset === candidate.startOffset &&
                    orphan.selected.endOffset === candidate.endOffset
                  return (
                    <button
                      key={`${candidate.startOffset}-${candidate.endOffset}`}
                      type="button"
                      role="radio"
                      aria-checked={picked}
                      className={`rounded-md border px-3 py-2 text-start text-sm ${
                        picked
                          ? 'border-ac-text bg-hub-accent-soft'
                          : 'border-neutral-200 dark:border-(--hub-border)'
                      }`}
                      onClick={() => onPick(orphan.threadId, candidate)}
                    >
                      {candidate.preview}
                    </button>
                  )
                })}
              </div>
            )}
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                disabled={!canReanchor}
                title={canReanchor ? undefined : 'Pick where the text goes back first'}
                onClick={() => onReanchor(orphan.threadId)}
              >
                Put it back here
              </Button>
              {confirming === orphan.threadId ? (
                <>
                  <Button
                    size="sm"
                    variant="danger"
                    loading={busy}
                    onClick={() => {
                      setConfirming(null)
                      onDelete(orphan.threadId)
                    }}
                  >
                    Delete it for good
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setConfirming(null)}>
                    Keep it
                  </Button>
                </>
              ) : (
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={busy}
                  onClick={() => setConfirming(orphan.threadId)}
                >
                  Delete thread
                </Button>
              )}
            </div>
          </Panel>
        )
      })}
    </div>
  )
}
