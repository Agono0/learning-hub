'use client'

/**
 * /exam-sim/dates — exam dates and academic year calendars (spec 24/06
 * ARE-080 to ARE-082).
 *
 * Dates are first-class records: title, day key, optional clock and zone, a
 * linked paper, notes and a plan weight. Each one counts down in its own zone
 * when pinned and in the reader's zone otherwise; an all-day date renders the
 * same day everywhere because the day key is the value, never an instant.
 *
 * Calendars are entered by hand, never bundled: the screen says so in its own
 * words (ARE-081 rule 2). Editing one bumps its version on the server, so a
 * plan anchored to a period survives the edit (ARE-081 rule 4).
 *
 * Bilingual on purpose: period and calendar names are separate English and
 * Arabic fields, and the list shows the one that matches the interface
 * language.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarDays, Pencil, Plus, Trash2 } from 'lucide-react'
import { type MessageParams } from '@learning-hub/core/i18n'
import {
  DEFAULT_REMINDER_SETTINGS,
  REMINDER_MILESTONES,
  validateAcademicCalendar,
  type ExamReminderSettings,
  validateExamDate,
  type AcademicCalendarDraft,
  type AcademicCalendarWithPeriods,
  type ExamDate,
  type ExamDateDraft,
  type ExamDateViolation,
} from '@learning-hub/core/exam-dates'
import type { ExamProfile } from '@learning-hub/core/exam-profiles'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { reportWriteFailure } from '@/lib/write-failure'
import { Button } from '@/ui/Button'
import { Callout, EmptyState, Skeleton } from '@/ui/Feedback'
import { SelectField, TextField } from '@/ui/Field'
import { IconButton } from '@/ui/IconButton'
import { PageHeader } from '@/ui/PageHeader'
import { Panel } from '@/ui/Panel'
import { Sheet } from '@/ui/Sheet'
import { useAppTranslator } from '@/lib/use-app-translator'
import './exam-profiles-lane-catalogs'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'

interface DatesResponse {
  dates: Array<ExamDate & { daysLeft: number | null; countdownZone: string }>
}

interface CalendarsResponse {
  calendars: AcademicCalendarWithPeriods[]
}

function blankDateDraft(): ExamDateDraft {
  return {
    title: '',
    date: '',
    time: null,
    zoneId: null,
    profileId: null,
    notes: '',
    weight: 1,
  }
}

function blankCalendarDraft(): AcademicCalendarDraft {
  return {
    nameEn: '',
    nameAr: '',
    regionTag: 'any',
    sourceNote: '',
    periods: [{ nameEn: '', nameAr: '', startDate: '', endDate: '' }],
  }
}

function dateDraftFrom(date: ExamDate): ExamDateDraft {
  return {
    title: date.title,
    date: date.date,
    time: date.time,
    zoneId: date.zoneId,
    profileId: date.profileId,
    notes: date.notes,
    weight: date.weight,
  }
}

function calendarDraftFrom(found: AcademicCalendarWithPeriods): AcademicCalendarDraft {
  return {
    nameEn: found.calendar.nameEn,
    nameAr: found.calendar.nameAr,
    regionTag: found.calendar.regionTag,
    sourceNote: found.calendar.sourceNote,
    periods: found.periods.map((p) => ({
      nameEn: p.nameEn,
      nameAr: p.nameAr,
      startDate: p.startDate,
      endDate: p.endDate,
    })),
  }
}

/** The countdown chip text for one date, in the reader's language. */
function countdownText(daysLeft: number, t: (k: string, v?: MessageParams) => string) {
  if (daysLeft === 0) return t('exam.dates.today')
  if (daysLeft === 1) return t('exam.dates.dayLeft')
  if (daysLeft < 0) return t('exam.dates.passed', { count: -daysLeft })
  return t('exam.dates.daysLeft', { count: daysLeft })
}

export interface ReminderRow {
  id: number
  reminderKey: string
  kind: 'milestone' | 'morning_of'
  daysBefore: number
  dueAt: string
  state: 'pending' | 'delivered' | 'suppressed'
  decision: string | null
}

export interface RemindersResponse {
  settings: ExamReminderSettings | null
  pending: ReminderRow[]
  settled: ReminderRow[]
}

type Translate = (k: string, v?: MessageParams) => string

/** The instant a reminder fires, in the reader's locale and zone. */
function fireTime(iso: string, locale: string): string {
  try {
    return new Date(iso).toLocaleString(locale || undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    })
  } catch {
    return iso
  }
}

/**
 * What will fire and when, and what already settled, for one exam date
 * (ARE-158 rule 2, ARE-426 rule 4). Pure: the container owns the queries.
 */
function ExamReminderSummary({
  data,
  t,
  locale,
}: {
  data: RemindersResponse
  t: Translate
  locale: string
}) {
  return (
    <div className="space-y-2" data-testid="exam-reminder-summary">
      <p className="text-xs font-semibold text-tertiary">{t('exam.reminders.pending.title')}</p>
      {data.pending.length === 0 ? (
        <p className="text-sm text-faint">{t('exam.reminders.pending.none')}</p>
      ) : (
        <ul className="space-y-0.5 text-sm text-secondary">
          {data.pending.map((row) => (
            <li key={row.id} data-testid={`exam-reminder-pending-${row.reminderKey}`}>
              {row.kind === 'morning_of'
                ? t('exam.reminders.fires.morningOf', { at: fireTime(row.dueAt, locale) })
                : t('exam.reminders.fires.milestone', {
                    days: t('exam.reminders.milestone.days', { count: row.daysBefore }),
                    at: fireTime(row.dueAt, locale),
                  })}
            </li>
          ))}
        </ul>
      )}
      {data.settled.length > 0 && (
        <>
          <p className="pt-1 text-xs font-semibold text-tertiary">
            {t('exam.reminders.settled.title')}
          </p>
          <ul className="space-y-0.5 text-sm text-faint">
            {data.settled.map((row) => (
              <li key={row.id}>
                {row.state === 'delivered'
                  ? t('exam.reminders.settled.delivered', { at: fireTime(row.dueAt, locale) })
                  : t('exam.reminders.settled.suppressed', {
                      reason: t(`exam.reminders.reason.${row.decision ?? 'suppress_master'}`),
                    })}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

/** The cadence editor: milestone checkboxes, morning-of and its time. Pure. */
function ExamReminderForm({
  value,
  onChange,
  onSave,
  saving,
  t,
}: {
  value: ExamReminderSettings
  onChange: (next: ExamReminderSettings) => void
  onSave: () => void
  saving: boolean
  t: Translate
}) {
  return (
    <div className="space-y-3" data-testid="exam-reminder-form">
      <p className="text-xs text-faint">{t('exam.reminders.note')}</p>
      <fieldset className="space-y-1">
        <legend className="text-xs font-semibold text-tertiary">
          {t('exam.reminders.milestones')}
        </legend>
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          {REMINDER_MILESTONES.map((days) => (
            <label
              key={days}
              className="flex min-h-11 items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11"
            >
              <input
                type="checkbox"
                checked={value.milestones.includes(days)}
                onChange={(e) =>
                  onChange({
                    ...value,
                    milestones: REMINDER_MILESTONES.filter((d) =>
                      d === days ? e.target.checked : value.milestones.includes(d),
                    ),
                  })
                }
              />
              {t('exam.reminders.milestone.days', { count: days })}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="flex min-h-11 items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11">
        <input
          type="checkbox"
          checked={value.morningOf}
          onChange={(e) => onChange({ ...value, morningOf: e.target.checked })}
        />
        {t('exam.reminders.morningOf')}
      </label>
      {value.morningOf && (
        <TextField
          label={t('exam.reminders.morningTime')}
          type="time"
          value={value.morningTime}
          onChange={(e) => onChange({ ...value, morningTime: e.target.value })}
          dir="ltr"
        />
      )}
      <Button loading={saving} onClick={onSave}>
        {saving ? t('exam.reminders.saving') : t('exam.reminders.save')}
      </Button>
    </div>
  )
}

export function DateReminders({
  dateId,
  t,
  locale,
  readerZone,
}: {
  dateId: number
  t: Translate
  locale: string
  readerZone: string
}) {
  const qc = useQueryClient()
  const [editing, setEditing] = useState<ExamReminderSettings | null>(null)
  const q = useQuery({
    queryKey: ['exam-date-reminders', dateId],
    queryFn: () => apiGet<RemindersResponse>(`/api/exam-dates/${dateId}/reminders`),
  })
  const save = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.reminders'),
    mutationFn: (settings: ExamReminderSettings) =>
      apiSend(`/api/exam-dates/${dateId}/reminders?zone=${encodeURIComponent(readerZone)}`, 'PUT', {
        settings,
      }),
    onSuccess: () => {
      setEditing(null)
      void qc.invalidateQueries({ queryKey: ['exam-date-reminders', dateId] })
    },
  })
  // Edit opens on the settings this panel actually read. A failed or unfinished read used to
  // fall back to `DEFAULT_REMINDER_SETTINGS`, so the form said these were the person's settings
  // and a save wrote the defaults over the real ones.
  return (
    <div className="basis-full space-y-3 border-t border-subtle pt-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{t('exam.reminders.title')}</h3>
        {q.data && editing === null && (
          <Button
            variant="ghost"
            onClick={() => setEditing(q.data.settings ?? DEFAULT_REMINDER_SETTINGS)}
          >
            {t('exam.reminders.edit')}
          </Button>
        )}
      </div>
      {q.isError ? (
        <LocalizedLoadFailure
          error={q.error}
          what={t('failure.what.reminderSettings')}
          onRetry={() => void q.refetch()}
        />
      ) : (
        <>
          {q.isLoading && <Skeleton className="h-10 w-full" />}
          {q.data && editing === null && (
            <ExamReminderSummary data={q.data} t={t} locale={locale} />
          )}
          {editing !== null && (
            <ExamReminderForm
              value={editing}
              onChange={setEditing}
              onSave={() => save.mutate(editing)}
              saving={save.isPending}
              t={t}
            />
          )}
        </>
      )}
    </div>
  )
}

export function ExamDatesStudio() {
  const qc = useQueryClient()
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const arabicUi = locale.startsWith('ar')

  // The reader's own zone anchors every countdown that pins none (ARE-082 rule 1).
  const readerZone = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'UTC'
    } catch {
      return 'UTC'
    }
  }, [])

  const [editingDate, setEditingDate] = useState<{
    id: number | null
    draft: ExamDateDraft
  } | null>(null)
  // A blank draft is invalid by definition, so the editor used to open already listing its
  // errors, before the learner had typed anything. Nothing is reported until they do.
  const [dateEditorTouched, setDateEditorTouched] = useState(false)
  const [editingCalendar, setEditingCalendar] = useState<{
    id: number | null
    draft: AcademicCalendarDraft
  } | null>(null)
  const [deletingDate, setDeletingDate] = useState<ExamDate | null>(null)
  const [deletingCalendar, setDeletingCalendar] = useState<AcademicCalendarWithPeriods | null>(null)

  const datesQ = useQuery({
    queryKey: ['exam-dates', readerZone],
    queryFn: () =>
      apiGet<DatesResponse>(`/api/exam-dates?archived=1&zone=${encodeURIComponent(readerZone)}`),
  })
  const calendarsQ = useQuery({
    queryKey: ['academic-calendars'],
    queryFn: () => apiGet<CalendarsResponse>('/api/academic-calendars'),
  })
  const profilesQ = useQuery({
    queryKey: ['exam-profiles'],
    queryFn: () => apiGet<{ profiles: ExamProfile[] }>('/api/exam-profiles'),
  })

  // Opening the screen delivers whatever came due; a row whose exam is gone is removed there.
  // Guarded, because this is a write triggered by a view: React's development double-invoke runs the
  // effect twice, and a route change back to this screen mounts it again, so the dispatch could fire
  // more than once per visit with nothing on screen to show it happened.
  const dispatched = useRef(false)
  useEffect(() => {
    if (dispatched.current) return
    dispatched.current = true
    apiSend('/api/exam-dates/reminders/dispatch', 'POST')
      .then(() => qc.invalidateQueries({ queryKey: ['exam-date-reminders'] }))
      .catch(() => undefined)
  }, [qc])

  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: ['exam-dates'] })
    void qc.invalidateQueries({ queryKey: ['academic-calendars'] })
  }

  const saveDate = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.examDate'),
    mutationFn: (input: { id: number | null; draft: ExamDateDraft }) =>
      input.id === null
        ? apiSend('/api/exam-dates', 'POST', { draft: input.draft })
        : apiSend(`/api/exam-dates/${input.id}`, 'PATCH', { draft: input.draft }),
    onSuccess: () => {
      setEditingDate(null)
      invalidate()
    },
  })

  const deleteDate = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.examDate'),
    mutationFn: (id: number) => apiSend(`/api/exam-dates/${id}`, 'DELETE'),
    onSuccess: () => {
      setDeletingDate(null)
      invalidate()
    },
  })

  const saveCalendar = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.examDate'),
    mutationFn: (input: { id: number | null; draft: AcademicCalendarDraft }) =>
      input.id === null
        ? apiSend('/api/academic-calendars', 'POST', { draft: input.draft })
        : apiSend(`/api/academic-calendars/${input.id}`, 'PATCH', { draft: input.draft }),
    onSuccess: () => {
      setEditingCalendar(null)
      invalidate()
    },
  })

  const deleteCalendar = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.examDate'),
    mutationFn: (id: number) => apiSend(`/api/academic-calendars/${id}`, 'DELETE'),
    onSuccess: () => {
      setDeletingCalendar(null)
      invalidate()
    },
  })

  /** The values a sentence names, narrowed to the ones a translator can fill. */
  const fillable = (details?: Record<string, unknown>) => {
    if (!details) return undefined
    const out: Record<string, string | number> = {}
    for (const [name, value] of Object.entries(details)) {
      if (typeof value === 'string' || typeof value === 'number') out[name] = value
    }
    return Object.keys(out).length > 0 ? out : undefined
  }

  const dateViolations = editingDate ? validateExamDate(editingDate.draft) : []
  const calendarViolations = editingCalendar ? validateAcademicCalendar(editingCalendar.draft) : []
  const violationText = (violations: ExamDateViolation[]) => [
    ...new Set(violations.map((v) => t(`exam.error.${v.code}`, fillable(v.details)))),
  ]

  const profileName = (id: number | null) => {
    if (id === null) return null
    const profile = profilesQ.data?.profiles.find((p) => p.id === id)
    if (!profile) return null
    return (arabicUi ? profile.nameAr : profile.nameEn) || profile.nameEn || profile.nameAr
  }

  const activeDates = (datesQ.data?.dates ?? []).filter((d) => d.archivedAt === null)
  const archivedDates = (datesQ.data?.dates ?? []).filter((d) => d.archivedAt !== null)

  if (datesQ.isLoading || calendarsQ.isLoading) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-4 p-4 pb-24" aria-busy="true">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-48 w-full rounded-2xl" />
        <Skeleton className="h-40 w-full rounded-2xl" />
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 p-4 pb-24" data-testid="exam-dates-studio">
      <PageHeader
        title={t('exam.dates.title')}
        subtitle={t('exam.dates.subtitle')}
        actions={
          <Button
            onClick={() => {
              setDateEditorTouched(false)
              setEditingDate({ id: null, draft: blankDateDraft() })
            }}
          >
            <Plus className="me-1 size-4" aria-hidden /> {t('exam.dates.new')}
          </Button>
        }
      />

      {datesQ.error && !datesQ.data ? (
        <LocalizedLoadFailure
          error={datesQ.error}
          what={t('exam.dates.title')}
          onRetry={() => void datesQ.refetch()}
        />
      ) : activeDates.length === 0 ? (
        <EmptyState title={t('exam.dates.empty.title')}>{t('exam.dates.empty.body')}</EmptyState>
      ) : (
        <ul className="space-y-3">
          {activeDates.map((date) => (
            <li key={date.id}>
              <Panel className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="font-medium text-strong">{date.title}</p>
                  <p className="text-sm text-tertiary">
                    {date.date}
                    {date.time ? ` · ${t('exam.dates.timed', { time: date.time })}` : ''}
                    {date.zoneId ? ` · ${date.zoneId}` : ''}
                    {profileName(date.profileId) ? ` · ${profileName(date.profileId)}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {date.daysLeft !== null && (
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums ${
                        date.daysLeft < 0
                          ? 'bg-neutral-100 text-faint dark:bg-neutral-800'
                          : date.daysLeft <= 7
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-status-warning-text'
                            : 'bg-indigo-50 text-ac-text dark:bg-indigo-950/60 dark:text-indigo-300'
                      }`}
                    >
                      {countdownText(date.daysLeft, t)}
                    </span>
                  )}
                  <IconButton
                    label={t('exam.dates.edit')}
                    onClick={() => {
                      setDateEditorTouched(false)
                      setEditingDate({ id: date.id, draft: dateDraftFrom(date) })
                    }}
                  >
                    <Pencil className="size-4" aria-hidden />
                  </IconButton>
                  <IconButton label={t('exam.dates.delete')} onClick={() => setDeletingDate(date)}>
                    <Trash2 className="size-4" aria-hidden />
                  </IconButton>
                </div>
                <DateReminders dateId={date.id} t={t} locale={locale} readerZone={readerZone} />
              </Panel>
            </li>
          ))}
        </ul>
      )}

      {archivedDates.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-tertiary">{t('exam.dates.history')}</h2>
          <ul className="space-y-2">
            {archivedDates.map((date) => (
              <li
                key={date.id}
                className="flex items-center justify-between rounded-xl border border-neutral-200 px-4 py-2 text-sm text-faint dark:border-(--hub-border)"
              >
                <span>{date.title}</span>
                <span className="tabular-nums">{date.date}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold">{t('exam.cal.title')}</h2>
            <p className="text-xs text-faint">{t('exam.cal.subtitle')}</p>
          </div>
          <Button
            variant="secondary"
            onClick={() => setEditingCalendar({ id: null, draft: blankCalendarDraft() })}
          >
            <Plus className="me-1 size-4" aria-hidden /> {t('exam.cal.new')}
          </Button>
        </div>

        {calendarsQ.isError && (
          <LocalizedLoadFailure
            error={calendarsQ.error}
            what={t('failure.what.examCalendars')}
            onRetry={() => void calendarsQ.refetch()}
          />
        )}

        {!calendarsQ.isError && (calendarsQ.data?.calendars ?? []).length === 0 ? (
          <Callout tone="accent">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="size-4" aria-hidden /> {t('exam.cal.empty')}
            </span>
          </Callout>
        ) : (
          <ul className="space-y-3">
            {(calendarsQ.data?.calendars ?? []).map((found) => (
              <li key={found.calendar.id}>
                <Panel className="space-y-2 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-medium text-strong">
                        {(arabicUi ? found.calendar.nameAr : found.calendar.nameEn) ||
                          found.calendar.nameEn ||
                          found.calendar.nameAr}
                      </p>
                      <p className="text-xs text-tertiary">
                        {t('exam.cal.periods', { count: found.periods.length })} ·{' '}
                        {t('exam.cal.version', { version: found.calendar.version })}
                        {found.calendar.regionTag !== 'any' ? ` · ${found.calendar.regionTag}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <IconButton
                        label={t('exam.cal.edit')}
                        onClick={() =>
                          setEditingCalendar({
                            id: found.calendar.id,
                            draft: calendarDraftFrom(found),
                          })
                        }
                      >
                        <Pencil className="size-4" aria-hidden />
                      </IconButton>
                      <IconButton
                        label={t('exam.cal.delete')}
                        onClick={() => setDeletingCalendar(found)}
                      >
                        <Trash2 className="size-4" aria-hidden />
                      </IconButton>
                    </div>
                  </div>
                  <ul className="space-y-1">
                    {found.periods.map((period) => (
                      <li
                        key={period.id}
                        className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 rounded-lg bg-neutral-50 px-3 py-1.5 text-sm dark:bg-neutral-900/50"
                      >
                        <span className="whitespace-nowrap text-secondary">
                          {(arabicUi ? period.nameAr : period.nameEn) ||
                            period.nameEn ||
                            period.nameAr}
                        </span>
                        <span className="tabular-nums text-faint">
                          {/* Each date stays one unbreakable token: at 360 a range used to break
                              inside the end date ("2026-12-1" / "31"), which reads as another number. */}
                          <span className="whitespace-nowrap">{period.startDate}</span>{' '}
                          <span className="whitespace-nowrap">→ {period.endDate}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </Panel>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Date editor */}
      <Sheet
        open={editingDate !== null}
        onClose={() => setEditingDate(null)}
        title={editingDate?.id === null ? t('exam.dates.new') : t('exam.dates.edit')}
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditingDate(null)}>
              {t('exam.dates.cancel')}
            </Button>
            <Button
              loading={saveDate.isPending}
              disabled={dateViolations.length > 0}
              onClick={() => editingDate && saveDate.mutate(editingDate)}
            >
              {saveDate.isPending ? t('exam.dates.saving') : t('exam.dates.save')}
            </Button>
          </>
        }
      >
        {editingDate && (
          <div
            className="space-y-4"
            onInput={() => setDateEditorTouched(true)}
            onChange={() => setDateEditorTouched(true)}
          >
            {dateEditorTouched && dateViolations.length > 0 && (
              <Callout tone="warning">
                <ul className="list-disc space-y-0.5 ps-5">
                  {violationText(dateViolations).map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </Callout>
            )}
            <TextField
              label={t('exam.dates.field.title')}
              value={editingDate.draft.title}
              onChange={(e) =>
                setEditingDate({
                  ...editingDate,
                  draft: { ...editingDate.draft, title: e.target.value },
                })
              }
            />
            <div className="grid grid-cols-2 gap-3">
              <TextField
                label={t('exam.dates.field.date')}
                type="date"
                value={editingDate.draft.date}
                onChange={(e) =>
                  setEditingDate({
                    ...editingDate,
                    draft: { ...editingDate.draft, date: e.target.value },
                  })
                }
                dir="ltr"
              />
              <TextField
                label={t('exam.dates.field.time')}
                type="time"
                value={editingDate.draft.time ?? ''}
                onChange={(e) =>
                  setEditingDate({
                    ...editingDate,
                    draft: { ...editingDate.draft, time: e.target.value || null },
                  })
                }
                dir="ltr"
              />
            </div>
            <TextField
              label={t('exam.dates.field.zone')}
              value={editingDate.draft.zoneId ?? ''}
              onChange={(e) =>
                setEditingDate({
                  ...editingDate,
                  draft: { ...editingDate.draft, zoneId: e.target.value.trim() || null },
                })
              }
              dir="ltr"
              hint={t('exam.dates.field.zoneHint')}
            />
            {/* The profile list is the select's options; a failed read left it showing only "no
                profile", which reads as "you have no profiles" rather than a read that failed. */}
            {profilesQ.isError ? (
              <LocalizedLoadFailure
                error={profilesQ.error}
                what={t('failure.what.examProfile')}
                onRetry={() => void profilesQ.refetch()}
              />
            ) : null}
            <SelectField
              label={t('exam.dates.field.profile')}
              value={
                editingDate.draft.profileId === null ? '' : String(editingDate.draft.profileId)
              }
              onChange={(e) =>
                setEditingDate({
                  ...editingDate,
                  draft: {
                    ...editingDate.draft,
                    profileId: e.target.value === '' ? null : Number(e.target.value),
                  },
                })
              }
            >
              <option value="">{t('exam.dates.field.noProfile')}</option>
              {(profilesQ.data?.profiles ?? []).map((profile) => (
                <option key={profile.id} value={String(profile.id)}>
                  {(arabicUi ? profile.nameAr : profile.nameEn) || profile.nameEn || profile.nameAr}
                </option>
              ))}
            </SelectField>
            <TextField
              label={t('exam.dates.field.weight')}
              type="number"
              value={String(editingDate.draft.weight)}
              onChange={(e) =>
                setEditingDate({
                  ...editingDate,
                  draft: { ...editingDate.draft, weight: Number(e.target.value) },
                })
              }
              dir="ltr"
              hint={t('exam.dates.field.weightHint')}
            />
            <TextField
              label={t('exam.dates.field.notes')}
              value={editingDate.draft.notes}
              onChange={(e) =>
                setEditingDate({
                  ...editingDate,
                  draft: { ...editingDate.draft, notes: e.target.value },
                })
              }
            />
          </div>
        )}
      </Sheet>

      {/* Calendar editor */}
      <Sheet
        open={editingCalendar !== null}
        onClose={() => setEditingCalendar(null)}
        title={editingCalendar?.id === null ? t('exam.cal.new') : t('exam.cal.edit')}
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditingCalendar(null)}>
              {t('exam.dates.cancel')}
            </Button>
            <Button
              loading={saveCalendar.isPending}
              disabled={calendarViolations.length > 0}
              onClick={() => editingCalendar && saveCalendar.mutate(editingCalendar)}
            >
              {saveCalendar.isPending ? t('exam.dates.saving') : t('exam.cal.save')}
            </Button>
          </>
        }
      >
        {editingCalendar && (
          <div className="space-y-4">
            {calendarViolations.length > 0 && (
              <Callout tone="warning">
                <ul className="list-disc space-y-0.5 ps-5">
                  {violationText(calendarViolations).map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </Callout>
            )}
            <div className="grid grid-cols-2 gap-3">
              <TextField
                label={t('exam.cal.nameEn')}
                value={editingCalendar.draft.nameEn}
                onChange={(e) =>
                  setEditingCalendar({
                    ...editingCalendar,
                    draft: { ...editingCalendar.draft, nameEn: e.target.value },
                  })
                }
                dir="ltr"
              />
              <TextField
                label={t('exam.cal.nameAr')}
                value={editingCalendar.draft.nameAr}
                onChange={(e) =>
                  setEditingCalendar({
                    ...editingCalendar,
                    draft: { ...editingCalendar.draft, nameAr: e.target.value },
                  })
                }
                dir="rtl"
              />
            </div>
            <TextField
              label={t('exam.cal.region')}
              value={editingCalendar.draft.regionTag}
              onChange={(e) =>
                setEditingCalendar({
                  ...editingCalendar,
                  draft: { ...editingCalendar.draft, regionTag: e.target.value },
                })
              }
              dir="ltr"
            />
            <TextField
              label={t('exam.cal.sourceNote')}
              value={editingCalendar.draft.sourceNote}
              onChange={(e) =>
                setEditingCalendar({
                  ...editingCalendar,
                  draft: { ...editingCalendar.draft, sourceNote: e.target.value },
                })
              }
            />
            <div className="space-y-3">
              {editingCalendar.draft.periods.map((period, i) => (
                <Panel key={i} className="space-y-3 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-faint">{i + 1}</span>
                    <IconButton
                      label={t('exam.cal.removePeriod')}
                      onClick={() =>
                        setEditingCalendar({
                          ...editingCalendar,
                          draft: {
                            ...editingCalendar.draft,
                            periods: editingCalendar.draft.periods.filter((_, j) => j !== i),
                          },
                        })
                      }
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </IconButton>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <TextField
                      label={t('exam.cal.nameEn')}
                      value={period.nameEn}
                      onChange={(e) =>
                        setEditingCalendar({
                          ...editingCalendar,
                          draft: {
                            ...editingCalendar.draft,
                            periods: editingCalendar.draft.periods.map((p, j) =>
                              j === i ? { ...p, nameEn: e.target.value } : p,
                            ),
                          },
                        })
                      }
                      dir="ltr"
                    />
                    <TextField
                      label={t('exam.cal.nameAr')}
                      value={period.nameAr}
                      onChange={(e) =>
                        setEditingCalendar({
                          ...editingCalendar,
                          draft: {
                            ...editingCalendar.draft,
                            periods: editingCalendar.draft.periods.map((p, j) =>
                              j === i ? { ...p, nameAr: e.target.value } : p,
                            ),
                          },
                        })
                      }
                      dir="rtl"
                    />
                    <TextField
                      label={t('exam.cal.start')}
                      type="date"
                      value={period.startDate}
                      onChange={(e) =>
                        setEditingCalendar({
                          ...editingCalendar,
                          draft: {
                            ...editingCalendar.draft,
                            periods: editingCalendar.draft.periods.map((p, j) =>
                              j === i ? { ...p, startDate: e.target.value } : p,
                            ),
                          },
                        })
                      }
                      dir="ltr"
                    />
                    <TextField
                      label={t('exam.cal.end')}
                      type="date"
                      value={period.endDate}
                      onChange={(e) =>
                        setEditingCalendar({
                          ...editingCalendar,
                          draft: {
                            ...editingCalendar.draft,
                            periods: editingCalendar.draft.periods.map((p, j) =>
                              j === i ? { ...p, endDate: e.target.value } : p,
                            ),
                          },
                        })
                      }
                      dir="ltr"
                    />
                  </div>
                </Panel>
              ))}
              <Button
                variant="secondary"
                onClick={() =>
                  setEditingCalendar({
                    ...editingCalendar,
                    draft: {
                      ...editingCalendar.draft,
                      periods: [
                        ...editingCalendar.draft.periods,
                        { nameEn: '', nameAr: '', startDate: '', endDate: '' },
                      ],
                    },
                  })
                }
              >
                <Plus className="me-1 size-4" aria-hidden /> {t('exam.cal.addPeriod')}
              </Button>
            </div>
          </div>
        )}
      </Sheet>

      {/* Delete confirmations (ARE-080 rule 4: asked once, here) */}
      <Sheet
        open={deletingDate !== null}
        onClose={() => setDeletingDate(null)}
        title={t('exam.dates.delete')}
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeletingDate(null)}>
              {t('exam.dates.cancel')}
            </Button>
            <Button
              loading={deleteDate.isPending}
              onClick={() => deletingDate && deleteDate.mutate(deletingDate.id)}
            >
              {t('exam.dates.delete')}
            </Button>
          </>
        }
      >
        <p className="text-sm text-secondary">{t('exam.dates.deleteConfirm')}</p>
      </Sheet>
      <Sheet
        open={deletingCalendar !== null}
        onClose={() => setDeletingCalendar(null)}
        title={t('exam.cal.delete')}
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeletingCalendar(null)}>
              {t('exam.dates.cancel')}
            </Button>
            <Button
              loading={deleteCalendar.isPending}
              onClick={() =>
                deletingCalendar && deleteCalendar.mutate(deletingCalendar.calendar.id)
              }
            >
              {t('exam.cal.delete')}
            </Button>
          </>
        }
      >
        <p className="text-sm text-secondary">{t('exam.cal.deleteConfirm')}</p>
      </Sheet>
    </div>
  )
}
