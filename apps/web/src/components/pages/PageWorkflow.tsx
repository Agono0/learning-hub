'use client'
import React, { useCallback, useEffect, useState } from 'react'
import { BadgeCheck, ClipboardCheck, RefreshCw } from 'lucide-react'
import { REVIEW_INTERVAL_DAYS } from '@learning-hub/core/pages/freshness'
import type { StatusColor } from '@learning-hub/core/pages/status'
import { MAX_REVIEW_NOTE, MAX_REVIEWERS } from '@learning-hub/core/pages/review'
import { MotionSurface } from '@/motion'
import { pagesRequest } from '@/lib/pages-api'
import { HubApiError } from '@/lib/transport'
import { PageReviewRequests } from './PageReviewRequests'
import type { Translate } from './SuggestionPanel'
import './pages-lane-catalogs'
import { TemporalInput } from '@/components/ui/temporal-input'

/**
 * The page workflow bar (spec 04.35 PGS-460 to PGS-465): the status chip with its menu, a review
 * request with reviewers and a due day, the reviewer's answer, the review interval with Renew, and
 * the verified badge. It loads beside the title and never blocks the page; a failed load shows a
 * retry for the bar only. Refusals come back as codes and are written from the catalog.
 */

interface StatusItem {
  key: string
  label: string
  labelKey: string | null
  color: StatusColor
}

interface ReviewData {
  id: string
  requestedBy: string
  dueDate: string | null
  note: string | null
  state: 'open' | 'approved' | 'changes' | 'canceled'
  overdueDays: number
  changedSinceRequest: boolean
  votes: { userId: string; vote: 'pending' | 'approve' | 'changes'; comment: string | null }[]
}

interface WorkflowData {
  status: StatusItem
  statuses: StatusItem[]
  review: ReviewData | null
  iAmReviewer: boolean
  iAmAuthor: boolean
  freshness: { outdated: boolean; overdueDays: number; intervalDays: number | null }
  verified: { state: 'none' | 'verified' | 'expired' | 'invalidated'; until: number | null }
}

const CHIP: Record<StatusColor, string> = {
  neutral:
    'border-neutral-300 bg-neutral-100 text-neutral-700 dark:border-neutral-600 dark:bg-neutral-800 dark:text-neutral-200',
  sky: 'border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-700 dark:bg-sky-950 dark:text-sky-200',
  amber:
    'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200',
  emerald:
    'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-200',
  rose: 'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-700 dark:bg-rose-950 dark:text-rose-200',
  violet:
    'border-violet-300 bg-violet-50 text-violet-800 dark:border-violet-700 dark:bg-violet-950 dark:text-violet-200',
}

/**
 * Wire codes are not copy keys (#6097).
 *
 * The routes answer a refusal with a machine code and this panel used to build the key out of it,
 * by joining the error family to the code. Two spellings then had to be one: any code the catalog does not hold
 * rendered as nothing at all, and every key had to be named the way a code is. They are different
 * things - a code is a wire contract shared with every client, a key is copy - so the mapping is
 * written down here, and a code missing from it falls back to the generic line instead of silence.
 *
 * `invalid_body` and `invalid_json` are the shared codes `readJson` answers with
 * (`packages/core/src/platform-server/http.ts:141-142`), and they keep their underscores on the
 * wire while their keys follow the family's hyphens.
 */
const ERROR_KEY: Record<string, string> = {
  'not-found': 'workflow.error.not-found',
  'unknown-status': 'workflow.error.unknown-status',
  'review-open': 'workflow.error.review-open',
  'already-open': 'workflow.error.already-open',
  'not-reviewer': 'workflow.error.not-reviewer',
  'not-author': 'workflow.error.not-author',
  closed: 'workflow.error.closed',
  'comment-too-long': 'workflow.error.comment-too-long',
  'bad-interval': 'workflow.error.bad-interval',
  'bad-days': 'workflow.error.bad-days',
  'no-reviewers': 'workflow.error.no-reviewers',
  'too-many-reviewers': 'workflow.error.too-many-reviewers',
  'duplicate-reviewer': 'workflow.error.duplicate-reviewer',
  'bad-reviewer': 'workflow.error.bad-reviewer',
  'note-too-long': 'workflow.error.note-too-long',
  'bad-due-date': 'workflow.error.bad-due-date',
  invalid_body: 'workflow.error.invalid-body',
  invalid_json: 'workflow.error.invalid-json',
}

/** The sentence for a refusal: its own when the panel knows the code, the generic line otherwise. */
export function workflowErrorKey(code: string | undefined): string {
  return (code ? ERROR_KEY[code] : undefined) ?? 'workflow.error.generic'
}

const BUTTON =
  'rounded-lg border border-neutral-300 px-2.5 py-1 text-xs hover:bg-neutral-100 disabled:opacity-50 dark:border-neutral-600 dark:hover:bg-neutral-800'

function statusLabel(s: StatusItem, t: Translate): string {
  return s.label || (s.labelKey ? t(s.labelKey) : s.key)
}

export function PageWorkflow({
  workspaceId,
  pageId,
  readOnly,
  t,
  locale,
}: {
  workspaceId: string
  pageId: string
  readOnly: boolean
  t: Translate
  locale: string
}) {
  const [data, setData] = useState<WorkflowData | null>(null)
  const [failed, setFailed] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [asking, setAsking] = useState(false)
  const [reviewers, setReviewers] = useState('')
  const [due, setDue] = useState('')
  const [note, setNote] = useState('')
  const [comment, setComment] = useState('')

  const base = `pages/${encodeURIComponent(pageId)}`
  const load = useCallback(async () => {
    setFailed(false)
    try {
      setData(await pagesRequest<WorkflowData>(`${base}/workflow`, workspaceId))
    } catch {
      setFailed(true)
    }
  }, [base, workspaceId])

  useEffect(() => {
    setData(null)
    setMessage(null)
    setAsking(false)
    void load()
  }, [load])

  async function act(run: () => Promise<unknown>) {
    setMessage(null)
    try {
      await run()
      await load()
    } catch (err) {
      const code = err instanceof HubApiError ? err.code : undefined
      setMessage(t(workflowErrorKey(code)))
    }
  }

  const when = (ms: number) => new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(ms)

  const wrap = (children: React.ReactNode) => (
    <MotionSurface
      id="workflow.bar"
      as="section"
      className="mt-3 rounded-2xl border border-neutral-200/70 bg-white/60 p-3 dark:border-neutral-700/60 dark:bg-neutral-900/50"
    >
      <div data-testid="page-workflow" role="region" aria-label={t('workflow.title')}>
        {children}
      </div>
    </MotionSurface>
  )

  if (failed)
    return wrap(
      <div role="alert" className="text-sm text-rose-600 dark:text-rose-400">
        <p>{t('workflow.error.load')}</p>
        <button type="button" className={`${BUTTON} mt-2`} onClick={() => void load()}>
          {t('workflow.retry')}
        </button>
      </div>,
    )
  if (!data)
    return wrap(
      <p aria-live="polite" className="text-sm text-neutral-500">
        {t('workflow.loading')}
      </p>,
    )

  const review = data.review
  const open = review?.state === 'open'

  return wrap(
    <>
      <div className="flex flex-wrap items-center gap-2">
        <span
          data-testid="status-chip"
          className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${CHIP[data.status.color]}`}
        >
          {statusLabel(data.status, t)}
        </span>
        <select
          aria-label={t('workflow.status.change')}
          value={data.status.key}
          disabled={readOnly}
          onChange={(e) =>
            void act(() =>
              pagesRequest(`${base}/status`, workspaceId, 'PUT', { status: e.target.value }),
            )
          }
          className="rounded-lg border border-neutral-300 bg-white px-2 py-1 text-xs dark:border-neutral-600 dark:bg-neutral-900"
        >
          {data.statuses.map((s) => (
            <option key={s.key} value={s.key}>
              {statusLabel(s, t)}
            </option>
          ))}
        </select>
        {data.verified.state === 'verified' && data.verified.until ? (
          <span
            data-testid="verified-badge"
            className="inline-flex items-center gap-1 rounded-full border border-emerald-300 px-2 py-0.5 text-xs text-emerald-800 dark:border-emerald-700 dark:text-emerald-200"
          >
            <BadgeCheck className="h-3.5 w-3.5" aria-hidden />
            {t('workflow.verified.until', { date: when(data.verified.until) })}
          </span>
        ) : data.verified.state === 'invalidated' ? (
          <span className="text-xs text-amber-700 dark:text-amber-300">
            {t('workflow.verified.invalidated')}
          </span>
        ) : data.verified.state === 'expired' ? (
          <span className="text-xs text-amber-700 dark:text-amber-300">
            {t('workflow.verified.expired')}
          </span>
        ) : null}
        {data.freshness.outdated ? (
          <span data-testid="outdated-note" className="text-xs text-amber-700 dark:text-amber-300">
            {t('workflow.freshness.outdated', { count: data.freshness.overdueDays })}
          </span>
        ) : null}
        {readOnly ? null : (
          <span className="ms-auto flex flex-wrap items-center gap-2">
            {open ? null : (
              <button type="button" className={BUTTON} onClick={() => setAsking((v) => !v)}>
                <ClipboardCheck className="me-1 inline h-3.5 w-3.5" aria-hidden />
                {t('workflow.review.request')}
              </button>
            )}
            {data.verified.state === 'verified' ? (
              <button
                type="button"
                className={BUTTON}
                onClick={() =>
                  void act(() => pagesRequest(`${base}/verify`, workspaceId, 'DELETE'))
                }
              >
                {t('workflow.verified.remove')}
              </button>
            ) : (
              <button
                type="button"
                className={BUTTON}
                onClick={() =>
                  void act(() =>
                    pagesRequest(`${base}/verify`, workspaceId, 'POST', {
                      days: data.freshness.intervalDays ?? REVIEW_INTERVAL_DAYS[1],
                    }),
                  )
                }
              >
                {t('workflow.verified.add')}
              </button>
            )}
          </span>
        )}
      </div>

      {asking && !open ? (
        <form
          className="mt-3 grid gap-2 border-t border-neutral-200/70 pt-3 dark:border-neutral-700/60"
          onSubmit={(e) => {
            e.preventDefault()
            void act(async () => {
              await pagesRequest(`${base}/reviews`, workspaceId, 'POST', {
                reviewers: reviewers
                  .split(/[\s,]+/)
                  .map((r) => r.trim())
                  .filter(Boolean),
                dueDate: due || null,
                note: note.trim() || null,
              })
              setAsking(false)
              setReviewers('')
              setDue('')
              setNote('')
            })
          }}
        >
          <label className="grid gap-1 text-xs">
            {t('workflow.review.reviewers', { max: MAX_REVIEWERS })}
            <input
              dir="auto"
              value={reviewers}
              onChange={(e) => setReviewers(e.target.value)}
              className="rounded-lg border border-neutral-300 bg-white px-2 py-1.5 text-sm dark:border-neutral-600 dark:bg-neutral-900"
            />
          </label>
          <label className="grid gap-1 text-xs">
            {t('workflow.review.due')}
            <TemporalInput
              type="date"
              value={due}
              onChange={(e) => setDue(e.target.value)}
              className="rounded-lg border border-neutral-300 bg-white px-2 py-1.5 text-sm dark:border-neutral-600 dark:bg-neutral-900"
            />
          </label>
          <label className="grid gap-1 text-xs">
            {t('workflow.review.note', { max: MAX_REVIEW_NOTE })}
            <textarea
              dir="auto"
              maxLength={MAX_REVIEW_NOTE}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="rounded-lg border border-neutral-300 bg-white px-2 py-1.5 text-sm dark:border-neutral-600 dark:bg-neutral-900"
            />
          </label>
          <div className="flex gap-2">
            <button type="submit" className={BUTTON}>
              {t('workflow.review.send')}
            </button>
            <button type="button" className={BUTTON} onClick={() => setAsking(false)}>
              {t('workflow.cancel')}
            </button>
          </div>
        </form>
      ) : null}

      {review ? (
        <div
          data-testid="review-banner"
          className="mt-3 border-t border-neutral-200/70 pt-3 text-sm dark:border-neutral-700/60"
        >
          <p className="font-medium">{t(`workflow.review.state.${review.state}`)}</p>
          {review.dueDate ? (
            <p className="text-xs text-neutral-600 dark:text-neutral-300">
              {review.overdueDays > 0
                ? t('workflow.review.overdue', { date: review.dueDate, count: review.overdueDays })
                : t('workflow.review.due-on', { date: review.dueDate })}
            </p>
          ) : null}
          {review.note ? (
            <p dir="auto" className="mt-1 text-xs text-neutral-600 dark:text-neutral-300">
              {review.note}
            </p>
          ) : null}
          {review.changedSinceRequest ? (
            <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">
              {t('workflow.review.changed')}
            </p>
          ) : null}
          <ul className="mt-2 space-y-1">
            {review.votes.map((v) => (
              <li key={v.userId} className="flex flex-wrap items-center gap-2 text-xs">
                <span dir="auto">{v.userId}</span>
                <span className="text-neutral-500">{t(`workflow.vote.${v.vote}`)}</span>
                {v.comment ? <span dir="auto">{v.comment}</span> : null}
              </li>
            ))}
          </ul>
          {open && data.iAmReviewer ? (
            <div className="mt-3 grid gap-2">
              <textarea
                dir="auto"
                aria-label={t('workflow.vote.comment')}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="rounded-lg border border-neutral-300 bg-white px-2 py-1.5 text-sm dark:border-neutral-600 dark:bg-neutral-900"
              />
              <div className="flex flex-wrap gap-2">
                {(['approve', 'changes'] as const).map((action) => (
                  <button
                    key={action}
                    type="button"
                    className={BUTTON}
                    onClick={() =>
                      void act(async () => {
                        await pagesRequest(`${base}/reviews/${review.id}`, workspaceId, 'POST', {
                          action,
                          comment: comment.trim() || null,
                        })
                        setComment('')
                      })
                    }
                  >
                    {t(`workflow.vote.action.${action}`)}
                  </button>
                ))}
                <button
                  type="button"
                  className={BUTTON}
                  onClick={() =>
                    void act(() =>
                      pagesRequest(`${base}/reviews/${review.id}`, workspaceId, 'POST', {
                        action: 'snooze',
                      }),
                    )
                  }
                >
                  {t('workflow.vote.snooze')}
                </button>
              </div>
            </div>
          ) : null}
          {open && data.iAmAuthor ? (
            <button
              type="button"
              className={`${BUTTON} mt-2`}
              onClick={() =>
                void act(() => pagesRequest(`${base}/reviews/${review.id}`, workspaceId, 'DELETE'))
              }
            >
              {t('workflow.review.cancel')}
            </button>
          ) : null}
        </div>
      ) : null}

      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-neutral-200/70 pt-3 text-xs dark:border-neutral-700/60">
        <label className="flex items-center gap-1.5">
          {t('workflow.freshness.interval')}
          <select
            disabled={readOnly}
            value={data.freshness.intervalDays ?? ''}
            onChange={(e) =>
              void act(() =>
                pagesRequest(`${base}/freshness`, workspaceId, 'PUT', {
                  intervalDays: e.target.value === '' ? null : Number(e.target.value),
                }),
              )
            }
            className="rounded-lg border border-neutral-300 bg-white px-2 py-1 dark:border-neutral-600 dark:bg-neutral-900"
          >
            <option value="">{t('workflow.freshness.none')}</option>
            {REVIEW_INTERVAL_DAYS.map((d) => (
              <option key={d} value={d}>
                {t('workflow.freshness.days', { count: d })}
              </option>
            ))}
          </select>
        </label>
        {readOnly || data.freshness.intervalDays === null ? null : (
          <button
            type="button"
            className={BUTTON}
            onClick={() => void act(() => pagesRequest(`${base}/renew`, workspaceId, 'POST'))}
          >
            <RefreshCw className="me-1 inline h-3.5 w-3.5" aria-hidden />
            {t('workflow.freshness.renew')}
          </button>
        )}
      </div>
      <PageReviewRequests workspaceId={workspaceId} pageId={pageId} readOnly={readOnly} t={t} />
      {message ? (
        <p role="alert" className="mt-2 text-xs text-rose-600 dark:text-rose-400">
          {message}
        </p>
      ) : null}
    </>,
  )
}
