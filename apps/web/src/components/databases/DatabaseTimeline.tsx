'use client'
import React, { useEffect, useState } from 'react'
import type { DatabaseState, DatabaseView, DateValue } from '@learning-hub/core/databases/index'
import {
  addCalendarDays,
  calendarToday,
  civilStamp,
  moveCalendarDate,
  resizeCalendarDate,
} from '@learning-hub/core/databases/calendar'
import {
  timelinePosition,
  timelineUntil,
  timelineShift,
  timelineTicks,
  type TimelineEvent,
  type TimelineResult,
  type TimelineZoom,
} from '@learning-hub/core/databases/timeline'
import { queryDatabaseTimeline } from '@/lib/databases-api'
import { useAppFormatters } from '@/lib/format'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import './databases-lane-catalogs'
import { databaseRefusalText } from '@/lib/database-refusal'
import { titleDirection } from '@/lib/title-direction'
import { writeFailureText } from '@/lib/write-failure'
import { TemporalInput } from '@/components/ui/temporal-input'
const control =
  'min-h-11 min-w-0 rounded-lg border border-neutral-300 bg-transparent px-3 py-2 text-sm dark:border-neutral-600'
export function DatabaseTimeline({
  database,
  view,
  search,
  revision,
  configure,
  edit,
  undo,
}: {
  database: DatabaseState
  view: DatabaseView
  search: string
  revision: number
  configure: (timeline: NonNullable<DatabaseView['config']['timeline']>) => void
  edit: (rowId: string, propertyId: string, value: DateValue) => Promise<string | null>
  undo: (token: string) => Promise<void>
}) {
  const locale = useStoredSetting<string>('language.locale'),
    fmt = useAppFormatters(),
    { t } = useAppTranslator(locale)
  const settings = view.config.timeline ?? {
    datePropertyId: null,
    zoom: 'week' as const,
    showToday: true,
  }
  const [zone, setZone] = useState(() => Intl.DateTimeFormat().resolvedOptions().timeZone)
  const [focus, setFocus] = useState(() => calendarToday(zone, Date.now()))
  const [list, setList] = useState(true),
    [result, setResult] = useState<TimelineResult | null>(null),
    // A refused action and a failed load are different news. A refresh that lands after Undo must
    // not wipe the message the action just put up, so they are kept apart and the alert shows both.
    [actionError, setActionError] = useState(''),
    [loadError, setLoadError] = useState(''),
    [busy, setBusy] = useState(false)
  const error = actionError || loadError
  const [chosen, setChosen] = useState(''),
    [target, setTarget] = useState(focus),
    [operation, setOperation] = useState<'move' | 'start' | 'end'>('move'),
    [token, setToken] = useState<string | null>(null)
  const [now, setNow] = useState(Date.now())
  const property = database.properties.find(
    (p) => p.id === settings.datePropertyId && p.type === 'date' && p.deletedAt === null,
  )
  const until = timelineUntil(focus, settings.zoom)
  useEffect(() => {
    const media = matchMedia('(max-width: 639px)')
    setList(media.matches)
  }, [])
  useEffect(() => {
    if (!settings.showToday) return
    const timer = setInterval(() => setNow(Date.now()), 60000)
    return () => clearInterval(timer)
  }, [settings.showToday])
  useEffect(() => {
    // the prop is the trigger: a new value re-runs this read
    void revision
    setResult(null)
    if (!property) return
    let alive = true
    queryDatabaseTimeline(database.id, database.workspaceId, view.id, view.config, {
      from: focus,
      until,
      timeZone: zone,
      locale: locale.startsWith('ar') ? 'ar' : 'en',
      search,
    })
      .then((data) => {
        if (alive) {
          setResult(data)
          setLoadError('')
        }
      })
      .catch((err: unknown) => {
        if (alive) setLoadError(writeFailureText(err, 'failure.what.change'))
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
    focus,
    until,
    zone,
    locale,
    search,
    revision,
  ])
  async function run(fn: () => Promise<void>) {
    setBusy(true)
    setActionError('')
    try {
      await fn()
    } catch (err) {
      setActionError(databaseRefusalText(err, 'failure.what.change', locale))
    } finally {
      setBusy(false)
    }
  }
  function navigate(direction: number) {
    try {
      const next = timelineShift(focus, settings.zoom, direction as -1 | 1)
      timelineUntil(next, settings.zoom)
      setFocus(next)
    } catch (err) {
      setActionError(writeFailureText(err, 'failure.what.change'))
    }
  }
  function label(day: string) {
    return fmt.date(new Date(civilStamp(day)), {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
      calendar: 'gregory',
    })
  }
  const eventLink = (event: TimelineEvent) => (
    <a
      className="block min-h-11 px-2 py-3 text-sm underline"
      href={`/p?pageId=${encodeURIComponent(event.row.pageId)}`}
    >
      {/* The truncation sits on the isolated run, not on the link: with it on the link the
          ellipsis is placed at the link's inline end while the run keeps overflowing past that
          edge, so a narrow row shows a fragment of the middle of the title instead of its start
          and an ellipsis. The run also states its direction rather than isolating one: a run left
          on `dir="auto"` takes the direction from its first strong letter, so an Arabic title
          that opens with a Latin parenthetical truncates from the wrong end (#5753). */}
      <bdi dir={titleDirection(event.row.title)} className="block truncate">
        {event.row.title || t('database.timeline.untitled')}
      </bdi>
    </a>
  )
  const groups = result?.groups?.length
    ? result.groups
    : [
        {
          key: 'all',
          label: t('database.timeline.all'),
          rowIds: result?.events?.map((e) => e.row.id) ?? [],
        },
      ]
  let today: string | null = null
  try {
    today = calendarToday(zone, now)
  } catch {
    /* The query reports invalid zones without guessing a replacement. */
  }
  const ticks = timelineTicks(focus, until, settings.zoom)
  return (
    <section
      className="min-w-0 space-y-3 rounded-xl border p-3"
      aria-label={t('database.timeline.title')}
    >
      <h2 className="font-semibold">{t('database.timeline.title')}</h2>
      <label className="grid gap-1 text-sm">
        {t('database.timeline.property')}
        <select
          className={control}
          aria-label={t('database.timeline.property')}
          value={property?.id ?? ''}
          onChange={(e) => configure({ ...settings, datePropertyId: e.target.value || null })}
        >
          <option value="">{t('database.timeline.choose')}</option>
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
        <p role="status">{t('database.timeline.setup')}</p>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            <label className="grid flex-1 gap-1 text-sm">
              {t('database.timeline.zoom')}
              <select
                className={control}
                aria-label={t('database.timeline.zoom')}
                value={settings.zoom}
                onChange={(e) => configure({ ...settings, zoom: e.target.value as TimelineZoom })}
              >
                {(['day', 'week', 'month', 'quarter'] as const).map((zoom) => (
                  <option key={zoom} value={zoom}>
                    {t(`database.timeline.${zoom}`)}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid min-w-48 flex-1 gap-1 text-sm">
              {t('database.timeline.zone')}
              <input
                className={control}
                aria-label={t('database.timeline.zone')}
                value={zone}
                onChange={(e) => setZone(e.target.value)}
              />
            </label>
          </div>
          <p className="text-xs opacity-75">{t('database.timeline.zoneNote')}</p>
          <nav className="flex flex-wrap gap-2" aria-label={t('database.timeline.navigation')}>
            <button className={control} onClick={() => navigate(-1)}>
              {t('database.timeline.previous')}
            </button>
            <button
              className={control}
              onClick={() => {
                try {
                  setFocus(calendarToday(zone, Date.now()))
                } catch (err) {
                  setActionError(writeFailureText(err, 'failure.what.change'))
                }
              }}
            >
              {t('database.timeline.today')}
            </button>
            <button className={control} onClick={() => navigate(1)}>
              {t('database.timeline.next')}
            </button>
            <TemporalInput
              type="date"
              className={control}
              aria-label={t('database.timeline.focus')}
              value={focus}
              onChange={(e) => {
                if (e.target.value) {
                  try {
                    timelineUntil(e.target.value, settings.zoom)
                    setFocus(e.target.value)
                  } catch (err) {
                    setActionError(writeFailureText(err, 'failure.what.change'))
                  }
                }
              }}
            />
          </nav>
          <div className="flex flex-wrap items-center gap-3">
            <button className={control} onClick={() => setList(!list)}>
              {t(list ? 'database.timeline.showChart' : 'database.timeline.showList')}
            </button>
            <label className="flex min-h-11 items-center gap-2 py-0.5 [@media(pointer:coarse)]:min-h-11">
              <input
                type="checkbox"
                checked={settings.showToday}
                onChange={(e) => configure({ ...settings, showToday: e.target.checked })}
              />
              {t('database.timeline.showToday')}
            </label>
          </div>
          <p aria-live="polite" className="text-sm">
            {label(focus)} / {label(addCalendarDays(until, -1))}
          </p>
          {!result ? (
            <p role="status">{t('database.timeline.loading')}</p>
          ) : (
            <>
              {result.truncated && (
                <p role="status">{t('database.timeline.truncated', { count: result.total })}</p>
              )}
              {result.total === 0 && (
                <p role="status">
                  {t(search ? 'database.timeline.noMatches' : 'database.timeline.empty')}
                </p>
              )}
              {list ? (
                <div aria-label={t('database.timeline.list')} className="space-y-3">
                  {groups.map((group) => (
                    <section key={group.key ?? 'none'}>
                      <h3 className="font-medium">
                        <bdi>
                          {group.key === null ? t('database.timeline.noValue') : group.label}
                        </bdi>
                      </h3>
                      <ul>
                        {result.events
                          .filter((e) => group.rowIds.includes(e.row.id))
                          .map((event) => (
                            <li key={event.row.id} className="my-1 rounded border p-2">
                              {eventLink(event)}
                              <p className="text-sm" dir="auto">
                                {label(event.startDay)}
                                {event.milestone
                                  ? ` ◇ ${t('database.timeline.milestone')}`
                                  : event.endDay !== event.startDay
                                    ? ` / ${label(event.endDay)}`
                                    : ''}
                              </p>
                            </li>
                          ))}
                      </ul>
                    </section>
                  ))}
                </div>
              ) : (
                <div
                  className="max-w-full overflow-auto rounded border"
                  aria-label={t('database.timeline.chart')}
                  dir="ltr"
                >
                  <div className="relative min-w-[760px]">
                    <div className="sticky top-0 z-10 h-16 border-b bg-neutral-50 dark:bg-neutral-950">
                      {ticks.map((date, index) => (
                        // The last tick sits at 100%, where a label drawn from its left edge runs
                        // out of the panel. It anchors to the right edge instead, so the label the
                        // axis ends on is readable.
                        <span
                          key={date}
                          className="absolute top-2 max-w-28 border-s px-1 text-xs"
                          style={
                            index === ticks.length - 1
                              ? { right: 0 }
                              : {
                                  left: `${(100 * (civilStamp(date) - civilStamp(focus))) / (civilStamp(until) - civilStamp(focus))}%`,
                                }
                          }
                        >
                          {label(date)}
                        </span>
                      ))}
                    </div>
                    {settings.showToday && today && today >= focus && today < until && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-0 top-16 z-10 border-s-2 border-blue-600"
                        style={{
                          left: `${(100 * (civilStamp(today) - civilStamp(focus))) / (civilStamp(until) - civilStamp(focus))}%`,
                        }}
                      />
                    )}
                    {groups.map((group) => (
                      <details open key={group.key ?? 'none'} className="border-b">
                        <summary className="sticky start-0 min-h-11 w-fit max-w-full cursor-pointer rounded border bg-neutral-50 px-2 py-2 text-sm dark:bg-neutral-950">
                          <bdi>
                            {group.key === null ? t('database.timeline.noValue') : group.label}
                          </bdi>{' '}
                          ({group.rowIds.length})
                        </summary>
                        <div className="max-h-72 overflow-y-auto">
                          {result.events
                            .filter((e) => group.rowIds.includes(e.row.id))
                            .map((event) => {
                              const position = timelinePosition(event, { from: focus, until })
                              return (
                                <div
                                  key={event.row.id}
                                  className="relative h-14 border-t border-neutral-200 dark:border-neutral-800"
                                >
                                  {event.milestone ? (
                                    <>
                                      <span
                                        aria-hidden="true"
                                        className="absolute top-4 h-3 w-3 rotate-45 border border-blue-700 bg-blue-200 dark:bg-blue-800"
                                        style={{ left: `calc(${position.start * 100}% + 2px)` }}
                                      />
                                      <div
                                        className="absolute top-1 max-w-52 rounded bg-neutral-50 dark:bg-neutral-950"
                                        style={{
                                          left: `calc(${Math.min(position.start * 100, 72)}% + 18px)`,
                                        }}
                                        title={`${event.row.title}: ${event.startDay}`}
                                      >
                                        {eventLink(event)}
                                      </div>
                                    </>
                                  ) : (
                                    <>
                                      <div
                                        aria-hidden="true"
                                        className="absolute top-2 h-10 rounded border border-blue-600 bg-blue-100 dark:bg-blue-950"
                                        style={{
                                          left: `${position.start * 100}%`,
                                          width: `${Math.max(position.width * 100, 0.5)}%`,
                                          maxWidth: `${(1 - position.start) * 100}%`,
                                        }}
                                      />
                                      <div
                                        className="absolute top-2 max-w-56 rounded bg-neutral-50/90 dark:bg-neutral-950/90"
                                        style={{ left: `${Math.min(position.start * 100, 72)}%` }}
                                        title={`${event.row.title}: ${event.startDay}${event.endDay !== event.startDay ? ` / ${event.endDay}` : ''}`}
                                      >
                                        {eventLink(event)}
                                      </div>
                                      <span
                                        aria-hidden="true"
                                        className="absolute top-0 text-xs"
                                        style={{ left: `${position.start * 100}%` }}
                                      >
                                        {event.clippedStart ? '◀' : ''}
                                        {event.clippedEnd ? '▶' : ''}
                                      </span>
                                    </>
                                  )}
                                </div>
                              )
                            })}
                        </div>
                      </details>
                    ))}
                  </div>
                </div>
              )}
              <details className="rounded border p-3">
                <summary className="min-h-11 cursor-pointer">
                  {t('database.timeline.undated', { count: result.undatedTotal })}
                </summary>
                <p className="text-xs">{t('database.timeline.undatedLimit')}</p>
                <ul>
                  {result.undated.map((row) => (
                    <li key={row.id}>
                      <a
                        className="block min-h-11 underline"
                        href={`/p?pageId=${encodeURIComponent(row.pageId)}`}
                      >
                        <bdi>{row.title || t('database.timeline.untitled')}</bdi>
                      </a>
                    </li>
                  ))}
                </ul>
              </details>
              <fieldset disabled={busy} className="min-w-0 space-y-2 rounded border p-3">
                <legend>{t('database.timeline.edit')}</legend>
                <p className="text-xs">{t('database.timeline.confirmNote')}</p>
                <label className="grid gap-1 text-sm">
                  {t('database.timeline.event')}
                  <select
                    className={control}
                    aria-label={t('database.timeline.event')}
                    value={chosen}
                    onChange={(e) => setChosen(e.target.value)}
                  >
                    <option value="">{t('database.timeline.choose')}</option>
                    {[...result.events.map((e) => e.row), ...result.undated].map((row) => (
                      <option key={row.id} value={row.id}>
                        {row.title || row.id}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="grid gap-1 text-sm">
                  {t('database.timeline.target')}
                  <TemporalInput
                    type="date"
                    className={control}
                    aria-label={t('database.timeline.target')}
                    value={target}
                    onChange={(e) => setTarget(e.target.value)}
                  />
                </label>
                <select
                  className={control}
                  aria-label={t('database.timeline.operation')}
                  value={operation}
                  onChange={(e) => setOperation(e.target.value as typeof operation)}
                >
                  {(['move', 'start', 'end'] as const).map((op) => (
                    <option key={op} value={op}>
                      {t(`database.timeline.${op}`)}
                    </option>
                  ))}
                </select>
                <button
                  className={control}
                  disabled={
                    !chosen ||
                    !target ||
                    (!result.events.some((event) => event.row.id === chosen) &&
                      !result.undated.some((row) => row.id === chosen))
                  }
                  onClick={() =>
                    void run(async () => {
                      const event = result.events.find((e) => e.row.id === chosen)
                      if (!event && !result.undated.some((row) => row.id === chosen))
                        throw new Error(t('database.timeline.unavailable'))
                      if (event?.milestone && operation !== 'move')
                        throw new Error(t('database.timeline.noResize'))
                      const value = event
                        ? operation === 'move'
                          ? moveCalendarDate(event.value, target, zone)
                          : resizeCalendarDate(event.value, operation, target, zone)
                        : { start: target, hasTime: false }
                      const nextToken = await edit(chosen, property.id, value)
                      if (nextToken) setToken(nextToken)
                    })
                  }
                >
                  {t('database.timeline.preview')}
                </button>
              </fieldset>
              {token && (
                <button
                  className={control}
                  disabled={busy}
                  onClick={() =>
                    void run(async () => {
                      const receipt = token
                      setToken(null)
                      await undo(receipt)
                    })
                  }
                >
                  {t('database.timeline.undo')}
                </button>
              )}
            </>
          )}
        </>
      )}
      {error && (
        <p dir="auto" role="alert" className="break-words text-sm text-rose-700 dark:text-rose-300">
          {error}
        </p>
      )}
      <p className="text-xs opacity-70">{t('database.timeline.limits')}</p>
    </section>
  )
}
