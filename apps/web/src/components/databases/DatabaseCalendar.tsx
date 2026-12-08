'use client'
import React, { useEffect, useState } from 'react'
import type { DatabaseState, DatabaseView, DateValue } from '@learning-hub/core/databases/index'
import {
  addCalendarDays,
  calendarGrid,
  calendarToday,
  civilStamp,
  moveCalendarDate,
  resizeCalendarDate,
  type CalendarEvent,
  type CalendarResult,
} from '@learning-hub/core/databases/calendar'
import { queryDatabaseCalendar } from '@/lib/databases-api'
import { useAppFormatters } from '@/lib/format'
import { useStoredSetting } from '@/lib/settings-store'
import { titleDirection } from '@/lib/title-direction'
import { useCalendarPrefs } from '@/lib/use-calendar-prefs'
import { useAppTranslator } from '@/lib/use-app-translator'
import './databases-lane-catalogs'
import { databaseRefusalText } from '@/lib/database-refusal'
import { writeFailureText } from '@/lib/write-failure'
import { TemporalInput } from '@/components/ui/temporal-input'

/** Core's week-start names to the grid's day index (0 Sunday, 1 Monday, 6 Saturday). */
const weekStartIndex = (start: string): 0 | 1 | 6 => (start === 'sat' ? 6 : start === 'sun' ? 0 : 1)
const control =
  'min-h-11 min-w-0 rounded-lg border border-neutral-300 bg-transparent px-3 py-2 text-sm dark:border-neutral-600'
export function DatabaseCalendar({
  database,
  view,
  search,
  revision,
  configure,
  create,
  edit,
  undo,
}: {
  database: DatabaseState
  view: DatabaseView
  search: string
  revision: number
  configure: (calendar: NonNullable<DatabaseView['config']['calendar']>) => void
  create: (title: string, propertyId: string, value: DateValue) => Promise<void>
  edit: (rowId: string, propertyId: string, value: DateValue) => Promise<string | null>
  undo: (token: string) => Promise<void>
}) {
  const locale = useStoredSetting<string>('language.locale'),
    calendar = useStoredSetting<string>('language.calendar'),
    fmt = useAppFormatters(),
    { t } = useAppTranslator(locale)
  const [zone, setZone] = useState(() => Intl.DateTimeFormat().resolvedOptions().timeZone)
  const [focus, setFocus] = useState(() =>
    calendarToday(Intl.DateTimeFormat().resolvedOptions().timeZone, Date.now()),
  )
  // The calendar's week start comes from the person's setting through the
  // resolver, not a hardcoded Saturday. The select below still overrides it for
  // this view; `weekStartTouched` stops the stored value from overwriting a
  // choice the person just made.
  const prefs = useCalendarPrefs()
  const [weekStart, setWeekStart] = useState<0 | 1 | 6>(() => weekStartIndex(prefs.weekStart))
  const [weekStartTouched, setWeekStartTouched] = useState(false)
  // The stored value arrives after mount (hydration-safe reads), so the grid
  // follows it until the person picks a different start in this view.
  useEffect(() => {
    if (!weekStartTouched) setWeekStart(weekStartIndex(prefs.weekStart))
  }, [prefs.weekStart, weekStartTouched])
  const [result, setResult] = useState<CalendarResult | null>(null),
    // A refused action and a failed load are different news. A refresh that lands after Undo must
    // not wipe the message the action just put up, so they are kept apart and the alert shows both.
    [actionError, setActionError] = useState(''),
    [loadError, setLoadError] = useState(''),
    [busy, setBusy] = useState(false)
  const error = actionError || loadError
  const [expanded, setExpanded] = useState<string | null>(null),
    [day, setDay] = useState(focus),
    [title, setTitle] = useState('')
  const [undoToken, setUndoToken] = useState<string | null>(null)
  const [chosen, setChosen] = useState<string>(''),
    [operation, setOperation] = useState<'move' | 'start' | 'end'>('move')
  const settings = view.config.calendar ?? { datePropertyId: null, mode: 'month' as const },
    property = database.properties.find(
      (p) => p.id === settings.datePropertyId && p.type === 'date' && p.deletedAt === null,
    )
  const days = calendarGrid(focus, weekStart),
    from = settings.mode === 'month' ? days[0] : focus,
    until = settings.mode === 'month' ? addCalendarDays(days[41], 1) : addCalendarDays(focus, 30)
  useEffect(() => {
    // the prop is the trigger: a new value re-runs this read
    void revision
    setResult(null)
    if (!property) return
    let alive = true
    queryDatabaseCalendar(database.id, database.workspaceId, view.id, view.config, {
      from,
      until,
      timeZone: zone,
      search,
      locale: locale.startsWith('ar') ? 'ar' : 'en',
    })
      .then((r) => {
        if (alive) {
          setResult(r)
          setLoadError('')
        }
      })
      .catch((e: unknown) => {
        if (alive) setLoadError(writeFailureText(e, 'failure.what.change'))
      })
    return () => {
      alive = false
    }
  }, [
    database.id,
    database.workspaceId,
    view.id,
    view.config,
    property?.id,
    from,
    until,
    zone,
    search,
    locale,
    revision,
  ])
  function label(date: string, options: Intl.DateTimeFormatOptions) {
    return fmt.date(new Date(civilStamp(date)), {
      ...options,
      timeZone: 'UTC',
      calendar: 'gregory',
    })
  }
  function navigate(direction: number) {
    try {
      if (settings.mode === 'agenda') setFocus(addCalendarDays(focus, direction * 30))
      else {
        const d = new Date(civilStamp(focus.slice(0, 7) + '-01'))
        d.setUTCMonth(d.getUTCMonth() + direction)
        const next = d.toISOString().slice(0, 10)
        calendarGrid(next, weekStart)
        setFocus(next)
      }
    } catch (e) {
      setActionError(writeFailureText(e, 'failure.what.change'))
    }
  }
  async function run(fn: () => Promise<void>) {
    setBusy(true)
    setActionError('')
    try {
      await fn()
    } catch (e) {
      setActionError(databaseRefusalText(e, 'failure.what.change', locale))
    } finally {
      setBusy(false)
    }
  }
  // A month cell is 40-50px wide at 360, so an event chip that grows with its title turns one day
  // into a column of single characters and pushes every later week down the page. The chip keeps
  // two lines and clips the rest; the day panel and the row page carry the whole title.
  const eventLink = (event: CalendarEvent) => (
    <a
      className="flex min-h-11 max-h-14 items-center overflow-hidden rounded border border-neutral-300 px-1 py-1 text-xs underline dark:border-neutral-600"
      href={`/p?pageId=${encodeURIComponent(event.row.pageId)}`}
    >
      {/* The chip clips, so it has to state its direction: `dir="auto"` would follow the first
          strong letter of an Arabic title that opens with a Latin parenthetical and clip the wrong
          end (#5753). */}
      <bdi dir={titleDirection(event.row.title)} className="line-clamp-2 break-words">
        {event.row.title || t('database.calendar.untitled')}
      </bdi>
    </a>
  )
  return (
    <section
      className="min-w-0 space-y-3 rounded-xl border border-neutral-200 p-3 dark:border-neutral-700"
      aria-label={t('database.calendar.title')}
    >
      <h2 className="font-semibold">{t('database.calendar.title')}</h2>
      <label className="grid gap-1 text-sm">
        {t('database.calendar.property')}
        <select
          aria-label={t('database.calendar.property')}
          className={control}
          value={property?.id ?? ''}
          onChange={(e) => configure({ ...settings, datePropertyId: e.target.value || null })}
        >
          <option value="">{t('database.calendar.choose')}</option>
          {database.properties
            .filter((p) => p.type === 'date' && p.deletedAt === null)
            .map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
        </select>
      </label>
      {!property ? (
        <p className="text-sm">{t('database.calendar.setup')}</p>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            <label className="grid gap-1 text-sm">
              {t('database.calendar.mode')}
              <select
                className={control}
                aria-label={t('database.calendar.mode')}
                value={settings.mode}
                onChange={(e) =>
                  configure({ ...settings, mode: e.target.value as 'month' | 'agenda' })
                }
              >
                <option value="month">{t('database.calendar.month')}</option>
                <option value="agenda">{t('database.calendar.agenda')}</option>
              </select>
            </label>
            <label className="grid gap-1 text-sm">
              {t('database.calendar.weekStart')}
              <select
                className={control}
                aria-label={t('database.calendar.weekStart')}
                value={weekStart}
                onChange={(e) => {
                  setWeekStartTouched(true)
                  setWeekStart(Number(e.target.value) as 0 | 1 | 6)
                }}
              >
                {([6, 0, 1] as const).map((n) => (
                  <option key={n} value={n}>
                    {label(addCalendarDays('2026-11-01', n), { weekday: 'long' })}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid min-w-48 flex-1 gap-1 text-sm">
              {t('database.calendar.zone')}
              <input
                className={control}
                aria-label={t('database.calendar.zone')}
                value={zone}
                onChange={(e) => setZone(e.target.value)}
              />
            </label>
          </div>
          <p className="text-xs opacity-75">{t('database.calendar.localWeek')}</p>
          <nav
            className="flex flex-wrap items-center gap-2"
            aria-label={t('database.calendar.navigation')}
          >
            <button className={control} onClick={() => navigate(-1)}>
              {t('database.calendar.previous')}
            </button>
            <button
              className={control}
              onClick={() => {
                try {
                  setFocus(calendarToday(zone, Date.now()))
                } catch (e) {
                  setActionError(writeFailureText(e, 'failure.what.change'))
                }
              }}
            >
              {t('database.calendar.today')}
            </button>
            <button className={control} onClick={() => navigate(1)}>
              {t('database.calendar.next')}
            </button>
            <TemporalInput
              type="date"
              className={control}
              aria-label={t('database.calendar.focus')}
              value={focus}
              onChange={(e) => {
                if (e.target.value) {
                  try {
                    calendarGrid(e.target.value, weekStart)
                    addCalendarDays(e.target.value, 62)
                    setFocus(e.target.value)
                  } catch (err) {
                    setActionError(writeFailureText(err, 'failure.what.change'))
                  }
                }
              }}
            />
          </nav>
          <p className="font-medium" aria-live="polite">
            {label(focus, { year: 'numeric', month: 'long' })}
            {calendar === 'hijri' && (
              <span className="ms-2 text-sm">
                {fmt.date(new Date(civilStamp(focus)), {
                  calendar: 'islamic-umalqura',
                  timeZone: 'UTC',
                  year: 'numeric',
                  month: 'long',
                })}
              </span>
            )}
          </p>
          {result?.truncated && (
            <p role="status" className="rounded border p-2 text-sm">
              {t('database.calendar.truncated', { count: result.total })}
            </p>
          )}
          {!result ? (
            <p role="status">{t('database.calendar.loading')}</p>
          ) : settings.mode === 'agenda' ? (
            <ul aria-label={t('database.calendar.agenda')} className="space-y-2">
              {result.events.length ? (
                result.events.map((event) => (
                  <li key={event.row.id} className="rounded border p-2">
                    <p className="text-xs">
                      {event.startDay}
                      {event.endDay !== event.startDay ? ` / ${event.endDay}` : ''}
                    </p>
                    {eventLink(event)}
                  </li>
                ))
              ) : (
                <li>{t('database.calendar.empty')}</li>
              )}
            </ul>
          ) : (
            <div className="max-w-full overflow-x-auto" aria-label={t('database.calendar.grid')}>
              <div className="w-full">
                <div className="grid grid-cols-7">
                  {days.slice(0, 7).map((date) => (
                    <div key={date} className="p-1 text-center font-semibold sm:p-2 sm:text-xs">
                      {/* Seven columns at 360 leaves 50px per day, too narrow for "الجمعة", and a
                          clipped weekday is worse than a short one: Arabic narrow weekdays are the
                          distinct letters ح ن ث ر خ ج س, which is how Arabic calendars print them. */}
                      <span className="sm:hidden">{label(date, { weekday: 'narrow' })}</span>
                      <span className="hidden sm:inline">{label(date, { weekday: 'short' })}</span>
                    </div>
                  ))}
                </div>
                {Array.from({ length: 6 }, (_, week) => {
                  const weekDays = days.slice(week * 7, week * 7 + 7),
                    last = weekDays[6]
                  const events = result.events.filter(
                    (e) => e.startDay <= last && e.endDay >= weekDays[0],
                  )
                  const lanes: {
                      event: CalendarEvent
                      start: number
                      end: number
                      lane: number
                    }[] = [],
                    occupied: number[] = []
                  for (const event of events) {
                    const start = Math.max(
                        0,
                        Math.round(
                          (civilStamp(event.startDay) - civilStamp(weekDays[0])) / 86400000,
                        ),
                      ),
                      end = Math.min(
                        6,
                        Math.round((civilStamp(event.endDay) - civilStamp(weekDays[0])) / 86400000),
                      )
                    let lane = occupied.findIndex((prior) => prior < start)
                    if (lane < 0) lane = occupied.length
                    occupied[lane] = end
                    lanes.push({ event, start, end, lane })
                  }
                  return (
                    <div
                      key={weekDays[0]}
                      className="relative border-t border-neutral-300 dark:border-neutral-600"
                    >
                      <div className="grid grid-cols-7">
                        {weekDays.map((date) => (
                          <button
                            key={date}
                            className={`min-h-12 border-e p-2 text-start text-sm ${date.slice(0, 7) === focus.slice(0, 7) ? '' : 'opacity-50'}`}
                            onClick={() => {
                              setDay(date)
                              setExpanded(date)
                            }}
                            aria-label={`${t('database.calendar.day')} ${date}`}
                          >
                            {label(date, { day: 'numeric' })}
                            {/* Under 640 the seven columns are 40-50px wide, too narrow for a title
                                chip, so the day carries dots and the day panel carries the titles.
                                The cell itself is the target, which keeps the grid free of 12px
                                links on a phone. */}
                            <span aria-hidden="true" className="mt-1 flex gap-0.5 sm:hidden">
                              {lanes
                                .filter((lane) => lane.event.startDay === date)
                                .slice(0, 3)
                                .map((lane) => (
                                  <span
                                    key={lane.event.row.id}
                                    className="block h-1.5 w-1.5 rounded-full bg-current"
                                  />
                                ))}
                            </span>
                          </button>
                        ))}
                      </div>
                      <div className="hidden grid-cols-7 gap-y-1 pb-1 sm:grid">
                        {lanes
                          .filter((e) => e.lane < 4)
                          .map(({ event, start, end, lane }) => (
                            <div
                              key={event.row.id}
                              className="min-w-0 overflow-hidden px-1"
                              style={{ gridColumn: `${start + 1} / ${end + 2}`, gridRow: lane + 1 }}
                            >
                              {eventLink(event)}
                            </div>
                          ))}
                      </div>
                      <div className="hidden grid-cols-7 sm:grid">
                        {weekDays.map((date, index) => {
                          const hidden = lanes.filter(
                            (e) => e.lane >= 4 && e.start <= index && e.end >= index,
                          ).length
                          return (
                            <div key={date}>
                              {hidden > 0 && (
                                <button
                                  className="min-h-11 w-full text-xs underline"
                                  onClick={() => {
                                    setDay(date)
                                    setExpanded(date)
                                  }}
                                >
                                  {t('database.calendar.more', { count: hidden })}
                                </button>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
          {expanded && result && (
            <section
              className="space-y-2 rounded border p-3"
              aria-label={`${t('database.calendar.day')} ${expanded}`}
            >
              <h3>{expanded}</h3>
              <button className={control} onClick={() => setExpanded(null)}>
                {t('database.calendar.close')}
              </button>
              <ul className="space-y-1">
                {result.events
                  .filter((e) => e.startDay <= expanded && e.endDay >= expanded)
                  .map((e) => (
                    <li key={e.row.id}>{eventLink(e)}</li>
                  ))}
              </ul>
            </section>
          )}
          <details className="rounded border p-3">
            <summary className="min-h-11 cursor-pointer">
              {t('database.calendar.undated', { count: result?.undatedTotal ?? 0 })}
            </summary>
            <p className="text-xs">{t('database.calendar.undatedLimit')}</p>
            <ul>
              {result?.undated?.map((row) => (
                <li key={row.id}>
                  <a
                    className="block min-h-11 underline"
                    href={`/p?pageId=${encodeURIComponent(row.pageId)}`}
                    dir="auto"
                  >
                    {row.title || row.id}
                  </a>
                </li>
              ))}
            </ul>
          </details>
          <fieldset disabled={busy} className="min-w-0 space-y-3 rounded border p-3">
            <legend>{t('database.calendar.edit')}</legend>
            <p className="text-xs">{t('database.calendar.confirmNote')}</p>
            <label className="grid gap-1 text-sm">
              {t('database.calendar.target')}
              <TemporalInput
                className={control}
                aria-label={t('database.calendar.target')}
                type="date"
                value={day}
                onChange={(e) => setDay(e.target.value)}
              />
            </label>
            <label className="grid gap-1 text-sm">
              {t('database.calendar.newTitle')}
              <input
                className={control}
                aria-label={t('database.calendar.newTitle')}
                value={title}
                maxLength={4096}
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>
            <button
              className={control}
              disabled={!title.trim() || !day}
              onClick={() =>
                void run(async () => {
                  await create(title.trim(), property.id, { start: day, hasTime: false })
                  setTitle('')
                })
              }
            >
              {t('database.calendar.create')}
            </button>
            <label className="grid gap-1 text-sm">
              {t('database.calendar.event')}
              <select
                className={control}
                aria-label={t('database.calendar.event')}
                value={chosen}
                onChange={(e) => setChosen(e.target.value)}
              >
                <option value="">{t('database.calendar.choose')}</option>
                {result?.events?.map((event) => (
                  <option key={event.row.id} value={event.row.id}>
                    {event.row.title || event.row.id}
                  </option>
                ))}
                {result?.undated?.map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.title || row.id}
                  </option>
                ))}
              </select>
            </label>
            <select
              className={control}
              aria-label={t('database.calendar.operation')}
              value={operation}
              onChange={(e) => setOperation(e.target.value as typeof operation)}
            >
              {(['move', 'start', 'end'] as const).map((value) => (
                <option key={value} value={value}>
                  {t(`database.calendar.${value}`)}
                </option>
              ))}
            </select>
            <button
              className={control}
              disabled={
                !chosen ||
                !day ||
                !result ||
                (!result.events?.some((e) => e.row.id === chosen) &&
                  !result.undated?.some((r) => r.id === chosen))
              }
              onClick={() =>
                void run(async () => {
                  const event = result?.events?.find((e) => e.row.id === chosen)
                  if (!event && !result?.undated?.some((row) => row.id === chosen))
                    throw new Error(t('database.calendar.rowUnavailable'))
                  const next = event
                    ? operation === 'move'
                      ? moveCalendarDate(event.value, day, zone)
                      : resizeCalendarDate(event.value, operation, day, zone)
                    : { start: day, hasTime: false }
                  const token = await edit(chosen, property.id, next)
                  if (token) setUndoToken(token)
                })
              }
            >
              {t('database.calendar.preview')}
            </button>
          </fieldset>
          {undoToken && (
            <button
              className={control}
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  const token = undoToken
                  setUndoToken(null)
                  await undo(token)
                })
              }
            >
              {t('database.calendar.undo')}
            </button>
          )}
        </>
      )}
      {error && (
        <p dir="auto" role="alert" className="break-words text-sm text-rose-700 dark:text-rose-300">
          {error}
        </p>
      )}
      <p className="text-xs opacity-70">{t('database.calendar.limits')}</p>
    </section>
  )
}
