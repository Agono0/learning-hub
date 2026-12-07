'use client'
import React, { useCallback, useEffect, useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import { MotionSurface } from '@/motion'
import { pagesRequest } from '@/lib/pages-api'
import { HubApiError } from '@/lib/transport'
import type { Translate } from './SuggestionPanel'
import './pages-lane-catalogs'

/**
 * Approvals before publishing (spec 09 COL-038). Beside the workflow bar: the page's rule (how
 * many approvals, who may approve, whether the author's own counts), where the current version
 * stands, and the reviewer's approve or reject. A rejection needs a comment. An approval belongs to
 * the version it was made on, so an edit puts the page back in the waiting state and the bar says so.
 * Editing is never blocked here; only publishing waits.
 */

interface Rule {
  requiredApprovals: number
  reviewerIds: string[]
  selfApproval: boolean
}

interface Status {
  approved: string[]
  rejected: { reviewerId: string; comment: string | null }[]
  required: number
  satisfied: boolean
  changedSinceApproval: boolean
  blocksPublish: boolean
}

interface Data {
  /** The signed-in person's id, so the panel knows whether they are a reviewer. */
  me: string
  /**
   * Whether this reader may set the page's rule. Setting it stays with the owner (it decides who
   * counts as the page's author for approvals), so the control is offered only when the route says
   * so: a button that always refuses teaches people the app is broken.
   */
  canSetRule?: boolean
  rule: Rule | null
  status: Status
}

const BUTTON =
  'rounded-lg border border-neutral-300 px-2.5 py-1 text-xs hover:bg-neutral-100 disabled:opacity-50 dark:border-neutral-600 dark:hover:bg-neutral-800'

export function PageApprovals({
  workspaceId,
  pageId,
  readOnly,
  t,
}: {
  workspaceId: string
  pageId: string
  readOnly: boolean
  t: Translate
}) {
  const [data, setData] = useState<Data | null>(null)
  const [failed, setFailed] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)
  const [reviewers, setReviewers] = useState('')
  const [required, setRequired] = useState(1)
  const [selfApproval, setSelfApproval] = useState(false)
  const [rejecting, setRejecting] = useState(false)
  const [comment, setComment] = useState('')

  const query = `reviews/rules?pageId=${encodeURIComponent(pageId)}`
  const load = useCallback(async () => {
    setFailed(false)
    try {
      setData(await pagesRequest<Data>(query, workspaceId))
    } catch {
      setFailed(true)
    }
  }, [query, workspaceId])

  useEffect(() => {
    setData(null)
    setMessage(null)
    setEditing(false)
    setRejecting(false)
    void load()
  }, [load])

  async function act(run: () => Promise<unknown>) {
    setMessage(null)
    try {
      await run()
      await load()
    } catch (err) {
      const code = err instanceof HubApiError ? err.code : undefined
      setMessage(code && code.startsWith('approvals.') ? t(code) : t('approvals.ui.error'))
    }
  }

  const decide = (decision: 'approved' | 'rejected') =>
    act(async () => {
      await pagesRequest('reviews/approvals', workspaceId, 'POST', {
        pageId,
        decision,
        comment: comment.trim() || null,
      })
      setRejecting(false)
      setComment('')
    })

  const wrap = (children: React.ReactNode) => (
    <MotionSurface
      id="approvals.bar"
      as="section"
      className="mt-3 rounded-2xl border border-neutral-200/70 bg-white/60 p-3 dark:border-neutral-700/60 dark:bg-neutral-900/50"
    >
      <div data-testid="page-approvals" role="region" aria-label={t('approvals.ui.title')}>
        {children}
      </div>
    </MotionSurface>
  )

  if (failed)
    return wrap(
      <div role="alert" className="text-sm text-rose-600 dark:text-rose-400">
        <p>{t('approvals.ui.loadError')}</p>
        <button type="button" className={`${BUTTON} mt-2`} onClick={() => void load()}>
          {t('approvals.ui.retry')}
        </button>
      </div>,
    )
  if (!data) return wrap(<p className="text-xs text-neutral-500">{t('approvals.ui.loading')}</p>)

  const { rule, status } = data
  const iAmReviewer = rule?.reviewerIds.includes(data.me) ?? false
  const myDecision = status.rejected.some((r) => r.reviewerId === data.me)
    ? 'rejected'
    : status.approved.includes(data.me)
      ? 'approved'
      : null

  const header = (
    <div className="flex flex-wrap items-center gap-2">
      <ShieldCheck className="h-4 w-4 text-neutral-500" aria-hidden />
      <h3 className="text-sm font-semibold">{t('approvals.ui.title')}</h3>
      {rule ? (
        <span
          role="status"
          className={`rounded-full border px-2 py-0.5 text-xs ${
            status.satisfied
              ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-200'
              : 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200'
          }`}
        >
          {status.satisfied
            ? t('approvals.ui.satisfied')
            : t('approvals.ui.waiting', { have: status.approved.length, need: status.required })}
        </span>
      ) : null}
      {!readOnly && data.canSetRule ? (
        <button
          type="button"
          className={`${BUTTON} ms-auto`}
          onClick={() => {
            setReviewers(rule?.reviewerIds.join(', ') ?? '')
            setRequired(rule?.requiredApprovals ?? 1)
            setSelfApproval(rule?.selfApproval ?? false)
            setEditing((v) => !v)
          }}
        >
          {rule ? t('approvals.ui.editRule') : t('approvals.ui.addRule')}
        </button>
      ) : null}
    </div>
  )

  return wrap(
    <>
      {header}
      {!rule ? <p className="mt-2 text-xs text-neutral-500">{t('approvals.ui.noRule')}</p> : null}
      {rule ? (
        <div className="mt-2 grid gap-1 text-xs">
          <p>{t('approvals.ui.reviewers', { names: rule.reviewerIds.join(', ') })}</p>
          {status.changedSinceApproval ? (
            <p role="status" className="text-amber-700 dark:text-amber-300">
              {t('approvals.ui.changed')}
            </p>
          ) : null}
          {status.blocksPublish ? <p>{t('approvals.ui.blocks')}</p> : null}
          {status.rejected.map((r) => (
            <p key={r.reviewerId} className="text-rose-700 dark:text-rose-300">
              {t('approvals.ui.rejectedBy', { name: r.reviewerId })}
              {r.comment ? `: ${r.comment}` : ''}
            </p>
          ))}
        </div>
      ) : null}
      {rule && iAmReviewer && !readOnly ? (
        <div className="mt-3 grid gap-2 border-t border-neutral-200/70 pt-3 dark:border-neutral-700/60">
          {rejecting ? (
            <label className="grid gap-1 text-xs">
              {t('approvals.ui.reason')}
              <textarea
                dir="auto"
                rows={2}
                maxLength={2000}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="rounded-lg border border-neutral-300 bg-white px-2 py-1.5 text-sm dark:border-neutral-600 dark:bg-neutral-900"
              />
            </label>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={BUTTON}
              disabled={myDecision === 'approved'}
              onClick={() => void decide('approved')}
            >
              {t('approvals.ui.approve')}
            </button>
            {rejecting ? (
              <>
                <button
                  type="button"
                  className={BUTTON}
                  disabled={!comment.trim()}
                  onClick={() => void decide('rejected')}
                >
                  {t('approvals.ui.sendReject')}
                </button>
                <button type="button" className={BUTTON} onClick={() => setRejecting(false)}>
                  {t('approvals.ui.cancel')}
                </button>
              </>
            ) : (
              <button
                type="button"
                className={BUTTON}
                disabled={myDecision === 'rejected'}
                onClick={() => setRejecting(true)}
              >
                {t('approvals.ui.reject')}
              </button>
            )}
          </div>
        </div>
      ) : null}
      {editing && !readOnly && data.canSetRule ? (
        <form
          className="mt-3 grid gap-2 border-t border-neutral-200/70 pt-3 dark:border-neutral-700/60"
          onSubmit={(e) => {
            e.preventDefault()
            void act(async () => {
              await pagesRequest('reviews/rules', workspaceId, 'POST', {
                pageId,
                requiredApprovals: required,
                reviewerIds: reviewers
                  .split(/[\s,]+/)
                  .map((r) => r.trim())
                  .filter(Boolean),
                selfApproval,
              })
              setEditing(false)
            })
          }}
        >
          <label className="grid gap-1 text-xs">
            {t('approvals.ui.reviewersField')}
            <button
              type="button"
              className={`${BUTTON} w-fit`}
              onClick={() =>
                setReviewers((cur) =>
                  cur.split(/[\s,]+/).includes(data.me)
                    ? cur
                    : [cur.trim(), data.me].filter(Boolean).join(', '),
                )
              }
            >
              {t('approvals.ui.addMe')}
            </button>
            <input
              dir="auto"
              value={reviewers}
              onChange={(e) => setReviewers(e.target.value)}
              className="rounded-lg border border-neutral-300 bg-white px-2 py-1.5 text-sm dark:border-neutral-600 dark:bg-neutral-900"
            />
          </label>
          <label className="grid gap-1 text-xs">
            {t('approvals.ui.requiredField')}
            <input
              type="number"
              min={1}
              max={20}
              value={required}
              onChange={(e) => setRequired(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
              className="w-24 rounded-lg border border-neutral-300 bg-white px-2 py-1.5 text-sm dark:border-neutral-600 dark:bg-neutral-900"
            />
          </label>
          <label className="flex items-center gap-2 text-xs py-0.5 [@media(pointer:coarse)]:min-h-11">
            <input
              type="checkbox"
              checked={selfApproval}
              onChange={(e) => setSelfApproval(e.target.checked)}
            />
            {t('approvals.ui.selfField')}
          </label>
          <div className="flex gap-2">
            <button type="submit" className={BUTTON} disabled={!reviewers.trim()}>
              {t('approvals.ui.saveRule')}
            </button>
            <button type="button" className={BUTTON} onClick={() => setEditing(false)}>
              {t('approvals.ui.cancel')}
            </button>
          </div>
        </form>
      ) : null}
      {message ? (
        <p role="alert" className="mt-2 text-xs text-rose-600 dark:text-rose-400">
          {message}
        </p>
      ) : null}
    </>,
  )
}
