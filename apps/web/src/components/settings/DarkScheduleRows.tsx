'use client'

/**
 * Settings > Appearance > dark mode schedule (THM-002).
 *
 * Two wall-clock times and the next change, plus the two manual buttons. The
 * times are the window dark occupies; everything about which zone they mean and
 * when the next boundary is comes from the core resolver, so this component
 * holds no time logic of its own.
 *
 * The manual buttons write an override instead of changing the theme mode, which
 * is what makes rule 2 true: a choice made now holds until the schedule's next
 * change, and the schedule then takes over on its own.
 */

import { useEffect, useState } from 'react'
import {
  DEFAULT_DARK_SCHEDULE,
  clearOverride,
  currentZone,
  readOverride,
  readSchedule,
  resolveNow,
  writeOverride,
  writeSchedule,
  type DarkSchedule,
} from '@/lib/theme-schedule-store'
import { Button } from '@/ui'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import './settings-lane-catalogs'
import { TemporalInput } from '@/components/ui/temporal-input'

/** A wall-clock `HH:MM` as a date on an arbitrary day, only so Intl can format it. */
function minutesToDate(hhmm: string): Date {
  const [h, m] = hhmm.split(':').map(Number)
  const d = new Date(2026, 0, 1, Number.isFinite(h) ? h : 0, Number.isFinite(m) ? m : 0)
  return d
}

function timeLabel(at: Date, locale: string, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat(locale === 'ar' ? 'ar' : 'en', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone,
    }).format(at)
  } catch {
    return at.toISOString().slice(11, 16)
  }
}

export function DarkScheduleRows() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [schedule, setSchedule] = useState<DarkSchedule>(DEFAULT_DARK_SCHEDULE)
  const [override, setOverride] = useState<ReturnType<typeof readOverride>>(null)
  const [resolved, setResolved] = useState(() => resolveNow())
  const zone = currentZone()

  // Read after mount, like the other device-local rows: the server has no
  // storage, so rendering the stored value during hydration would mismatch.
  useEffect(() => {
    setSchedule(readSchedule())
    setOverride(readOverride())
    setResolved(resolveNow())
  }, [])

  const apply = (next: DarkSchedule) => {
    setSchedule(writeSchedule(next))
    setResolved(resolveNow())
  }

  const manual = (mode: 'light' | 'dark') => {
    setOverride(writeOverride(mode))
    setResolved(resolveNow())
  }

  const changed = resolved.nextSwitch.getTime() > Date.now()

  return (
    <div className="space-y-3" data-testid="dark-schedule">
      <div>
        <span className="label">{t('settings.appearance.schedule.heading')}</span>
        <p className="text-sm text-tertiary">{t('settings.appearance.schedule.hint')}</p>
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-secondary">{t('settings.appearance.schedule.start')}</span>
          <TemporalInput
            type="time"
            value={schedule.start}
            onChange={(e) => apply({ ...schedule, start: e.target.value })}
            className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm dark:border-(--hub-border) dark:bg-(--hub-sunken)"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-secondary">{t('settings.appearance.schedule.end')}</span>
          <TemporalInput
            type="time"
            value={schedule.end}
            onChange={(e) => apply({ ...schedule, end: e.target.value })}
            className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm dark:border-(--hub-border) dark:bg-(--hub-sunken)"
          />
        </label>
      </div>

      {/* A native time input renders in the browser's locale, not the page's,
          so an Arabic page can still show "08:00 PM" inside the widget. This
          line states the window in the interface's own language and format, so
          the row reads correctly whatever the browser is set to. */}
      <p className="text-sm text-secondary" data-testid="dark-schedule-window">
        {t('settings.appearance.schedule.window', {
          start: timeLabel(minutesToDate(schedule.start), locale, zone),
          end: timeLabel(minutesToDate(schedule.end), locale, zone),
        })}
      </p>

      <p className="text-sm text-tertiary" data-testid="dark-schedule-next">
        {changed
          ? t('settings.appearance.schedule.nextSwitch', {
              time: timeLabel(resolved.nextSwitch, locale, zone),
            })
          : t('settings.appearance.schedule.noSwitch')}
      </p>

      <p className="text-xs text-tertiary">{t('settings.appearance.schedule.needsMode')}</p>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" onClick={() => manual('dark')}>
          {t('settings.appearance.schedule.darkNow')}
        </Button>
        <Button variant="secondary" onClick={() => manual('light')}>
          {t('settings.appearance.schedule.lightNow')}
        </Button>
        {override && resolved.overrideHeld && (
          <>
            <span className="text-sm text-tertiary">
              {t('settings.appearance.schedule.overrideHeld', {
                time: timeLabel(resolved.nextSwitch, locale, zone),
              })}
            </span>
            <Button
              variant="ghost"
              onClick={() => {
                clearOverride()
                setOverride(null)
                setResolved(resolveNow())
              }}
            >
              {t('settings.appearance.schedule.clearOverride')}
            </Button>
          </>
        )}
      </div>
    </div>
  )
}
