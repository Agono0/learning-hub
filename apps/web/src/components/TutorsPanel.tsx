'use client'

/**
 * Tutoring (SOC-1101 to 1103). State the courses you can help with, set your times, pause, and
 * find a tutor for a course. A learner sees a name and a time. There is no rating, price or rank
 * anywhere here, and matching never uses one. Logical CSS properties mirror it in Arabic.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { type Translator } from '@learning-hub/core/i18n/index'
import { Button, Panel } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import { createAppTranslator } from '@/lib/app-translator'
import { currentLocale, currentNumerals } from '@/lib/format'
import { formatClockMinute } from '@learning-hub/core/i18n/format-dates'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'
import '@/ui/lane-catalogs/subsets/src-components--l9d-tutor-lifecycle'
import { TemporalInput } from '@/components/ui/temporal-input'

export interface TutorWindowView {
  id: string
  weekday: number
  startMin: number
  endMin: number
}

export interface TutorProfileView {
  alias: string
  zone: string
  paused: boolean
  courses: string[]
  taughtBefore: string[]
  windows: TutorWindowView[]
  label: 'available' | 'paused' | 'none_stated'
}

export interface TutorCandidateView {
  tutorId: string
  earliestStart: number
  taughtBefore: boolean
  /** The tutor's zone, so the learner's line can name it (SOC-1101 rule 2). */
  tutorZone?: string
  /** The next few windows as instants; the panel formats them in the reader's zone. */
  windows?: { startsAt: number; endsAt: number }[]
}

/** One plain line for an API refusal. The server names the rule, the panel words it. */
export function tutorErrorKey(code: unknown): string {
  if (code === 'bad_time') return 'l9.tutor.err.bad_time'
  if (code === 'too_short') return 'l9.tutor.err.too_short'
  if (code === 'overlap') return 'l9.tutor.err.overlap'
  if (code === 'too_many') return 'l9.tutor.err.too_many'
  if (code === 'no_profile') return 'l9.tutor.err.no_profile'
  return 'l9.tutor.err.generic'
}

/**
 * Minutes from midnight as a 24 hour clock, in the reader's own digits.
 *
 * It used to be two `padStart` runs, "kept plain so it reads the same in both locales" - which was
 * the defect: an Arabic reader who chose Arabic-Indic digits met 18:30 on a screen whose every
 * other figure was ١٨:٣٠, and the Western zero padded a single Arabic-Indic digit into "١٨:0٥".
 * The digits come from the stored `language.numerals` preference now, through the app's one clock;
 * the arguments are for a caller that already knows the reader's locale (a test, a server render)
 * and default to the stored ones.
 */
export function clockLabel(
  min: number,
  locale: string = currentLocale(),
  numerals: string | null = currentNumerals(),
): string {
  return formatClockMinute(min, locale, numerals)
}

/** "09:30" from a time input back to minutes from midnight. */
export function clockMinutes(value: string): number {
  const [h, m] = value.split(':')
  const hh = Number(h)
  const mm = Number(m)
  if (!Number.isInteger(hh) || !Number.isInteger(mm)) return Number.NaN
  return hh * 60 + mm
}

/** Weekday name for a window, in the reader's language. Sunday is 0, like the stored weekday. */
export function weekdayName(weekday: number, locale: string): string {
  try {
    const sunday = Date.UTC(2026, 10, 1)
    return new Intl.DateTimeFormat(locale === 'ar' ? 'ar' : 'en', {
      weekday: 'long',
      timeZone: 'UTC',
    }).format(new Date(sunday + weekday * 86_400_000))
  } catch {
    return String(weekday)
  }
}

/** The window a refusal points at, when the refusal is an overlap (SOC-1101 rule 3). */
export function overlapForDetail(
  detail: unknown,
  windows: readonly TutorWindowView[] | undefined,
): TutorWindowView | undefined {
  const d = detail as { code?: string; withId?: string } | null | undefined
  if (!d || d.code !== 'overlap' || !d.withId) return undefined
  return windows?.find((w) => w.id === d.withId)
}

/** The overlap refusal names the window it clashes with, not just that one exists (SOC-1101 rule 3). */
export function overlapLine(overlap: TutorWindowView, locale: string): string {
  const translator = createAppTranslator(locale, 'latn')
  return translator.t('l9.tutor.err.overlapNamed', {
    day: weekdayName(overlap.weekday, locale),
    from: clockLabel(overlap.startMin),
    to: clockLabel(overlap.endMin),
  })
}

function localZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  } catch {
    return 'UTC'
  }
}

function whenLabelIn(ms: number, locale: string, zone: string): string {
  try {
    return new Intl.DateTimeFormat(locale === 'ar' ? 'ar' : 'en', {
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: zone,
    }).format(new Date(ms))
  } catch {
    return new Date(ms).toISOString().slice(0, 16).replace('T', ' ')
  }
}

function whenLabel(ms: number, locale: string): string {
  try {
    return new Intl.DateTimeFormat(locale === 'ar' ? 'ar' : 'en', {
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ms))
  } catch {
    return new Date(ms).toISOString().slice(0, 16).replace('T', ' ')
  }
}

export function TutorWindowRow({
  window,
  t,
  onRemove,
}: {
  window: TutorWindowView
  t: Translator
  onRemove: (id: string) => void
}) {
  return (
    <li
      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-2 backdrop-blur transition-colors duration-200"
      data-testid="tutor-window"
    >
      <p className="text-sm">
        {t.t(`l9.tutor.day.${window.weekday}`)} {clockLabel(window.startMin)} -{' '}
        {clockLabel(window.endMin)}
      </p>
      <Button type="button" variant="ghost" onClick={() => onRemove(window.id)}>
        {t.t('l9.tutor.removeWindow')}
      </Button>
    </li>
  )
}

export function TutorCandidateRow({
  candidate,
  locale,
  t,
}: {
  candidate: TutorCandidateView
  locale: string
  t: Translator
}) {
  return (
    <li
      className="space-y-1 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-3 backdrop-blur transition-colors duration-200"
      data-testid="tutor-candidate"
    >
      <p className="truncate text-sm font-medium">{candidate.tutorId}</p>
      <p className="text-xs text-faint">
        {t.t('l9.tutor.find.earliest', { when: whenLabel(candidate.earliestStart, locale) })}
      </p>
      {candidate.taughtBefore ? (
        <p className="text-xs text-faint">{t.t('l9.tutor.find.taught')}</p>
      ) : null}
      {candidate.tutorZone && candidate.windows?.length ? (
        <ul className="space-y-0.5" data-testid="tutor-candidate-windows">
          {candidate.windows.map((w) => (
            <li key={w.startsAt} className="text-xs text-faint">
              {t.t('l9.tutor.find.window', {
                mine: whenLabel(w.startsAt, locale),
                theirs: whenLabelIn(w.startsAt, locale, candidate.tutorZone!),
                zone: candidate.tutorZone!,
              })}
            </li>
          ))}
        </ul>
      ) : null}
    </li>
  )
}

export function TutorsPanel({ locale: requestedLocale }: { locale?: string }) {
  const t = useAppTranslator(requestedLocale)
  const locale = t.locale
  const [profile, setProfile] = useState<TutorProfileView | null>(null)
  const [state, setState] = useState<'loading' | 'error' | 'ok'>('loading')
  const [zone, setZone] = useState('')
  const [courses, setCourses] = useState('')
  const [taught, setTaught] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const [day, setDay] = useState('1')
  const [from, setFrom] = useState('18:00')
  const [to, setTo] = useState('19:00')
  const [findCourse, setFindCourse] = useState('')
  const [findTopic, setFindTopic] = useState('')
  const [found, setFound] = useState<{ shown: TutorCandidateView[]; others: number } | null>(null)
  const [searching, setSearching] = useState(false)

  const apply = useCallback((p: TutorProfileView | null) => {
    setProfile(p)
    if (p) {
      setZone(p.zone)
      setCourses(p.courses.join(', '))
      setTaught(p.taughtBefore)
    } else {
      setZone(localZone())
      setCourses('')
      setTaught([])
    }
  }, [])

  const load = useCallback(async () => {
    try {
      const res = await apiGet<{ profile: TutorProfileView | null }>(`/api/social/tutors`)
      apply(res.profile)
      setState('ok')
    } catch {
      setState('error')
    }
  }, [apply])

  useEffect(() => {
    setState('loading')
    void load()
  }, [load])

  const courseList = useMemo(
    () =>
      [
        ...new Set(
          courses
            .split(',')
            .map((c) => c.trim())
            .filter(Boolean),
        ),
      ].slice(0, 30),
    [courses],
  )

  const fail = (e: unknown) => {
    const detail = (e as { detail?: { code?: string; withId?: string } })?.detail
    const clash = overlapForDetail(detail, profile?.windows)
    setNote(clash ? overlapLine(clash, locale) : t.t(tutorErrorKey(detail?.code)))
  }

  const saveProfile = async (paused: boolean) => {
    setBusy(true)
    setNote(t.t('l9.tutor.saving'))
    try {
      const res = await apiSend<{ profile: TutorProfileView }>('/api/social/tutors', 'POST', {
        action: 'profile',
        zone: zone.trim(),
        paused,
        courses: courseList,
        taughtBefore: taught.filter((c) => courseList.includes(c)),
      })
      apply(res.profile)
      setNote(paused ? t.t('l9.tutor.paused') : t.t('l9.tutor.saved'))
    } catch (err) {
      fail(err)
    } finally {
      setBusy(false)
    }
  }

  const addWindow = async (e: React.FormEvent) => {
    e.preventDefault()
    const startMin = clockMinutes(from)
    const endMin = clockMinutes(to)
    if (!Number.isInteger(startMin) || !Number.isInteger(endMin)) {
      setNote(t.t('l9.tutor.err.bad_time'))
      return
    }
    setBusy(true)
    try {
      const res = await apiSend<{ profile: TutorProfileView }>('/api/social/tutors', 'POST', {
        action: 'window-add',
        weekday: Number(day),
        startMin,
        endMin,
      })
      apply(res.profile)
      setNote(t.t('l9.tutor.windowAdded'))
    } catch (err) {
      fail(err)
    } finally {
      setBusy(false)
    }
  }

  const removeWindow = async (id: string) => {
    setBusy(true)
    try {
      const res = await apiSend<{ profile: TutorProfileView }>('/api/social/tutors', 'POST', {
        action: 'window-remove',
        windowId: id,
      })
      apply(res.profile)
      setNote(t.t('l9.tutor.windowRemoved'))
    } catch (err) {
      fail(err)
    } finally {
      setBusy(false)
    }
  }

  const find = async (e: React.FormEvent) => {
    e.preventDefault()
    const course = findCourse.trim()
    if (!course) return
    setSearching(true)
    setFound(null)
    try {
      const res = await apiSend<{ shown: TutorCandidateView[]; others: number }>(
        '/api/social/tutors',
        'POST',
        {
          action: 'find',
          courseId: course,
          ...(findTopic.trim() ? { topic: findTopic.trim() } : {}),
        },
      )
      setFound({ shown: res.shown, others: res.others })
      setNote(null)
    } catch {
      setNote(t.t('l9.tutor.find.err'))
    } finally {
      setSearching(false)
    }
  }

  const paused = profile?.paused ?? false
  return (
    <Panel className="space-y-4 rounded-3xl" dir={t.dir}>
      <div className="space-y-1">
        <h2 className="text-base font-semibold">{t.t('l9.tutor.title')}</h2>
        <p className="text-xs text-faint">{t.t('l9.tutor.intro')}</p>
      </div>
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-faint">
        {note}
      </p>
      {state === 'loading' ? (
        <p role="status" className="text-sm text-faint">
          {t.t('l9.tutor.loading')}
        </p>
      ) : state === 'error' ? (
        <p role="alert" className="text-sm text-faint">
          {t.t('l9.tutor.error')}
        </p>
      ) : (
        <>
          <p className="text-xs text-faint">
            {t.t(`l9.tutor.line.${profile?.label ?? 'none_stated'}`)}
          </p>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault()
              void saveProfile(paused)
            }}
          >
            <label className="block space-y-1 text-xs text-faint">
              {t.t('l9.tutor.zone')}
              <input
                value={zone}
                onChange={(e) => setZone(e.target.value)}
                className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
                dir="ltr"
                autoComplete="off"
              />
            </label>
            <p className="text-xs text-faint">{t.t('l9.tutor.zoneHint')}</p>
            <label className="block space-y-1 text-xs text-faint">
              {t.t('l9.tutor.courses')}
              <input
                value={courses}
                onChange={(e) => setCourses(e.target.value)}
                placeholder={t.t('l9.tutor.coursesHint')}
                className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
                autoComplete="off"
              />
            </label>
            {courseList.length > 0 ? (
              <fieldset className="space-y-1">
                <legend className="text-xs text-faint">{t.t('l9.tutor.taught')}</legend>
                <div className="flex flex-wrap gap-2">
                  {courseList.map((c) => (
                    <label
                      key={c}
                      className="flex items-center gap-2 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-1 text-xs backdrop-blur"
                    >
                      <input
                        type="checkbox"
                        checked={taught.includes(c)}
                        onChange={(e) =>
                          setTaught((prev) =>
                            e.target.checked ? [...prev, c] : prev.filter((x) => x !== c),
                          )
                        }
                      />
                      {c}
                    </label>
                  ))}
                </div>
              </fieldset>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={busy}>
                {busy ? t.t('l9.tutor.saving') : t.t('l9.tutor.save')}
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={busy}
                onClick={() => void saveProfile(!paused)}
              >
                {t.t('l9.tutor.pause')}
              </Button>
            </div>
            <p className="text-xs text-faint">
              {paused ? t.t('l9.tutor.paused') : t.t('l9.tutor.open')}
            </p>
          </form>

          <div className="space-y-2">
            <h3 className="text-sm font-medium">{t.t('l9.tutor.windows')}</h3>
            {profile && profile.windows.length > 0 ? (
              <ul className="space-y-2">
                {profile.windows.map((w) => (
                  <TutorWindowRow
                    key={w.id}
                    window={w}
                    t={t}
                    onRemove={(id) => void removeWindow(id)}
                  />
                ))}
              </ul>
            ) : (
              <p className="text-xs text-faint">{t.t('l9.tutor.windowsEmpty')}</p>
            )}
            <form onSubmit={addWindow} className="flex flex-wrap items-end gap-2">
              <label className="space-y-1 text-xs text-faint">
                {t.t('l9.tutor.weekday')}
                <select
                  value={day}
                  onChange={(e) => setDay(e.target.value)}
                  className="rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
                >
                  {[0, 1, 2, 3, 4, 5, 6].map((d) => (
                    <option key={d} value={d}>
                      {t.t(`l9.tutor.day.${d}`)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1 text-xs text-faint">
                {t.t('l9.tutor.start')}
                <TemporalInput
                  type="time"
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                  className="rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
                />
              </label>
              <label className="space-y-1 text-xs text-faint">
                {t.t('l9.tutor.end')}
                <TemporalInput
                  type="time"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  className="rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
                />
              </label>
              <Button type="submit" variant="secondary" disabled={busy}>
                {t.t('l9.tutor.addWindow')}
              </Button>
            </form>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-medium">{t.t('l9.tutor.find.title')}</h3>
            <form onSubmit={find} className="flex flex-wrap items-end gap-2">
              <label className="min-w-0 flex-1 space-y-1 text-xs text-faint">
                {t.t('l9.tutor.find.course')}
                <input
                  value={findCourse}
                  onChange={(e) => setFindCourse(e.target.value)}
                  placeholder={t.t('l9.tutor.find.coursePlaceholder')}
                  className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
                  autoComplete="off"
                />
              </label>
              <label className="min-w-0 flex-1 space-y-1 text-xs text-faint">
                {t.t('l9.tutor.find.topic')}
                <input
                  value={findTopic}
                  onChange={(e) => setFindTopic(e.target.value)}
                  className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
                  autoComplete="off"
                />
              </label>
              <Button type="submit" disabled={searching || !findCourse.trim()}>
                {searching ? t.t('l9.tutor.find.searching') : t.t('l9.tutor.find.submit')}
              </Button>
            </form>
            <p className="text-xs text-faint">{t.t('l9.tutor.find.note')}</p>
            {found === null ? null : found.shown.length === 0 ? (
              <p className="text-sm text-faint">{t.t('l9.tutor.find.empty')}</p>
            ) : (
              <>
                <ul className="space-y-2">
                  {found.shown.map((c) => (
                    <TutorCandidateRow key={c.tutorId} candidate={c} locale={locale} t={t} />
                  ))}
                </ul>
                {found.others > 0 ? (
                  <p className="text-xs text-faint">
                    {t.t('l9.tutor.find.others', { count: found.others })}
                  </p>
                ) : null}
              </>
            )}
          </div>
        </>
      )}
    </Panel>
  )
}
