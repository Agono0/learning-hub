'use client'
import React, { useCallback, useEffect, useState } from 'react'
import { pagesRequest } from '@/lib/pages-api'
import { HubApiError } from '@/lib/transport'
import type { Translate } from './SuggestionPanel'
import './pages-lane-catalogs'

/** The states the request machine uses (`packages/core/src/collaboration/reviews.ts`). */
export type ReviewRequestState = 'requested' | 'accepted' | 'done' | 'declined'

export interface ReviewRequestRow {
  id: string
  targetKind: 'comment' | 'block' | 'page'
  targetId: string
  pageId: string
  assigneeId: string
  assignerId: string
  dueAt: number | null
  state: ReviewRequestState
}

/** The plain English used when a caller passes no translator, so the panel renders on its own. */
const FALLBACK: Record<string, string> = {
  'reviewreq.panel.title': 'Review requests',
  'reviewreq.panel.empty': 'No review requests on this page.',
  'reviewreq.panel.loading': 'Loading review requests',
  'reviewreq.panel.failed': 'The review requests could not be loaded.',
  'reviewreq.panel.assignee': 'Who should review this page?',
  'reviewreq.panel.send': 'Ask for review',
  'reviewreq.panel.send-failed': 'The request was not created.',
  'reviewreq.panel.self': 'You cannot ask yourself for a review. Name somebody else.',
  'reviewreq.panel.need-assignee': 'Name the person who should review this page.',
  'reviewreq.state.requested': 'Waiting',
  'reviewreq.state.accepted': 'Accepted',
  'reviewreq.state.done': 'Done',
  'reviewreq.state.declined': 'Declined',
}

const t0: Translate = (key) => FALLBACK[key] ?? key

/**
 * The one refusal the surface itself invited: the member typed their own name into the field it
 * offered. The route answers it as a 403 whose detail carries the core catalog id, so the sentence
 * is read from there rather than from a status code. Every other refusal stays on the generic line:
 * a mapping table for the rest would be guesses about reasons this surface cannot cause.
 */
function askedThemselves(err: unknown): boolean {
  const detail = err instanceof HubApiError ? err.detail : undefined
  return (
    typeof detail === 'object' &&
    detail !== null &&
    (detail as { messageId?: unknown }).messageId === 'reviews.assignee.self'
  )
}

/**
 * Review requests on a page (spec 09 COL-036): who has been asked to review it and where each
 * request stands, with one field to ask somebody new.
 *
 * This is the surface `/api/reviews` did not have (#5894): the route was reachable by the install
 * owner only and nothing in the app called it. It is additive - the page workflow bar keeps its own
 * review (PGS-462) and the peer-review route is untouched.
 */
export function PageReviewRequests({
  workspaceId,
  pageId,
  readOnly = false,
  t = t0,
}: {
  workspaceId: string
  pageId: string
  readOnly?: boolean
  t?: Translate
}) {
  const [rows, setRows] = useState<ReviewRequestRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [assignee, setAssignee] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const body = await pagesRequest<{ requests: ReviewRequestRow[] }>(
        `reviews?pageId=${encodeURIComponent(pageId)}`,
        workspaceId,
      )
      setRows(body.requests)
      setError(null)
    } catch {
      setError(t('reviewreq.panel.failed'))
    } finally {
      setLoading(false)
    }
  }, [pageId, workspaceId, t])

  useEffect(() => {
    void load()
  }, [load])

  const send = useCallback(async () => {
    const who = assignee.trim()
    if (!who) {
      setError(t('reviewreq.panel.need-assignee'))
      return
    }
    setBusy(true)
    setError(null)
    try {
      await pagesRequest('reviews', workspaceId, 'POST', {
        targetKind: 'page',
        targetId: pageId,
        pageId,
        assigneeId: who,
      })
      setAssignee('')
      await load()
    } catch (err) {
      setError(askedThemselves(err) ? t('reviewreq.panel.self') : t('reviewreq.panel.send-failed'))
    } finally {
      setBusy(false)
    }
  }, [assignee, load, pageId, t, workspaceId])

  return (
    <div
      data-testid="page-review-requests"
      aria-label={t('reviewreq.panel.title')}
      className="mt-3 border-t border-neutral-200/70 pt-3 dark:border-neutral-700/60"
    >
      <h3 className="text-xs font-medium text-neutral-800 dark:text-neutral-200">
        {t('reviewreq.panel.title')}
      </h3>

      {error ? (
        <p dir="auto" role="alert" className="mt-3 text-sm text-rose-600 dark:text-rose-400">
          {error}
        </p>
      ) : null}

      {loading ? (
        <p aria-live="polite" className="mt-3 text-sm text-neutral-500 dark:text-neutral-400">
          {t('reviewreq.panel.loading')}
        </p>
      ) : null}

      {!loading && rows.length === 0 && !error ? (
        <p
          data-testid="page-review-requests-empty"
          className="mt-3 text-sm text-neutral-500 dark:text-neutral-400"
        >
          {t('reviewreq.panel.empty')}
        </p>
      ) : null}

      <ul className="mt-3 space-y-2">
        {rows.map((row) => (
          <li
            key={row.id}
            data-testid={`page-review-request-${row.id}`}
            className="flex flex-wrap items-baseline gap-2 rounded-xl bg-neutral-900/[0.03] p-3 dark:bg-white/5"
          >
            <span className="truncate text-sm text-start text-neutral-800 dark:text-neutral-200">
              {row.assigneeId}
            </span>
            <span className="text-xs text-neutral-500 dark:text-neutral-400">
              {t(`reviewreq.state.${row.state}`)}
            </span>
          </li>
        ))}
      </ul>

      {readOnly ? null : (
        <div className="mt-4 flex flex-wrap items-end gap-2">
          <label className="flex-1 text-xs text-neutral-500 dark:text-neutral-400">
            {t('reviewreq.panel.assignee')}
            <input
              type="text"
              value={assignee}
              dir="auto"
              onChange={(e) => setAssignee(e.target.value)}
              className="mt-1 min-h-11 w-full rounded-xl border border-neutral-300/80 bg-white px-3 text-sm text-neutral-900 dark:border-neutral-600/80 dark:bg-neutral-900 dark:text-neutral-100"
            />
          </label>
          <button
            type="button"
            disabled={busy}
            onClick={() => void send()}
            className="min-h-11 rounded-xl bg-neutral-900 px-3 text-sm font-medium text-white transition-opacity disabled:opacity-40 dark:bg-white dark:text-neutral-900"
          >
            {t('reviewreq.panel.send')}
          </button>
        </div>
      )}
    </div>
  )
}
