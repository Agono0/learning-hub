'use client'

/**
 * Announcements on the course page (spec LMS-192, LMS-193). Anyone who opens the course reads the
 * live announcements, newest first. Course staff also get the composer, which states how many
 * learners it will reach before anything is sent. An announcement has no reply box and no
 * reaction: one link points to the course discussion, which is where a question belongs.
 *
 * LMS-194 to LMS-199 add the learner's per-course level, the composer's warnings, the withdrawn
 * line that replaces a body, and the delivery counts a teacher sees. Those counts say delivery and
 * never read: nothing here records who opened an announcement.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { type Translator } from '@learning-hub/core/i18n/index'
import {
  ANNOUNCEMENT_BODY_MAX,
  ANNOUNCEMENT_LEVELS,
  ANNOUNCEMENT_TITLE_MAX,
  announcementControls,
  announcementWarnings,
  type AnnouncementLevel,
  type DeliveryCounts,
} from '@learning-hub/core/courses'
import { Button, Panel } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import { formatAppNumber } from '@/lib/format'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'

export interface AnnouncementRow {
  id: number
  title: string
  body: string
  postedAt: number
  recipients: number
  kind?: 'routine' | 'important' | 'material_change'
  correctsId?: number | null
  withdrawnAt?: number | null
}

/** The teacher's delivery line. The word is delivery, and it says it does not count readers. */
function DeliveryLine({ counts, t }: { counts: DeliveryCounts; t: Translator }) {
  return (
    <p className="text-xs text-faint" data-testid="announcement-delivery">
      {t.t('l9.ann.delivery.counts', {
        sent: formatAppNumber(counts.sent),
        held: formatAppNumber(counts.held),
        inApp: formatAppNumber(counts.inAppOnly),
        suppressed: formatAppNumber(counts.suppressed),
      })}
    </p>
  )
}

/** The learner's level for this course, written by both entry points the same way (LMS-198). */
export function LevelControl({
  level,
  onChange,
  t,
}: {
  level: AnnouncementLevel
  onChange: (next: AnnouncementLevel) => void
  t: Translator
}) {
  return (
    <fieldset className="space-y-1" data-testid="announcement-level">
      <legend className="text-xs text-faint">{t.t('l9.ann.level.label')}</legend>
      <div className="flex flex-wrap gap-3 text-sm">
        {ANNOUNCEMENT_LEVELS.map((l) => (
          <label
            key={l}
            className="flex items-center gap-1 [@media(pointer:coarse)]:min-h-11 py-0.5 [@media(pointer:coarse)]:min-h-11"
          >
            <input
              type="radio"
              name="announcement-level"
              checked={level === l}
              onChange={() => onChange(l)}
            />
            {t.t(`l9.ann.level.${l}`)}
          </label>
        ))}
      </div>
      <p className="text-xs text-faint">{t.t('l9.ann.level.exception')}</p>
    </fieldset>
  )
}

export function announcementErrorKey(code: string | undefined): string {
  switch (code) {
    case 'title_required':
      return 'l9.ann.err.titleRequired'
    case 'title_too_long':
      return 'l9.ann.err.titleLong'
    case 'body_too_long':
      return 'l9.ann.err.bodyLong'
    case 'no_recipients':
      return 'l9.ann.err.noRecipients'
    case 'window_closed':
      return 'l9.ann.err.windowClosed'
    case 'bad_correction':
      return 'l9.ann.err.badCorrection'
    case 'not_allowed':
    case 'staff_only':
      return 'l9.ann.err.staff'
    default:
      return 'l9.ann.err.generic'
  }
}

/** The list a learner reads: a real empty state, and no reply or reaction control on any row. */
export function AnnouncementList({
  announcements,
  discussionHref,
  t,
  locale,
  onWithdraw,
  onResend,
  delivery,
}: {
  announcements: AnnouncementRow[]
  discussionHref: string
  t: Translator
  locale?: string
  onWithdraw?: (id: number) => void
  onResend?: (id: number) => void
  /** Delivery counts by announcement id. Only course staff are sent these. */
  delivery?: Record<string, DeliveryCounts | null> | null
}) {
  if (announcements.length === 0) {
    return <p className="text-sm text-faint">{t.t('l9.ann.empty')}</p>
  }
  return (
    <ul className="space-y-3">
      {announcements.map((a) => {
        const withdrawn = a.withdrawnAt !== null && a.withdrawnAt !== undefined
        const counts = delivery?.[String(a.id)]
        return (
          <li
            key={a.id}
            className="space-y-1 rounded-2xl border border-neutral-200 dark:border-white/10 p-3"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-sm font-semibold" dir="auto">
                {a.title}
              </h3>
              <time className="text-xs text-faint" dateTime={new Date(a.postedAt).toISOString()}>
                {new Date(a.postedAt).toLocaleDateString(locale ?? t.locale)}
              </time>
            </div>
            {a.kind === 'important' ? (
              <p className="text-xs font-semibold">{t.t('l9.ann.importantBadge')}</p>
            ) : null}
            {a.kind === 'material_change' ? (
              <p className="text-xs text-faint">{t.t('l9.ann.generated')}</p>
            ) : null}
            {a.correctsId ? <p className="text-xs text-faint">{t.t('l9.ann.corrects')}</p> : null}
            {withdrawn ? (
              <div className="space-y-1" data-testid="announcement-withdrawn">
                <p className="text-sm">{t.t('l9.ann.withdrawnLine')}</p>
                <p className="text-xs text-faint">{t.t('l9.ann.notRecalled')}</p>
              </div>
            ) : (
              <p className="whitespace-pre-line text-sm" dir="auto">
                {a.body}
              </p>
            )}
            {onWithdraw ? (
              <p className="text-xs text-faint">
                {t.t('l9.ann.recipientsAtPost', { count: a.recipients })}
              </p>
            ) : null}
            {counts ? <DeliveryLine counts={counts} t={t} /> : null}
            <div className="flex flex-wrap items-center gap-3 text-xs text-faint">
              <a href={discussionHref} className="underline">
                {t.t('l9.ann.askInDiscussion')}
              </a>
              {onWithdraw && !withdrawn ? (
                <button
                  type="button"
                  className="[@media(pointer:coarse)]:min-h-11 underline"
                  onClick={() => onWithdraw(a.id)}
                >
                  {t.t('l9.ann.withdraw')}
                </button>
              ) : null}
              {onResend && !withdrawn ? (
                <button
                  type="button"
                  className="[@media(pointer:coarse)]:min-h-11 underline"
                  onClick={() => onResend(a.id)}
                >
                  {t.t('l9.ann.resend')}
                </button>
              ) : null}
            </div>
          </li>
        )
      })}
    </ul>
  )
}

export function CourseAnnouncementsPanel({
  courseId,
  locale,
}: {
  courseId: number
  locale?: string
}) {
  const t = useAppTranslator(locale)
  const [rows, setRows] = useState<AnnouncementRow[]>([])
  const [level, setLevel] = useState<AnnouncementLevel>('all')
  const [delivery, setDelivery] = useState<Record<string, DeliveryCounts | null> | null>(null)
  const [important, setImportant] = useState(false)
  const [staff, setStaff] = useState(false)
  const [recipients, setRecipients] = useState<number | null>(null)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [load, setLoad] = useState<'loading' | 'error' | 'ok'>('loading')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      const res = await apiGet<{
        staff: boolean
        recipients: number | null
        announcements: AnnouncementRow[]
        level?: AnnouncementLevel
        delivery?: Record<string, DeliveryCounts | null> | null
      }>(`/api/curriculum/announcements?courseId=${courseId}`)
      setRows(res.announcements ?? [])
      setStaff(Boolean(res.staff))
      setRecipients(res.recipients ?? null)
      setLevel(res.level ?? 'all')
      setDelivery(res.delivery ?? null)
      setLoad('ok')
    } catch {
      setLoad('error')
    }
  }, [courseId])

  useEffect(() => {
    setLoad('loading')
    void refresh()
  }, [refresh])

  const send = async (payload: Record<string, unknown>, done: string) => {
    setBusy(true)
    try {
      await apiSend('/api/curriculum/announcements', 'POST', payload)
      setNote(t.t(done))
      if (payload.action === 'post') {
        setTitle('')
        setBody('')
        setImportant(false)
      }
      await refresh()
    } catch (err) {
      setNote(t.t(announcementErrorKey((err as { detail?: { code?: string } })?.detail?.code)))
    } finally {
      setBusy(false)
    }
  }

  const warnings = announcementWarnings(`${title}\n${body}`)
  const discussionHref = announcementControls(String(courseId)).discussionLink

  return (
    <Panel className="space-y-4 rounded-3xl" dir={t.dir} data-testid="course-announcements">
      <div className="space-y-1">
        <h2 className="text-base font-semibold">{t.t('l9.ann.title')}</h2>
        <p className="text-xs text-faint">{t.t('l9.ann.intro')}</p>
      </div>
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-faint">
        {note}
      </p>
      {staff ? (
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault()
            void send(
              {
                action: 'post',
                courseId,
                title,
                body,
                important,
                tzOffsetMinutes: new Date().getTimezoneOffset(),
              },
              'l9.ann.posted',
            )
          }}
        >
          <label className="block space-y-1 text-xs text-faint">
            {t.t('l9.ann.titleLabel')}
            <input
              value={title}
              maxLength={ANNOUNCEMENT_TITLE_MAX}
              onChange={(e) => setTitle(e.target.value)}
              className="[@media(pointer:coarse)]:min-h-11 w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
            />
          </label>
          <label className="block space-y-1 text-xs text-faint">
            {t.t('l9.ann.bodyLabel')}
            <textarea
              value={body}
              maxLength={ANNOUNCEMENT_BODY_MAX}
              rows={3}
              onChange={(e) => setBody(e.target.value)}
              className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
            />
          </label>
          <label className="flex items-center gap-2 text-xs text-faint [@media(pointer:coarse)]:min-h-11 py-0.5 [@media(pointer:coarse)]:min-h-11">
            <input
              type="checkbox"
              checked={important}
              onChange={(e) => setImportant(e.target.checked)}
            />
            {t.t('l9.ann.important')}
          </label>
          {warnings.map((w) => (
            <p key={w} role="status" className="text-xs" data-testid={`announcement-warning-${w}`}>
              {t.t(`l9.ann.warn.${w}`)}
            </p>
          ))}
          <p className="text-xs text-faint">{t.t('l9.ann.textOnly')}</p>
          <p className="text-xs text-faint">{t.t('l9.ann.supportRoute')}</p>
          <p className="text-xs text-faint" data-testid="announcement-recipients">
            {recipients === 0
              ? t.t('l9.ann.recipientsNone')
              : `${t.t('l9.ann.recipients')} ${recipients ?? 0}`}
          </p>
          <Button type="submit" disabled={busy || recipients === 0}>
            {t.t('l9.ann.post')}
          </Button>
        </form>
      ) : null}
      {!staff ? (
        <LevelControl
          level={level}
          t={t}
          onChange={(next) => {
            setLevel(next)
            void send({ action: 'level', courseId, level: next }, 'l9.ann.level.saved')
          }}
        />
      ) : null}
      {load === 'loading' ? (
        <p role="status" className="text-sm text-faint">
          {t.t('l9.ann.loading')}
        </p>
      ) : load === 'error' ? (
        <p role="alert" className="text-sm text-faint">
          {t.t('l9.ann.error')}
        </p>
      ) : (
        <AnnouncementList
          announcements={rows}
          discussionHref={discussionHref}
          t={t}
          locale={locale}
          delivery={staff ? delivery : null}
          onWithdraw={
            staff ? (id) => void send({ action: 'withdraw', id }, 'l9.ann.withdrawn') : undefined
          }
          onResend={
            staff
              ? (id) =>
                  void send(
                    { action: 'resend', id, tzOffsetMinutes: new Date().getTimezoneOffset() },
                    'l9.ann.resent',
                  )
              : undefined
          }
        />
      )}
    </Panel>
  )
}
