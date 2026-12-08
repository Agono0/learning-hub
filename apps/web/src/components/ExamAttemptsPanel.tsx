'use client'

/**
 * Exam attempts on the course page (spec LMS-224 to LMS-226). Every attempt is listed, newest
 * first, with the best and the latest labelled. The attempt limit is stated before anyone starts,
 * a cooldown shows the time left in words, and each attempt can be reviewed question by question
 * for 90 days, with a removed question shown as removed. Course staff set the retake rules.
 *
 * The list is the reader's own attempts, with one exception worth knowing before changing it: a row
 * recorded before attempts carried a learner (migration 741) belongs to nobody, and the server returns
 * it only to the database's own account, marked `preLearner` (#3837). Another learner never sees it.
 * The label for those rows is not built yet: it needs a catalog sentence, so they render like any
 * other attempt until that copy exists.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { formatNumber, type Translator } from '@learning-hub/core/i18n/index'
import { retakeNoticeKey } from '@learning-hub/core/courses/exam-attempts'
import { Button, Panel } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'
import { currentNumerals } from '@/lib/format'

export interface AttemptRow {
  id: number
  score: number
  /** Null when the course states no pass mark: the row shows the score only. */
  passed: boolean | null
  takenAt: string
  label: 'best' | 'latest' | 'best_and_latest' | null
  reviewAvailable: boolean
}
export interface ReviewLineRow {
  index: number
  status: 'correct' | 'missed' | 'partial' | 'removed'
  fraction?: number
}
export interface ExamAttemptsData {
  hasExam: boolean
  passMark: number | null
  staff: boolean
  policy: { cooldownMinutes: number | null; maxAttempts: number | null }
  limitNotice: string
  retake: {
    allowed: boolean
    message?: string
    reason?: 'cooldown' | 'limit'
    limit?: number
    waitMs?: number
  }
  attempts: AttemptRow[]
}

/** What a delete would cost, from the server, before anything is removed (LMS-228). */
export interface DeletionPreviewRow {
  attemptId: number | null
  deleting: { id: number; score: number }[]
  bestBefore: number | null
  bestAfter: number | null
  losesBest: boolean
  remaining: number
  certificateIssued: boolean
}

/** The blocked-retake line in the reader's language; the server's English is the fallback. */
function retakeText(r: ExamAttemptsData['retake'], t: Translator): string {
  const n =
    r.reason === 'limit' && r.limit !== undefined
      ? retakeNoticeKey({ allowed: false, reason: 'limit', limit: r.limit, message: '' })
      : r.reason === 'cooldown' && r.waitMs !== undefined
        ? retakeNoticeKey({ allowed: false, reason: 'cooldown', waitMs: r.waitMs, message: '' })
        : null
  return n ? t.t(n.key, n.params) : (r.message ?? '')
}

const percent = (n: number, locale: string) =>
  formatNumber(n, locale, { style: 'percent', maximumFractionDigits: 0 }, currentNumerals())

export function AttemptList({
  attempts,
  passMark,
  t,
  onReview,
  onDelete,
}: {
  attempts: AttemptRow[]
  passMark: number | null
  t: Translator
  locale?: string
  onReview?: (id: number) => void
  /** Names the attempt to delete; the panel asks for the cost before anything goes (LMS-228). */
  onDelete?: (id: number) => void
}) {
  if (attempts.length === 0) return <p className="text-sm text-faint">{t.t('l9.exam.none')}</p>
  return (
    <ul className="space-y-2">
      {attempts.map((a) => (
        <li
          key={a.id}
          className="space-y-1 rounded-2xl border border-neutral-200 dark:border-white/10 p-3 text-sm"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="font-semibold">{percent(a.score, t.locale)}</span>
            <time className="text-xs text-faint" dateTime={a.takenAt}>
              {new Date(a.takenAt).toLocaleDateString(t.locale, { timeZone: 'UTC' })}
            </time>
          </div>
          <p className="text-xs text-faint">
            {passMark === null
              ? t.t('l9.exam.scoreOnly')
              : `${a.passed ? t.t('l9.exam.passed') : t.t('l9.exam.notPassed')} · ${t.t('l9.exam.passMark')} ${percent(passMark, t.locale)}`}
            {a.label ? ` · ${t.t(`l9.exam.label.${a.label}`)}` : ''}
          </p>
          {onReview && a.reviewAvailable ? (
            <button
              type="button"
              className="[@media(pointer:coarse)]:min-h-11 text-xs underline"
              onClick={() => onReview(a.id)}
            >
              {t.t('l9.exam.review')}
            </button>
          ) : a.reviewAvailable ? null : (
            <p className="text-xs text-faint">{t.t('l9.exam.reviewExpired')}</p>
          )}
          {onDelete ? (
            <button
              type="button"
              className="[@media(pointer:coarse)]:min-h-11 text-xs text-faint underline"
              onClick={() => onDelete(a.id)}
            >
              {t.t('l9.exam.delete')}
            </button>
          ) : null}
        </li>
      ))}
    </ul>
  )
}

export function ReviewList({
  lines,
  t,
}: {
  lines: ReviewLineRow[]
  t: Translator
  locale?: string
}) {
  return (
    <ol className="space-y-1 text-sm" data-testid="exam-review">
      {lines.map((l) => (
        <li key={l.index}>
          {t.t('l9.exam.question')} {l.index + 1}: {t.t(`l9.exam.status.${l.status}`)}
          {l.status === 'partial' && l.fraction !== undefined
            ? ` (${percent(l.fraction, t.locale)})`
            : ''}
        </li>
      ))}
    </ol>
  )
}

export function ExamAttemptsPanel({ courseId, locale }: { courseId: number; locale?: string }) {
  const t = useAppTranslator(locale)
  const [data, setData] = useState<ExamAttemptsData | null>(null)
  const [load, setLoad] = useState<'loading' | 'error' | 'ok'>('loading')
  const [lines, setLines] = useState<ReviewLineRow[] | null>(null)
  const [cooldown, setCooldown] = useState('')
  const [limit, setLimit] = useState('')
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [confirming, setConfirming] = useState<{
    attemptId: number | null
    preview: DeletionPreviewRow
  } | null>(null)
  const [undo, setUndo] = useState<{ ids: number[]; left: number } | null>(null)

  const refresh = useCallback(async () => {
    try {
      const res = await apiGet<ExamAttemptsData>(
        `/api/curriculum/exam-attempts?courseId=${courseId}`,
      )
      setData(res)
      setCooldown(res.policy.cooldownMinutes === null ? '' : String(res.policy.cooldownMinutes))
      setLimit(res.policy.maxAttempts === null ? '' : String(res.policy.maxAttempts))
      setLoad('ok')
    } catch {
      setLoad('error')
    }
  }, [courseId])

  useEffect(() => {
    setLoad('loading')
    void refresh()
  }, [refresh])

  const review = async (id: number) => {
    try {
      const res = await apiGet<{ lines: ReviewLineRow[] }>(
        `/api/curriculum/exam-attempts?courseId=${courseId}&attemptId=${id}`,
      )
      setLines(res.lines)
    } catch {
      setNote(t.t('l9.exam.err'))
    }
  }

  /** The cost of the delete, asked for before anything is removed (LMS-228). */
  const askDelete = async (attemptId: number | null) => {
    try {
      const tail = attemptId === null ? '' : `&attemptId=${attemptId}`
      const res = await apiGet<{ preview: DeletionPreviewRow }>(
        `/api/curriculum/exam-attempts?courseId=${courseId}&deletePreview=1${tail}`,
      )
      setConfirming({ attemptId, preview: res.preview })
    } catch {
      setNote(t.t('l9.exam.deleteFailed'))
    }
  }

  const doDelete = async () => {
    if (!confirming) return
    setBusy(true)
    try {
      const res = await apiSend<{ ids: number[]; undoUntil: number }>(
        '/api/curriculum/exam-attempts',
        'DELETE',
        { courseId, attemptId: confirming.attemptId },
      )
      setConfirming(null)
      setUndo({
        ids: res.ids,
        left: Math.max(1, Math.round((res.undoUntil - Date.now()) / 1_000)),
      })
      setNote(t.t('l9.exam.deleted'))
      await refresh()
    } catch {
      setNote(t.t('l9.exam.deleteFailed'))
    } finally {
      setBusy(false)
    }
  }

  const doUndo = async () => {
    if (!undo) return
    setBusy(true)
    try {
      await apiSend('/api/curriculum/exam-attempts', 'POST', {
        action: 'undoDelete',
        courseId,
        ids: undo.ids,
      })
      setUndo(null)
      setNote(t.t('l9.exam.undone'))
      await refresh()
    } catch {
      setUndo(null)
      setNote(t.t('l9.exam.deleteFailed'))
    } finally {
      setBusy(false)
    }
  }

  // The undo window counts down in the panel and then goes, whether or not anyone is looking.
  useEffect(() => {
    if (!undo) return
    if (undo.left <= 0) {
      setUndo(null)
      return
    }
    const timer = setTimeout(() => setUndo((u) => (u ? { ...u, left: u.left - 1 } : u)), 1_000)
    return () => clearTimeout(timer)
  }, [undo])

  const save = async () => {
    setBusy(true)
    try {
      await apiSend('/api/curriculum/exam-attempts', 'POST', {
        action: 'setRules',
        courseId,
        cooldownMinutes: cooldown.trim() === '' ? null : Number(cooldown),
        maxAttempts: limit.trim() === '' ? null : Number(limit),
      })
      setNote(t.t('l9.exam.saved'))
      await refresh()
    } catch {
      setNote(t.t('l9.exam.err'))
    } finally {
      setBusy(false)
    }
  }

  if (load === 'ok' && data && !data.hasExam) return null
  const field =
    '[@media(pointer:coarse)]:min-h-11 w-28 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current'

  return (
    <Panel className="space-y-4 rounded-3xl" dir={t.dir} data-testid="exam-attempts">
      <div className="space-y-1">
        <h2 className="text-base font-semibold">{t.t('l9.exam.title')}</h2>
        {data ? (
          <p className="text-xs text-faint">
            {data.policy.maxAttempts === null
              ? t.t('l9.exam.limit.none')
              : t.t('l9.exam.limit.some', { n: data.policy.maxAttempts })}
          </p>
        ) : null}
      </div>
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-faint">
        {note}
      </p>
      {undo ? (
        <div className="flex flex-wrap items-center gap-2 text-xs" data-testid="exam-delete-undo">
          <span className="text-faint">{t.t('l9.exam.deleteUndoHint')}</span>
          <span className="font-semibold">
            {formatNumber(undo.left, t.locale, undefined, currentNumerals())}
          </span>
          <button
            type="button"
            className="[@media(pointer:coarse)]:min-h-11 underline"
            onClick={() => void doUndo()}
            disabled={busy}
          >
            {t.t('l9.exam.undo')}
          </button>
        </div>
      ) : null}
      {load === 'loading' ? (
        <p role="status" className="text-sm text-faint">
          {t.t('l9.exam.loading')}
        </p>
      ) : load === 'error' || !data ? (
        <p role="alert" className="text-sm text-faint">
          {t.t('l9.exam.loadError')}
        </p>
      ) : (
        <>
          {!data.retake.allowed && data.retake.message ? (
            <p className="text-sm" data-testid="exam-retake-blocked">
              {retakeText(data.retake, t)}
            </p>
          ) : null}
          {confirming ? (
            <div
              className="space-y-2 rounded-2xl border border-neutral-200 dark:border-white/10 p-3 text-sm"
              data-testid="exam-delete-confirm"
            >
              <p className="font-semibold">
                {confirming.attemptId === null
                  ? t.t('l9.exam.deleteAllConfirm')
                  : t.t('l9.exam.deleteConfirm')}
              </p>
              <p className="text-xs text-faint">
                {confirming.preview.losesBest && confirming.preview.bestBefore !== null
                  ? t.t('l9.exam.deleteLosesBest', {
                      score: percent(confirming.preview.bestBefore, t.locale),
                    })
                  : confirming.preview.bestAfter !== null
                    ? t.t('l9.exam.deleteKeepsBest', {
                        score: percent(confirming.preview.bestAfter, t.locale),
                      })
                    : null}
              </p>
              {confirming.preview.remaining === 0 ? (
                <p className="text-xs text-faint">{t.t('l9.exam.deleteNoneLeft')}</p>
              ) : null}
              {confirming.preview.certificateIssued ? (
                <p className="text-xs text-faint">{t.t('l9.exam.deleteCertificateSafe')}</p>
              ) : null}
              <div className="flex flex-wrap gap-2">
                <Button type="button" onClick={() => void doDelete()} disabled={busy}>
                  {t.t('l9.exam.deleteYes')}
                </Button>
                <Button type="button" onClick={() => setConfirming(null)} disabled={busy}>
                  {t.t('l9.exam.deleteCancel')}
                </Button>
              </div>
            </div>
          ) : null}
          <AttemptList
            attempts={data.attempts}
            passMark={data.passMark}
            t={t}
            locale={locale}
            onReview={(id) => void review(id)}
            onDelete={(id) => void askDelete(id)}
          />
          {data.attempts.length > 0 && !confirming ? (
            <button
              type="button"
              className="[@media(pointer:coarse)]:min-h-11 text-xs text-faint underline"
              onClick={() => void askDelete(null)}
            >
              {t.t('l9.exam.deleteAll')}
            </button>
          ) : null}
          {lines ? <ReviewList lines={lines} t={t} locale={locale} /> : null}
          {data.staff ? (
            <form
              className="space-y-2"
              onSubmit={(e) => {
                e.preventDefault()
                void save()
              }}
            >
              <label className="flex flex-wrap items-center gap-2 text-xs text-faint">
                {t.t('l9.exam.cooldownLabel')}
                <input
                  type="number"
                  min={1}
                  value={cooldown}
                  onChange={(e) => setCooldown(e.target.value)}
                  className={field}
                />
              </label>
              <label className="flex flex-wrap items-center gap-2 text-xs text-faint">
                {t.t('l9.exam.limitLabel')}
                <input
                  type="number"
                  min={1}
                  value={limit}
                  onChange={(e) => setLimit(e.target.value)}
                  className={field}
                />
              </label>
              <p className="text-xs text-faint">{t.t('l9.exam.rulesHint')}</p>
              <Button type="submit" disabled={busy}>
                {t.t('l9.exam.save')}
              </Button>
            </form>
          ) : null}
        </>
      )}
    </Panel>
  )
}
