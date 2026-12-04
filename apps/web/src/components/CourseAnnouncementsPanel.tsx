'use client'

/**
 * Announcements on the course page (spec LMS-192, LMS-193). Anyone who opens the course reads the
 * live announcements, newest first. Course staff also get the composer, which states how many
 * learners it will reach before anything is sent. An announcement has no reply box and no
 * reaction: one link points to the course discussion, which is where a question belongs.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { type Translator } from '@learning-hub/core/i18n/index'
import {
  ANNOUNCEMENT_BODY_MAX,
  ANNOUNCEMENT_TITLE_MAX,
  announcementControls,
} from '@learning-hub/core/courses'
import { Button, Panel } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'

export interface AnnouncementRow {
  id: number
  title: string
  body: string
  postedAt: number
  recipients: number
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
  locale = 'en',
  onWithdraw,
}: {
  announcements: AnnouncementRow[]
  discussionHref: string
  t: Translator
  locale?: string
  onWithdraw?: (id: number) => void
}) {
  if (announcements.length === 0) {
    return <p className="text-sm text-faint">{t.t('l9.ann.empty')}</p>
  }
  return (
    <ul className="space-y-3">
      {announcements.map((a) => (
        <li key={a.id} className="space-y-1 rounded-2xl border border-black/10 dark:border-white/10 p-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-sm font-semibold" dir="auto">
              {a.title}
            </h3>
            <time className="text-xs text-faint" dateTime={new Date(a.postedAt).toISOString()}>
              {new Date(a.postedAt).toLocaleDateString(locale)}
            </time>
          </div>
          <p className="whitespace-pre-line text-sm" dir="auto">
            {a.body}
          </p>
          <div className="flex flex-wrap items-center gap-3 text-xs text-faint">
            <a href={discussionHref} className="underline">
              {t.t('l9.ann.askInDiscussion')}
            </a>
            {onWithdraw ? (
              <button
                type="button"
                className="[@media(pointer:coarse)]:min-h-11 underline"
                onClick={() => onWithdraw(a.id)}
              >
                {t.t('l9.ann.withdraw')}
              </button>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  )
}

export function CourseAnnouncementsPanel({
  courseId,
  locale = 'en',
}: {
  courseId: number
  locale?: string
}) {
  const t = useAppTranslator(locale)
  const [rows, setRows] = useState<AnnouncementRow[]>([])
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
      }>(`/api/curriculum/announcements?courseId=${courseId}`)
      setRows(res.announcements ?? [])
      setStaff(Boolean(res.staff))
      setRecipients(res.recipients ?? null)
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
      }
      await refresh()
    } catch (err) {
      setNote(t.t(announcementErrorKey((err as { detail?: { code?: string } })?.detail?.code)))
    } finally {
      setBusy(false)
    }
  }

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
            void send({ action: 'post', courseId, title, body }, 'l9.ann.posted')
          }}
        >
          <label className="block space-y-1 text-xs text-faint">
            {t.t('l9.ann.titleLabel')}
            <input
              value={title}
              maxLength={ANNOUNCEMENT_TITLE_MAX}
              onChange={(e) => setTitle(e.target.value)}
              className="[@media(pointer:coarse)]:min-h-11 w-full rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.04] dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
            />
          </label>
          <label className="block space-y-1 text-xs text-faint">
            {t.t('l9.ann.bodyLabel')}
            <textarea
              value={body}
              maxLength={ANNOUNCEMENT_BODY_MAX}
              rows={3}
              onChange={(e) => setBody(e.target.value)}
              className="w-full rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.04] dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
            />
          </label>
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
          onWithdraw={
            staff ? (id) => void send({ action: 'withdraw', id }, 'l9.ann.withdrawn') : undefined
          }
        />
      )}
    </Panel>
  )
}
