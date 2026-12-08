'use client'
/**
 * Full export (spec 15.84 SCX-001..003). One card with the list of bundles (a zip with the
 * member list, the audit log and a manifest; charges are not included, as built) and the
 * schedule that makes them on its own.
 *
 * Calm by design: nothing here runs unless the owner presses a button or turns the schedule
 * on. A paused schedule is shown right here as a quiet note, so the owner never has to guess
 * why exports stopped. The hour is a starting hint in the stated zone, never a promise.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import type { Translator } from '@learning-hub/core/i18n/index'
import { Badge, Button, Callout, SelectField, TextField } from '@/ui'
import {
  l7,
  L7Error,
  type BundleView,
  type ExportScheduleView,
  type ScheduleRunView,
} from '@/lib/l7-api'
import './automations-lane-catalogs'

/** A short, local date and time for a stored timestamp. */
const when = (ms: number) => formatMoment(new Date(ms), currentAppLocale(), 'date-time') ?? ''

/**
 * The sentence for a stable server code, from the one key family that holds them.
 *
 * `l7.export.err.<code>` is what a failed call already reads, and it is also what a failed
 * scheduled run stores: `reasonClass` is `AdminExportError.code`, or `internal` for anything else
 * (`packages/db/src/repos/export-bundles.ts`). A run whose reason has no sentence falls back to the
 * generic one rather than printing the code (#6055).
 */
function reasonText(t: Translator['t'], code: string | null): string {
  const key = `l7.export.err.${code ?? 'internal'}`
  const text = t(key)
  return text === key ? t('l7.common.error') : text
}

/** Plain-language message for a failed call, from the server's stable code. */
function failure(t: Translator['t'], err: unknown): string {
  if (err instanceof L7Error && err.code) return reasonText(t, err.code)
  return t('l7.common.error')
}

/** A known Sunday, so weekday names come from the viewer's own locale. */
const weekdayName = (d: number) =>
  formatMoment(new Date(Date.UTC(2023, 0, 1 + d)), currentAppLocale(), 'date', {
    format: { weekday: 'long', timeZone: 'UTC', year: undefined, month: undefined, day: undefined },
  }) ?? ''

export function BundlesCard({
  t,
  workspaceId,
  actorId,
  isOwner,
}: {
  t: Translator['t']
  workspaceId: string
  actorId: string
  isOwner: boolean
}) {
  const [bundles, setBundles] = useState<BundleView[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(() => {
    if (!workspaceId || !actorId || !isOwner) return
    l7.bundles(workspaceId, actorId).then(setBundles, (e: unknown) => {
      setBundles([])
      setError(failure(t, e))
    })
  }, [workspaceId, actorId, isOwner, t])
  useEffect(load, [load])

  const act = (fn: () => Promise<unknown>) => {
    setBusy(true)
    setError(null)
    fn()
      .catch((e: unknown) => setError(failure(t, e)))
      .finally(() => {
        setBusy(false)
        load()
      })
  }

  return (
    <section className="space-y-3 rounded-3xl border border-neutral-200 bg-white/60 p-5 backdrop-blur dark:border-(--hub-border) dark:bg-white/5">
      <h2 className="text-base font-semibold">{t('l7.export.bundle.title')}</h2>
      <p className="text-sm text-tertiary">{t('l7.export.bundle.body', { days: 7 })}</p>
      {!isOwner && <Callout tone="neutral">{t('l7.export.bundle.owner')}</Callout>}
      {error && <Callout tone="danger">{error}</Callout>}
      {isOwner && (
        <>
          <Button
            disabled={busy || !actorId}
            onClick={() => act(() => l7.createBundle(workspaceId, actorId))}
          >
            {busy ? t('l7.export.bundle.running') : t('l7.export.bundle.run')}
          </Button>
          {bundles === null && <p className="text-sm text-tertiary">{t('l7.common.loading')}</p>}
          {bundles?.length === 0 && (
            <p className="text-sm text-tertiary">{t('l7.export.bundle.empty')}</p>
          )}
          <ul className="space-y-2">
            {bundles?.map((b) => (
              <li
                key={b.id}
                className="flex flex-wrap items-center gap-2 rounded-2xl border border-neutral-200 px-3 py-2 text-sm transition-colors dark:border-(--hub-border)"
              >
                <Badge tone={b.kind === 'scheduled' ? 'accent' : 'neutral'}>
                  {t(
                    b.kind === 'scheduled'
                      ? 'l7.export.bundle.scheduled'
                      : 'l7.export.bundle.manual',
                  )}
                </Badge>
                {b.pinned && <Badge tone="success">{t('l7.export.bundle.pinned')}</Badge>}
                <span className="text-tertiary">{when(b.createdAt)}</span>
                <span className="text-tertiary">
                  {b.available
                    ? t('l7.export.bundle.expires', { when: when(b.expiresAt) })
                    : t('l7.export.bundle.expired')}
                </span>
                <span className="ms-auto flex gap-2">
                  {b.available && (
                    <>
                      <Button
                        variant="ghost"
                        disabled={busy}
                        onClick={() =>
                          act(() => l7.pinBundle(workspaceId, actorId, b.id, !b.pinned))
                        }
                      >
                        {t(b.pinned ? 'l7.export.bundle.unpin' : 'l7.export.bundle.pin')}
                      </Button>
                      <Button
                        disabled={busy}
                        onClick={() => act(() => l7.downloadBundle(workspaceId, actorId, b.id))}
                      >
                        {t('l7.export.bundle.download')}
                      </Button>
                    </>
                  )}
                </span>
              </li>
            ))}
          </ul>
          <ScheduleBlock t={t} workspaceId={workspaceId} actorId={actorId} onChange={load} />
        </>
      )}
    </section>
  )
}

/** The schedule: weekly or monthly, a day, an hour, the zone stated, and the run history. */
function ScheduleBlock({
  t,
  workspaceId,
  actorId,
  onChange,
}: {
  t: Translator['t']
  workspaceId: string
  actorId: string
  onChange: () => void
}) {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  const [schedule, setSchedule] = useState<ExportScheduleView | null>(null)
  const [runs, setRuns] = useState<ScheduleRunView[] | null>(null)
  const [cadence, setCadence] = useState<'weekly' | 'monthly'>('weekly')
  const [weekday, setWeekday] = useState(1)
  const [dayOfMonth, setDayOfMonth] = useState(1)
  const [hour, setHour] = useState(3)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(() => {
    l7.exportSchedule(workspaceId, actorId).then(
      (r) => {
        setSchedule(r.schedule)
        setRuns(r.runs)
        if (r.schedule?.enabled) {
          setCadence(r.schedule.cadence)
          setWeekday(r.schedule.weekday ?? 1)
          setDayOfMonth(r.schedule.dayOfMonth ?? 1)
          setHour(r.schedule.hour)
        }
      },
      (e: unknown) => {
        setRuns([])
        setError(failure(t, e))
      },
    )
  }, [workspaceId, actorId, t])
  useEffect(load, [load])

  const run = (fn: () => Promise<unknown>) => {
    setBusy(true)
    setError(null)
    fn()
      .then(() => {
        load()
        onChange()
      })
      .catch((e: unknown) => setError(failure(t, e)))
      .finally(() => setBusy(false))
  }

  const on = schedule?.enabled === true
  return (
    <div className="space-y-3 border-t border-neutral-200 pt-3 dark:border-(--hub-border)">
      <h3 className="text-sm font-medium">{t('l7.export.sched.title')}</h3>
      {!on && <p className="text-sm text-tertiary">{t('l7.export.sched.off')}</p>}
      {on && schedule?.pausedReason && (
        <Callout tone="warning">{t('l7.export.sched.paused')}</Callout>
      )}
      {on && !schedule?.pausedReason && schedule?.nextRunAt != null && (
        <p className="text-sm text-tertiary">
          {t('l7.export.sched.next', { when: when(schedule.nextRunAt) })}
        </p>
      )}
      {error && <Callout tone="danger">{error}</Callout>}
      <div className="grid gap-3 sm:grid-cols-3">
        <SelectField
          label={t('l7.export.sched.cadence')}
          value={cadence}
          onChange={(e) => setCadence(e.target.value as 'weekly' | 'monthly')}
        >
          <option value="weekly">{t('l7.export.sched.weekly')}</option>
          <option value="monthly">{t('l7.export.sched.monthly')}</option>
        </SelectField>
        {cadence === 'weekly' ? (
          <SelectField
            label={t('l7.export.sched.weekday')}
            value={String(weekday)}
            onChange={(e) => setWeekday(Number(e.target.value))}
          >
            {[0, 1, 2, 3, 4, 5, 6].map((d) => (
              <option key={d} value={d}>
                {weekdayName(d)}
              </option>
            ))}
          </SelectField>
        ) : (
          <TextField
            label={t('l7.export.sched.day')}
            type="number"
            dir="ltr"
            min={1}
            max={28}
            value={String(dayOfMonth)}
            onChange={(e) => setDayOfMonth(Number(e.target.value))}
          />
        )}
        <TextField
          label={t('l7.export.sched.hour')}
          type="number"
          dir="ltr"
          min={0}
          max={23}
          value={String(hour)}
          onChange={(e) => setHour(Number(e.target.value))}
        />
      </div>
      <p className="text-xs text-tertiary">{t('l7.export.sched.zone', { zone })}</p>
      <p className="text-xs text-tertiary">
        {t('l7.export.sched.storage', { days: 7, count: 20 })}
      </p>
      <div className="flex gap-2">
        <Button
          disabled={busy}
          onClick={() =>
            run(() =>
              l7.setExportSchedule(workspaceId, actorId, {
                cadence,
                hour,
                timeZone: zone,
                ...(cadence === 'weekly' ? { weekday } : { dayOfMonth }),
              }),
            )
          }
        >
          {t(on ? 'l7.export.sched.update' : 'l7.export.sched.save')}
        </Button>
        {on && (
          <Button
            variant="ghost"
            disabled={busy}
            onClick={() => run(() => l7.clearExportSchedule(workspaceId, actorId))}
          >
            {t('l7.export.sched.clear')}
          </Button>
        )}
      </div>
      <h4 className="text-sm font-medium">{t('l7.export.sched.runs')}</h4>
      {runs?.length === 0 && (
        <p className="text-sm text-tertiary">{t('l7.export.sched.runs.empty')}</p>
      )}
      <ul className="space-y-1">
        {runs?.map((r) => (
          <li key={r.id} className="flex items-center gap-2 text-sm text-tertiary">
            <Badge tone={r.status === 'ok' ? 'success' : 'danger'}>
              {t(r.status === 'ok' ? 'l7.export.sched.run.ok' : 'l7.export.sched.run.failed')}
            </Badge>
            <span>{t('l7.export.sched.run.row', { when: when(r.ranAt) })}</span>
            {/* A failed run said only "Failed" beside a timestamp, so the person who was not
                looking at the screen had to guess why the file never arrived (#6055). */}
            {r.status === 'failed' && <span>{reasonText(t, r.reasonClass)}</span>}
          </li>
        ))}
      </ul>
    </div>
  )
}
