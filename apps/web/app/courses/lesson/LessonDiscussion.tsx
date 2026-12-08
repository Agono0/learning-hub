'use client'

/**
 * The questions under a lesson (spec 20.9, LMS-100 to LMS-103).
 *
 * A learner reads the threads on this lesson, asks, answers, marks the answer that helped, reports
 * something, and deletes their own question. A teacher of the course sees the same threads plus the
 * unanswered queue and the open reports, and can remove an item with a reason.
 *
 * The panel decides nothing about access: the server sends the viewer's own facts and every action
 * is checked again there. What the panel does decide is what to *offer*, from the same facts, so a
 * learner is not shown a control that would be refused.
 *
 * Arabic: the panel takes its direction from the translator, user text carries `dir="auto"` so a
 * question written in English inside an Arabic page keeps its own direction, and every interpolated
 * value goes through `t()`'s isolation so a Latin lesson name or account id lands in place rather
 * than dragging the punctuation of the sentence with it.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import type { ZodType } from 'zod'
import {
  ANONYMOUS_LINE,
  QUESTION_MAX,
  REASON_TEXT,
  REMOVED_LINE,
  placeholder,
  similarOpen,
  type Reason,
} from '@learning-hub/core/discussion'
import { Badge, Button, Callout, EmptyState, Panel, TextArea, TextField } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useReadResult } from '@/lib/read-state'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import '../courses-lane-catalogs'

interface AnswerRow {
  id: string
  body: string
  teacher: boolean
  accepted: boolean
  at: number
  editedAt: number | null
  removed: boolean
  removalReason: Reason | null
  removalId: string | null
  authorId: string
}

interface QuestionRow {
  id: string
  lessonId: string
  blockId: string | null
  removed: boolean
  body: string | null
  askedBy: 'learner' | string
  anonymous: boolean
  at: number
  editedAt: number | null
  removalReason: Reason | null
  removalId: string | null
  mine: boolean
  answers: AnswerRow[]
  acceptedAnswerId: string | null
}

interface QueueRow {
  questionId: string
  lessonId: string
  waitedDays: number
  answers: number
}

interface ReportRow {
  id: string
  itemId: string
  itemKind: 'question' | 'answer'
  reporterId: string
  reason: Reason | null
  at: number
  resolvedAt: number | null
}

interface DiscussionPayload {
  ok: true
  viewer: { actorId: string; teacher: boolean; enrolled: boolean }
  questions: QuestionRow[]
  count: number
  showsSearch: boolean
  unanswered: QueueRow[] | null
  reports: ReportRow[] | null
  appeals: { id: string; removalId: string; askedAt: number; state: string }[] | null
}

/**
 * The payload is checked at the boundary (rule 5: zod at every boundary) because a 200 is not a
 * promise about its body. `apiGet<T>` is a type assertion, and the first render below dereferences
 * `viewer` and maps `questions`, so one missing field threw inside the lesson page and blanked the
 * whole screen instead of landing on this panel's own error line.
 *
 * Only the fields the panel reads unconditionally are modelled. The row shapes inside the arrays
 * are not: the defect this closes is the top-level dereference, and a row contract that drifts is a
 * different failure with a different fix.
 *
 * The annotation names the shape it checks. While it said `Record<string, unknown>` the parsed
 * `viewer` reached the state setter as `unknown` - the check ran, and the compiler could not see
 * that it had, so the panel's own payload type was the only thing asserting it.
 */
/** What the schema checks: the fields the panel reads unconditionally, with the viewer's own shape. */
interface DiscussionPayloadShape {
  ok: true
  viewer: { actorId: string; teacher: boolean; enrolled: boolean }
  questions: unknown[]
  count: number
  showsSearch: boolean
  unanswered: unknown[] | null
  reports: unknown[] | null
  appeals: unknown[] | null
}
let payloadSchemaPromise: Promise<ZodType<DiscussionPayloadShape>> | null = null
/** Built on first use: `zod` is heavy and this panel renders before a payload comes back. */
function discussionPayloadSchema(): Promise<ZodType<DiscussionPayloadShape>> {
  payloadSchemaPromise ??= import('zod').then(({ z }) =>
    z.object({
      ok: z.literal(true),
      viewer: z.object({ actorId: z.string(), teacher: z.boolean(), enrolled: z.boolean() }),
      questions: z.array(z.unknown()),
      count: z.number(),
      showsSearch: z.boolean(),
      unanswered: z.array(z.unknown()).nullable(),
      reports: z.array(z.unknown()).nullable(),
      appeals: z.array(z.unknown()).nullable(),
    }),
  )
  return payloadSchemaPromise
}

interface SearchHit {
  questionId: string
  lessonId: string
  question: string
  askedBy: 'learner' | string
  acceptedPreview: string | null
}

// Tap targets: the row actions are text links, so the hit area has to be grown by hand.
const ACTION =
  'inline-flex min-h-11 items-center rounded px-2 underline decoration-1 underline-offset-4'

const REASONS_ORDER: Reason[] = [
  'off-topic',
  'harassment',
  'quiz-answers',
  'personal-data',
  'other',
]

/** The refusal code the API sent, or nothing when it was not a refusal the panel knows. */
function errorCodeOf(err: unknown): string | undefined {
  return (err as { detail?: { code?: string } })?.detail?.code
}

/**
 * A refusal code as a message key. Written as a switch of literals rather than a template, so the
 * surface-lane check can see every key this file can ask for.
 */
export function discussionErrorKey(code: string | undefined): string {
  switch (code) {
    case 'too-long':
      return 'lmsd.err.too-long'
    case 'not-enrolled':
      return 'lmsd.err.not-enrolled'
    case 'window-closed':
      return 'lmsd.err.window-closed'
    case 'no-power':
      return 'lmsd.err.no-power'
    case 'already-reported':
      return 'lmsd.err.already-reported'
    case 'already-appealed':
      return 'lmsd.err.already-appealed'
    case 'too-late':
      return 'lmsd.err.too-late'
    case 'not-found':
      return 'lmsd.err.not-found'
    case 'wrong-course':
      return 'lmsd.err.wrong-course'
    case 'removed-question':
      return 'lmsd.err.removed-question'
    case 'unknown-question':
      return 'lmsd.err.unknown-question'
    case 'unknown-lesson':
      return 'lmsd.err.unknown-lesson'
    case 'not-yours':
      return 'lmsd.err.not-yours'
    case 'already-removed':
      return 'lmsd.err.already-removed'
    case 'not-a-teacher-of-this-course':
      return 'lmsd.err.not-a-teacher-of-this-course'
    default:
      return 'lmsd.err.generic'
  }
}

/** The placeholder a removed item leaves, in the reader's language. */
function placeholderLine(reason: Reason, locale: string): string {
  return placeholder(
    { itemId: '', itemKind: 'question', courseId: '', reason, actorId: '', at: 0 },
    locale === 'ar' ? 'ar' : 'en',
  )
}

/** One date, in the reader's locale, from a millisecond stamp. */
function when(at: number, locale: string): string {
  try {
    return new Date(at).toLocaleDateString(locale, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  } catch {
    return new Date(at).toISOString().slice(0, 10)
  }
}

export function LessonDiscussion({
  courseId,
  lessonId,
  locale,
}: {
  courseId: number
  lessonId: number
  locale?: string
}) {
  const t = useAppTranslator(locale)
  const dir = t.dir
  const [data, setData] = useState<DiscussionPayload | null>(null)
  const [load, setLoad] = useState<'loading' | 'error' | 'ok'>('loading')
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const refresh = useCallback(async () => {
    try {
      const res = await apiGet<DiscussionPayload>(
        `/api/curriculum/discussion?courseId=${courseId}&lessonId=${lessonId}`,
      )
      const schema = await discussionPayloadSchema()
      const parsed = schema.safeParse(res)
      if (!parsed.success) {
        // A payload the panel cannot read is a failed load, not an empty discussion: the error line
        // says something failed, and the lesson around this panel keeps rendering.
        setLoad('error')
        return
      }
      setData({ ...res, viewer: parsed.data.viewer })
      setLoad('ok')
    } catch {
      setLoad('error')
    }
  }, [courseId, lessonId])

  useEffect(() => {
    setLoad('loading')
    void refresh()
  }, [refresh])

  const act = useCallback(
    async (payload: Record<string, unknown>, doneKey: string) => {
      setBusy(true)
      setNote(null)
      try {
        await apiSend('/api/curriculum/discussion', 'POST', { ...payload, courseId })
        setNote(t.t(doneKey))
        await refresh()
      } catch (err) {
        setNote(t.t(discussionErrorKey(errorCodeOf(err))))
      } finally {
        setBusy(false)
      }
    },
    [courseId, refresh, t],
  )

  const actModerate = useCallback(
    async (payload: Record<string, unknown>, doneKey: string) => {
      setBusy(true)
      setNote(null)
      try {
        await apiSend('/api/curriculum/discussion/moderate', 'POST', { ...payload, courseId })
        setNote(t.t(doneKey))
        await refresh()
      } catch (err) {
        setNote(t.t(discussionErrorKey(errorCodeOf(err))))
      } finally {
        setBusy(false)
      }
    },
    [courseId, refresh, t],
  )

  if (load === 'loading') {
    return (
      <Panel dir={dir} data-testid="lesson-discussion">
        <p role="status" className="text-sm text-faint">
          {t.t('lmsd.loading')}
        </p>
      </Panel>
    )
  }
  if (load === 'error' || !data) {
    return (
      <Panel dir={dir} data-testid="lesson-discussion">
        <Callout tone="danger">{t.t('lmsd.error')}</Callout>
      </Panel>
    )
  }

  const { viewer } = data
  return (
    <Panel dir={dir} className="space-y-5" data-testid="lesson-discussion">
      <header className="space-y-1">
        <h2 className="text-base font-semibold">{t.t('lmsd.title')}</h2>
        <p className="text-xs text-faint">{t.t('lmsd.intro')}</p>
      </header>

      <p role="status" aria-live="polite" className="min-h-5 text-sm text-faint">
        {note}
      </p>

      {viewer.enrolled ? (
        <Composer
          t={t}
          busy={busy}
          questions={data.questions}
          onAsk={(body, anonymous) =>
            void act({ action: 'ask', lessonId, body, anonymous }, 'lmsd.asked')
          }
        />
      ) : (
        <p className="text-sm text-faint">{t.t('lmsd.askNeedsEnrolment')}</p>
      )}

      {data.showsSearch ? <SearchBox t={t} courseId={courseId} /> : null}

      {data.questions.length === 0 ? (
        <EmptyState title={t.t('lmsd.empty')} />
      ) : (
        <ul className="space-y-4">
          {data.questions.map((q) => (
            <Thread
              key={q.id}
              q={q}
              t={t}
              locale={t.locale}
              viewer={viewer}
              busy={busy}
              onAnswer={(body) =>
                void act({ action: 'answer', questionId: q.id, body }, 'lmsd.answered')
              }
              onAccept={(answerId) =>
                void act({ action: 'accept', questionId: q.id, answerId }, 'lmsd.accepted')
              }
              onRemoveOwn={() =>
                void act({ action: 'remove-own', questionId: q.id }, 'lmsd.removed')
              }
              onReport={(itemId, itemKind) =>
                void act({ action: 'report', itemId, itemKind }, 'lmsd.reported')
              }
              onAppeal={(removalId) => void act({ action: 'appeal', removalId }, 'lmsd.appealed')}
              onRemove={(itemId, itemKind, reason) =>
                void actModerate({ action: 'remove', itemId, itemKind, reason }, 'lmsd.moderated')
              }
            />
          ))}
        </ul>
      )}

      {viewer.teacher && data.unanswered ? (
        <ModeratorQueue
          t={t}
          locale={t.locale}
          rows={data.unanswered}
          reports={data.reports ?? []}
          onResolveReport={(reportId) =>
            void actModerate({ action: 'resolve-report', reportId }, 'lmsd.reportResolved')
          }
        />
      ) : null}
    </Panel>
  )
}

function Composer({
  t,
  busy,
  questions,
  onAsk,
}: {
  t: ReturnType<typeof useAppTranslator>
  busy: boolean
  questions: QuestionRow[]
  onAsk: (body: string, anonymous: boolean) => void
}) {
  const [body, setBody] = useState('')
  const [anonymous, setAnonymous] = useState(false)
  const similar = useMemo(
    () =>
      body.trim().length < 12
        ? []
        : similarOpen({
            body,
            lessonId: 'this',
            questions: questions
              .filter((q) => !q.removed && q.body !== null)
              .map((q) => ({
                id: q.id,
                courseId: 'this',
                lessonId: 'this',
                authorId: q.askedBy === 'learner' ? 'learner' : q.askedBy,
                body: q.body ?? '',
                anonymous: q.anonymous,
                at: q.at,
              })),
          }),
    [body, questions],
  )
  const tooLong = body.length > QUESTION_MAX
  return (
    <form
      className="space-y-2 rounded-2xl border border-neutral-200 dark:border-white/10 p-3"
      onSubmit={(e) => {
        e.preventDefault()
        if (body.trim() === '' || tooLong) return
        onAsk(body, anonymous)
        setBody('')
        setAnonymous(false)
      }}
    >
      <TextArea
        label={t.t('lmsd.ask.label')}
        hint={`${body.length} / ${QUESTION_MAX}`}
        value={body}
        maxLength={QUESTION_MAX + 50}
        onChange={(e) => setBody(e.target.value)}
        error={tooLong ? t.t('lmsd.err.too-long') : undefined}
      />
      <label className="flex items-start gap-2 text-xs text-faint py-0.5 [@media(pointer:coarse)]:min-h-11">
        <input
          type="checkbox"
          className="mt-0.5"
          checked={anonymous}
          onChange={(e) => setAnonymous(e.target.checked)}
        />
        <span>
          {t.t('lmsd.ask.anonymous')}
          <span className="block text-tertiary">
            {ANONYMOUS_LINE[t.locale === 'ar' ? 'ar' : 'en']}
          </span>
        </span>
      </label>
      {similar.length > 0 ? (
        <div className="rounded-xl bg-neutral-50 p-2 text-xs dark:bg-(--hub-panel)">
          <p className="font-medium">{t.t('lmsd.ask.similar')}</p>
          <ul className="mt-1 space-y-1">
            {similar.slice(0, 3).map((q) => (
              <li key={q.id} dir="auto" className="text-secondary">
                {q.body}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <Button type="submit" disabled={busy || body.trim() === '' || tooLong}>
        {t.t('lmsd.ask.button')}
      </Button>
    </form>
  )
}

export function SearchBox({
  t,
  courseId,
}: {
  t: ReturnType<typeof useAppTranslator>
  courseId: number
}) {
  const [query, setQuery] = useState('')
  // A search that failed is not a search that found nothing: the catch used to write `[]`, so a
  // rejected request drew "no results" for a query that never ran (#2995). `submitted` is the
  // read's key, and its counter is what makes the same words searchable twice.
  const [submitted, setSubmitted] = useState<{ q: string; n: number } | null>(null)
  const search = useReadResult(
    () =>
      apiGet<{ hits: SearchHit[]; mode: 'fts5' | 'scan' }>(
        `/api/curriculum/discussion/search?courseId=${courseId}&q=${encodeURIComponent(submitted?.q ?? '')}`,
      ),
    submitted === null ? '' : `${submitted.q}#${submitted.n}`,
    { enabled: submitted !== null },
  )
  const busy = search.state.status === 'loading'
  const hits = search.state.status === 'ready' ? search.state.data.hits : null
  const mode = search.state.status === 'ready' ? search.state.data.mode : 'fts5'

  const run = () => {
    const q = query.trim()
    if (q === '') return
    setSubmitted((prev) => ({ q, n: (prev?.n ?? 0) + 1 }))
  }

  return (
    <div className="space-y-2">
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          run()
        }}
      >
        <TextField
          className="min-w-40 flex-1"
          label={t.t('lmsd.search.label')}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <Button type="submit" variant="ghost" disabled={busy || query.trim() === ''}>
          {t.t('lmsd.search.button')}
        </Button>
      </form>
      <p className="text-xs text-tertiary">{t.t('lmsd.search.delay')}</p>
      {search.state.status === 'failed' ? (
        <LocalizedLoadFailure
          error={search.state.error}
          what={t.t('lmsd.search.label')}
          onRetry={search.reload}
        />
      ) : hits !== null ? (
        hits.length === 0 ? (
          <p className="text-sm text-faint">{t.t('lmsd.search.empty')}</p>
        ) : (
          <ul className="space-y-2">
            {hits.map((h) => (
              <li
                key={h.questionId}
                className="rounded-xl border border-neutral-200 dark:border-white/10 p-2"
              >
                <p dir="auto" className="text-sm">
                  {h.question}
                </p>
                <p className="text-xs text-faint">
                  {t.t('lmsd.search.lesson', { id: h.lessonId })}
                  {h.acceptedPreview
                    ? ` · ${h.acceptedPreview}`
                    : ` · ${t.t('lmsd.search.noAccepted')}`}
                </p>
              </li>
            ))}
          </ul>
        )
      ) : null}
      {hits !== null && mode === 'scan' ? (
        <p className="text-xs text-tertiary">{t.t('lmsd.search.scan')}</p>
      ) : null}
    </div>
  )
}

function Thread({
  q,
  t,
  locale,
  viewer,
  busy,
  onAnswer,
  onAccept,
  onRemoveOwn,
  onReport,
  onAppeal,
  onRemove,
}: {
  q: QuestionRow
  t: ReturnType<typeof useAppTranslator>
  locale: string
  viewer: DiscussionPayload['viewer']
  busy: boolean
  onAnswer: (body: string) => void
  onAccept: (answerId: string) => void
  onRemoveOwn: () => void
  onReport: (itemId: string, itemKind: 'question' | 'answer') => void
  onAppeal: (removalId: string) => void
  onRemove: (itemId: string, itemKind: 'question' | 'answer', reason: Reason) => void
}) {
  const [answer, setAnswer] = useState('')
  const [reason, setReason] = useState<Reason>('off-topic')
  const canModerate = viewer.teacher
  const askerLabel = q.askedBy === 'learner' ? t.t('lmsd.askedBy.learner') : q.askedBy

  return (
    <li className="space-y-2 rounded-2xl border border-neutral-200 dark:border-white/10 p-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-xs text-faint">
          <bdi dir="auto">{askerLabel}</bdi>
          {q.anonymous ? ` · ${t.t('lmsd.anonymous')}` : ''}
          {` · ${when(q.at, locale)}`}
          {q.editedAt !== null ? ` · ${t.t('lmsd.edited')}` : ''}
        </p>
        <p className="text-xs text-tertiary">
          {t.t('lmsd.lessonLabel', { id: q.lessonId })}
          {q.blockId ? ` · ${t.t('lmsd.blockLabel', { id: q.blockId })}` : ''}
        </p>
      </div>

      {q.removed ? (
        <p className="text-sm text-faint">
          {q.removalReason
            ? placeholderLine(q.removalReason, t.locale)
            : REMOVED_LINE[t.locale === 'ar' ? 'ar' : 'en']}
        </p>
      ) : (
        <p dir="auto" className="whitespace-pre-line text-sm">
          {q.body}
        </p>
      )}

      {!q.removed && q.answers.length > 0 ? (
        <ul className="space-y-2">
          {q.answers.map((a) => (
            <li
              key={a.id}
              className="rounded-xl bg-neutral-50 p-2 dark:bg-(--hub-panel)"
              data-accepted={a.accepted ? 'true' : undefined}
            >
              <div className="flex flex-wrap items-center gap-1.5">
                {a.accepted ? <Badge tone="success">{t.t('lmsd.badge.accepted')}</Badge> : null}
                {a.teacher ? <Badge tone="accent">{t.t('lmsd.badge.teacher')}</Badge> : null}
                <span className="text-xs text-faint">{when(a.at, locale)}</span>
                {a.editedAt !== null ? (
                  <span className="text-xs text-faint">· {t.t('lmsd.edited')}</span>
                ) : null}
              </div>
              {a.removed ? (
                <p className="mt-1 text-sm text-faint">
                  {a.removalReason
                    ? placeholderLine(a.removalReason, t.locale)
                    : REMOVED_LINE[t.locale === 'ar' ? 'ar' : 'en']}
                </p>
              ) : (
                <p dir="auto" className="mt-1 whitespace-pre-line text-sm">
                  {a.body}
                </p>
              )}
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                {!a.removed && !a.accepted && (viewer.teacher || q.mine) ? (
                  <button
                    type="button"
                    className={ACTION}
                    disabled={busy}
                    onClick={() => onAccept(a.id)}
                  >
                    {t.t('lmsd.action.accept')}
                  </button>
                ) : null}
                {!a.removed ? (
                  <button
                    type="button"
                    className={ACTION}
                    disabled={busy}
                    onClick={() => onReport(a.id, 'answer')}
                  >
                    {t.t('lmsd.action.report')}
                  </button>
                ) : null}
                {a.removed && a.removalId && viewer.teacher === false ? (
                  <button
                    type="button"
                    className={ACTION}
                    disabled={busy}
                    onClick={() => onAppeal(a.removalId!)}
                  >
                    {t.t('lmsd.action.appeal')}
                  </button>
                ) : null}
                {canModerate && !a.removed ? (
                  <span className="flex min-w-0 flex-wrap items-center gap-1">
                    <select
                      aria-label={t.t('lmsd.action.reason')}
                      className="min-h-11 min-w-0 max-w-full rounded border border-neutral-200 dark:border-white/10 bg-transparent px-2 py-1"
                      value={reason}
                      onChange={(e) => setReason(e.target.value as Reason)}
                    >
                      {REASONS_ORDER.map((r) => (
                        <option key={r} value={r}>
                          {REASON_TEXT[t.locale === 'ar' ? 'ar' : 'en'][r]}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className={ACTION}
                      disabled={busy}
                      onClick={() => onRemove(a.id, 'answer', reason)}
                    >
                      {t.t('lmsd.action.remove')}
                    </button>
                  </span>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="flex flex-wrap items-center gap-2 text-xs">
        {!q.removed ? (
          <button
            type="button"
            className={ACTION}
            disabled={busy}
            onClick={() => onReport(q.id, 'question')}
          >
            {t.t('lmsd.action.report')}
          </button>
        ) : null}
        {q.mine && !q.removed ? (
          <button type="button" className={ACTION} disabled={busy} onClick={onRemoveOwn}>
            {t.t('lmsd.action.removeOwn')}
          </button>
        ) : null}
        {q.removed && q.removalId && q.mine ? (
          <button
            type="button"
            className={ACTION}
            disabled={busy}
            onClick={() => onAppeal(q.removalId!)}
          >
            {t.t('lmsd.action.appeal')}
          </button>
        ) : null}
        {canModerate && !q.removed ? (
          <span className="flex min-w-0 flex-wrap items-center gap-1">
            <select
              aria-label={t.t('lmsd.action.reason')}
              className="min-h-11 min-w-0 max-w-full rounded border border-neutral-200 dark:border-white/10 bg-transparent px-2 py-1"
              value={reason}
              onChange={(e) => setReason(e.target.value as Reason)}
            >
              {REASONS_ORDER.map((r) => (
                <option key={r} value={r}>
                  {REASON_TEXT[t.locale === 'ar' ? 'ar' : 'en'][r]}
                </option>
              ))}
            </select>
            <button
              type="button"
              className={ACTION}
              disabled={busy}
              onClick={() => onRemove(q.id, 'question', reason)}
            >
              {t.t('lmsd.action.remove')}
            </button>
          </span>
        ) : null}
      </div>

      {!q.removed ? (
        <form
          className="space-y-1"
          onSubmit={(e) => {
            e.preventDefault()
            if (answer.trim() === '') return
            onAnswer(answer)
            setAnswer('')
          }}
        >
          <TextArea
            label={t.t('lmsd.answer.label')}
            value={answer}
            maxLength={2000}
            onChange={(e) => setAnswer(e.target.value)}
          />
          <Button type="submit" variant="ghost" disabled={busy || answer.trim() === ''}>
            {t.t('lmsd.answer.button')}
          </Button>
        </form>
      ) : null}
    </li>
  )
}

function ModeratorQueue({
  t,
  locale,
  rows,
  reports,
  onResolveReport,
}: {
  t: ReturnType<typeof useAppTranslator>
  locale: string
  rows: QueueRow[]
  reports: ReportRow[]
  onResolveReport: (reportId: string) => void
}) {
  return (
    <section
      className="space-y-3 rounded-2xl border border-neutral-200 dark:border-white/10 p-3"
      data-testid="discussion-moderator"
    >
      <div>
        <h3 className="text-sm font-semibold">{t.t('lmsd.queue.title')}</h3>
        <p className="text-xs text-faint">{t.t('lmsd.queue.intro')}</p>
      </div>
      {rows.length === 0 ? (
        <p className="text-sm text-faint">{t.t('lmsd.queue.empty')}</p>
      ) : (
        <ul className="space-y-1 text-sm">
          {rows.map((r) => (
            <li key={r.questionId} className="flex flex-wrap items-baseline justify-between gap-2">
              <span dir="auto">{t.t('lmsd.lessonLabel', { id: r.lessonId })}</span>
              <span className="text-xs text-faint">
                {t.t('lmsd.queue.waited', { days: r.waitedDays, answers: r.answers })}
              </span>
            </li>
          ))}
        </ul>
      )}
      <div className="space-y-2">
        <h3 className="text-sm font-semibold">{t.t('lmsd.reports.title')}</h3>
        {reports.length === 0 ? (
          <p className="text-sm text-faint">{t.t('lmsd.reports.empty')}</p>
        ) : (
          <ul className="space-y-1 text-sm">
            {reports.map((r) => (
              <li key={r.id} className="flex flex-wrap items-baseline justify-between gap-2">
                <span dir="auto">
                  {r.itemKind === 'question'
                    ? t.t('lmsd.reports.question')
                    : t.t('lmsd.reports.answer')}
                  {r.reason ? ` · ${REASON_TEXT[t.locale === 'ar' ? 'ar' : 'en'][r.reason]}` : ''}
                </span>
                <span className="flex items-center gap-2 text-xs text-faint">
                  {when(r.at, locale)}
                  <button type="button" className={ACTION} onClick={() => onResolveReport(r.id)}>
                    {t.t('lmsd.reports.resolve')}
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

export default LessonDiscussion
