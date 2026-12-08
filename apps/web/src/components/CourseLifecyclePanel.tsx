'use client'

/**
 * Retiring, copying and skipping (spec LMS-176 to LMS-179). A teacher retires a course with a
 * reason, un-retires it, or copies it into a draft that states what comes across and what does not.
 * A learner sees the retired line on a direct link and can skip a retired course in a track.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { COURSE_LANGUAGE_TAGS as LANGUAGE_TAGS } from '@learning-hub/core/courses'
import { Button, Panel } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'

export interface Lifecycle {
  courseId: string
  retiredAt: number | null
  retiredReason: string | null
  retiredBy: string | null
}

export interface CopyPlan {
  sourceId: string
  title: string
  slug: string
  state: string
  copiedFromId: string
  brings: readonly string[]
  leaves: readonly string[]
  line: string
}

export interface WorkspaceRow {
  courseId: string
  title: string
  state: 'draft' | 'active' | 'retired'
  learnerCount: number
  copies: number
  retiredAt: number | null
  retiredBy: string | null
  lastChangeAt: number
  actions: string[]
}

export interface CourseRecordCounts {
  units?: number
  lessons?: number
  cards?: number
  certificates: number
  submissions: number
  examAttempts: number
  learners: number
}

export interface LimitLine {
  key: string
  does: string
}

export interface LearnerView {
  keepsAccess: boolean
  readOnly: boolean
  canSubmit: boolean
  extensionWins: boolean
  certificateValid: boolean
  lineKey: string
  noticeKey: string
}

export interface TrackCourseRow {
  courseId: string
  title: string
  position: number
  marker: 'retired' | null
  skipped?: boolean
  lifecycle: Lifecycle
}

const REASONS = ['replaced', 'outdated', 'seasonal', 'merged', 'other'] as const

/** The limits the app states on the settings page, one line each (LMS-183). */
export function LimitList({
  operations,
  locale,
}: {
  operations: readonly LimitLine[]
  locale?: string
}) {
  const t = useAppTranslator(locale)
  if (operations.length === 0) {
    return (
      <p role="status" className="text-xs text-faint">
        {t.t('l9.del.none')}
      </p>
    )
  }
  return (
    <ul className="space-y-1" dir={t.dir}>
      {operations.map((op) => (
        <li
          key={op.key}
          className="rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-2 text-xs"
        >
          <p>{t.t(op.key)}</p>
          <p className="text-faint">{t.t(op.does)}</p>
        </li>
      ))}
    </ul>
  )
}

/** One plain line for a refusal. */
export function lifecycleErrorKey(code: unknown): string {
  if (code === 'reason_required') return 'l9.life.err.reason'
  if (code === 'already_retired') return 'l9.life.err.already'
  if (code === 'not_retired') return 'l9.life.err.not'
  return 'l9.life.err.generic'
}

/** The retired line a direct link shows, with the reason in words. */
export function RetiredLine({ lifecycle, locale }: { lifecycle: Lifecycle; locale?: string }) {
  const t = useAppTranslator(locale)
  if (lifecycle.retiredAt === null) return null
  return (
    <p className="text-sm text-faint" data-testid="retired-line">
      {t.t('l9.life.retired')}{' '}
      {lifecycle.retiredReason ? t.t(`l9.life.reason.${lifecycle.retiredReason}`) : ''}
    </p>
  )
}

const field =
  'w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur'

export function CourseLifecyclePanel({
  courseId,
  trackId = null,
  userId = null,
  locale: requestedLocale,
}: {
  courseId: number | null
  trackId?: number | null
  userId?: string | null
  locale?: string
}) {
  const t = useAppTranslator(requestedLocale)
  const locale = t.locale
  /**
   * Privileged course changes need a verified owner. This build has no account flow, so the server
   * refuses them (see the course-lifecycle route) and the panel offers none of them. Publishing a
   * draft stays available: it is the supported activation path and it carries the language guard.
   */
  const canManage = false
  const canPublish = true
  const [lifecycle, setLifecycle] = useState<Lifecycle | null>(null)
  const [plan, setPlan] = useState<CopyPlan | null>(null)
  const [courses, setCourses] = useState<TrackCourseRow[]>([])
  const [workspace, setWorkspace] = useState<{
    rows: WorkspaceRow[]
    counts: Record<string, number>
    refreshedAt: number
  } | null>(null)
  const [learner, setLearner] = useState<LearnerView | null>(null)
  const [records, setRecords] = useState<CourseRecordCounts | null>(null)
  const [operations, setOperations] = useState<LimitLine[]>([])
  const [deleteStage, setDeleteStage] = useState<'idle' | 'confirm'>('idle')
  const [deleted, setDeleted] = useState(false)
  const [language, setLanguage] = useState('')
  const [languageMessage, setLanguageMessage] = useState<string | null>(null)
  const [state, setState] = useState<'draft' | 'active' | 'retired' | null>(null)
  const [publishMessage, setPublishMessage] = useState<string | null>(null)
  const [deleteMessage, setDeleteMessage] = useState<string | null>(null)
  const [summary, setSummary] = useState<{ line: string; retired: boolean } | null>(null)
  const [reason, setReason] = useState<string>('replaced')
  const [slug, setSlug] = useState('')
  const [slugMessage, setSlugMessage] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const [load, setLoad] = useState<'loading' | 'error' | 'ok'>('loading')
  const [message, setMessage] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const refresh = useCallback(async () => {
    try {
      if (courseId !== null) {
        // One read: the course branch of the route answers with the lifecycle, the language and
        // the state together (`base` in the route), so the language and state come from here and
        // not from a second request to the same URL.
        const res = await apiGet<{
          lifecycle: Lifecycle
          learner?: LearnerView | null
          language: string | null
          state: 'draft' | 'active' | 'retired'
        }>(
          `/api/curriculum/course-lifecycle?courseId=${courseId}${
            userId === null ? '' : `&userId=${userId}`
          }`,
        )
        setLifecycle(res.lifecycle)
        setLearner(res.learner ?? null)
        setLanguage(res.language ?? '')
        setState(res.state)
      }
      if (trackId !== null) {
        const res = await apiGet<{
          courses: TrackCourseRow[]
          summary: { line: string; retired: boolean }
        }>(`/api/curriculum/course-lifecycle?trackId=${trackId}&userId=${userId ?? 'learner'}`)
        setCourses(res.courses)
        setSummary(res.summary)
      }
      if (courseId !== null && canManage) {
        const res = await apiGet<{ records: CourseRecordCounts }>(
          `/api/curriculum/course-lifecycle?courseId=${courseId}&records=1`,
        )
        setRecords(res.records)
        const limits = await apiGet<{ operations: LimitLine[] }>(
          '/api/curriculum/course-lifecycle?limits=1',
        )
        setOperations(limits.operations)
      }
      if (canManage) {
        const res = await apiGet<{
          rows: WorkspaceRow[]
          counts: Record<string, number>
          refreshedAt: number
        }>('/api/curriculum/course-lifecycle?workspace=1')
        setWorkspace(res)
      }
      setLoad('ok')
    } catch {
      setLoad('error')
    }
  }, [courseId, trackId, userId])

  useEffect(() => {
    setLoad('loading')
    void refresh()
  }, [refresh])

  if (courseId === null && trackId === null) return null

  const act = async (fn: () => Promise<unknown>, done: string) => {
    setBusy(true)
    try {
      await fn()
      setMessage(t.t(done))
      await refresh()
    } catch (err) {
      const code = (err as { detail?: { code?: string } })?.detail?.code
      setMessage(t.t(lifecycleErrorKey(code)))
    } finally {
      setBusy(false)
    }
  }

  const removeCourse = async () => {
    setBusy(true)
    try {
      await apiSend<{ line: string }>(
        `/api/curriculum/course-lifecycle?courseId=${courseId}`,
        'DELETE',
      )
      setDeleteMessage(
        t.t('l9.del.deleted', { enrolments: 0, certificates: 0, submissions: 0, attempts: 0 }),
      )
      setDeleted(true)
      setLifecycle(null)
      setDeleteStage('idle')
    } catch (err) {
      const detail = (
        err as { detail?: { code?: string; reasons?: string[]; summary?: CourseRecordCounts } }
      )?.detail
      if (detail?.code === 'course_has_records') {
        const named = (detail.reasons ?? [])
          .map((reason) => t.t(`l9.del.reason.${reason}`))
          .join(', ')
        setDeleteMessage(`${t.t('l9.del.refused')} ${named}`)
      } else {
        setDeleteMessage(t.t('l9.life.err.generic'))
      }
      setDeleteStage('idle')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Panel className="space-y-4 rounded-3xl" dir={t.dir}>
      <div className="space-y-1">
        <h2 className="text-base font-semibold">{t.t('l9.life.title')}</h2>
        <p className="text-xs text-faint">{t.t('l9.life.intro')}</p>
      </div>
      {canManage ? null : (
        <p
          role="status"
          className="rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-2 text-xs text-faint"
        >
          {t.t('l9.life.noAuthority')}
        </p>
      )}
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-faint">
        {message}
      </p>
      {load === 'loading' ? (
        <p role="status" className="text-sm text-faint">
          {t.t('l9.life.loading')}
        </p>
      ) : load === 'error' ? (
        <p role="alert" className="text-sm text-faint">
          {t.t('l9.life.error')}
        </p>
      ) : (
        <>
          {lifecycle && !canManage && learner ? (
            <section className="space-y-1">
              <p className="text-sm">{t.t(learner.noticeKey)}</p>
              <p className="text-xs text-faint">{t.t('l9.life.keepsAccess')}</p>
              {learner.readOnly ? (
                <p className="text-xs text-faint">{t.t('l9.life.readOnly')}</p>
              ) : null}
              {learner.extensionWins ? (
                <p className="text-xs text-faint">{t.t('l9.life.extensionWins')}</p>
              ) : null}
              {learner.certificateValid ? (
                <p className="text-xs text-faint">{t.t('l9.life.certificateKept')}</p>
              ) : null}
            </section>
          ) : null}
          {lifecycle ? (
            <section className="space-y-2">
              <RetiredLine lifecycle={lifecycle} locale={locale} />
              {canManage ? (
                lifecycle.retiredAt === null ? (
                  <div className="flex flex-wrap items-end gap-2">
                    <label className="space-y-1 text-xs text-faint">
                      {t.t('l9.life.reasonLabel')}
                      <select
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        className={field}
                      >
                        {REASONS.map((code) => (
                          <option key={code} value={code}>
                            {t.t(`l9.life.reason.${code}`)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="min-w-0 flex-1 space-y-1 text-xs text-faint">
                      {t.t('l9.life.note')}
                      <input
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        className={field}
                      />
                    </label>
                    <Button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void act(
                          () =>
                            apiSend('/api/curriculum/course-lifecycle', 'POST', {
                              action: 'retire',
                              courseId,
                              reason,
                              note,
                            }),
                          'l9.life.retiredDone',
                        )
                      }
                    >
                      {t.t('l9.life.retire')}
                    </Button>
                  </div>
                ) : (
                  <Button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void act(
                        () =>
                          apiSend('/api/curriculum/course-lifecycle', 'POST', {
                            action: 'unretire',
                            courseId,
                          }),
                        'l9.life.unretiredDone',
                      )
                    }
                  >
                    {t.t('l9.life.unretire')}
                  </Button>
                )
              ) : null}
              {canManage ? (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-end gap-2">
                    <label className="min-w-0 flex-1 space-y-1 text-xs text-faint">
                      {t.t('l9.life.slug')}
                      <input
                        value={slug}
                        onChange={(e) => setSlug(e.target.value)}
                        className={field}
                      />
                    </label>
                    <Button
                      type="button"
                      disabled={busy || slug.trim().length === 0}
                      onClick={() =>
                        void act(async () => {
                          try {
                            await apiSend('/api/curriculum/course-lifecycle', 'POST', {
                              action: 'slug',
                              courseId,
                              slug,
                            })
                            setSlugMessage(t.t('l9.life.slugSaved'))
                          } catch (err) {
                            const detail = (
                              err as { detail?: { holderTitle?: string; code?: string } }
                            )?.detail
                            setSlugMessage(
                              detail?.code === 'slug_taken'
                                ? `${t.t('l9.life.slugTaken')} ${detail.holderTitle ?? ''}`.trim()
                                : t.t('l9.life.err.generic'),
                            )
                            throw err
                          }
                        }, 'l9.life.slugSaved')
                      }
                    >
                      {t.t('l9.life.slugSave')}
                    </Button>
                  </div>
                  <p role="status" aria-live="polite" className="min-h-4 text-xs text-faint">
                    {slugMessage}
                  </p>
                  <Button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void act(async () => {
                        const res = await apiSend<{ plan: CopyPlan }>(
                          '/api/curriculum/course-lifecycle',
                          'POST',
                          { action: 'copy', courseId },
                        )
                        setPlan(res.plan)
                      }, 'l9.life.copied')
                    }
                  >
                    {t.t('l9.life.copy')}
                  </Button>
                  {plan ? (
                    <div className="space-y-1 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-3 text-xs">
                      <p>{plan.line}</p>
                      <p className="text-faint">
                        {t.t('l9.life.brings')}: {plan.brings.join(', ')}
                      </p>
                      <p className="text-faint">
                        {t.t('l9.life.leaves')}: {plan.leaves.join(', ')}
                      </p>
                      <p className="text-faint">
                        {t.t('l9.life.slug')}: {plan.slug}
                      </p>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </section>
          ) : null}
          {courseId !== null && canPublish ? (
            <section className="space-y-2">
              <h3 className="text-sm font-medium">{t.t('l9.lang.heading')}</h3>
              <p className="text-xs text-faint">{t.t('l9.lang.intro')}</p>
              {canManage ? (
                <>
                  <div className="flex flex-wrap items-end gap-2">
                    <label className="space-y-1 text-xs text-faint">
                      {t.t('l9.lang.line')}
                      <select
                        value={language}
                        onChange={(e) => setLanguage(e.target.value)}
                        className={field}
                      >
                        <option value="">{t.t('l9.lang.notStated')}</option>
                        {LANGUAGE_TAGS.map((tag) => (
                          <option key={tag} value={tag}>
                            {t.t(`l9.lang.${tag}`)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <Button
                      type="button"
                      disabled={busy || language === ''}
                      onClick={() =>
                        void act(async () => {
                          const res = await apiSend<{ notice: string | null }>(
                            '/api/curriculum/course-lifecycle',
                            'POST',
                            { action: 'language', courseId, language },
                          )
                          setLanguageMessage(res.notice ? t.t(res.notice) : t.t('l9.lang.saved'))
                        }, 'l9.lang.saved')
                      }
                    >
                      {t.t('l9.lang.save')}
                    </Button>
                  </div>
                  <p role="status" aria-live="polite" className="min-h-4 text-xs text-faint">
                    {languageMessage}
                  </p>
                </>
              ) : null}
              {state === 'draft' ? (
                <div className="space-y-1">
                  <Button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void act(async () => {
                        try {
                          await apiSend('/api/curriculum/enrolments', 'POST', {
                            action: 'publish',
                            courseId,
                          })
                          setPublishMessage(t.t('l9.lang.published'))
                          setState('active')
                        } catch (err) {
                          const code = (err as { detail?: { code?: string } })?.detail?.code
                          setPublishMessage(
                            code === 'language_required'
                              ? t.t('l9.lang.publishNeed')
                              : t.t('l9.life.err.generic'),
                          )
                          throw err
                        }
                      }, 'l9.lang.published')
                    }
                  >
                    {t.t('l9.lang.publish')}
                  </Button>
                  <p role="status" aria-live="polite" className="min-h-4 text-xs text-faint">
                    {publishMessage}
                  </p>
                </div>
              ) : null}
            </section>
          ) : null}
          {courseId !== null && canManage ? (
            <section className="space-y-2">
              <h3 className="text-sm font-medium">{t.t('l9.del.title')}</h3>
              <p className="text-xs text-faint">{t.t('l9.del.intro')}</p>
              {records ? (
                <p className="text-xs text-faint">
                  {t.t('l9.del.content')}: 1 / {records.units ?? 0} / {records.lessons ?? 0} /{' '}
                  {records.cards ?? 0}. {t.t('l9.del.attached')}: {records.certificates}{' '}
                  {t.t('l9.del.certificates')} · {records.submissions} {t.t('l9.del.submissions')} ·{' '}
                  {records.examAttempts} {t.t('l9.del.exams')} · {records.learners}{' '}
                  {t.t('l9.del.learners')}
                </p>
              ) : null}
              {deleteMessage ? (
                <p role="alert" className="text-xs">
                  {deleteMessage}
                </p>
              ) : null}
              {deleted ? null : deleteStage === 'confirm' ? (
                <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-3">
                  <p className="min-w-0 flex-1 text-xs">{t.t('l9.del.confirm')}</p>
                  <Button type="button" disabled={busy} onClick={() => void removeCourse()}>
                    {t.t('l9.del.confirmYes')}
                  </Button>
                  <button
                    type="button"
                    onClick={() => setDeleteStage('idle')}
                    className="rounded-xl px-2 py-1 text-xs text-faint transition hover:text-current"
                  >
                    {t.t('l9.del.cancel')}
                  </button>
                </div>
              ) : (
                <Button type="button" disabled={busy} onClick={() => setDeleteStage('confirm')}>
                  {t.t('l9.del.delete')}
                </Button>
              )}
              <LimitList operations={operations} locale={locale} />
            </section>
          ) : null}
          {workspace && canManage ? (
            <section className="space-y-2">
              <h3 className="text-sm font-medium">{t.t('l9.life.ws.title')}</h3>
              <p className="text-xs text-faint">
                {t.t('l9.life.ws.counts')}: {workspace.counts.draft ?? 0} /{' '}
                <bdi dir="ltr">
                  {workspace.counts.active ?? 0} / {workspace.counts.retired ?? 0}
                </bdi>
              </p>
              <p className="text-xs text-faint">
                {t.t('l9.life.ws.refreshed')}{' '}
                {new Date(workspace.refreshedAt).toISOString().slice(0, 16).replace('T', ' ')} UTC
              </p>
              <ul className="space-y-1">
                {workspace.rows.map((row) => (
                  <li
                    key={row.courseId}
                    className="flex flex-wrap items-center gap-2 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-2 text-xs"
                  >
                    <span className="min-w-0 flex-1">
                      {row.title} · {t.t(`l9.life.state.${row.state}`)} · {row.learnerCount}{' '}
                      {t.t('l9.life.ws.learners')} · {row.copies} {t.t('l9.life.ws.copies')}
                      {row.retiredBy ? ` · ${row.retiredBy}` : ''}
                    </span>
                    <span className="text-faint">
                      {row.actions.map((action) => t.t(`l9.life.action.${action}`)).join(', ')}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          {courses.length > 0 ? (
            <section className="space-y-2">
              <h3 className="text-sm font-medium">{t.t('l9.life.track')}</h3>
              <ul className="space-y-1">
                {courses.map((course) => (
                  <li
                    key={course.courseId}
                    className="flex flex-wrap items-center gap-2 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-2 text-xs"
                  >
                    <span className="min-w-0 flex-1">
                      {course.position}. {course.title}
                      {course.marker === 'retired' ? ` · ${t.t('l9.life.marker')}` : ''}
                      {course.skipped ? ` · ${t.t('l9.life.skipped')}` : ''}
                    </span>
                    {canManage && course.marker === 'retired' && !course.skipped ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void act(
                            () =>
                              apiSend('/api/curriculum/course-lifecycle', 'POST', {
                                action: 'skip',
                                trackId,
                                courseId: Number(course.courseId),
                                userId: userId ?? 'learner',
                              }),
                            'l9.life.skippedDone',
                          )
                        }
                        className="rounded-xl px-2 py-1 text-xs text-faint transition hover:text-current"
                      >
                        {t.t('l9.life.skip')}
                      </button>
                    ) : null}
                  </li>
                ))}
              </ul>
              {summary ? <p className="text-xs text-faint">{summary.line}</p> : null}
            </section>
          ) : null}
        </>
      )}
    </Panel>
  )
}
