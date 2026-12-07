'use client'

/**
 * Tutoring attendance and weekly limit (spec SOC-403, SOC-408, SOC-402 rule 7). Join a session room
 * inside its window, cancel a booking before it starts, and set how many sessions a tutor accepts in
 * a week. Attendance is the join the room recorded. Logical CSS properties and dir mirror it in Arabic.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { type Translator } from '@learning-hub/core/i18n/index'
import { Button, Panel } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { useStoredSetting } from '@/lib/settings-store'
import type { SessionView } from '@/components/TutorSessionsPanel'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'
import '@/ui/lane-catalogs/subsets/src-components--l9b-tutor-attendance'

export const ATTEND_ERROR_KEYS: Record<string, string> = {
  not_party: 'l9.attend.err.notParty',
  not_found: 'l9.attend.err.notFound',
  cancelled: 'l9.attend.err.cancelled',
  too_early: 'l9.attend.err.tooEarly',
  closed: 'l9.attend.err.closed',
  already_started: 'l9.attend.err.alreadyStarted',
  already_cancelled: 'l9.attend.err.alreadyCancelled',
}

/** One plain line for an API refusal. The server names the rule, the panel words it. */
export function attendErrorKey(code: unknown): string {
  return (typeof code === 'string' && ATTEND_ERROR_KEYS[code]) || 'l9.attend.err.generic'
}

/** Empty means no limit. Otherwise a whole number from 1 to 50, as the route accepts. */
const CAP_MIN = 1
const CAP_MAX = 50

export function parseCapInput(raw: string): { ok: true; cap: number | null } | { ok: false } {
  const text = raw.trim()
  if (text === '') return { ok: true, cap: null }
  if (!/^\d{1,2}$/.test(text)) return { ok: false }
  const n = Number(text)
  return n >= CAP_MIN && n <= CAP_MAX ? { ok: true, cap: n } : { ok: false }
}

/** Only a session that has not ended can still be joined or cancelled. */
export function isUpcoming(s: SessionView, now: number): boolean {
  return s.state !== 'missed' && now < s.endsAt
}

function whenLabel(ms: number, locale: string): string {
  try {
    return new Intl.DateTimeFormat(locale === 'ar' ? 'ar' : 'en', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ms))
  } catch {
    return new Date(ms).toISOString().slice(0, 16).replace('T', ' ')
  }
}

export function AttendanceRow({
  session,
  t,
  locale,
  busy,
  onJoin,
  onCancel,
}: {
  session: SessionView
  t: Translator
  locale: string
  busy: boolean
  onJoin: (id: string) => void
  onCancel: (id: string) => void
}) {
  return (
    <li
      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-3 backdrop-blur"
      data-testid="attendance-row"
    >
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">
          {session.role === 'tutor'
            ? t.t('l9.sessions.asTutor', { other: session.other })
            : t.t('l9.sessions.asLearner', { other: session.other })}
        </p>
        <p className="text-xs text-faint">
          {whenLabel(session.startsAt, locale)} - {whenLabel(session.endsAt, locale)}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" disabled={busy} onClick={() => onJoin(session.id)}>
          {t.t('l9.attend.join')}
        </Button>
        <Button type="button" variant="ghost" disabled={busy} onClick={() => onCancel(session.id)}>
          {t.t('l9.attend.cancel')}
        </Button>
      </div>
    </li>
  )
}

export function TutorAttendancePanel({ alias, locale }: { alias: string; locale?: string }) {
  const stored = useStoredSetting<string>('language.locale')
  const loc = locale ?? stored ?? 'en'
  const t = useAppTranslator(loc)
  const [rows, setRows] = useState<SessionView[] | null>(null)
  const [state, setState] = useState<'loading' | 'error' | 'ok'>('loading')
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [capText, setCapText] = useState('')
  const [capLine, setCapLine] = useState<string | null>(null)
  // A cap line that never arrived used to look like a tutor with no limit set (#5662 census).
  const [capError, setCapError] = useState<unknown>(null)

  const load = useCallback(async () => {
    try {
      const res = await apiGet<{ sessions: SessionView[] }>('/api/social/tutor-sessions')
      setRows(res.sessions)
      setState('ok')
    } catch {
      setState('error')
    }
  }, [alias])

  const loadCap = useCallback(async () => {
    try {
      const res = await apiGet<{ cap: number | null; slotsLeft: number | null }>(
        `/api/social/tutor-negotiation?tutor=${encodeURIComponent(alias)}`,
      )
      setCapText(res.cap === null ? '' : String(res.cap))
      setCapLine(
        res.cap === null
          ? t.t('l9.cap.none')
          : t.t('l9.cap.current', { cap: res.cap, left: res.slotsLeft ?? 0 }),
      )
      setCapError(null)
    } catch (err) {
      setCapLine(null)
      setCapError(err)
    }
  }, [alias, loc])

  useEffect(() => {
    setState('loading')
    void load()
    void loadCap()
  }, [load, loadCap])

  const act = async (
    body: Record<string, unknown>,
    done: (r: { late?: boolean; kind?: string }) => string,
  ) => {
    setBusy(true)
    try {
      const res = await apiSend<{ late?: boolean; kind?: string }>(
        '/api/social/tutor-attendance',
        'POST',
        body,
      )
      setNote(t.t(done(res)))
      await load()
    } catch (e) {
      setNote(t.t(attendErrorKey((e as { detail?: { code?: string } })?.detail?.code)))
    } finally {
      setBusy(false)
    }
  }

  const saveCap = async () => {
    const parsed = parseCapInput(capText)
    if (!parsed.ok) {
      setCapLine(t.t('l9.cap.err.bad', { min: CAP_MIN, max: CAP_MAX }))
      return
    }
    setBusy(true)
    try {
      await apiSend('/api/social/tutor-negotiation', 'POST', {
        action: 'cap',
        cap: parsed.cap,
      })
      setNote(t.t('l9.cap.saved'))
      await loadCap()
    } catch {
      setCapLine(t.t('l9.cap.err.generic'))
    } finally {
      setBusy(false)
    }
  }

  const upcoming = (rows ?? []).filter((s) => isUpcoming(s, Date.now()))

  return (
    <Panel className="space-y-4 rounded-3xl" dir={t.dir}>
      <div className="space-y-1">
        <h2 className="text-base font-semibold">{t.t('l9.attend.title')}</h2>
        <p className="text-xs text-faint">{t.t('l9.attend.intro')}</p>
      </div>
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-faint">
        {note}
      </p>
      {state === 'loading' ? (
        <p role="status" className="text-sm text-faint">
          {t.t('l9.attend.loading')}
        </p>
      ) : state === 'error' ? (
        <p role="alert" className="text-sm text-faint">
          {t.t('l9.attend.error')}
        </p>
      ) : upcoming.length === 0 ? (
        <p className="text-sm text-faint">{t.t('l9.attend.empty')}</p>
      ) : (
        <ul className="space-y-2">
          {upcoming.map((s) => (
            <AttendanceRow
              key={s.id}
              session={s}
              t={t}
              locale={loc}
              busy={busy}
              onJoin={(id) =>
                void act({ action: 'join', sessionId: id }, (r) =>
                  r.late ? 'l9.attend.joinedLate' : 'l9.attend.joined',
                )
              }
              onCancel={(id) =>
                void act({ action: 'cancel', sessionId: id }, (r) =>
                  r.kind === 'late' ? 'l9.attend.cancelledLate' : 'l9.attend.cancelled',
                )
              }
            />
          ))}
        </ul>
      )}
      <div className="space-y-2 border-t border-neutral-200 dark:border-white/10 pt-3">
        <h3 className="text-sm font-semibold">{t.t('l9.cap.title')}</h3>
        <p className="text-xs text-faint">{t.t('l9.cap.intro')}</p>
        <div className="flex flex-wrap items-end gap-2">
          <label className="space-y-1 text-xs text-faint">
            {t.t('l9.cap.label')}
            <input
              inputMode="numeric"
              value={capText}
              onChange={(e) => setCapText(e.target.value)}
              className="block w-24 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
            />
          </label>
          <Button type="button" variant="secondary" disabled={busy} onClick={() => void saveCap()}>
            {t.t('l9.cap.save')}
          </Button>
        </div>
        {capError ? (
          <div className="mt-1">
            <LocalizedLoadFailure
              error={capError}
              what={t.t('l9.cap.state')}
              onRetry={() => void loadCap()}
            />
          </div>
        ) : (
          <p role="status" aria-live="polite" className="min-h-5 text-xs text-faint">
            {capLine}
          </p>
        )}
      </div>
    </Panel>
  )
}
