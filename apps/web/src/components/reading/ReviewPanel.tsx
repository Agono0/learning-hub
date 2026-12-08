'use client'

/**
 * The review of one document (spec 18.36 CMT-001 to CMT-007).
 *
 * The panel is the surface of the review feature: it switches the document between reading and
 * review, names the reviewer, lists the document's comments in reading order with the number each
 * one was written with, and carries the four things a review needs to finish - a status per comment,
 * a printable summary, a comparison with the version the comments were written against, and a due
 * date that respects quiet hours.
 *
 * The record lives on this device (`@/lib/review-store`), because the server has no review table
 * yet; the panel says so instead of pretending the server has it. The comments themselves come from
 * the highlights the reader already made: the API returns one row per highlight and the panel gives
 * each row a number and a status the first time it sees it.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { apiGet } from '@/lib/transport'
import { Button } from '@/ui'
import { bannerKey, toolRefusal } from '@learning-hub/core/reading/review-mode'
import { addReviewer, colorLabelKey } from '@learning-hub/core/reading/reviewers'
import {
  REVIEW_STATUSES,
  statusLabelKey,
  transition,
  type ReviewStatus,
} from '@learning-hub/core/reading/review-status'
import {
  runsInBackground,
  summaryGroups,
  toMarkdown,
} from '@learning-hub/core/reading/review-summary'
import {
  compareReportMarkdown,
  compareVersions,
  type CompareReport,
} from '@learning-hub/core/reading/review-compare'
import { daysUntil, dueLabelKey, dueStatus, markDone } from '@learning-hub/core/reading/review-due'
import {
  emptyReviewState,
  mergeSources,
  pageOf,
  readReviewState,
  statusCounts,
  toSummaryMarks,
  writeReviewState,
  type ReviewState,
} from '@/lib/review-store'
import { useReadingTranslator } from '@/components/reading/reading-locale'
import './reading-lane-catalogs'
import { TemporalInput } from '@/components/ui/temporal-input'

interface HighlightRow {
  id: number
  text: string
}

function download(name: string, body: string): void {
  const url = URL.createObjectURL(new Blob([body], { type: 'text/markdown;charset=utf-8' }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = name
  anchor.click()
  URL.revokeObjectURL(url)
}

const STATUS_LABEL: Record<ReviewStatus, string> = {
  open: statusLabelKey('open'),
  accepted: statusLabelKey('accepted'),
  rejected: statusLabelKey('rejected'),
  done: statusLabelKey('done'),
}

export function ReviewPanel({ className }: { className?: string }) {
  const { t } = useReadingTranslator()
  const [documentId, setDocumentId] = useState('default')
  const [state, setState] = useState<ReviewState>(emptyReviewState)
  const [filter, setFilter] = useState<ReviewStatus | 'all'>('all')
  const [name, setName] = useState('')
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [report, setReport] = useState<CompareReport | null>(null)
  const [dueDate, setDueDate] = useState('')

  const save = useCallback(
    (next: ReviewState) => {
      setState(next)
      if (!writeReviewState(documentId, next)) setNotice(t('review.page.offline'))
    },
    [documentId, t],
  )

  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get('doc')
    const id = fromUrl && fromUrl.trim() ? fromUrl.trim() : 'default'
    setDocumentId(id)
    const stored = readReviewState(id)
    setState(stored)
    let cancelled = false
    void apiGet<{ highlights?: HighlightRow[] }>('/api/highlights')
      .then((body) => {
        if (cancelled) return
        const sources = (body.highlights ?? []).map((row) => ({
          id: `hl-${row.id}`,
          quote: row.text,
          // A highlight row carries no page number in this build, so every comment sits on the
          // first page until the reader's own page anchor arrives with it.
          page: 1,
        }))
        const merged = mergeSources(stored, sources)
        setState(merged)
        writeReviewState(id, merged)
        setError(null)
      })
      .catch(() => {
        if (!cancelled) setError('review.page.loadError')
      })
    return () => {
      cancelled = true
    }
  }, [])

  const marks = useMemo(() => toSummaryMarks(state), [state])
  const counts = useMemo(() => statusCounts(state), [state])
  const reviewer = state.reviewers[0] ?? null
  const actor = reviewer ? reviewer.name : t('review.reviewer.you')
  const shared = state.reviewers.length > 0

  const shown = useMemo(
    () =>
      filter === 'all' ? state.entries : state.entries.filter((entry) => entry.status === filter),
    [state.entries, filter],
  )

  const addReviewerName = () => {
    const result = addReviewer(state.reviewers, { id: `rev-${state.reviewers.length + 1}`, name })
    if (!result.ok) {
      setNotice(
        t(result.reason === 'empty-name' ? 'review.reviewer.emptyName' : 'review.reviewer.guest'),
      )
      return
    }
    setNotice(null)
    setName('')
    save({ ...state, reviewers: result.reviewers })
  }

  const setStatus = (id: string, next: ReviewStatus) => {
    const entry = state.entries.find((candidate) => candidate.id === id)
    if (!entry) return
    const result = transition(
      {
        id: entry.id,
        page: pageOf(state, entry.id),
        number: 0,
        quote: entry.quote,
        status: entry.status,
        log: entry.log,
      },
      next,
      actor,
      new Date().toISOString(),
    )
    if (!result.ok) return
    save({
      ...state,
      entries: state.entries.map((candidate) =>
        candidate.id === id
          ? { ...candidate, status: result.mark.status, log: result.mark.log }
          : candidate,
      ),
    })
  }

  const saveVersion = () => {
    const snapshot = {
      savedAt: new Date().toISOString(),
      quotes: marks.map((mark) => ({ quote: mark.quote, page: mark.page })),
    }
    setNotice(t('review.compare.saved'))
    setReport(null)
    save({ ...state, snapshot })
  }

  const compareNow = () => {
    if (!state.snapshot) {
      setNotice(t('review.compare.needSaved'))
      return
    }
    setNotice(null)
    setReport(compareVersions(marks, state.snapshot.quotes))
  }

  const downloadSummary = () => {
    const statuses = filter === 'all' ? REVIEW_STATUSES : [filter]
    const groups = summaryGroups(marks, { statuses, shared })
    const body = toMarkdown(groups, {
      title: t('review.summary.title'),
      statuses: filter === 'all' ? undefined : statuses,
      label: (status) => t(statusLabelKey(status)),
      filterNote: (list) =>
        t('review.summary.filtered', {
          statuses: list.map((status) => t(statusLabelKey(status))).join(', '),
        }),
    })
    download('review-summary.md', body)
    if (runsInBackground(marks.length)) setNotice(t('review.summary.title'))
  }

  const downloadCompare = () => {
    if (!report) return
    download(
      'review-compare.md',
      compareReportMarkdown(report, {
        title: t('review.compare.title'),
        label: (status) => t(`review.compare.${status}`),
      }),
    )
  }

  const setDue = () => {
    if (!dueDate) return
    const dueAt = new Date(`${dueDate}T23:59:59`).toISOString()
    save({
      ...state,
      due: {
        dueAt,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        reviewers: state.reviewers.map((entry) => ({
          id: entry.id,
          name: entry.name,
          // Only the reviewer using this device asked for reminders; everyone else opts in on
          // their own copy of the review, which is a server-side feature this build does not have.
          optedIn: entry.id === reviewer?.id,
          doneAt: null,
        })),
      },
    })
  }

  const finishMine = () => {
    if (!state.due || !reviewer) return
    save({ ...state, due: markDone(state.due, reviewer.id, new Date().toISOString()) })
  }

  const due = state.due
  const dueDays = due ? daysUntil(due, new Date().toISOString()) : null
  const dueInfo = due ? dueStatus(due, new Date().toISOString()) : null

  return (
    <section
      className={`space-y-4 ${className ?? ''}`}
      aria-label={t('review.page.title')}
      data-testid="review-panel"
    >
      <div className="rounded-2xl border border-neutral-200 bg-white/70 p-3 dark:border-(--hub-border) dark:bg-(--hub-panel)/60">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium">{t('review.mode.label')}</span>
          <div className="flex gap-1" role="group" aria-label={t('review.mode.label')}>
            {(['read', 'review'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                aria-pressed={state.mode === mode}
                onClick={() => save({ ...state, mode })}
                className={`min-h-11 rounded-xl px-3 text-sm ${
                  state.mode === mode
                    ? 'bg-neutral-100 font-medium text-secondary dark:bg-(--hub-panel)'
                    : 'text-tertiary hover:text-secondary'
                }`}
              >
                {t(mode === 'review' ? 'review.mode.review' : 'review.mode.read')}
              </button>
            ))}
          </div>
        </div>
        <p className="mt-2 text-xs text-tertiary">{t('review.mode.hint')}</p>
        {bannerKey(state.mode) && (
          <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">{t('review.banner.on')}</p>
        )}
        {/* The tool the mode refuses, named where the reader would look for it. */}
        {toolRefusal(state.mode, 'textEdit') && (
          <p className="mt-1 text-xs text-tertiary">{t('review.refusal.textEdit')}</p>
        )}
      </div>

      <div className="rounded-2xl border border-neutral-200 bg-white/70 p-3 dark:border-(--hub-border) dark:bg-(--hub-panel)/60">
        <h2 className="text-sm font-medium">{t('review.reviewer.add')}</h2>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={t('review.reviewer.name')}
            aria-label={t('review.reviewer.name')}
            className="min-h-11 w-full max-w-xs rounded-lg border border-neutral-300 bg-transparent px-2 text-sm dark:border-neutral-600"
          />
          <Button variant="secondary" size="sm" onClick={addReviewerName}>
            {t('review.reviewer.add')}
          </Button>
        </div>
        {state.reviewers.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-2">
            {state.reviewers.map((entry) => (
              <li
                key={entry.id}
                className="inline-flex items-center gap-1 rounded-full border border-neutral-300 px-2 py-1 text-xs dark:border-neutral-600"
              >
                <span
                  aria-hidden
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: `var(--review-${entry.color}, #999)` }}
                />
                {entry.name}
                <span className="text-tertiary">{t(colorLabelKey(entry.color))}</span>
              </li>
            ))}
          </ul>
        )}
        {notice && <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">{notice}</p>}
        {error && (
          <p role="alert" className="mt-2 text-xs text-danger-text">
            {t(error)}
          </p>
        )}
      </div>

      <div className="rounded-2xl border border-neutral-200 bg-white/70 p-3 dark:border-(--hub-border) dark:bg-(--hub-panel)/60">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-medium">{t('review.list.title')}</h2>
          <Button
            variant="secondary"
            size="sm"
            icon={<Download className="h-4 w-4" />}
            onClick={downloadSummary}
          >
            {t('review.summary.download')}
          </Button>
        </div>
        <div className="mt-2 flex flex-wrap gap-1">
          {(['all', ...REVIEW_STATUSES] as const).map((status) => (
            <button
              key={status}
              type="button"
              aria-pressed={filter === status}
              onClick={() => setFilter(status)}
              className={`min-h-11 rounded-xl px-3 text-xs ${
                filter === status
                  ? 'bg-neutral-100 font-medium text-secondary dark:bg-(--hub-panel)'
                  : 'text-tertiary hover:text-secondary'
              }`}
            >
              {status === 'all'
                ? t('review.status.all')
                : `${t(STATUS_LABEL[status])} ${t('review.status.count', { count: counts[status] })}`}
            </button>
          ))}
        </div>
        {shown.length === 0 ? (
          <p className="mt-3 text-sm text-tertiary">{t('review.pins.empty')}</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {shown.map((entry) => {
              const number =
                state.pins.pins.find((pin) => pin.annotationId === entry.id)?.number ?? 0
              return (
                <li
                  key={entry.id}
                  className="rounded-xl border border-neutral-200 p-2 dark:border-neutral-700"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-neutral-200 text-xs font-medium dark:bg-neutral-700">
                      {number}
                    </span>
                    <span className="min-w-0 flex-1 text-sm">{entry.quote}</span>
                    <label className="text-xs text-tertiary">
                      <span className="sr-only">{t('review.list.status')}</span>
                      <select
                        value={entry.status}
                        onChange={(event) =>
                          setStatus(entry.id, event.target.value as ReviewStatus)
                        }
                        className="min-h-11 rounded-lg border border-neutral-300 bg-transparent px-2 text-xs dark:border-neutral-600"
                      >
                        {REVIEW_STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {t(STATUS_LABEL[status])}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  {entry.note && <p className="mt-1 text-xs text-tertiary">{entry.note}</p>}
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <div className="rounded-2xl border border-neutral-200 bg-white/70 p-3 dark:border-(--hub-border) dark:bg-(--hub-panel)/60">
        <h2 className="text-sm font-medium">{t('review.compare.title')}</h2>
        <div className="mt-2 flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={saveVersion}>
            {t('review.compare.save')}
          </Button>
          <Button variant="secondary" size="sm" onClick={compareNow}>
            {t('review.compare.title')}
          </Button>
          {report && (
            <Button
              variant="secondary"
              size="sm"
              icon={<Download className="h-4 w-4" />}
              onClick={downloadCompare}
            >
              {t('review.compare.download')}
            </Button>
          )}
        </div>
        {report && (
          <p className="mt-2 text-xs text-tertiary">
            {t('review.compare.carried')}: {report.carried} · {t('review.compare.moved')}:{' '}
            {report.moved} · {t('review.compare.lost')}: {report.lost}
          </p>
        )}
      </div>

      <div className="rounded-2xl border border-neutral-200 bg-white/70 p-3 dark:border-(--hub-border) dark:bg-(--hub-panel)/60">
        <h2 className="text-sm font-medium">{t('review.due.title')}</h2>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <TemporalInput
            type="date"
            value={dueDate}
            onChange={(event) => setDueDate(event.target.value)}
            aria-label={t('review.due.set')}
            className="min-h-11 rounded-lg border border-neutral-300 bg-transparent px-2 text-sm dark:border-neutral-600"
          />
          <Button variant="secondary" size="sm" onClick={setDue}>
            {t('review.due.set')}
          </Button>
          {due && reviewer && (
            <Button variant="secondary" size="sm" onClick={finishMine}>
              {t('review.due.done')}
            </Button>
          )}
        </div>
        {due && dueDays !== null && (
          <p className="mt-2 text-xs text-tertiary">
            {t(dueLabelKey(dueDays), { count: Math.abs(dueDays) })}
            {dueInfo && ` · ${t('review.due.outstanding', { count: dueInfo.outstanding })}`}
            {dueInfo && !dueInfo.finished && ` · ${t('review.due.quiet')}`}
          </p>
        )}
      </div>
    </section>
  )
}
